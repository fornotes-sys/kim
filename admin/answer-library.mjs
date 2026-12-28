import {load} from 'cheerio'
import {compile} from 'ejs'
import {readFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {sections,priest} from './answer-data.mjs'
import {publicPath} from './topics.mjs'
const template=compile(readFileSync(new URL('./answers.ejs',import.meta.url),'utf8'))
const base='/otvety/', profile=base+'avtor/kirill/'
const faqTopics={first:'service',baptism:'baptism',note:'service',wedding:'sacraments',liturgy:'sacraments',fast:'fast',hands:'parish'}
const links={baptism:['12','14','15'],sacraments:['49','48','15'],service:['05','06','09','10'],fast:['42','15','13'],parish:['12','16','35'],other:['15','01','03']}
function reference($){
 return $('[data-answers] details').toArray().filter(el=>Object.hasOwn(faqTopics,el.attribs.id)).map(el=>({
  title:$(el).find('summary').text(),answer:$(el).find('p').text(),section:faqTopics[el.attribs.id],
  href:'/questions.html#'+el.attribs.id,guide:true
 }))
}
const topicPath=k=>base+'tema/'+k+'/'
const summary=text=>text.length>210?text.slice(0,207).replace(/\s+\S*$/,'')+'…':text
export function answerLibrary({app,desk,origin,editorial,indexable,shell}){
 for(const file of ['qa-public.js','qa-public.css'])app.get('/'+file,(_,res)=>res.sendFile(fileURLToPath(new URL('./'+file,import.meta.url))))
 app.get('/api/public-answers',(_,res)=>{
  const items=[...desk.published(),...reference(load(shell()))]
  res.set('Cache-Control','no-store').json(items.map(({title,href})=>({title,href})))
 })
 app.get('/sitemap-answers.xml',(_,res)=>{
  if(!indexable)return res.sendStatus(404)
  const rows=desk.published()
  if(!rows.length)return res.sendStatus(404)
  const urls=[base,...new Set(rows.map(a=>topicPath(a.section))),...rows.map(a=>a.href)]
  if(rows.some(a=>a.signed))urls.push(profile)
  res.set('Cache-Control','no-store').type('application/xml').send('<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+urls.map(u=>'<url><loc>'+origin+u+'</loc></url>').join('')+'</urlset>')
 })
 app.get(/^\/otvety(?:\/.*)?$/,(req,res)=>{
  res.set({'Cache-Control':'no-store','Referrer-Policy':'no-referrer'})
  const path=req.path.endsWith('/')?req.path:req.path+'/'
  const rows=desk.published()
  const item=rows.find(a=>a.href===path)
  const author=path===profile
  const key=Object.keys(sections).find(k=>topicPath(k)===path)
  if(path!==base&&!item&&!author&&!key)return res.sendStatus(404)
  if(path!==req.path)return res.redirect(301,path)
  const $=load(shell()),all=[...rows,...reference($)]
  const list=all.filter(a=>author?a.signed:key?a.section===key:true)
  if(!indexable||Object.keys(req.query).length||(!item&&!list.some(a=>!a.guide)))res.set('X-Robots-Tag','noindex')
  const section=item?.section||key
  const title=item?.title||(author?priest:key?sections[key]:'Вопрос священнику')
  const desc=item?summary(item.answer):author?'Настоятель прихода на Пулковских высотах. Ответы отца Кирилла и связь с приходом.':(key?sections[key]+'. ':'')+'Ответы священника и подсказки прихода святых Кирилла и Мефодия.'
  const related=item?all.filter(a=>a.href!==path&&a.section===section).slice(0,3):[]
  const live=editorial.live()
  const articles=(links[section]||[]).map(id=>live.find(a=>a.id===id)).filter(Boolean).slice(0,3)
  const canonical=origin+path
  const crumbs=[['Главная','/']]
  if(path!==base)crumbs.push(['Вопрос священнику',base])
  if(item)crumbs.push([sections[section],topicPath(section)])
  crumbs.push([title,path])
  $('main').empty()
  $('[aria-current=page]').removeAttr('aria-current')
  for(const attr of ['src','href'])$('['+attr+']').each((_,el)=>{
   const value=$(el).attr(attr)
   if(/^(assets\/|[a-z]+\.html)/.test(value))$(el).attr(attr,'/'+value)
  })
  $('main').append(template({item,list,author,priest,sections,section,title,profile,base,topicPath,related,articles,publicPath,summary,crumbs}))
  $('title').text(title+' · Ответы прихода КиМ')
  $('meta[name=description],meta[property="og:description"]').attr('content',desc)
  $('meta[property="og:title"]').attr('content',title)
  $('meta[property="og:image"]').attr('content',origin+'/assets/img/rector.webp')
  $('link[rel=canonical],meta[property="og:url"],script[type="application/ld+json"]').remove()
  $('head').append($('<link rel="canonical">').attr('href',canonical),$('<meta property="og:url">').attr('content',canonical),'<link rel="stylesheet" href="/qa-public.css"><script defer src="/qa-public.js"></script>')
  const org={'@type':'Organization',name:'Приход святых Кирилла и Мефодия на Пулковских высотах',url:origin+'/'}
  const person={'@type':'Person',name:priest,url:origin+profile}
  const graph=[{'@type':'BreadcrumbList',itemListElement:crumbs.map(([name,url],i)=>({'@type':'ListItem',position:i+1,name,item:origin+url}))}]
  if(item)graph.push({'@type':'Article',url:canonical,headline:title,articleBody:item.answer,description:desc,inLanguage:'ru',author:item.signed?person:org,publisher:org,articleSection:sections[section],datePublished:item.published?new Date(item.published).toISOString():undefined})
  else graph.push({'@type':author?'ProfilePage':'CollectionPage',url:canonical,name:title,mainEntity:author?person:{'@type':'ItemList',itemListElement:list.map((a,i)=>({'@type':'ListItem',position:i+1,name:a.title,url:origin+a.href}))}})
  $('head').append('<script type="application/ld+json">'+JSON.stringify({'@context':'https://schema.org','@graph':graph}).replaceAll('<','\\u003c')+'</script>')
  res.send($.html())
 })
}
