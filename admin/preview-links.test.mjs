import {runInNewContext} from 'node:vm'
import test from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {copyFileSync,mkdirSync,mkdtempSync,readFileSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {load} from 'cheerio'
import {searchDirectory} from './navigation.mjs'

const source=import.meta.dirname
const docs=join(source,'../docs')
const read=path=>readFileSync(path,'utf8')

test('Pages · повторная сборка каталогов совпадает с превью и сохраняет адреса всех разделов',t=>{
 const tmp=mkdtempSync(join(tmpdir(),'kim-pages-'))
 t.after(()=>rmSync(tmp,{recursive:true,force:true}))
 const cwd=join(tmp,'admin'),preview=join(tmp,'docs')
 mkdirSync(cwd)
 for(const dir of ['css','js'])mkdirSync(join(preview,'assets',dir),{recursive:true})
 copyFileSync(join(docs,'questions.html'),join(preview,'questions.html'))
 for(const name of ['catalog.ejs','prayerbook.ejs','portal.css','prayerbook.css','preview-filter.js','readings.css','preview-reading.js']){
  copyFileSync(join(source,name),join(cwd,name))
 }
 execFileSync(process.execPath,[join(source,'preview-links.mjs')],{cwd})
 for(const path of ['materials/index.html','materials/filter.js','molitvy/index.html','assets/css/reading-preview.css','assets/js/reading-preview.js']){
  assert.equal(read(join(preview,path)),read(join(docs,path)),'Обновите превью через node preview-links.mjs • '+path)
 }
 for(const section of ['materials','molitvy']){
  const $=load(read(join(preview,section,'index.html')))
  assert.equal($('meta[name=robots]').attr('content'),'noindex,nofollow')
  assert.ok($('meta[name=description]').attr('content'))
  assert.equal($('meta[property="og:image"]').attr('content'),'../assets/img/hero.webp')
  assert.ok($('main a[href="../#questions"]').length)
  assert.equal($('main form[method="post"],[data-count],[data-saved-link]').length,0)
  for(const a of $('main a[href]')){
   const url=new URL($(a).attr('href'),'https://preview.invalid/kim/'+section+'/')
   assert.ok(url.href.startsWith('https://preview.invalid/kim/'),url.href)
   const file=url.pathname.slice('/kim/'.length)+(url.pathname.endsWith('/')?'index.html':'')
   const dest=read(join(docs,file))
   if(url.hash)assert.ok(load(dest)(url.hash).length,url.href)
  }
  if(section==='materials'){
   const links=$('nav[aria-label="Разделы портала"] a').map((_,a)=>$(a).attr('href')).get()
   assert.deepEqual(links,searchDirectory.map(item=>'..'+item.href))
   assert.ok(links.includes('../questions.html'))
  }
 }
})

test('Pages · форма фильтрует доступные разделы по названию и подсказке',()=>{
 const $=load(read(join(docs,'materials/index.html')))
 const links=$('nav[aria-label="Разделы портала"] a').toArray().map(a=>({
  textContent:$(a).text(),href:$(a).attr('href'),style:{}
 }))
 const field={addEventListener(){}}
 const form={elements:{q:field},addEventListener(){}}
 const document={querySelector:s=>s==='.km-find'?form:{},querySelectorAll:()=>links}
 function find(q){
  runInNewContext(read(join(docs,'materials/filter.js')),{document,location:{search:'?q='+encodeURIComponent(q)},URLSearchParams})
  return links.filter(a=>a.style.display!=='none').map(a=>a.href)
 }
 assert.deepEqual(find('подать записку онлайн'),['../prayer.html'])
 assert.deepEqual(find('Телефон, Шушары'),['../contacts.html'])
 assert.ok(find('крещение').includes('../questions.html'))
 assert.ok(find('задать вопрос').includes('../#questions'))
 assert.deepEqual(find('фразакоторойнет'),[])
})
