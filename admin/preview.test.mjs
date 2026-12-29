import test from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {once} from 'node:events'
import {cpSync,mkdtempSync,readdirSync,readFileSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {DatabaseSync} from 'node:sqlite'
import {load} from 'cheerio'
import express from 'express'
import {searchDirectory} from './navigation.mjs'
import {portal} from './portal.mjs'
import {publicCache} from './public-cache.mjs'
import {questionDesk} from './questions.mjs'
import {maps,sitePolicy} from './seo.mjs'
import {docs,renderPage} from './site.mjs'

test('Pages · сборка отдельно от сайта, закрытые страницы и ссылки внутри /kim/',t=>{
 const root=mkdtempSync(join(tmpdir(),'kim-preview-'))
 t.after(()=>rmSync(root,{recursive:true,force:true}))
 cpSync(docs,root,{recursive:true})
 for(const path of ['materials','molitvy'])rmSync(join(root,path),{recursive:true,force:true})
 execFileSync(process.execPath,['preview-links.mjs',root],{cwd:import.meta.dirname})
 const read=path=>readFileSync(join(root,path),'utf8')
 const pages=new Map()
 for(const path of readdirSync(root,{recursive:true}).filter(p=>p.endsWith('.html'))){
  const $=load(read(path))
  assert.equal($('meta[name=robots]').length,1,path)
  assert.equal($('meta[name=robots]').attr('content'),'noindex,nofollow',path)
  pages.set(path,$)
 }
 const base='https://preview.invalid/kim/'
 for(const path of ['materials/index.html','molitvy/index.html']){
  const $=pages.get(path)
  assert.equal($('h1').length,1)
  assert.equal($('meta[property="og:image"]').attr('content'),'../assets/img/hero.webp')
  assert.equal($('meta[name=description]').length,1)
  assert.equal($('meta[property="og:description"]').attr('content'),$('meta[name=description]').attr('content'))
  for(const a of $('main a[href]')){
   const url=new URL($(a).attr('href'),base+path)
   assert.ok(url.href.startsWith(base),url.href)
   const file=url.pathname.slice('/kim/'.length)+(url.pathname.endsWith('/')?'index.html':'')
   assert.ok(pages.has(file),url.href)
   if(url.hash)assert.equal(pages.get(file)(url.hash).length,1,url.href)
  }
 }
 const $=pages.get('materials/index.html')
 assert.equal($('.km-find').attr('action'),'./')
 assert.equal($('[data-count],#saved,[data-save],form[method=post]').length,0)
 assert.deepEqual($('nav[aria-label="Разделы портала"] a').map((_,a)=>$(a).attr('href')).get(),searchDirectory.map(a=>'..'+a.href))
 assert.equal($('script[src="filter.js"]').length,1)
 assert.ok(read('materials/filter.js').includes(JSON.stringify(searchDirectory.map(a=>a.answer))))
 assert.equal(pages.get('molitvy/index.html')('main a[href="../#questions"]').length,1)
 assert.ok(!read('assets/js/reading-preview.js').includes('"note":'))
})

test('Тема без статей · отзыв последнего ответа убирает страницу, записи в каталоге, кеше и карте',async t=>{
 const db=new DatabaseSync(':memory:')
 t.after(()=>db.close())
 db.exec('CREATE TABLE questions(id INTEGER PRIMARY KEY, created INTEGER, payload TEXT); CREATE TABLE article_releases(due INTEGER, withdrawn INTEGER)')
 const origin='https://parish.invalid',app=express(),admin=express.Router()
 sitePolicy(app,{origin,policy:{open:()=>false}})
 app.use(publicCache(db))
 app.use('/admin',express.urlencoded({extended:false}),(req,res,next)=>{req.user={csrf:'test',email:'tester'};next()},admin)
 const {published}=questionDesk({admin,db,check:assert.ok,encrypt:x=>x,decrypt:x=>x,connections:{incoming:{},onChange(){}},
  alerts:{attach(){}},staff:{view:()=>({can:()=>true})}})
 const add=db.prepare('INSERT INTO questions(created,payload,live) VALUES(1,?,1)')
 function seed(title,visibility='public',stage='published',reviewer='tester'){
  add.run(JSON.stringify({visibility,draft:{category:'dependence',title,answer:'Текст ответа',stage,reviewer}}))
 }
 seed('Первый ответ')
 seed('Второй ответ')
 seed('Скрытый личный','private')
 seed('Скрытый черновик','public','draft')
 seed('Скрытый непроверенный','public','published','')
 const pageHTML=page=>renderPage(page,[],{},{},false,false,published())
 const decorate=portal({app,origin,editorial:{live:()=>[]},answers:published,pageHTML,indexable:res=>res.locals.canIndex})
 app.get('/questions.html',(req,res)=>res.set('Cache-Control','no-cache').send(decorate('questions',pageHTML('questions'),req,res)))
 const server=app.listen(0,'127.0.0.1')
 await once(server,'listening')
 t.after(()=>server.close())
 const request=(path,options={})=>fetch('http://127.0.0.1:'+server.address().port+path,{redirect:'manual',...options})
 const topic='/materials/topic/dependence/'
 async function check(ids){
  assert.deepEqual(published().map(x=>x.id),ids)
  const xml=maps(origin,[],[],published()).get('/sitemap-sections.xml')
  const locations=load(xml,{xml:true})
  assert.equal(locations('loc').filter((_,el)=>locations(el).text()===origin+topic).length,Number(ids.length>0))
  assert.doesNotMatch(xml,/ответ|answer-|Скрытый/)
  for(const path of ['/materials/','/questions.html',topic]){
   const res=await request(path)
   assert.equal(res.headers.get('x-robots-tag'),'noindex',path)
   assert.equal(res.status,path===topic&&!ids.length?404:200,path)
   const $=load(await res.text())
   assert.ok(!$('body').text().includes('Скрытый'))
   if(path==='/materials/')assert.equal($('main a[href="'+topic+'"]').length,Number(ids.length>0))
   for(const id of [1,2]){
    const sel=path==='/questions.html'?'#answer-'+id:'a[href="/questions.html#answer-'+id+'"]'
    assert.equal($(sel).length,Number(ids.includes(id)),path+' '+sel)
   }
  }
  assert.equal((await request('/sitemap-sections.xml')).status,404)
 }
 await check([2,1])
 for(const id of [2,1]){
  const body=new URLSearchParams({op:'withdraw',csrf:'test',rev:'0'})
  assert.equal((await request('/admin/questions/'+id,{method:'POST',body})).status,303)
  await check(id===2?[1]:[])
 }
})
