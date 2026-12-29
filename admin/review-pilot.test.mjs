import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,mkdtempSync,rmSync,statSync,symlinkSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {load} from 'cheerio'
import {DatabaseSync} from 'node:sqlite'
import {runInNewContext} from 'node:vm'
import {articles} from './articles.mjs'
import {textDigest,sourceReview} from './source-review.mjs'
import {reviewPacket,writePacket} from './review-pilot.mjs'
import {suggestions} from './search.mjs'

test('E2 · для настоятеля собраны 12 исходных черновиков без утверждения и отправки',()=>{
 const $=load(reviewPacket('Контроль <script>'))
 assert.match($('header').text(),/Святые равноапостольные Кирилл и Мефодий/)
 const cards=$('article')
 assert.equal(cards.length,12)
 const registry=new Map(readFileSync(new URL('../project/source-review.tsv',import.meta.url),'utf8').trimEnd().split(/\r?\n/).slice(1).map(line=>{
  const fields=line.split('\t')
  return [fields[0],fields.at(-1)]
 }))
 const keys=new Set()
 cards.each((i,el)=>{
  const id=String(i+1).padStart(2,'0')
  const card=$(el)
  assert.equal(card.attr('id'),'m'+id)
  assert.equal($('.toc a[href="#m'+id+'"]').length,1)
  const [heading]=readFileSync(new URL('../project/pilot/'+id+'.md',import.meta.url),'utf8').split(/\r?\n/)
  assert.equal('## '+card.find('h2').text(),heading)
  assert.equal(card.find('.answer').text(),suggestions.get(id).answer)
  assert.ok(card.find('.copy').text().length>card.find('.answer').text().length+200)
  assert.ok(card.find('.topic p').first().text().includes('?'))
  assert.ok(card.find('.source p').first().text().trim())
  assert.equal(card.find('select').val(),'Не рассмотрено')
  assert.equal(card.find('textarea').val(),'')
  const key=card.attr('data-key')
  assert.match(key,/^[a-f0-9]{64}$/)
  assert.equal(key,registry.get(id))
  keys.add(key)
 })
 assert.equal(keys.size,12)
 assert.equal($('meta[name=robots]').attr('content'),'noindex,nofollow')
 assert.match($('meta[http-equiv="Content-Security-Policy"]').attr('content'),/connect-src 'none'/)
 assert.equal($('script').length,1)
 assert.equal($('form,iframe,script[src],link[rel=stylesheet],[src]:not([src^="data:"])').length,0)
 assert.equal($('a:not([href^="#"]):not([href^="https://"])').length,0)
})

test('E2 · личные заметки не попадают в проект, существующий файл не заменяется',t=>{
 const dir=mkdtempSync(join(tmpdir(),'kim-review-'))
 t.after(()=>rmSync(dir,{recursive:true,force:true}))
 const outside=join(dir,'drafts.html')
 const link=join(dir,'preview')
 symlinkSync(join(import.meta.dirname,'../docs'),link,'dir')
 assert.throws(()=>writePacket(join(link,'forbidden.html'),'v1'),/вне каталога/)
 assert.throws(()=>writePacket(outside,''),/редакцию/)
 writePacket(outside,'v1')
 if(process.platform!=='win32')assert.equal(statSync(outside).mode&0o077,0)
 const original=readFileSync(outside,'utf8')
 assert.throws(()=>writePacket(outside,'v2'),{code:'EEXIST'})
 assert.equal(readFileSync(outside,'utf8'),original)
})

