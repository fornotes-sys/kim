import {suggestions} from './search.mjs'
import {support} from './reports.mjs'
import {registerMaps,statusPage} from './seo.mjs'
import {directory} from './navigation.mjs'
import {renderDay,readings,validDay,moscow} from './readings.mjs'
import {load} from 'cheerio'
import {join} from 'node:path'
import {readFileSync} from 'node:fs'
import {compile} from 'ejs'
const template=name=>compile(readFileSync(join(import.meta.dirname,name+'.ejs'),'utf8'))
const article=template('story'),catalog=template('catalog')
import {prayerRows,prayerView} from './prayerbook.mjs'
const prayerTemplate=template('prayerbook')
const home='/materials/'
import {publicPath,topics,topicsFor} from './topics.mjs'
const byNumber=(a,b)=>Number(a.id)-Number(b.id)
const basePath=a=>publicPath(a).split('#')[0]
const date=t=>new Date(t).toLocaleDateString('ru-RU',{timeZone:'Europe/Moscow',day:'numeric',month:'long',year:'numeric'})
const credit=a=>a.reviewer&&Number.isFinite(a.checked)?'Проверка — '+a.reviewer+', '+date(a.checked):''
function body(a,render){
 const $=load(render(a.body),null,false),toc=[]
 $('h1,h2,h3,h4,h5,h6').each((i,h)=>{
  const id='part-'+a.id+'-'+i,title=$(h).text()
  $(h).replaceWith($('<h3>').attr('id',id).text(title))
  toc.push({id,title})
 })
 return {html:$.html(),toc}
}
function questionLinks(items){
 const $=load('<nav class="km-index" aria-label="На этой странице"><details><summary>На этой странице</summary><ul></ul></details></nav>',null,false)
 for(const a of items)$('ul').append($('<li>').append($('<a>').attr('href','#material-'+a.id).text(a.title)))
 return $.html()
}
function fixedAnswers(html){
 const $=load(html)
 return $('main details[id]:not([id^="answer-"]):has(summary)').map((_,el)=>({
  title:$(el).children('summary').text(),answer:$(el).children('p').text(),body:'',
  href:'/questions.html#'+encodeURIComponent(el.attribs.id)
 })).get()
}
function destination(id){
 const n=Number(id)
 if(n===15)return ['/#questions','Задать вопрос священнику']
 if([14,27,32,33,48,49].includes(n))return ['/contacts.html#rector','Связаться с приходом']
 if([13,21,22,45].includes(n))return ['/calendar.html#schedule','Уточнить расписание']
 if(n===18)return ['/build.html#reports','Смета и отчёты']
 if(n===16||n===17)return ['/help.html?goal='+(n===16?'build':'parish')+'#giving','Как помочь']
 if(n===19||n===20)return ['/build.html','Ход строительства']
 if(n>=34&&n<=42)return ['/materials/topic/letters/','О святых братьях и письменности']
 if([9,10,58,60,63,65,94,95,100].includes(n))return ['/contacts.html#rector','Уточнить в приходе']
 if(n===96)return ['/prayer.html#note','Перейти к записке']
 if(n===12)return ['/contacts.html#route','Как добраться']
 if(n>=81&&n<=90)return ['/calendar.html#gospel','Открыть чтения дня']
 if(n>=51&&n<=93)return ['/#questions','Задать вопрос священнику']
 const repose=[6,7,8,23,24,25,26,28,29,30,31,99].includes(n)
 return ['/prayer.html?kind='+(repose?'repose':'health')+'#note','Подготовить записку']
}
export function pilotPreview(a,render){
 const markup=article({a,action:destination(a.id),primary:true,preview:true,date,audio:'',publicPath,...body(a,render),related:[]})
 return '<!doctype html><html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Просмотр · '+a.id+'</title><link rel="stylesheet" href="/assets/css/styles.css"><link rel="stylesheet" href="/portal.css"><script defer src="/portal.js"></script></head><body><main><nav class="km-links"><a href="/admin/articles">← Редакция</a> · Предпросмотр '+a.id+' из 100</nav>'+markup+'</main></body></html>'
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
export function portal({app,origin,editorial,editions=()=>[],answers=()=>[],reports=()=>({}),pageHTML,indexable,player=()=>''}){
 app.get('/readings.css',(req,res)=>res.sendFile(join(import.meta.dirname,'readings.css')))
 app.get('/kalendar/evangelie/',(req,res)=>res.redirect(302,'/calendar.html'+(validDay(req.query.date)?'?date='+req.query.date:'')+'#gospel'))
 const enabled=res=>typeof indexable==='function'?indexable(res):indexable===true
 function robots(res,eligible){
  if(eligible&&enabled(res))res.removeHeader('X-Robots-Tag')
  else res.set('X-Robots-Tag','noindex')
 }
 registerMaps(app,origin,editorial,enabled,answers)
 app.get(['/prayerbook.js','/prayerbook.css','/portal.css','/portal.js','/reader.js','/reader.css'],(req,res)=>res.sendFile(join(import.meta.dirname,req.path.slice(1))))
 function story(a,list,primary=false){
  return article({a,groups:topicsFor(a.id),action:destination(a.id),primary,date,creditText:credit(a),audio:player(a),publicPath,...body(a,editorial.render),related:related(a,list)})
 }
 function style($){
  if(!$('script[src="/reader.js"]').length)$('head').append('<link rel="stylesheet" href="/reader.css"><script src="/reader.js" defer></script>')
  $('head').append('<link rel="stylesheet" href="/portal.css"><script defer src="/portal.js"></script>')
 }
 function decorate(page,original,req,res){
  const calendar=page==='calendar'
  const requested=req.query.date
  const keys=Object.keys(req.query)
  const dated=calendar&&readings.has(requested)
  const path=page==='index'?'/':'/'+page+'.html'
  const canonical=dated?path+'?date='+requested:path
  robots(res,!keys.length||(dated&&keys.length===1))
  if(calendar)original=renderDay(original,requested,editorial,origin,new Date(),player)
  const $=load(original)
  if(dated){
   const label=$('#gospel time').first().text()
   $('#kc-title').text('Православный календарь · '+label)
   const current=$('.crumbs [aria-current="page"]').first()
   current.before($('<a href="/calendar.html">').text(current.text().trim())).text(label)
  }
  const list=page==='index'?[]:editorial.live().filter(a=>!a.id.startsWith('day-'))
  const blocks=calendar&&validDay(requested)?[]:list.filter(a=>basePath(a)===path).sort(byNumber)
  if(!list.length&&page==='prayer')integrate($,page,req)
  if(list.length||page==='help'){
   style($)
   if(page==='questions')$('.faq-head').after('<div class="km-links"><a href="/materials/#search">Поиск по молитвам, статьям и ответам →</a></div>')
   const insert=markup=>$('.path-next').length?$('.path-next').first().before(markup):$('main').append(markup)
   if(blocks.length>1)insert(questionLinks(blocks))
   for(const a of blocks)insert(story(a,list))
   insert('<nav class="km-links"><a href="/materials/">Все материалы и поиск →</a></nav>')
   integrate($,page,req)
  }
  support($,page,page==='help'?reports():{},req.query.goal)
  metadata($,origin,canonical,$('h1').first().text().trim()||$('title').text(),$('meta[name=description]').attr('content'),blocks,false)
  return $.html()
 }
 app.get(['/molitvy/','/molitvy/read/:id/'],(req,res)=>{
  const rows=prayerRows(editorial.live())
  const current=req.params.id?rows.find(a=>a.id===req.params.id):null
  res.set({'Cache-Control':'private, no-store','Referrer-Policy':'no-referrer'})
  robots(res,!current&&rows.length>0&&!Object.keys(req.query).length)
  if(req.params.id&&!current)return statusPage(res,404)
  const $=shell(pageHTML('questions',true))
  const path=current?basePath(current):'/molitvy/'
  if(current&&req.path!==current.href)return res.redirect(301,current.href+req.originalUrl.slice(req.path.length))
  $('head').append('<link rel="stylesheet" href="/prayerbook.css"><script defer src="/prayerbook.js"></script>')
  support($,null,{},null)
  $('main').append(prayerTemplate(prayerView(rows,current,editorial.render)))
  metadata($,origin,path,current?.title||'Молитвослов',current?.answer||'Молитвы на каждый день и в разных жизненных обстоятельствах.',[],true)
  res.send($.html())
 })
 app.get(/^\/(?:materials|kalendar|molitvy|treby|pominovenie|prosveshchenie|vera)(?:\/.*)?$/,(req,res)=>{
  const list=editorial.live().filter(a=>!a.id.startsWith('day-'))
  const path=req.path.endsWith('/')?req.path:req.path+'/'
  const pageItems=list.filter(x=>x.path===path).sort(byNumber),a=pageItems[0]
  const publishedAnswers=a?[]:answers()
  const choices=topics.filter(t=>list.some(x=>t.ids.includes(+x.id))||publishedAnswers.some(x=>x.category===t.key))
  const topic=choices.find(t=>path===home+'topic/'+t.key+'/')
  const legacy=choices.find(t=>t.key===req.query.topic)
  if(path===home&&legacy){
   const params=new URLSearchParams(req.originalUrl.slice(req.path.length))
   params.delete('topic')
   return res.redirect(301,home+'topic/'+legacy.key+'/'+(params.size?'?'+params:''))
  }
  if(!a&&!topic&&path!==home)return statusPage(res,404)
  if(path!==req.path)return res.redirect(301,path+req.originalUrl.slice(req.path.length))
  const q=typeof req.query.q==='string'?req.query.q.trim().slice(0,120):''
  const filtered=Object.keys(req.query).length>0
  if(filtered)res.set('Referrer-Policy','no-referrer')
  const source=pageHTML('questions',filtered||a?.id==='08')
  const $=shell(source)
  style($)
  support($,null,{},null)
  if(!a)$('.nav__list a[href="/materials/"]').attr('aria-current','page')
  const title=a?.title||topic?.title||'Материалы прихода'
  const crumbs=$('<nav class="crumbs" aria-label="Путь по сайту"><a href="/">Главная</a></nav>')
  if(a||topic)crumbs.append('<a href="/materials/">Материалы прихода</a>')
  crumbs.append($('<span aria-current="page">').text(title))
  $('main').append(crumbs).append(a?pageItems.map((item,i)=>story(item,list,i===0)).join(''):catalog({q,faq:q&&!topic?search(fixedAnswers(source),q):[],topic,choices,topics,editions:topic?[]:search(editions(),q),thanks:req.query.thanks==='1',
   replies:search(publishedAnswers.filter(x=>!topic||x.category===topic.key),q),
   groups:q?[]:editorial.groups?.(topic?list.filter(x=>topic.ids.includes(+x.id)):list)||[],guides:topic?[]:search(directory,q),rows:search(topic?list.filter(x=>topic.ids.includes(+x.id)):list,q),publicPath}))
  if(pageItems.length>1)$('main article.km-story').first().find('.km-by').before(questionLinks(pageItems))
  if(a?.path.startsWith('/molitvy/'))crumbs.append($('<a>').attr('href','/molitvy/read/'+a.id+'/').text('Открыть в молитвослове'))
  metadata($,origin,path,a?.seo||title,a?.answer||topic?.hint||'Молитвы, ответы на вопросы и памятки прихода святых равноапостольных Кирилла и Мефодия на Пулковских высотах.',pageItems,true)
  robots(res,!filtered)
  res.set('Cache-Control',filtered?'no-store':'no-cache').send($.html())
 })
 return decorate
}

const parish='Приход святых равноапостольных Кирилла и Мефодия на Пулковских высотах'
function metadata($,origin,path,title,desc,items,standalone){
 const url=origin+path
 $('a[href="index.html"],a[href^="index.html#"],a[href="/index.html"],a[href^="/index.html#"]').each((_,el)=>{
  $(el).attr('href',$(el).attr('href').replace(/^\/?index\.html/,'/'))
 })
 if(!$('meta[name=description]').length)$('head').append($('<meta name="description">').attr('content',desc||title))
 if(!$('meta[property="og:image"]').length)$('head').append('<meta property="og:image">')
 if(standalone){
  $('title').text(title+' · КиМ')
  $('meta[name=description],meta[property="og:description"]').attr('content',desc)
  $('meta[property="og:title"]').attr('content',title)
 }
 $('link[rel=canonical],meta[property="og:url"]').remove()
 $('head').append($('<link rel="canonical">').attr('href',url),$('<meta property="og:url">').attr('content',url))
 if(!$('meta[property="og:title"]').length)$('head').append('<meta property="og:title">')
 if(!$('meta[property="og:description"]').length)$('head').append('<meta property="og:description">')
 $('meta[property="og:title"]').attr('content',$('title').text())
 $('meta[property="og:description"]').attr('content',desc||title)
 $('meta[property="og:image"]').attr('content',origin+'/assets/img/hero.webp')
 const org={'@id':origin+'/#parish'},site={'@id':origin+'/#site'}
 const graph=[
  {...org,'@type':'Organization',name:parish,url:origin+'/'},
  {...site,'@type':'WebSite',url:origin+'/',name:parish,publisher:org,inLanguage:'ru'}
 ]
 // Only ancestors precede the current label. Prayer articles also have a reader link after it.
 const current=$('main .crumbs [aria-current="page"],main .pb-path [aria-current="page"]').first()
 const parents=current.prevAll('a[href]').get().reverse()
 if(path!=='/'&&parents.length){
  const itemListElement=[...parents,current[0]].map((el,i)=>({
   '@type':'ListItem',position:i+1,name:$(el).text().trim(),item:el===current[0]?url:new URL($(el).attr('href'),origin).href
  }))
  graph.push({'@type':'BreadcrumbList',itemListElement})
 }
 for(const a of items){
  const href=origin+publicPath(a)
  const sources=new Set()
  $('#material-'+a.id+' [data-narration] a[href^="https://"]').each((_,el)=>{
   const href=$(el).attr('href'),ref=URL.parse(href)
   // A street search opens directions and does not substantiate the article.
   if(!ref||(ref.hostname==='yandex.ru'&&ref.pathname.startsWith('/maps/')&&ref.searchParams.has('text')))return
   sources.add(href)
  })
  graph.push({'@type':'Article','@id':href,url:href,headline:a.title,description:a.answer,isPartOf:site,publisher:org,
   author:{'@type':'Person',name:a.author},creditText:credit(a)||undefined,
   datePublished:new Date(a.firstPublished??a.due).toISOString(),dateModified:new Date(a.due).toISOString(),...(sources.size?{citation:[...sources]}:{}),mainEntityOfPage:url,articleSection:topicsFor(a.id).map(t=>t.title),inLanguage:'ru'})
 }
 if(path==='/events.html'){
  $('.ev-story[data-event-date]').each((_,node)=>{
   const card=$(node),name=card.find('h2').text().trim()
   const startDate=card.attr('data-event-date'),venue=card.attr('data-venue'),address=card.attr('data-address')
   if(!name||!validDay(startDate)||!venue||!address||!card.attr('id'))return
   const link=url+'#'+card.attr('id')
   graph.push({'@type':'Event','@id':link,url:link,name,startDate,organizer:org,
    location:{'@type':'Place',name:venue,address},description:card.find('p').first().text()})
  })
 }
 const json=JSON.stringify({'@context':'https://schema.org','@graph':graph}).replaceAll('<','\\u003c')
 $('head').append('<script type="application/ld+json">'+json+'</script>')
}

const families=['крещен','венчан','исповед','причаст','священник','строительств','пожертвован','отпеван','годовщин','радониц','записк','молитв','молит','молят','сорокоуст','экзамен','операци','болезн','здрав','молеб','панихид','шушар','учеб','помин','усопш','пулковск','смерт','близк','родител']
function terms(s=""){
 return s.toLowerCase().replaceAll('́','').replaceAll('ё','е').match(/[а-яa-z0-9]+/g)?.filter(x=>!['и','о','об','на','за','в','к','как','для','по','с','у','что','перед','мне','ли','можно','где','подать','заказать','написать','й'].includes(x)).map(x=>{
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
const phrase=s=>(s||'').toLowerCase().replaceAll('ё','е').replaceAll('́','').replace(/[^а-яa-z0-9]+/g,' ').trim()
export function search(list,q){
 if(!q)return list
 const exact=phrase(q)
 const keys=[...new Set(terms(q))]
 if(!keys.length)return list.filter(a=>a.title.toLowerCase().includes(q.toLowerCase()))
 return list.map(a=>{
  // Use only the query assigned to this live revision. Do not mix in drafts.
  if(exact&&phrase(a.query)===exact)return {a,score:Infinity}
  const head=terms(a.title),answer=terms(a.answer),body=terms(a.body)
  const aliases=terms([a.seo,a.query].join(' '))
  const scores=keys.map(k=>head.includes(k)?6:aliases.includes(k)?5:answer.includes(k)?3:body.includes(k)?1:0)
  return {a,score:scores.every(Boolean)?scores.reduce((x,y)=>x+y,0):0}
 }).filter(x=>x.score).sort((a,b)=>b.score-a.score).map(x=>x.a)
}
function related(a,list){
 const groups=topicsFor(a.id)
 const overlap=b=>groups.filter(t=>t.ids.includes(+b.id)).length
 const peers=list.filter(overlap).sort((a,b)=>overlap(b)-overlap(a)||byNumber(a,b))
 const ids=new Set([a.next,...(suggestions.get(a.id)?.links||[]),...list.filter(b=>b.next===a.id).map(b=>b.id),...peers.map(b=>b.id),...list.filter(b=>b.path.split('/')[1]===a.path.split('/')[1]).map(b=>b.id)])
 const targets=new Set([basePath(a)]),result=[]
 for(const id of ids){
  const item=list.find(x=>x.id===id)
  if(!item||targets.has(basePath(item)))continue
  targets.add(basePath(item))
  result.push(item)
  if(result.length===3)break
 }
 return result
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
}
