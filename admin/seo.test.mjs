import test from 'node:test'
import assert from 'node:assert/strict'
import {once} from 'node:events'
import {readFileSync,readdirSync} from 'node:fs'
import express from 'express'
import {load} from 'cheerio'
import {indexing,sitePolicy,seoControls,statusPage} from './seo.mjs'
import {portal} from './portal.mjs'
import {renderPage,docs} from './site.mjs'
import {readings,step} from './readings.mjs'

const origin='https://parish.invalid'
const row={id:'01',title:'Помощь близким',body:'Текст',author:'Автор',reviewer:'Рецензент',checked:1,due:1000,answer:'Ответ',path:'/molitvy/o-zdravii/'}
const event={section:'events',id:'notice',title:'Встреча в приходе',body:'Собрание',rev:2,date:'2027-01-03',venue:'Дом',address:'Площадь, 1',published:true,eventConfirmed:true}
async function fixture(t,{approved=false,maintenance=false}={}){
 const data={seo:approved?{approvedOrigin:origin}:{},rows:[],events:[]}
 const app=express(),policy=indexing({origin,maintenance,get:k=>data[k]})
 // Synthetic host only, all requests go to a random loopback port.
 app.use((req,res,next)=>{req.headers.host=req.get('test-host')||'parish.invalid';next()})
 sitePolicy(app,{policy,origin,maintenance})
 const admin=express.Router()
 app.use('/admin',admin)
 admin.use(express.urlencoded({extended:false}),(req,res,next)=>{req.user={primary:req.get('test-owner')==='yes',csrf:'local'};next()})
 seoControls({admin,policy,origin,staff:{record(){}},save:(k,v)=>{data[k]=v},check:assert.ok})
 const pageHTML=page=>renderPage(page,data.events,{},{},false,false)
 const decorate=portal({app,origin,editorial:{live:()=>data.rows,render:x=>'<p>'+x+'</p>'},pageHTML,indexable:res=>res.locals.canIndex})
 app.get('/fail',()=>{throw Error('SECRET')})
 app.get(/^\/(?:([a-z]+)\.html)?$/,(req,res)=>{
  const page=req.params[0]||'index'
  res.send(decorate(page,pageHTML(page),req,res))
 })
 app.use((req,res)=>statusPage(res,404))
 app.use((err,req,res,next)=>err.code==='ERR_ASSERTION'?res.sendStatus(400):statusPage(res,500))
 const server=app.listen(0,'127.0.0.1')
 await once(server,'listening')
 t.after(()=>server.close())
 const read=(path,options={})=>fetch('http://127.0.0.1:'+server.address().port+path,{redirect:'manual',...options})
 return {data,read}
}
test('SEO · закрыто по умолчанию, нет разрешения по старому флагу, только главный администратор',async t=>{
 const {read,data}=await fixture(t)
 for(const path of ['/','/about.html','/materials/','/calendar.html','/molitvy/','/admin/']){
  const res=await read(path)
  assert.equal(res.headers.get('x-robots-tag'),'noindex',path)
 }
 assert.match(await (await read('/robots.txt')).text(),/Disallow: \/\n$/)
 for(const path of ['','-calendar','-articles','-pages','-sections'])assert.equal((await read('/sitemap'+path+'.xml')).status,404)
 const set=(mode,confirm,owner='yes',csrf='local')=>read('/admin/visibility/indexing',{method:'POST',headers:{'test-owner':owner},body:new URLSearchParams({csrf,mode,confirm})})
 assert.equal((await set('open',origin,'no')).status,403)
 assert.equal((await set('open',origin,'yes','wrong')).status,403)
 assert.equal((await set('open','')).status,400)
 assert.deepEqual(data.seo,{})
 assert.equal((await set('open',origin)).status,303)
 assert.match(await (await read('/robots.txt')).text(),/Sitemap: https:\/\/parish.invalid\/sitemap.xml/)
 assert.equal((await read('/')).headers.get('x-robots-tag'),null)
 assert.equal((await read('/',{headers:{'test-host':'other.invalid'}})).headers.get('x-robots-tag'),'noindex')
 assert.equal((await set('closed','')).status,303)
 assert.equal((await read('/sitemap.xml')).status,404)
 assert.equal((await read('/')).headers.get('x-robots-tag'),'noindex')
})
test('SEO · проверка каждого URL из карт на локальном наборе, отзыв публикаций',async t=>{
 const {read,data}=await fixture(t,{approved:true})
 data.rows=[row,{...row,id:'05',path:'prayer.html'},{...row,id:'06',path:'prayer.html'},{...row,id:'day-2027-01-01',path:'calendar.html'}]
 async function locations(path){
  const res=await read(path)
  assert.equal(res.status,200,path)
  const xml=load(await res.text(),{xml:true})
  return xml('loc').map((_,n)=>xml(n).text()).get()
 }
 const seen=new Set(),titles=new Set(),parts=await locations('/sitemap.xml')
 assert.equal(parts.length,4)
 for(const part of parts){
  const urls=await locations(part.slice(origin.length))
  if(part.endsWith('-calendar.xml'))assert.equal(urls.length,readings.size)
  for(const url of urls){
   assert.ok(url.startsWith(origin+'/')&&!seen.has(url),url)
   seen.add(url)
   const res=await read(url.slice(origin.length))
   assert.equal(res.status,200,url)
   assert.equal(res.headers.get('x-robots-tag'),null,url)
   const $=load(await res.text())
   assert.equal($('meta[name=robots]').length,0,url)
   assert.ok($('title').text()&&!titles.has($('title').text()),url)
   titles.add($('title').text())
   assert.equal($('h1').length,1,url)
   assert.equal($('link[rel=canonical]').length,1,url)
   assert.equal($('link[rel=canonical]').attr('href'),url)
   const graph=JSON.parse($('script[type="application/ld+json"]').text())['@graph']
   assert.ok(graph.some(x=>x['@type']==='Organization'))
   assert.ok(graph.some(x=>x['@type']==='BreadcrumbList'))
  }
 }
 assert.ok(seen.has(origin+row.path))
 assert.ok(seen.has(origin+'/materials/topic/care/'))
 data.rows=[]
 assert.equal((await locations('/sitemap.xml')).length,3)
 assert.equal((await read(row.path)).status,404)
 assert.equal((await read('/materials/topic/care/')).status,404)
 assert.ok(!(await locations('/sitemap-sections.xml')).includes(origin+'/molitvy/'))
})
test('SEO · дубли, параметры, ошибки и защита превью',async t=>{
 const {read,data}=await fixture(t,{approved:true})
 data.rows=[row]
 for(const [path,to] of [['/index.html?q=1','/?q=1'],['/about.html/','/about.html'],['/materials','/materials/'],['/materials/?topic=care','/materials/topic/care/'],['/molitvy/o-zdravii','/molitvy/o-zdravii/']]){
  const res=await read(path)
  assert.equal(res.status,301)
  assert.equal(new URL(res.headers.get('location'),origin).href,origin+to)
 }
 assert.equal((await read('/about.html',{headers:{'test-host':'www.parish.invalid'}})).headers.get('location'),origin+'/about.html')
 for(const path of ['/materials/?q=test','/calendar.html?date=2027-02-29','/molitvy/read/01/','/help.html?goal=build','/confirm/sample']){
  assert.equal((await read(path)).headers.get('x-robots-tag'),'noindex',path)
 }
 for(const [path,code] of [['/unknown/',404],['/fail',500]]){
  const res=await read(path)
  assert.equal(res.status,code)
  const html=await res.text()
  assert.equal(load(html)('h1').length,1)
  assert.ok(!html.includes('SECRET'))
  assert.equal(res.headers.get('x-robots-tag'),'noindex')
 }
 for(const file of readdirSync(docs).filter(f=>f.endsWith('.html'))){
  assert.match(readFileSync(docs+'/'+file,'utf8'),/name="robots" content="noindex,nofollow"/)
 }
})
test('SEO · подтверждённое мероприятие совпадает с видимой карточкой',async t=>{
 const {read,data}=await fixture(t)
 for(const fields of [{published:false},{eventConfirmed:false},{address:''},{date:'2027-02-29'},{}]){
  data.events=[{...event,...fields}]
  const $=load(await (await read('/events.html')).text())
  const events=JSON.parse($('script[type="application/ld+json"]').text())['@graph'].filter(x=>x['@type']==='Event')
  assert.equal(events.length,Object.keys(fields).length?0:1)
  if(events.length){
   assert.equal(events[0].startDate,event.date)
   assert.ok($('#notice').text().includes(events[0].location.address))
  }
 }
})
test('SEO · обслуживание имеет приоритет, админка доступна',async t=>{
 const {read}=await fixture(t,{approved:true,maintenance:true})
 const res=await read('/')
 assert.equal(res.status,503)
 assert.equal(res.headers.get('retry-after'),'900')
 assert.equal(res.headers.get('x-robots-tag'),'noindex')
 assert.match(await (await read('/robots.txt')).text(),/Disallow: \/\n$/)
 assert.notEqual((await read('/admin/')).status,503)
 assert.equal((await read('/api/questions',{method:'POST'})).status,503)
})

