import {moscow,step,validDay} from './readings.mjs'
import {reportRows} from './visibility.mjs'
const labels={
 visitors:'Читатели за 28 дней',returning:'Из них вернулись',
 target:'Целевые страницы',indexed:'Из них в индексе',
 noteStart:'Начали записку',noteDone:'Приход принял записку',
 routes:'Открыли маршрут',contacts:'Обратились по открытым контактам',
 opens:'Открыли материал',audio:'Запустили аудио',downloads:'Скачали текст',
 subscriptions:'Подтвердили подписку'
}
export const ratio=(n,d)=>n==null||!d?'нет данных':(100*n/d).toLocaleString('ru-RU',{maximumFractionDigits:2})+' %'
export function monthly(db,check,origin=''){
 db.exec('CREATE TABLE IF NOT EXISTS summary_month(month TEXT,scope TEXT,rev INTEGER,totals TEXT,PRIMARY KEY(month,scope))')
 const get=(month,scope)=>db.prepare('SELECT * FROM summary_month WHERE month=? AND scope=?').get(month,scope)
 function valid(month){
  check(typeof month==='string'&&validDay(month+'-01')&&month<=moscow().slice(0,7),'Проверьте месяц')
 }
 function save(b){
  valid(b.month)
  check(['online','local'].includes(b.scope)&&b.verified==='yes','Подтвердите проверку сводки')
  const totals={}
  for(const key of Object.keys(labels)){
   const raw=b[key]??''
   check(typeof raw==='string'&&/^\d{0,9}$/.test(raw),'Укажите только целые числа')
   totals[key]=raw===''?null:Number(raw)
  }
  for(const [a,d] of [['returning','visitors'],['indexed','target'],['noteDone','noteStart']]){
   check(totals[a]===null||totals[d]!==null&&totals[a]<=totals[d],'Проверьте итог и общее число')
  }
  const old=get(b.month,b.scope)
  check(String(old?.rev||0)===b.rev,'Сводка изменилась. Откройте её заново.')
  db.prepare('INSERT OR REPLACE INTO summary_month VALUES(?,?,?,?)').run(b.month,b.scope,(old?.rev||0)+1,JSON.stringify(totals))
 }
 function search(start,end){
  const r=db.prepare(`SELECT sum(n) shows,sum(k) clicks,count(DISTINCT day) days FROM ${reportRows} WHERE kind='search' AND day BETWEEN ? AND ?`).get(origin,origin,start,end)
  return {start,end,...r,ctr:ratio(r.clicks,r.shows)}
 }
 function view({month=moscow().slice(0,7),feast,prior}={}){
  valid(month)
  const start=month+'-01',after=step(start,32).slice(0,7)+'-01'
  const end=after>moscow()?moscow():step(after,-1)
  const scopes=['online','local'].map(scope=>{
   const row=get(month,scope),v=JSON.parse(row?.totals||'{}')
   return {scope,title:scope==='online'?'Онлайн':'Местные действия',v,rev:row?.rev||0,returns:ratio(v.returning,v.visitors),
    notes:ratio(v.noteDone,v.noteStart),coverage:ratio(v.indexed,v.target)}
  })
  const funding=['build','parish'].map(goal=>{
   const r=db.prepare(`SELECT count(*) started,sum(state='CONFIRMED' AND issue='') accepted,
    sum(CASE WHEN state='CONFIRMED' AND issue='' THEN net ELSE 0 END) net
    FROM donations WHERE goal=? AND terminal NOT LIKE '%DEMO%' AND created>=? AND created<?`).get(goal,Date.parse(start+'T00:00:00+03:00'),Date.parse(after+'T00:00:00+03:00'))
   return {...r,goal,share:ratio(r.accepted,r.started)}
  })
  const periods=[search(start,end)]
  if(feast||prior){
   check(validDay(feast)&&validDay(prior)&&prior<feast&&feast<=moscow(),'Укажите две прошедшие даты праздника')
   for(const date of [feast,prior])periods.push(search(step(date,-27),date))
  }
  return {labels,month,scopes,funding,periods,feast,prior}
 }
 return {save,view}
}
