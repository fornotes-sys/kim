// Проверка перед выпуском. Только локальные GET, без открытия индексации и записи в базу прихода.
import assert from 'node:assert/strict'
import {once} from 'node:events'
import {readFileSync,readdirSync} from 'node:fs'
import {DatabaseSync} from 'node:sqlite'
import express from 'express'
import {load} from 'cheerio'
import {articles} from './articles.mjs'
import {docs,renderPage} from './site.mjs'
import {indexing,maps,sitePolicy} from './seo.mjs'
import {portal} from './portal.mjs'
import {publicPath} from './topics.mjs'
import {readings} from './readings.mjs'
import {suggestions} from './search.mjs'
import {proposals,privateProposals} from './article-proposals.mjs'
import {join} from 'node:path'
const briefs=proposals(join(import.meta.dirname,'../project')).notes

const packet=process.env.KIM_DRAFTS_FILE?privateProposals(readFileSync(process.env.KIM_DRAFTS_FILE)):null
if(packet)for(const [id,note] of packet.notes)briefs.set(id,note)

const origin='https://parish.invalid'
const app=express(),policy=indexing({origin,get:()=>({})})
app.use((req,res,next)=>{req.headers.host=new URL(origin).host;next()})
sitePolicy(app,{policy,origin})
const db=new DatabaseSync(':memory:')
const editor=articles(db,assert.ok)
const rows=editor.view({}).missing.filter(a=>Number(a.id)>0).map(a=>({
 ...a,author:'Тестовый автор',reviewer:'Тестовый редактор',checked:Date.UTC(2026,0,1),due:Date.UTC(2026,0,2)
}))
assert.equal(rows.length,100)
const files=readdirSync(docs).filter(f=>/^[a-z]+\.html$/.test(f))
const pages=new Map(files.map(f=>[f.slice(0,-5),renderPage(f.slice(0,-5),[],{},{},false,false)]))
const pageHTML=page=>pages.get(page)
let live=rows
const decorate=portal({app,origin,indexable:res=>res.locals.canIndex,
 editorial:{live:()=>live,render:editor.render,groups:editor.groups},pageHTML})
