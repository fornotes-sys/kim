// Проверка перед запуском. Карты строим в памяти, не открывая индексацию.
// Сервер виден только на loopback. Не обращаемся к внешним адресам из разметки.
import {once} from 'node:events'
import {readdirSync,readFileSync} from 'node:fs'
import {DatabaseSync} from 'node:sqlite'
import assert from 'node:assert/strict'
import express from 'express'
import {load} from 'cheerio'
import {articles} from './articles.mjs'
import {controls} from './ai-monitor.mjs'
import {portal,search} from './portal.mjs'
import {searchDirectory} from './navigation.mjs'
import {maps,sitePolicy,statusPage} from './seo.mjs'
import {docs,renderPage,seed} from './site.mjs'
import {publicPath} from './topics.mjs'
import {readings} from './readings.mjs'

const db=new DatabaseSync(':memory:')
const editor=articles(db,assert.ok)
const rows=editor.view({}).missing.filter(a=>Number(a.id)>0).map(a=>({
 ...a,author:'Автор теста',reviewer:'Рецензент теста',checked:1,due:2
}))
assert.equal(rows.length,100)
assert.equal(editor.live().length,0)
assert.equal(controls.length,30)
db.close()

const origin='https://parish.invalid'
const files=readdirSync(docs)
function mapped(list,sizes={}){
 const paths=new Set()
 for(const [part,xml] of maps(origin,list,files)){
  if(part==='/sitemap.xml')continue
  const $=load(xml,{xml:true})
  sizes[part]=$('loc').length
  for(const loc of $('loc')){
   const url=new URL($(loc).text())
   const path=url.pathname+url.search
   assert.ok(url.origin===origin&&!url.hash&&!paths.has(path),url.href)
   paths.add(path)
  }
 }
 return paths
}
const sizes={},paths=mapped(rows,sizes)
assert.equal(sizes['/sitemap-calendar.xml'],readings.size)
for(const row of rows)assert.ok(paths.has(publicPath(row).split('#')[0]),row.id)
const targets=readFileSync(new URL('../project/search-map.tsv',import.meta.url),'utf8')
 .trimEnd().split(/\r?\n/).slice(1).map(l=>l.split('\t')).filter(r=>r[8]).map(r=>({
  code:r[8],query:r[1],path:r[6]==='index.html'?'/':new URL(r[6],origin).pathname
 }))
const coverage={}
for(const n of [0,12,16,24,50,100]){
 const subset=rows.filter(a=>n===16 ? +a.id<=12||[23,25,66,75].includes(+a.id) : +a.id<=n)
 const published=mapped(subset)
 const missing=targets.filter(t=>!published.has(t.path)).map(t=>t.code)
 const found=targets.filter(({path,query})=>{
  const links=[...search(searchDirectory,query).map(a=>a.href),...search(subset,query).map(publicPath)]
  return links.some(href=>href.split('#')[0]===path)
 })
 coverage[n]={available:targets.length-missing.length,found:found.length,missing}
}
assert.deepEqual(coverage[100].missing,[])
assert.equal(coverage[100].found,controls.length)
assert.equal(coverage[16].found,controls.length)