test('E5 · листы вычитки совпадают с двумя очередями и содержат только выбранные рукописи',t=>{
 const db=new DatabaseSync(':memory:')
 t.after(()=>db.close())
 const editor=articles(db,assert.ok)
 const {library}=editor.view({})
 assert.throws(()=>reviewPacket('Тест','all'),/набор/)
 assert.throws(()=>reviewPacket('Тест','constructor'),/набор/)
 for(const [mode,docs] of [['pilot',library.pilot],['prayerbook',library.books]]){
  const book=mode==='prayerbook'
  const html=reviewPacket('Контроль <script>',mode)
  const $=load(html)
  assert.equal($('article').length,book?9:16)
  assert.equal($('progress').attr('max'),String(docs.length))
  assert.equal($('article').length,docs.length)
  assert.equal($('script').length,1)
  assert.equal($('meta[name=referrer]').attr('content'),'no-referrer')
  assert.equal($('meta[name=robots]').attr('content'),'noindex,nofollow')
  assert.match($('meta[http-equiv="Content-Security-Policy"]').attr('content'),/connect-src 'none'/)
  assert.equal($('form,iframe,script[src],link[rel=stylesheet],[src]:not([src^="data:"])').length,0)
  assert.doesNotMatch($('script').text(),/fetch\(|sendBeacon|localStorage|sessionStorage|XMLHttpRequest/)
  assert.equal(new Set($('[id]').map((_,el)=>el.attribs.id).get()).size,$('[id]').length)
  $('a').each((_,el)=>{
   const href=$(el).attr('href')
   if(href.startsWith('#'))assert.equal($(href).length,1,href)
   else{
    assert.equal(new URL(href).protocol,'https:')
    assert.equal($(el).attr('rel'),'noreferrer noopener')
    assert.equal($(el).attr('target'),'_blank')
   }
  })
  for(const [i,d] of docs.entries()){
   const card=$('article').eq(i)
   assert.equal(card.attr('id'),'m'+d.id)
   assert.equal(card.attr('data-key'),textDigest(d))
   assert.equal(card.find('h2').text(),d.title)
   assert.equal(card.find('.answer').text(),d.answer)
   assert.equal(card.find('.topic p').first().text().includes('?'),true)
   assert.equal(card.find('select').val(),'Не рассмотрено')
   assert.equal(card.find('textarea').val(),'')
   const actual=card.find('.copy').clone()
   actual.find('.answer').remove()
   const expected=load(editor.render(d.body),null,false)
   assert.equal(actual.text(),expected.text(),d.id)
   if(book){
    assert.equal(card.find('.chapters a').length,expected('h3').length,d.id)
    assert.deepEqual(actual.find('a').map((_,a)=>a.attribs.href).get(),expected('a').map((_,a)=>a.attribs.href).get())
    if(d.id.startsWith('full-'))assert.ok(actual.text().includes('́'))
   }else assert.ok(sourceReview(d,d).matches)
  }
  if(book){
   assert.equal($('.copy h3').length,130)
   assert.equal($('.copy a').length,14)
   assert.equal($('.copy a').toArray().every(a=>new URL(a.attribs.href).origin==='https://azbyka.ru'),true)
   assert.match($('#mfull-thanks .source').text(),/литургии святителя Иоанна Златоуста/)
   assert.match($('#mfull-communion .copy').text(),/Стихи перед Причащением/)
   assert.match($('#mprayerbook .copy').text(),/примеры, составленные редакцией/)
  }
 }
 assert.equal(editor.view({}).count,0)
 assert.deepEqual(editor.live(),[])
})

// Run the document's own script with only the local controls it uses. No DOM
// package, file download or network connection is required by the test.
function reader(mode){
 const $=load(reviewPacket('Тест',mode))
 const controls=new Map(),output={}
 const find=s=>{
  if(!controls.has(s))controls.set(s,{classList:{toggle(){}}})
  return controls.get(s)
 }
 const cards=$('article').toArray().map(el=>{
  const options=$(el).find('option').toArray().map(o=>({value:$(o).text()}))
  const parts={select:{options,selectedIndex:0,value:options[0].value},textarea:{value:''},'.response':{}}
  return {id:el.attribs.id,dataset:{key:el.attribs['data-key']},querySelector:k=>parts[k]}
 })
 const document={
  body:{dataset:{file:$('body').attr('data-file')}},
  createElement:()=>({click(){output.file=this.download}}),
  querySelector:find,querySelectorAll:s=>s==='article'?cards:[],addEventListener(){}
 }
 runInNewContext($('script').text(),{
  document,window:{addEventListener(){}},location:{hash:''},Blob,
  URL:{createObjectURL:blob=>{output.blob=blob;return 'blob:demo'}},setTimeout(){}
 })
 return {
  cards,output,
  async save(){
   find('#export').onclick()
   return JSON.parse(await output.blob.text())
  },
  async open(data){
   const file=new Blob([JSON.stringify(data)])
   await find('#file').onchange({target:{files:[file]}})
   return find('#message').textContent
  }
 }
}

test('E2 и E5 · сохранение и загрузка замечаний проверяют весь набор до замены записей',async()=>{
 for(const [mode,base] of [[undefined,'KiM-12'],['pilot','KiM-16'],['prayerbook','KiM-Prayerbook-9']]){
  const view=reader(mode)
  const note='<script>пример</script>'
  view.cards[0].querySelector('textarea').value=note
  view.cards.at(-1).querySelector('select').value='Нужна правка'
  const data=await view.save()
  assert.equal(data.format,base+'/v1')
  assert.equal(view.output.file,base+'-answers.json')
  assert.equal(data.items.length,view.cards.length)
  assert.deepEqual(Object.keys(data.items[0]),['id','revision','result','note'])
  const copy=reader(mode)
  assert.match(await copy.open(data),/Открыты пометки/)
  assert.equal(copy.cards[0].querySelector('.response').textContent,note)
  assert.equal(copy.cards.at(-1).querySelector('select').value,'Нужна правка')
  assert.match(await copy.open({...data,format:mode==='pilot'?'KiM-12/v1':'KiM-16/v1'}),/Проверьте набор/)
  assert.match(await copy.open({...data,items:data.items.slice(1)}),/Проверьте набор/)
  for(const change of [{revision:'0'.repeat(64)},{id:'m17'},{note:'я'.repeat(4001)},{result:'Утверждено'}]){
   const bad=structuredClone(data)
   bad.items[0].note='Чужая пометка'
   Object.assign(bad.items.at(-1),change)
   assert.match(await copy.open(bad),/Проверьте набор/)
   assert.equal(copy.cards[0].querySelector('textarea').value,note)
  }
 }
})