test('Шапка, календарная полоса, меню и подвал Pages и сервера',()=>{
 const expected=['/materials/','/calendar.html#gospel','/molitvy/']
 const pages=readdirSync(docs).filter(f=>f.endsWith('.html'))
 for(const file of [...pages,'molitvy/index.html','materials/index.html']){
  const html=readFileSync(docs+'/'+file,'utf8')
  assert.match(html,/noindex,nofollow/)
  const base='https://preview.invalid/kim/'+file
  for(const server of file.includes('/')?[false]:[false,true]){
   const $=load(server?renderPage(file.slice(0,-5),[],{},{},false,false):html)
   assert.equal($('.kim-quick').length,0)
   const prefix=server?'/':file.includes('/')?'../':''
   assert.equal($('.site-header .lens').attr('href'),prefix+'materials/#search')
   assert.equal($('.nav__list a[href="'+prefix+'materials/"]').length,1)
   if(file==='index.html'){
    assert.equal($('.vis-strip>a').length,3)
    assert.equal($('.vis-strip>a').eq(0).attr('href'),'calendar.html')
    assert.equal($('.vis-strip>a').eq(1).attr('href'),prefix+'calendar.html#gospel')
    assert.equal($('.vis-strip>a').last().attr('href'),prefix+'molitvy/')
   }
   for(const selector of ['#mobile-menu .mobile-menu__list','.colophon__nav']){
    const paths=$(selector+' a').slice(0,3).map((_,el)=>{
     const url=new URL($(el).attr('href'),base)
     if(!server)assert.ok(url.pathname.startsWith('/kim/'))
     return (server?url.pathname:url.pathname.slice(4))+url.hash
    }).get()
    assert.deepEqual(paths,expected,file+' '+selector)
   }
  }
 }
 assert.ok(!readFileSync(docs+'/assets/js/reading-preview.js','utf8').includes('"note":'))
})

test('Календарь · за границей подготовленных дат есть путь к чтениям, сама дата закрыта',async t=>{
 const {read}=await fixture(t,{approved:true})
 const days=[...readings.keys()]
 for(const [edge,offset] of [[days[0],-10],[days.at(-1),10]]){
  const res=await read('/calendar.html?date='+step(edge,offset))
  assert.equal(res.headers.get('x-robots-tag'),'noindex')
  const $=load(await res.text())
  assert.equal($('#gospel a[href="/calendar.html?date='+edge+'#gospel"]').length,1)
  assert.equal($('link[rel=canonical]').attr('href'),origin+'/calendar.html')
 }
})
