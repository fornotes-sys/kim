import {selections} from './seasons.mjs'
import {publicPath} from './topics.mjs'
import data from './readings.json' with {type:'json'}
import {load} from 'cheerio'
import {compile} from 'ejs'
import {readFileSync} from 'node:fs'
const card=compile(readFileSync(new URL('./reading.ejs',import.meta.url),'utf8'))
const books={'Зах':['Zah'],'Ис':['Is'],'Иоил':['Joel'],'Быт':['Gen'],'Мк':['Mk','marka'],'Мф':['Mt','matfeja'],'Лк':['Lk','luki'],'Ин':['Jn','ioanna']}
const formatter=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Moscow'})
export const moscow=(now=new Date())=>formatter.format(now)
export const validDay=s=>typeof s==='string'&&/^\d{4}-\d\d-\d\d$/.test(s)&&s>='1901-01-01'&&s<='2099-12-31'&&Number.isFinite(Date.parse(s))&&new Date(s).toISOString().slice(0,10)===s
export const step=(day,n)=>new Date(Date.parse(day)+n*86400000).toISOString().slice(0,10)
export const readings=new Map()
for(const {day,ref,title,note} of data){
 const [book,verses]=ref.split('.')
 if((readings.size&&step(data[readings.size-1].day,1)!==day)||!validDay(day)||readings.has(day)||!books[book]||!title||!/^\d+:\d+[\d,:-]*$/.test(verses))throw Error('Проверьте календарь '+day)
 const [code,slug]=books[book]
 readings.set(day,{day,ref,title,note,source:day==='2027-03-06'?'https://azbyka.ru/worships/?date='+day:'https://azbyka.ru/days/'+day,
  bible:'https://azbyka.ru/biblia/?'+code+'.'+verses,
  commentary:slug?'https://azbyka.ru/otechnik/Feofilakt_Bolgarskij/tolkovanie-na-evangelie-ot-'+slug+'/'+verses.split(':')[0]:null})
}
// Обычные ссылки на подготовленные дни доступны и без сценария выбора даты.
const months=Object.groupBy([...readings.keys()],day=>day.slice(0,7))
const archive=Object.values(months).map(days=>({
 label:new Date(days[0]).toLocaleDateString('ru-RU',{month:'long',year:'numeric',timeZone:'UTC'}),days
}))
export function dayDraft(r){
 const label=r.commentary?'Евангелие дня':'Чтение дня'
 return {id:'day-'+r.day,title:label+' · '+r.day+' · '+r.ref,path:'calendar.html?date='+r.day,
  type:'Беседа',next:'',ws:'244',query:label,body:r.note||'',author:'',answer:r.title,seo:label+' · '+r.day+' · '+r.ref}
}
export function drafts(){
 return [...readings.values()].filter(r=>r.note).map(dayDraft)
}
export function supply(live,day=moscow()){
 const ready=new Set(live.map(a=>a.id))
 let days=0,notes=0
 while(readings.has(step(day,days)))days++
 while(notes<days&&ready.has('day-'+step(day,notes)))notes++
 return {days,notes,first:step(day,days),next:step(day,notes)}
}
export function preparation(overview,day=moscow()){
 const ready=[]
 const fortnight=Array.from({length:14},(_,i)=>{
  const date=step(day,i),id='day-'+date,r=readings.get(date)
  const {online,scheduled}=overview(id)
  const ok=!!r&&!!(online||scheduled&&scheduled.due<=Date.parse(date+'T00:00:00+03:00'))
  if(ok)ready.push({id})
  return {day:date,ref:r?.ref,source:r?.source,note:!!r?.note,ready:ok}
 })
 for(let i=14;ready.length===i&&readings.has(step(day,i));i++){
  const date=step(day,i),id='day-'+date,{online,scheduled}=overview(id)
  if(online||scheduled&&scheduled.due<=Date.parse(date+'T00:00:00+03:00'))ready.push({id})
 }
 return {fortnight,reserve:supply(ready,day)}
}
export function renderDay(original,...args){
 const $=load(original)
 applyDay($,...args)
 return $.html()
}
export function applyDay($,requested,editorial,origin,now=new Date(),player=()=>'' ){
 const day=validDay(requested)?requested:moscow(now),r=readings.get(day)
 $('[data-preview-only]').remove()
 const live=editorial.live(),current=live.find(a=>a.id==='day-'+day)
 const published=r&&current?{audio:player(current),html:editorial.render(current.body),author:current.author,reviewer:current.reviewer}:null
 const label=new Date(day).toLocaleDateString('ru-RU',{dateStyle:'long',timeZone:'UTC'})
 const clock=now.toLocaleTimeString('ru-RU',{timeZone:'Europe/Moscow',hour:'2-digit',minute:'2-digit'})
 const canonical=origin+'/calendar.html'+(r?'?date='+day:'')
 $('link[rel=canonical]').remove()
 $('head').append($('<link rel="canonical">').attr('href',canonical),'<link rel="stylesheet" href="/readings.css">')
 if(published)$('head').append('<link rel="stylesheet" href="/reader.css"><script defer src="/reader.js"></script>')
 if(r&&validDay(requested)){
  $('title').text(label+' · '+r.title+' · '+r.ref)
  $('meta[name=description]').attr('content',(r.commentary?'Евангелие дня. ':'Ветхий Завет. ')+r.ref+'. '+r.title+'. Календарь прихода.')
 }
 const data=JSON.parse($('#calendar-data').text())
 for(const item of readings.values()){
  if(!data.feasts.some(f=>f.date===item.day))data.days[item.day]={...data.days[item.day],saint:item.title}
 }
 $('#calendar-data').text(JSON.stringify(data).replaceAll('<','\\u003c'))
 $('script[src^="assets/js/calendar.js"]').attr('src','assets/js/calendar.js?v=8')
 $('#kc-picker').attr('value',day)
 $('#kc-link').attr('href','https://azbyka.ru/days/'+day)
 $('.kc-calendar').attr('data-server-day',day)
 const edge=r?null:[...readings.keys()].sort((a,b)=>Math.abs(Date.parse(a)-Date.parse(day))-Math.abs(Date.parse(b)-Date.parse(day)))[0]
 const nearest=edge?{day:edge,label:new Date(edge).toLocaleDateString('ru-RU',{dateStyle:'long',timeZone:'UTC'})}:null
 $('#schedule').before(card({nearest,seasonal:selections(live,day),publicPath,day,label,clock,r,published,
  archive:validDay(requested)?[]:archive,prev:step(day,-1),next:step(day,1),readings}))
}
