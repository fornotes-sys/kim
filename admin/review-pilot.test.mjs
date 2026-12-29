import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,mkdtempSync,rmSync,statSync,symlinkSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {load} from 'cheerio'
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
