import {suggestions} from './search.mjs'
import {renderDay,readings,validDay,moscow} from './readings.mjs'
import {load} from 'cheerio'
import {join} from 'node:path'
import {readFileSync} from 'node:fs'
import {compile} from 'ejs'
const template=name=>compile(readFileSync(join(import.meta.dirname,name+'.ejs'),'utf8'))
const article=template('story'),catalog=template('catalog')
const home='/materials/'
import {publicPath,topics,topicsFor} from './topics.mjs'
const basePath=a=>publicPath(a).split('#')[0]
const date=t=>new Date(t).toLocaleDateString('ru-RU',{timeZone:'Europe/Moscow',day:'numeric',month:'long',year:'numeric'})
function body(a,render){
 const $=load(render(a.body),null,false),toc=[]
 $('h1,h2,h3,h4,h5,h6').each((i,h)=>{
  const id='part-'+a.id+'-'+i,title=$(h).text()
  $(h).replaceWith($('<h3>').attr('id',id).text(title))
  toc.push({id,title})
 })
 return {html:$.html(),toc}
}
function withMenu(html){
 return html.replace(/<ul class="mobile-menu__list">/, '$&<li><a href="/materials/" data-menu-close>Материалы и поиск</a></li>')
}
function answers(html){
 const $=load(html)
 return $('main details[id]:has(summary)').map((_,el)=>({
  title:$(el).children('summary').text(),answer:$(el).children('p').text(),body:'',
  href:'/questions.html#'+encodeURIComponent(el.attribs.id)
 })).get()
}
function destination(id){
 const n=Number(id)
 if([14,15,27,32,33,48,49].includes(n))return ['/contacts.html#rector','Связаться с приходом']
 if([12,13,21,22,45].includes(n))return ['/calendar.html#schedule','Уточнить расписание']
 if(n===18)return ['/build.html#reports','Смета и отчёты']
 if(n===16||n===17)return ['/help.html?goal='+(n===16?'build':'parish')+'#giving','Как помочь']
 if(n===19||n===20)return ['/build.html','Ход строительства']
 if(n>=34&&n<=42)return ['/materials/?topic=letters','О святых братьях и письменности']
 if(n===9||n===10)return ['/prayer.html#note','Выбрать записку']
 const repose=[6,7,8,23,24,25,26,28,29,30,31].includes(n)
 return ['/prayer.html?kind='+(repose?'repose':'health')+'#note','Подготовить записку']
}
function shell(original){
 const $=load(original)
 $('main').empty()
 $('[aria-current=page]').removeAttr('aria-current')
 for(const attr of ['href','src'])$('['+attr+']').each((_,el)=>{
  const val=$(el).attr(attr)
  if(/^(assets\/|[a-z]+\.html)/.test(val))$(el).attr(attr,'/'+val)
 })
 return $
}
export function portal({app,origin,editorial,pageHTML,indexable,player=()=>''}){
 app.get('/readings.css',(req,res)=>res.sendFile(join(import.meta.dirname,'readings.css')))
 app.get('/kalendar/evangelie/',(req,res)=>res.redirect(302,'/calendar.html'+(validDay(req.query.date)?'?date='+req.query.date:'')+'#gospel'))
 app.get('/sitemap-calendar.xml',(req,res)=>{
  if(!indexable)return res.sendStatus(404)
  res.type('application/xml').send('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+[...readings.keys()].map(day=>'<url><loc>'+origin+'/calendar.html?date='+day+'</loc></url>').join('')+'</urlset>')
 })
 app.get(['/portal.css','/portal.js','/reader.js','/reader.css'],(req,res)=>res.sendFile(join(import.meta.dirname,req.path.slice(1))))
 app.get('/sitemap-articles.xml',(req,res)=>{
  const list=editorial.live().filter(a=>!a.id.startsWith('day-'))
  if(!indexable||!list.length)return res.sendStatus(404)
  res.set('Cache-Control','no-cache').type('application/xml').send(mapXML(list,origin))
 })
 function story(a,list,primary=false){
  return article({a,permalink:publicPath(a),groups:topicsFor(a.id),action:destination(a.id),primary,date,audio:player(a),publicPath,...body(a,editorial.render),related:related(a,list)})
 }
 function style($){
  if(!$('script[src="/reader.js"]').length)$('head').append('<link rel="stylesheet" href="/reader.css"><script src="/reader.js" defer></script>')
  $('head').append('<link rel="stylesheet" href="/portal.css"><script defer src="/portal.js"></script>')
 }
 function decorate(page,original,req,res){
  const list=editorial.live().filter(a=>!a.id.startsWith('day-'))
  const calendar=page==='calendar'
  if(calendar){
   const requested=req.query.date
   if(!indexable||!readings.has(requested||moscow())||Object.keys(req.query).some(k=>k!=='date'))res.set('X-Robots-Tag','noindex')
   original=renderDay(original,requested,editorial,origin,new Date(),player)
  }
  if(!list.length)return original
  original=withMenu(original)
  if(page==='index')return original
  const $=load(original)
  style($)
  if(page==='questions')$('.faq-head').after('<div class="km-links"><a href="/materials/">Поиск по молитвам, статьям и ответам →</a></div>')
  const blocks=list.filter(a=>basePath(a)==='/'+page+'.html').sort(byNumber)
  const insert=markup=>$('.path-next').length?$('.path-next').first().before(markup):$('main').append(markup)
  for(const a of blocks)insert(story(a,list))
  insert('<nav class="km-links"><a href="/materials/">Все материалы и поиск →</a></nav>')
  if(blocks.length){
   const canonical=calendar?$('link[rel=canonical]').attr('href'):null
   metadata($,origin,canonical?.startsWith(origin+'/')?canonical.slice(origin.length):'/'+page+'.html',$('h1').first().text(),$('meta[name=description]').attr('content'),blocks,false)
  }
  integrate($,page,req)
  if(!calendar&&((blocks.length&&!indexable)||Object.keys(req.query).length))res.set('X-Robots-Tag','noindex')
  return $.html()
 }
 app.get(/^\/(?:materials|molitvy|treby|pominovenie|prosveshchenie|vera)(?:\/.*)?$/,(req,res)=>{
  const list=editorial.live().filter(a=>!a.id.startsWith('day-'))
  const path=req.path.endsWith('/')?req.path:req.path+'/'
  const pageItems=list.filter(x=>x.path===path).sort(byNumber),a=pageItems[0]
  const choices=topics.filter(t=>list.some(x=>t.ids.includes(+x.id)))
  const topic=choices.find(t=>t.key===req.query.topic)
  if(!list.length||(!a&&path!==home))return res.sendStatus(404)
  if(path!==req.path)return res.redirect(301,path+req.originalUrl.slice(req.path.length))
  const q=typeof req.query.q==='string'?req.query.q.trim().slice(0,120):''
  const filtered=Object.keys(req.query).length>0
  if(filtered)res.set('Referrer-Policy','no-referrer')
  const source=pageHTML('questions',filtered||a?.id==='08')
  const $=shell(withMenu(source))
  style($)
  const title=a?.title||'Материалы прихода'
  const crumbs=$('<nav class="crumbs" aria-label="Путь по сайту"><a href="/">Главная</a></nav>')
  if(a)crumbs.append('<a href="/materials/">Материалы прихода</a>')
  crumbs.append($('<span aria-current="page">').text(a?title:'Материалы прихода'))
  $('main').append(crumbs).append(a?pageItems.map((item,i)=>story(item,list,i===0)).join(''):catalog({q,topic,choices,faq:q&&!topic?search(answers(source),q):[],rows:search(topic?list.filter(x=>topic.ids.includes(+x.id)):list,q),publicPath}))
  metadata($,origin,path,a?.seo||title,a?.answer||'Молитвы, ответы на вопросы и памятки прихода Кирилла и Мефодия на Пулковских высотах.',pageItems,true)
  if(!indexable||Object.keys(req.query).length)res.set('X-Robots-Tag','noindex')
  res.set('Cache-Control',filtered?'no-store':'no-cache').send($.html())
 })
 return decorate
}

const byNumber=(a,b)=>Number(a.id)-Number(b.id)
const parish='Приход святых равноапостольных Кирилла и Мефодия на Пулковских высотах'
function metadata($,origin,path,title,desc,items,standalone){
 const url=origin+path
 if(standalone){
  for(const [attr,key] of [['name','description'],['property','og:title'],['property','og:description'],['property','og:image']]){
   if(!$('meta['+attr+'="'+key+'"]').length)$('head').append($('<meta>').attr(attr,key))
  }
  $('title').text(title+' · КиМ')
  $('meta[name=description],meta[property="og:description"]').attr('content',desc)
  $('meta[property="og:title"]').attr('content',title)
 }
 $('link[rel=canonical],meta[property="og:url"]').remove()
 $('head').append($('<link rel="canonical">').attr('href',url),$('<meta property="og:url">').attr('content',url))
 $('meta[property="og:image"]').attr('content',origin+'/assets/img/hero.webp')
 const org={'@id':origin+'/#parish'},site={'@id':origin+'/#site'}
 const crumbs=[['Главная','/']]
 if(standalone&&items.length)crumbs.push(['Материалы прихода',home])
 crumbs.push([standalone&&items.length?items[0].title:title,path])
 const graph=[
  {...org,'@type':'Organization',name:parish,url:origin+'/'},
  {...site,'@type':'WebSite',url:origin+'/',name:parish,publisher:org,inLanguage:'ru'},
  {'@type':'BreadcrumbList',itemListElement:crumbs.map(([name,link],i)=>({'@type':'ListItem',position:i+1,name,item:origin+link}))}
 ]
 for(const a of items){
  const href=origin+publicPath(a)
  const sources=new Set()
  $('#material-'+a.id+' .km-text a[href^="https://"]').each((_,el)=>sources.add($(el).attr('href')))
  graph.push({'@type':'Article','@id':href,url:href,headline:a.title,description:a.answer,isPartOf:site,publisher:org,
   author:{'@type':'Person',name:a.author},creditText:'Проверка — '+a.reviewer,
   datePublished:new Date(a.due).toISOString(),dateModified:new Date(a.due).toISOString(),...(sources.size?{citation:[...sources]}:{}),mainEntityOfPage:url,articleSection:topicsFor(a.id).map(t=>t.title),inLanguage:'ru'})
 }
 const json=JSON.stringify({'@context':'https://schema.org','@graph':graph}).replaceAll('<','\\u003c')
 $('head').append('<script type="application/ld+json">'+json+'</script>')
}

function mapXML(list,origin){
 const pages=new Map([[home,0]])
 for(const a of list)if(basePath(a)!=='/calendar.html')pages.set(basePath(a),Math.max(pages.get(basePath(a))||0,a.due))
 return '<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+
  [...pages].map(([path,time])=>'<url><loc>'+origin+path+'</loc>'+(time?'<lastmod>'+new Date(time).toISOString()+'</lastmod>':'')+'</url>').join('')+'</urlset>'
}
const families=['крещен','венчан','исповед','причаст','священник','строительств','пожертвован','отпеван','годовщин','радониц','записк','молитв','молит','молят','сорокоуст','экзамен','операци','болезн','здрав','молеб','панихид','шушар','учеб','помин','усопш','пулковск','смерт','близк','родител']
function terms(s){
 return s.toLowerCase().replaceAll('ё','е').match(/[а-яa-z0-9]+/g)?.filter(x=>!['и','о','об','на','за','в','к','как','для','по','с','у','что','перед','мне','ли','можно','где','подать','заказать','написать','й'].includes(x)).map(x=>{
  if(/^(помол|молюсь|молиться)/.test(x))return 'молитва'
  if(/^(упок|поко|усопш|умерш|покойн)/.test(x))return 'упокой'
  if(/^(здоров|здрав)/.test(x))return 'здравие'
  if(/^(дет|ребен|сын|доч)/.test(x))return 'дети'
  if(/^мол(ит|ят|юсь|иться)/.test(x))return 'молитва'
  if(/^(боле|боля|больн|забол)/.test(x))return 'болезнь'
  if(/^(учеб|учен|учит)/.test(x))return 'учеба'
  if(/^(сороков|40$)/.test(x))return '40'
  if(/^(девят|9$)/.test(x))return '9'
  return families.find(k=>x.startsWith(k))||x
 })||[]
}
function search(list,q){
 if(!q)return list
 const keys=[...new Set(terms(q))]
 if(!keys.length)return list.filter(a=>a.title.toLowerCase().includes(q.toLowerCase()))
 return list.map(a=>{
  const head=terms(a.title),answer=terms(a.answer),body=terms(a.body)
  const scores=keys.map(k=>head.includes(k)?6:answer.includes(k)?3:body.includes(k)?1:0)
  return {a,score:scores.every(Boolean)?scores.reduce((x,y)=>x+y,0):0}
 }).filter(x=>x.score).sort((a,b)=>b.score-a.score).map(x=>x.a)
}
function related(a,list){
 const groups=topicsFor(a.id)
 const overlap=b=>groups.filter(t=>t.ids.includes(+b.id)).length
 const peers=list.filter(overlap).sort((a,b)=>overlap(b)-overlap(a))
 const ids=new Set([a.next,...(suggestions.get(a.id)?.links||[]),...list.filter(b=>b.next===a.id).map(b=>b.id),...peers.map(b=>b.id),...list.filter(b=>b.path.split('/')[1]===a.path.split('/')[1]).map(b=>b.id)])
 return [...ids].map(id=>list.find(x=>x.id===id)).filter(x=>x&&x.id!==a.id).slice(0,3)
}
function integrate($,page,req){
 if(page==='prayer'){
  $('.letter').first().attr('id','note')
  const k=req.query.kind
  if(k==='health'||k==='repose'){
   $('#prayer-kind option').removeAttr('selected')
   $('#prayer-kind option[value='+k+']').attr('selected','selected')
   $('#prayer-text').attr('placeholder','Марии')
   if(k==='repose')$('.letter .stamp').attr('src','assets/img/seal-dark.webp')
  }
 }
 if(page==='help'){
  const goals={build:'На строительство храма',parish:'На содержание прихода'}
  const selected=req.query.goal
  const panel=$('<section class="km-story" id="giving"><h2>Пожертвование приходу</h2><p>Онлайн-оплата пока недоступна. Запросите реквизиты у прихода по почте. Перед переводом проверьте назначение.</p></section>')
  for(const [key,label] of Object.entries(goals)){
   const link=$('<a>').attr('href','mailto:hram-km-pv@yandex.ru?subject='+encodeURIComponent('Запрос реквизитов · '+label)).text(label)
   if(key===selected)link.attr('class','btn btn--gold')
   panel.append($('<p>').append(link))
  }
  panel.append('<p>hram-km-pv@yandex.ru · <a href="/build.html#reports">Смета и отчёты</a></p>')
  $('main').append(panel)
 }
}