const app=express()
sitePolicy(app,{origin,policy:{open:()=>false}})
const items=seed()
const pageHTML=page=>renderPage(page,items,{},{},false,false)
const decorate=portal({app,origin,editorial:{live:()=>rows,render:editor.render},pageHTML,indexable:false})
app.use('/assets',express.static(docs+'/assets'))
app.get(/^\/(?:([a-z]+)\.html)?$/,(req,res)=>{
 const page=req.params[0]||'index'
 if(!files.includes(page+'.html'))return statusPage(res,404)
 res.send(decorate(page,pageHTML(page),req,res))
})
app.use((req,res)=>statusPage(res,404))
const server=app.listen(0,'127.0.0.1')
await once(server,'listening')
const host='http://127.0.0.1:'+server.address().port
const pages=new Map(),errors=new Set(),answers=new Set()
const fields={title:new Map(),h1:new Map(),description:new Map()}
const check=(ok,message)=>{if(!ok)errors.add(message)}
let links=0
async function visit(path){
 const res=await fetch(host+path,{redirect:'manual',signal:AbortSignal.timeout(10000)})
 check(res.status===200,path+' HTTP '+res.status)
 check(res.headers.get('x-robots-tag')==='noindex',path+' noindex')
 if(path.startsWith('/assets/')){
  await res.body?.cancel()
  pages.set(path,{ids:new Set(),refs:[]})
  return
 }
 const $=load(await res.text())
 const ids=$('[id]').map((_,el)=>el.attribs.id).get()
 const refs=[]
 pages.set(path,{ids:new Set(ids),refs})
 if(res.status!==200)return
 check(ids.length===new Set(ids).size,path+' duplicate id '+ids.filter((x,i)=>ids.indexOf(x)!==i))
 if(paths.has(path)){
  const url=origin+path
  const canonical=$('link[rel=canonical]')
  check(canonical.length===1&&canonical.attr('href')===url,path+' canonical')
  check($('meta[property="og:url"]').attr('content')===url,path+' og:url')
  for(const [key,seen] of Object.entries(fields)){
   const nodes=$(key==='description'?'meta[name=description]':key)
   const text=(key==='description'?nodes.attr('content')||'':nodes.text()).replace(/\s+/g,' ').trim()
   check(nodes.length===1&&text.length>0,path+' '+key)
   check(!seen.has(text),path+' duplicate '+key+' '+seen.get(text))
   if(!seen.has(text))seen.set(text,path)
  }
  const graph=JSON.parse($('script[type="application/ld+json"]').text())['@graph']
  for(const type of ['Organization','WebSite'])check(graph.filter(n=>n['@type']===type).length===1,path+' '+type)
  const crumbs=graph.find(n=>n['@type']==='BreadcrumbList')?.itemListElement
  check(path==='/'?!crumbs:crumbs?.length>1&&crumbs.at(-1)?.item===url,path+' breadcrumb')
  for(const node of graph.filter(n=>n['@type']==='Article')){
   const row=rows.find(a=>origin+publicPath(a)===node.url)
   if(!row){errors.add(path+' unknown article');continue}
   const el=$('#material-'+row.id)
   const by=el.find('.km-by').text()
   check(!answers.has(row.id)&&node.mainEntityOfPage===url,path+' Article '+row.id)
   answers.add(row.id)
   check(el.children('h1,h2').first().text()===node.headline,path+' headline '+row.id)
   check(el.find('#short-answer-'+row.id+' p').text()===node.description,path+' answer '+row.id)
   check(by.includes(node.author.name)&&by.includes(node.creditText),path+' credits '+row.id)
   for(const link of node.citation||[])check(el.find('[data-narration] a').toArray().some(a=>a.attribs.href===link),path+' citation '+row.id)
  }
 }
 // Follow just one hop outside the maps. Unprepared calendar days also
 // link to their neighbours, all the way to 1901 and 2099.
 if(!paths.has(path)&&!path.startsWith('/molitvy/read/'))return
 for(const el of $('a[href]')){
  const target=new URL(el.attribs.href,origin+path)
  if(target.origin!==origin)continue
  const to=target.pathname+target.search
  refs.push({to,anchor:decodeURIComponent(target.hash.slice(1))})
  links++
 }
}
try{
 for(const path of paths)await visit(path)
 const other=new Set([...pages.values()].flatMap(page=>page.refs.map(r=>r.to)).filter(to=>!paths.has(to)))
 for(const path of other)await visit(path)
 for(const [from,{refs}] of pages){
  for(const {to,anchor} of refs){
   check(pages.has(to),from+' → '+to)
   if(anchor)check(pages.get(to)?.ids.has(anchor),from+' → '+to+'#'+anchor)
  }
 }
 const reachable=new Set(['/'])
 for(const path of reachable)for(const {to} of pages.get(path)?.refs||[])reachable.add(to)
 for(const path of paths)check(reachable.has(path),'Нет пути с главной '+path)
 check(answers.size===rows.length,'Ответов '+answers.size)
 console.log(JSON.stringify({sizes,canonical:paths.size,other:other.size,links,answers:answers.size,controls:controls.length,coverage,errors:errors.size},null,2))
 if(errors.size){
  for(const error of errors)console.error(error)
  process.exitCode=1
 }
}finally{
 server.close()
}
