// Exercise publication history, topic membership and search in memory.
// Nothing is published or persisted. Print only counts and diagnostic codes.
import {DatabaseSync} from 'node:sqlite'
import {once} from 'node:events'
import {readFileSync,readdirSync} from 'node:fs'
import express from 'express'
import {load} from 'cheerio'
import {articles} from './articles.mjs'
import {privateItems} from './check-packets.mjs'
import {portal} from './portal.mjs'
import {docs,renderPage} from './site.mjs'
import {indexing,maps,sitePolicy,statusPage} from './seo.mjs'
import {publicPath,topics,topicsFor} from './topics.mjs'

const origin='https://parish.invalid'
const first=Date.UTC(2026,1,1),update=first+86400000,now=update+86400000
const hidden='KIM_AUDIT_HIDDEN',iso=stamp=>new Date(stamp).toISOString()
const db=new DatabaseSync(':memory:')
let phase='setup',where='',server
const check=(ok,code)=>{if(!ok)throw Error('check:'+code)}

async function audit(){
 const editor=articles(db,ok=>check(ok,'editor'))
 const {missing,additional}=editor.view({})
 const extra=[...additional,...privateItems]
 const all=[...missing.filter(a=>+a.id>0),...extra]
 check(all.length===124+privateItems.length&&extra.length===all.length-100,'inventory')
 const controls=readFileSync(new URL('../project/search-map.tsv',import.meta.url),'utf8')
  .trimEnd().split(/\r?\n/).slice(1).map(l=>l.split('\t')).filter(r=>r[8])
 check(controls.length===30,'controls')
 // Each public story has two successive releases and an unpublished edit.
 // The mixed set also has draft-only, future and withdrawn stories above #100.
 const revision=db.prepare("INSERT INTO article_versions VALUES(?,?,?,'test',?,?,'')")
 const release=db.prepare("INSERT INTO article_releases VALUES(?,?,?,?,'test',?)")
 function stage(a,visible){
  const {id}=a
  const story={...a,author:'Тестовый автор',reviewer:'Тестовый проверяющий',checked:update,
   sourceNote:hidden,rightsNote:hidden,responsible:hidden}
  const other=JSON.stringify({...story,title:hidden,answer:hidden,body:hidden})
  if(visible){
   revision.run(id,1,'approved',first,other)
   release.run(id+'-1',id,1,first,null)
   revision.run(id,2,'approved',update,JSON.stringify(story))
   release.run(id+'-2',id,2,update,null)
   revision.run(id,3,'draft',now,other)
  }else if(+id%4===1)revision.run(id,1,'draft',first,other)
  else{
   revision.run(id,1,'approved',first,other)
   if(+id%4===2)release.run(id+'-1',id,1,now+86400000,null)
   else release.run(id+'-1',id,1,first,update)
  }
 }

 const files=readdirSync(docs),app=express(),policy=indexing({origin,get:()=>({})})
 app.use((req,res,next)=>{req.headers.host=new URL(origin).host;next()})
 sitePolicy(app,{origin,policy})
 const source=renderPage('questions',[],{},{},false,false)
 let live=[]
 portal({app,origin,indexable:res=>res.locals.canIndex,pageHTML:()=>source,
  editorial:{live:()=>live,render:editor.render,groups:editor.groups}})
 app.use((err,req,res,next)=>statusPage(res,500))
 server=app.listen(0,'127.0.0.1')
 await once(server,'listening')
 const host='http://127.0.0.1:'+server.address().port
 async function read(path,status=200){
  const url=new URL(path,host)
  check(url.origin===host,'origin')
  const res=await fetch(url,{redirect:'manual',signal:AbortSignal.timeout(10000)})
  check(res.status===status&&res.headers.get('x-robots-tag')==='noindex','HTTP-'+res.status)
  const html=await res.text()
  check(!html.includes(hidden),'private-data')
  return html
 }

 async function run(mixed){
  phase=mixed?'mixed':'full'
  const visible=a=>!mixed||+a.id<=100||+a.id%4===0
  db.exec('DELETE FROM article_releases; DELETE FROM article_versions')
  for(const a of all)stage(a,visible(a))
  live=editor.live(now)
  const addresses=new Map(live.map(a=>[a.id,publicPath(a)]))
  const allowed=new Set(addresses.values())
  check(allowed.size===live.length&&live.length===all.filter(visible).length,'live-count')
  check(all.every(a=>addresses.has(a.id)===visible(a)),'live-set')
  check(live.every(a=>a.rev===2&&a.firstPublished===first&&a.due===update&&!JSON.stringify(a).includes(hidden)),'revision')
  check(!policy.open()&&(await read('/robots.txt'))==='User-agent: *\nDisallow: /\n','robots')
  const xml=maps(origin,live,files)
  for(const path of xml.keys())await read(path,404)
  const map=load(xml.get('/sitemap-articles.xml'),{xml:true})
  const dates=new Map(map('url').toArray().map(el=>[map(el).find('loc').text(),map(el).find('lastmod').text()]))
  const closed=new Set(extra.filter(a=>!visible(a)).map(publicPath))
  let related=0,topicLinks=0
  async function page(path){
   const $=load(await read(path))
   check($('link[rel=canonical]').attr('href')===origin+path.split('?')[0],'canonical')
   $('a[href]').each((_,el)=>{
    const dest=new URL($(el).attr('href'),origin+path)
    if(dest.origin===origin)check(!closed.has(dest.pathname),'closed-link')
   })
   $('.km-entry').each((_,el)=>{
    const id=$(el).find('[data-save]').attr('data-save')
    check(addresses.has(id)&&addresses.get(id)===$(el).find('a').attr('href'),'result-link')
   })
   return $
  }
  where='catalog'
  const index=await page('/materials/')
  check(index('.km-entry').length===live.length,'catalog')
  for(const [i,row] of controls.entries()){
   where='control-'+(i+1)
   const $=await page('/materials/?q='+encodeURIComponent(row[1]))
   const expected=row[6]==='index.html'?'/':new URL(row[6],origin).pathname
   const links=$('main .km-entry a,main [data-other-results] a').toArray().map(a=>new URL(a.attribs.href,origin).pathname)
   check(links.includes(expected),'search')
  }
  for(const group of topics){
   const entries=live.filter(a=>group.ids.includes(+a.id))
   if(!entries.length)continue
   where='topic'
   const $=await page('/materials/topic/'+group.key+'/')
   const ids=new Set($('.km-entry [data-save]').toArray().map(el=>$(el).attr('data-save')))
   check(ids.size===entries.length&&entries.every(a=>ids.has(a.id)),'topic-results')
  }
  for(const a of extra){
   where='article-'+a.id
   const path=publicPath(a)
   if(!visible(a)){
    check(!dates.has(origin+path),'closed-map')
    await read(path,404)
    continue
   }
   check(dates.get(origin+path)===iso(update),'lastmod')
   const $=await page(path),story=$('#material-'+a.id)
   const graph=JSON.parse($('script[type="application/ld+json"]').text())['@graph']
   const node=graph.find(n=>n['@type']==='Article'&&n.url===origin+path)
   const credit=story.find('.km-by'),stamps=credit.find('time').toArray().map(el=>el.attribs.datetime)
   check(node&&credit.text().includes(node.author.name)&&credit.text().includes(node.creditText),'credit')
   check(stamps.length===2&&stamps[0]===node.datePublished&&stamps[1]===node.dateModified&&
    node.datePublished===iso(first)&&node.dateModified===iso(update),'dates')
   const groups=topicsFor(a.id)
   check(groups.length&&node.articleSection.length===groups.length&&groups.every(g=>node.articleSection.includes(g.title)&&
    story.find('.km-tools a[href="/materials/topic/'+g.key+'/"]').length===1),'topic-links')
   topicLinks+=groups.length
   const links=story.find('.km-next a').toArray().map(el=>el.attribs.href)
   const distinct=new Set(links.map(h=>h.split('#')[0]))
   check(!distinct.has(path)&&distinct.size===links.length&&links.length<=3&&links.every(h=>allowed.has(h)),'related')
   if(addresses.has(a.next))check(links[0]===addresses.get(a.next),'next-step')
   related+=links.length
  }
  where=''
  return {visible:live.length,closed:closed.size,controls:controls.length,topicLinks,related}
 }
 return {total:all.length,mixed:await run(true),full:await run(false),indexing:policy.open()}
}
try{console.log(JSON.stringify(await audit()))}
catch(e){
 console.error('Editorial audit failed',phase,where,/^check:[a-z0-9-]+$/i.test(e.message)?e.message:'unexpected error')
 process.exitCode=1
}finally{
 server?.close()
 db.close()
}
