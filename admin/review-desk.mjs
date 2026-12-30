import {moscow,step} from './readings.mjs'

const root='/admin/articles/desk'
const filters={all:'Все материалы',late:'Срок прошёл',today:'На сегодня',week:'Ближайшие 7 дней',unread:'Я не читал',pending:'Не согласованы',approved:'Согласованы',online:'На сайте',changes:'Правки после выпуска',update:'Срок дополнения'}
const types={all:'Оба списка',articles:'Статьи',series:'Выпуски'}
const keys=Object.keys(filters)
const key=(obj,k)=>typeof k==='string'&&Object.hasOwn(obj,k)?k:'all'
const number=(s,max)=>Math.min(max,Math.max(1,/^[1-9]\d{0,6}$/.test(s)?Number(s):1))
const compare=(a,b)=>a.localeCompare(b,'ru',{numeric:true})

// A release date and a later check are separate tasks, but never two list rows.
export function reviewDesk(articles,series,query={},now=Date.now()){
 const today=moscow(new Date(now)),end=step(today,6)
 const rows=[]
 function add(type,item,changes,pending,dates,summary){
  const flags={all:true,unread:!item.read,pending,approved:!pending,online:item.online!=null,changes,late:dates.some(x=>x.late),
   today:dates.some(x=>x.date===today),week:dates.some(x=>x.date>=today&&x.date<=end),
   update:dates.some(x=>x.update)}
  dates.sort((a,b)=>compare(a.date,b.date))
  const priority=flags.late?0:flags.today?1:changes?2:flags.week?3:pending&&!item.read?4:pending?5:!item.read?6:7
  rows.push({type,id:item.id,title:item.title,read:item.read,flags,priority,dates,summary,
   url:'/admin/articles'+(type==='series'?'/series':'')+'?id='+encodeURIComponent(item.id)})
 }
 for(const r of articles){
  if(r.stage==='archive')continue
  const dates=[]
  const changes=!!r.online&&r.online.rev!==r.rev
  if(r.planned)dates.push({label:r.scheduled?'Назначен выпуск':'Выпустить',date:moscow(new Date(r.planned)),late:r.planned<now,
   time:new Date(r.planned).toLocaleTimeString('ru-RU',{timeZone:'Europe/Moscow',hour:'2-digit',minute:'2-digit'})})
  if(r.update)dates.push({label:r.updateBy?'Дополнить':'Проверить',date:r.update,late:r.update<today,update:true})
  const summary=changes?(r.approved?'Правки согласованы':'Правки не согласованы'):r.online?'На сайте':r.scheduled?'Выпуск назначен':r.approved?'Согласована':'Не согласована'
  add('articles',r,changes,!r.approved,dates,summary)
 }
 for(const r of series){
  if(!r.body.trim())continue
  const changes=r.online!=null&&!r.current
  const dates=r.current?[]:[{label:'Выпустить',date:r.date,late:r.date<today}]
  const summary=changes?(r.reviewer?'Правки согласованы':'Правки не согласованы'):r.current?'На сайте':r.reviewer?'Согласован':'Не согласован'
  add('series',r,changes,!r.reviewer,dates,summary)
 }
 const filter=key(filters,query.filter),type=key(types,query.type)
 const filtered=rows.filter(r=>r.flags[filter]&&(type==='all'||type===r.type))
 const totals={}
 for(const kind of ['articles','series']){
  const items=rows.filter(r=>r.type===kind)
  totals[kind]=Object.fromEntries(keys.map(k=>[k,items.filter(r=>r.flags[k]).length]))
 }
 const dateKey=r=>r.dates.find(x=>filter==='update'?x.update:filter==='week'?x.date>=today&&x.date<=end:true)?.date||'9999-12-31'
 const byDate=(a,b)=>compare(dateKey(a),dateKey(b))
 filtered.sort((a,b)=>(['update','week'].includes(filter)?byDate(a,b):a.priority-b.priority||byDate(a,b))||
  Number(a.read)-Number(b.read)||compare(a.id,b.id))
 const pages=Math.max(1,Math.ceil(filtered.length/25)),page=number(query.page,pages)
 function link(f=filter,t=type,p=1){
  const q=new URLSearchParams()
  if(t!=='all')q.set('type',t)
  if(f!=='all')q.set('filter',f)
  if(p!==1)q.set('page',p)
  return root+(q.size?'?'+q:'')
 }
 return {filters,filter,types,type,totals,today,end,pages,page,link,selection:filtered.map(({type,id})=>({type,id})),rows:filtered.slice((page-1)*25,page*25)}
}
