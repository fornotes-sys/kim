import data from './readings.json' with {type:'json'}
import {load} from 'cheerio'
import {compile} from 'ejs'
import {readFileSync} from 'node:fs'
const card=compile(readFileSync(new URL('./reading.ejs',import.meta.url),'utf8'))
const books={'Зах':['Zah'],'Ис':['Is'],'Иоил':['Joel'],'Быт':['Gen'],'Мк':['Mk','marka'],'Мф':['Mt','matfeja'],'Лк':['Lk','luki'],'Ин':['Jn','ioanna']}
export const moscow=(now=new Date())=>now.toLocaleDateString('sv-SE',{timeZone:'Europe/Moscow'})
export const validDay=s=>typeof s==='string'&&/^\d{4}-\d\d-\d\d$/.test(s)&&s>='1901-01-01'&&s<='2099-12-31'&&Number.isFinite(Date.parse(s))&&new Date(s).toISOString().slice(0,10)===s
export const step=(day,n)=>new Date(Date.parse(day)+n*86400000).toISOString().slice(0,10)
export const readings=new Map()
for(const {day,ref,title,note} of data){
 const [book,verses]=ref.split('.')
 if(!validDay(day)||readings.has(day)||!books[book]||!title||!/^\d+:\d+[\d,:-]*$/.test(verses))throw Error('Проверьте календарь '+day)
 const [code,slug]=books[book]
 readings.set(day,{day,ref,title,note,source:day==='2027-03-06'?'https://azbyka.ru/worships/?date='+day:'https://azbyka.ru/days/'+day,
  bible:'https://azbyka.ru/biblia/?'+code+'.'+verses,
  commentary:slug?'https://azbyka.ru/otechnik/Feofilakt_Bolgarskij/tolkovanie-na-evangelie-ot-'+slug+'/'+verses.split(':')[0]:null})
}
export function drafts(){
 return [...readings.values()].filter(r=>r.note).map(r=>({
  id:'day-'+r.day,title:'Евангелие дня · '+r.day+' · '+r.ref,path:'calendar.html?date='+r.day,
  type:'Беседа',next:'',ws:'244',query:'Евангелие дня',body:r.note,author:'',answer:r.title,seo:'Евангелие на '+r.day+' · '+r.ref
 }))
}
export function supply(live,day=moscow()){
 const ready=new Set(live.map(a=>a.id))
 let days=0,notes=0
 while(readings.has(step(day,days)))days++
 while(notes<days&&ready.has('day-'+step(day,notes)))notes++
 return {days,notes,first:step(day,days),next:step(day,notes)}
}
export function renderDay(original,requested,editorial,origin,now=new Date(),player=()=>'' ){
 const $=load(original),day=validDay(requested)?requested:moscow(now),r=readings.get(day)
 $('[data-preview-only]').remove()
 const current=editorial.live().find(a=>a.id==='day-'+day)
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
 for(const date of ['2027-03-06','2027-03-27','2027-04-03','2027-04-10','2027-05-11','2027-06-19','2027-11-06']){
  if(!data.feasts.some(f=>f.date===date))data.feasts.push({date,title:date==='2027-05-11'?'Радоница':'Родительская суббота'})
 }
 for(const item of readings.values()){
  if(!data.feasts.some(f=>f.date===item.day))data.days[item.day]={...data.days[item.day],saint:item.title}
 }
 $('#calendar-data').text(JSON.stringify(data).replaceAll('<','\\u003c'))
 $('script[src^="assets/js/calendar.js"]').attr('src','assets/js/calendar.js?v=7')
 $('.kc-calendar').attr('data-server-day',day)
 $('#schedule').before(card({day,label,clock,r,published,prev:step(day,-1),next:step(day,1)}))
 return $.html()
}
