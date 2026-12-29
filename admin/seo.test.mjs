import test from 'node:test'
import assert from 'node:assert/strict'
import {once} from 'node:events'
import {DatabaseSync} from 'node:sqlite'
import {readFileSync,readdirSync} from 'node:fs'
import express from 'express'
import {load} from 'cheerio'
import {indexing,sitePolicy,seoControls,statusPage} from './seo.mjs'
import {pilotPreview,portal} from './portal.mjs'
import {articles} from './articles.mjs'
import {releases} from './releases.mjs'
import {renderPage,renderDocument,docs} from './site.mjs'
import {readings,step} from './readings.mjs'

const origin='https://parish.invalid'
const row={id:'01',title:'Помощь близким',body:'Текст',author:'Автор',reviewer:'Рецензент',checked:1,due:1000,answer:'Ответ',path:'/molitvy/o-zdravii/'}
const event={section:'events',id:'notice',title:'Встреча в приходе',body:'Собрание',rev:2,date:'2027-01-03',venue:'Дом',address:'Площадь, 1',published:true,eventConfirmed:true}
async function fixture(t,{approved=false,maintenance=false,render=renderPage}={}){
 const data={seo:approved?{approvedOrigin:origin}:{},rows:[],events:[]}
 const app=express(),policy=indexing({origin,maintenance,get:k=>data[k]})
 // Synthetic host only, all requests go to a random loopback port.
 app.use((req,res,next)=>{req.headers.host=req.get('test-host')||'parish.invalid';next()})
 sitePolicy(app,{policy,origin,maintenance})
 const admin=express.Router()
 app.use('/admin',admin)
 admin.use(express.urlencoded({extended:false}),(req,res,next)=>{req.user={primary:req.get('test-owner')==='yes',csrf:'local'};next()})
 seoControls({admin,policy,origin,staff:{record(){}},save:(k,v)=>{data[k]=v},check:assert.ok})
 const pageHTML=page=>render(page,data.events,{},{},false,false)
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
   assert.equal($('meta[property="og:url"]').attr('content'),url)
   assert.equal($('meta[property="og:title"]').attr('content'),$('title').text(),url)
   const desc=$('meta[name=description]').attr('content')
   assert.ok(desc,url)
   assert.equal($('meta[property="og:description"]').attr('content'),desc,url)
   if(url===origin+'/materials/')assert.match(desc,/прихода святых равноапостольных Кирилла и Мефодия/)
   const graph=JSON.parse($('script[type="application/ld+json"]').text())['@graph']
   const org=graph.find(x=>x['@type']==='Organization')
   assert.equal(org['@id'],origin+'/#parish')
   for(const node of graph.filter(x=>['Article','WebSite'].includes(x['@type'])))assert.equal(node.publisher['@id'],org['@id'])
   const crumbs=graph.find(x=>x['@type']==='BreadcrumbList')?.itemListElement
   if(url===origin+'/'){
    assert.equal(crumbs,undefined)
    continue
   }
   const nav=$('main .crumbs,main .pb-path').first()
   const links=nav.children('a:not([aria-current="page"] ~ a)')
   const current=nav.children('[aria-current="page"]').text().trim()
   assert.ok(links.length&&current,url)
   assert.equal(crumbs.length,links.length+1,url)
   for(const [i,crumb] of crumbs.entries()){
    const link=links.eq(i)
    assert.deepEqual(crumb,{'@type':'ListItem',position:i+1,name:link.length?link.text().trim():current,item:link.length?new URL(link.attr('href'),origin).href:url},url)
   }
   if(url.includes('/calendar.html?date=')){
    assert.equal(crumbs.length,3)
    assert.equal(crumbs[1].item,origin+'/calendar.html')
    assert.equal(current,$('#gospel time').first().text())
   }
   if(url===origin+row.path)assert.deepEqual(crumbs.map(x=>x.name),['Главная','Материалы прихода',row.title])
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
test('SEO · первая публикация, отмена до срока, обновление и проверка совпадают с карточкой',async t=>{
 const {read,data}=await fixture(t)
 const db=new DatabaseSync(':memory:')
 t.after(()=>db.close())
 const editor=articles(db,assert.ok),rel=releases(db,assert.ok)
 const add=(rev,checked)=>db.prepare("INSERT INTO article_versions VALUES(?,?,'approved','Тест',?,?,'')").run(row.id,rev,checked,JSON.stringify({...row,seo:row.title,checked,sourceNote:'Издание',sourceBy:'Тест',rightsNote:'Разрешение',rightsBy:'Тест',linksOK:true,responsible:'Редактор',reviewDate:'2027-01-21'}))
 const now=Date.parse('2026-12-20T12:00Z'),published=Date.parse('2026-12-22T12:00Z'),modified=Date.parse('2026-12-25T12:00Z')
 const act=(op,time,fields={})=>rel.update({id:row.id,op,...fields},'Тест',time)
 add(1,now)
 act('schedule',now,{rev:'1',when:'2026-12-21T15:00'})
 act('cancel',now+1,{token:rel.status(row.id,now).scheduled.token})
 assert.deepEqual(rel.live(published),[])
 act('publish',published,{rev:'1'})
 data.rows=rel.live(published)
 assert.equal(data.rows[0].firstPublished,published)
 const first=load(await (await read(row.path)).text())
 assert.doesNotMatch(first('.km-by').text(),/Обновлено/)
 add(2,Date.parse('2026-12-23T21:30Z'))
 act('schedule',modified-1000,{rev:'2',when:'2026-12-25T15:00'})
 assert.equal(rel.live(modified-1)[0].due,published)
 data.rows=rel.live(modified)
 const $=load(await (await read(row.path)).text())
 const node=JSON.parse($('script[type="application/ld+json"]').text())['@graph'].find(n=>n['@type']==='Article')
 assert.equal(node.datePublished,new Date(published).toISOString())
 assert.equal(node.dateModified,new Date(modified).toISOString())
 assert.deepEqual($('.km-by time').map((_,el)=>$(el).attr('datetime')).get(),[node.datePublished,node.dateModified])
 assert.match($('.km-by').text(),/Опубликовано 22 декабря 2026.*Обновлено 25 декабря 2026/)
 assert.match(node.creditText,/Рецензент, 24 декабря 2026/)
 assert.ok($('.km-by').text().includes(node.creditText))
 assert.match($('.km-kicker').text(),/Свв\. равноапп\. Кирилл и Мефодий/)
 act('withdraw',modified+1,{token:data.rows[0].token})
 assert.deepEqual(rel.live(modified+1),[])
 act('publish',modified+2,{rev:'2'})
 assert.equal(rel.live(modified+2)[0].firstPublished,published)
 const preview=load(pilotPreview({...row,reviewer:'',checked:null,due:null},editor.render))
 assert.match(preview('.km-by').text(),/Редакционный просмотр/)
 assert.doesNotMatch(preview('.km-by').text(),/Проверка|Опубликовано|Обновлено|Invalid Date/)
 data.rows=[{...row,checked:null}]
 const undated=load(await (await read(row.path)).text())
 assert.doesNotMatch(undated('.km-by').text(),/Проверка|Invalid Date/)
 assert.doesNotMatch(undated('script[type="application/ld+json"]').text(),/creditText/)
})
test('SEO · дубли, параметры, ошибки и защита превью',async t=>{
 const {read,data}=await fixture(t,{approved:true})
 data.rows=[row]
 for(const [path,to] of [['/index.html?q=1','/?q=1'],['/about.html/','/about.html'],['/materials','/materials/'],['/materials/?topic=care','/materials/topic/care/'],['/materials/?topic=care&q=a?b','/materials/topic/care/?q=a%3Fb'],['/molitvy/o-zdravii','/molitvy/o-zdravii/']]){
  const res=await read(path)
  assert.equal(res.status,301)
  assert.equal(new URL(res.headers.get('location'),origin).href,origin+to)
 }
 assert.equal((await read('/about.html',{headers:{'test-host':'www.parish.invalid'}})).headers.get('location'),origin+'/about.html')
 for(const path of ['/materials/?q=test','/calendar.html?date=2027-02-29','/molitvy/read/01/','/help.html?goal=build','/confirm/sample']){
  assert.equal((await read(path)).headers.get('x-robots-tag'),'noindex',path)
 }
 const reader=load(await (await read('/molitvy/read/01/')).text())
 const trail=JSON.parse(reader('script[type="application/ld+json"]').text())['@graph'].find(n=>n['@type']==='BreadcrumbList').itemListElement
 assert.deepEqual(trail.map(x=>x.name),['Главная','Молитвослов','Чтение'])
 assert.equal(trail[1].item,origin+'/molitvy/')
 assert.equal(trail[2].item,reader('link[rel=canonical]').attr('href'))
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

test('Календарь · каждая подготовленная дата доступна с основной страницы даже без JavaScript',async t=>{
 const {read,data}=await fixture(t)
 data.rows=[{...row,id:'82',path:'/kalendar/evangelie/'}]
 const $=load(await (await read('/calendar.html')).text())
 assert.equal($('#short-answer-82').length,1)
 const dates=[...readings.keys()]
 assert.deepEqual($('.rg-archive a').map((_,el)=>$(el).attr('href')).get(),dates.map(day=>'?date='+day+'#gospel'))
 for(const day of [dates[0],dates.at(-1)]){
  const dated=load(await (await read('/calendar.html?date='+day)).text())
  assert.equal(dated('.rg-archive,#material-82').length,0)
  assert.equal(dated('#gospel a[rel=nofollow]').length,1)
 }
 const outside=await read('/calendar.html?date=2099-12-31')
 assert.equal(outside.headers.get('x-robots-tag'),'noindex')
 const other=load(await outside.text())
 assert.equal(other('.rg-archive,#material-82').length,0)
 assert.equal(other('link[rel=canonical]').attr('href'),origin+'/calendar.html')
 assert.equal(other('#gospel time').attr('datetime'),'2099-12-31')
 const contacts=load(await (await read('/contacts.html')).text())
 assert.equal(contacts('main a[href="/#questions"]').length,1)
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

test('E0 · сервер и статическая проверка собирают одинаковые страницы и изолируют результаты поиска',async t=>{
 const audit=await fixture(t),server=await fixture(t,{render:renderDocument})
 const paths=readdirSync(docs).filter(f=>/^[a-z]+\.html$/.test(f)&&f!=='index.html').map(f=>'/'+f)
 const query='/materials/?q='+encodeURIComponent('крещению')
 const normalize=html=>html.replace(/(<span id="msk">)\d\d:\d\d/,'$1')
 for(const path of ['/',...paths,query,'/materials/','/questions.html','/molitvy/','/calendar.html?date=2027-01-03']){
  const [a,b]=await Promise.all([audit.read(path),server.read(path)])
  assert.equal(a.status,200,path)
  assert.equal(b.status,200,path)
  assert.equal(b.headers.get('x-robots-tag'),'noindex',path)
  const [expected,real]=await Promise.all([a.text(),b.text()])
  assert.ok(normalize(expected)===normalize(real),path)
  const $=load(real)
  if(path===query)assert.ok($('main a[href="/questions.html#baptism"]').length)
  if(path==='/materials/')assert.equal($('main a[href="/questions.html#baptism"]').length,0)
  if(path==='/questions.html')assert.equal($('main details#baptism').length,1)
 }
})