app.get(/^\/(?:([a-z]+)\.html)?$/,(req,res,next)=>{
 const page=req.params[0]||'index'
 if(!pages.has(page))return next()
 res.send(decorate(page,pageHTML(page),req,res))
})
const server=app.listen(0,'127.0.0.1')
await once(server,'listening')
const host='http://127.0.0.1:'+server.address().port
const problems=new Set(),summary={}
function check(ok,msg){if(!ok)problems.add(msg)}
async function get(path,code=200){
 const target=new URL(path,host)
 assert.equal(target.origin,host)
 const res=await fetch(target,{redirect:'manual',signal:AbortSignal.timeout(10000)})
 check(res.status===code,path+' HTTP '+res.status+' вместо '+code)
 check(res.headers.get('x-robots-tag')==='noindex',path+' без noindex')
 return res.text()
}
function locations(xml){
 const $=load(xml,{xml:true})
 return $('loc').map((_,el)=>{
  const u=new URL($(el).text())
  assert.equal(u.origin,origin)
  assert.equal(u.hash,'')
  return u.pathname+u.search
 }).get()
}
const allIds=$=>$('[id]').map((_,el)=>$(el).attr('id')).get()
function inspect($,path,preview=false){
 const ids=allIds($),links=[]
 const base=origin+(preview?'/kim':'')+path
 check(new Set(ids).size===ids.length,path+' повторяющийся id')
 $('a[href]').each((_,el)=>{
  const href=$(el).attr('href')
  const u=URL.parse(href,base)
  if(!u)return check(false,path+' некорректная ссылка '+href)
  if(u.origin!==origin)return
  if(preview&&!u.pathname.startsWith('/kim/'))return check(false,path+' выход за /kim/ '+href)
  const dest=preview?u.pathname.slice(4).replace(/\/index\.html$/,'/'):u.pathname+u.search
  if(!dest.startsWith('/assets/'))links.push([dest,decodeURIComponent(u.hash.slice(1))])
 })
 return {ids:new Set(ids),links}
}
function verify(graph,required){
 const visited=new Map([['/',0]])
 let links=0,anchors=0
 for(const [path,entry] of graph){
  for(const [to,id] of entry.links){
   links++
   if(id)anchors++
   const target=graph.get(to)
   check(target&&(!id||target.ids.has(id)),path+' → '+to+(id?'#'+id:''))
  }
 }
 for(const [path,depth] of visited){
  for(const [to] of graph.get(path)?.links||[])if(!visited.has(to))visited.set(to,depth+1)
 }
 for(const path of required)check(visited.has(path),'Нет пути с главной '+path)
 return {pages:graph.size,links,anchors,maxDepth:Math.max(...visited.values())}
}
async function crawl(){
 // Карты строятся в памяти по тем же данным, которые получает HTML. По HTTP они должны быть закрыты.
 const xml=maps(origin,live,files)
 const paths=locations(xml.get('/sitemap.xml')).flatMap(key=>locations(xml.get(key)))
 for(const path of xml.keys())await get(path,404)
 check(new Set(paths).size===paths.length,'Дубли в картах')
 const graph=new Map(),titles=new Set(),heads=new Set(),descriptions=new Set(),seen=new Set(),sources=new Set()
 let citations=0,cited=0
 const calendar=paths.filter(path=>path.startsWith('/calendar.html?date='))
 assert.deepEqual(calendar,[...readings.keys()].map(day=>'/calendar.html?date='+day))
 for(const path of paths){
  const html=await get(path),$=load(html)
  graph.set(path,inspect($,path))
  const url=origin+path
  const head=$('h1').text().trim(),title=$('title').text().trim(),desc=$('meta[name=description]').attr('content')
  for(const [selector,value,bank] of [['h1',head,heads],['title',title,titles],['meta[name=description]',desc,descriptions]]){
   check($(selector).length===1&&value&&!bank.has(value),path+' '+selector)
   bank.add(value)
  }
  for(const [sel,key,v] of [['link[rel=canonical]','href',url],['meta[property="og:url"]','content',url],
   ['meta[property="og:title"]','content',title],['meta[property="og:description"]','content',desc]]){
   check($(sel).length===1&&$(sel).attr(key)===v,path+' '+sel)
  }
  const ld=JSON.parse($('script[type="application/ld+json"]').text())['@graph']
  const trail=ld.find(n=>n['@type']==='BreadcrumbList')?.itemListElement
  const nav=$('main .crumbs,main .pb-path').first()
  const labels=nav.children().filter('a,[aria-current="page"]').map((_,el)=>$(el).text().trim()).get()
  const last=nav.children('[aria-current="page"]').text().trim()
  check(path==='/'?!trail:trail?.length>1&&trail.at(-1).name===last&&trail.at(-1).item===url&&
   trail.every((item,i)=>item.name===labels[i]&&item.position===i+1),path+' путь по сайту')
  const article=ld.filter(n=>n['@type']==='Article')
  const expected=live.filter(a=>publicPath(a).split('#')[0]===path)
  check(article.length===expected.length&&$('.km-story[id^=material-]').length===expected.length,path+' число статей')
  for(const a of expected){
   const item=article.find(n=>n.url===origin+publicPath(a))
   const root=$('#material-'+a.id)
   const ans=root.find('#short-answer-'+a.id)
   const refs=new Set(root.find('[data-narration] a[href^="https://"]').map((_,el)=>$(el).attr('href')).get().filter(h=>!h.startsWith('https://yandex.ru/maps/')))
   check(item&&item.mainEntityOfPage===url&&item.headline===root.children('h1,h2').text()&&
    item.description===a.answer&&ans.children('p').text()===a.answer&&ans.find('a').first().attr('href')===path+'#short-answer-'+a.id,path+' ответ '+a.id)
   check(JSON.stringify([...refs])===JSON.stringify(item?.citation||[]),path+' источники '+a.id)
   const notes=briefs.has(a.id)?[briefs.get(a.id).basis,briefs.get(a.id).question]:[suggestions.get(a.id).note]
   check(notes.every(note=>!note||!html.includes(note)),path+' внутренняя заметка '+a.id)
   if(refs.size)cited++
   for(const ref of refs)sources.add(ref)
   citations+=refs.size
   seen.add(a.id)
  }
 }
 check(seen.size===live.length,'Пропущенные материалы')
 // Закрытые служебные варианты и читалки проверяем один раз. Не уходим по календарю до 2099 года.
 const extra=new Set([...graph.values()].flatMap(e=>e.links.map(([to])=>to)).filter(to=>!graph.has(to)))
 for(const path of extra){
  const $=load(await get(path))
  const canonical=$('link[rel=canonical]').attr('href')
  const reader=live.find(a=>path==='/molitvy/read/'+a.id+'/')
  const expected=reader?publicPath(reader).split('#')[0]:path.split('?')[0]
  check(canonical===origin+expected,path+' основной адрес '+canonical)
  check(!!reader||path.includes('?')||path==='/molitvy/'&&!live.some(a=>a.path.startsWith('/molitvy/')),path+' вне карты')
  const entry=inspect($,path)
  entry.links=entry.links.filter(([to])=>!to.startsWith('/calendar.html?date=')||graph.has(to)||extra.has(to))
  graph.set(path,entry)
 }
 const audit=verify(graph,paths)
 check(audit.maxDepth<=3,'Глубина переходов с главной '+audit.maxDepth)
 return {canonical:paths.length,materials:seen.size,cited,citations,sources:sources.size,...audit}
}
function staticPreview(){
 const graph=new Map()
 for(const file of [...files,'materials/index.html','molitvy/index.html','admin/index.html']){
  const $=load(readFileSync(docs+'/'+file,'utf8'))
  check($('meta[name=robots]').attr('content')==='noindex,nofollow',file+' метка превью')
  const path='/'+file.replace(/index\.html$/,'')
  if(path!=='/admin/')graph.set(path,inspect($,path,true))
 }
 return verify(graph,graph.keys())
}
try{
 assert.equal(policy.open(),false)
 assert.equal(await get('/robots.txt'),'User-agent: *\nDisallow: /\n')
 summary.full=await crawl()
 const extra=[...editor.view({}).additional,...(packet?.items||[])]
 assert.equal(extra.length,packet?60:24)
 live=[...rows,...extra.map(a=>({...a,author:'Тестовый автор',reviewer:'Тестовый редактор',checked:Date.UTC(2026,0,1),due:Date.UTC(2026,0,2)}))]
 for(const key of ['id','title','seo','query'])assert.equal(new Set(live.map(a=>a[key])).size,live.length,'Повтор поля '+key)
 for(const a of extra){
  assert.ok(a.body.trim()&&!a.body.startsWith(a.answer)&&a.next!==a.id&&extra.some(x=>x.id===a.next))
  assert.ok(!a.author&&!a.reviewer&&!a.permit)
 }
 summary.extended=await crawl()
 let searches=0
 for(const a of live){
  const $=load(await get('/materials/?q='+encodeURIComponent(a.query)))
  check($('.km-entry [data-save]').first().attr('data-save')===a.id&&
   $('link[rel=canonical]').attr('href')===origin+'/materials/',a.id+' точный запрос')
  searches++
 }
 summary.searches=searches
 summary.days=readings.size
 live=rows.filter(a=>Number(a.id)%2===0)
 summary.partial=await crawl()
 live=[]
 summary.empty=await crawl()
 summary.static=staticPreview()
 console.log(JSON.stringify({summary,issues:problems.size,examples:[...problems].slice(0,30)},null,2))
 if(problems.size)process.exitCode=1
}finally{
 server.close()
 db.close()
}
