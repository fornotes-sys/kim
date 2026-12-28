import {feasts,memory,events,extras,fasts,displayDate,season} from './seasons.mjs'
import lives from './lives.json' with {type:'json'}
import {publicPath} from './topics.mjs'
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
const oldBooks={'Иоил':'36','Зах':'45','Ис':'28','Быт':'01'}
for(const {day,ref,title,note} of [...data,...extras]){
 const [book,verses]=ref.split('.')
 if(!validDay(day)||readings.has(day)||!books[book]||!title||!/^\d+:\d+[\d,:-]*$/.test(verses))throw Error('Проверьте календарь '+day)
 const [code,slug]=books[book]
 const chapters=[...new Set([...verses.matchAll(/(\d+):/g)].map(m=>m[1]))]
 const explanations=chapters.map(n=>({n,url:slug?'https://azbyka.ru/otechnik/Feofilakt_Bolgarskij/tolkovanie-na-evangelie-ot-'+slug+'/'+n:'https://azbyka.ru/otechnik/Lopuhin/tolkovaja_biblija_'+oldBooks[book]+'/'+n}))
 readings.set(day,{day,ref,title,note,explanations,source:day==='2027-03-06'?'https://azbyka.ru/worships/?date='+day:'https://azbyka.ru/days/'+day,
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
 const live=editorial.live(),period=season(day)
 const current=live.find(a=>a.id==='day-'+day)
 const published=r&&current?{audio:player(current),html:editorial.render(current.body),author:current.author,reviewer:current.reviewer}:null
 const label=new Date(day).toLocaleDateString('ru-RU',{dateStyle:'long',timeZone:'UTC'})
 const clock=now.toLocaleTimeString('ru-RU',{timeZone:'Europe/Moscow',hour:'2-digit',minute:'2-digit'})
 const canonical=origin+'/calendar.html'+(r?'?date='+day:'')
 $('link[rel=canonical]').remove()
 $('head').append($('<link rel="canonical">').attr('href',canonical),'<link rel="stylesheet" href="/readings.css">')
 if(published)$('head').append('<link rel="stylesheet" href="/reader.css"><script defer src="/reader.js"></script>')
 if(r){
  $('title').text(label+' · '+r.title+' · '+r.ref)
  $('meta[name=description]').attr('content',(r.commentary?'Евангелие дня. ':'Ветхий Завет. ')+r.ref+'. '+r.title+'. Календарь прихода.')
 }
 $('meta[property="og:title"]').attr('content',$('title').text())
 $('meta[property="og:description"]').attr('content',$('meta[name=description]').attr('content'))
 $('meta[property="og:url"]').remove()
 $('head').append($('<meta property="og:url">').attr('content',canonical))
 const data=JSON.parse($('#calendar-data').text())
 for(const e of events){
  if(!data.feasts.some(f=>f.date===e.day))data.feasts.push({date:e.day,title:e.title})
 }
 for(const item of readings.values()){
  if(!data.feasts.some(f=>f.date===item.day))data.days[item.day]={...data.days[item.day],saint:item.title}
 }
 for(const f of fasts){
  for(let d=f.day;d<=f.end;d=step(d,1))data.days[d]={...data.days[d],fast:f.title}
 }
 const record=data.days[day],name=data.feasts.find(f=>f.date===day)?.title||record?.saint
 $('#kc-date').attr('datetime',day)
 $('#kc-number').text(Number(day.slice(-2)))
 $('#kc-name').text(label.split(' ')[1])
 $('#kc-link').attr('href','https://azbyka.ru/days/'+day)
 if(name)$('#kc-feast').text(name).removeAttr('hidden')
 if(record?.fast)$('#kc-fast').text(record.fast).removeAttr('hidden')
 const ids=period.event?.memorial?['07',day==='2027-05-11'?'23':'24','06','29']:
  day==='2027-05-24'?['35','11','39','34']:period.fast?['42','15','01']:['01','03','50','15']
 const related=ids.map(id=>live.find(a=>a.id===id)).filter(Boolean).slice(0,3)
 $('#calendar-data').text(JSON.stringify(data).replaceAll('<','\\u003c'))
 $('script[src^="assets/js/calendar.js"]').attr('src','assets/js/calendar.js?v=8')
 $('.kc-calendar').attr('data-server-day',day)
 $('#schedule').before(card({day,label,clock,r,published,period,feasts,memory,fasts,displayDate,related,publicPath,life:lives[day],prev:step(day,-1),next:step(day,1)}))
 return $.html()
}
