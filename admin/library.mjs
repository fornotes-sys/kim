import {topics,publicPath} from './topics.mjs'
import {step,moscow} from './readings.mjs'

export function groups(cycles,list){
 const byId=new Map(list.map(a=>[Number(a.id),a]))
 return cycles.map(([title,hint,ids])=>({title,hint,items:ids.map(id=>byId.get(id)).filter(Boolean)}))
  .filter(c=>c.items.length>=2)
}

export function library(db){
 db.exec('CREATE TABLE IF NOT EXISTS topic_requests(day TEXT,topic TEXT,total INTEGER NOT NULL,PRIMARY KEY(day,topic))')
 function request(key,day=moscow()){
  if(!topics.some(t=>t.key===key))return false
  db.prepare('INSERT INTO topic_requests VALUES(?,?,1) ON CONFLICT(day,topic) DO UPDATE SET total=total+1').run(day,key)
  db.prepare('DELETE FROM topic_requests WHERE day<?').run(step(day,-89))
  return true
 }
 function dashboard(list,reserve,day){
  const demand=db.prepare('SELECT topic,sum(total) n90,sum(CASE WHEN day>=? THEN total ELSE 0 END) n28 FROM topic_requests WHERE day BETWEEN ? AND ? GROUP BY topic ORDER BY n28 DESC,n90 DESC')
   .all(step(day,-27),step(day,-89),day).map(r=>({...r,title:topics.find(t=>t.key===r.topic)?.title}))
  const numbers=list.filter(a=>Number(a.id)>=1&&Number(a.id)<=100).sort((a,b)=>a.id-b.id)
  const paths=numbers.map(publicPath)
  const batches=[]
  for(let i=0;i<100;i+=10){
   const items=numbers.filter(a=>+a.id>i&&+a.id<=i+10).map(a=>{
    const missing=[]
    if(!a.query?.trim())missing.push('запрос')
    if(!a.author?.trim())missing.push('автор')
    if(!a.sourceNote||!a.sourceBy)missing.push('сверка источника')
    if(!numbers.some(n=>n.id===a.next&&n.id!==a.id)||!a.linksOK)missing.push('ссылки и действие')
    if(paths.indexOf(publicPath(a))!==paths.lastIndexOf(publicPath(a)))missing.push('адрес')
    if(a.online?.rev!==a.rev&&a.scheduled?.rev!==a.rev||!a.rev)missing.push('выпуск этой версии')
    if(!a.reviewDate)missing.push('дата анализа')
    return {...a,issues:missing,reviewDue:a.reviewDate&&a.reviewDate<=day}
   })
   batches.push({start:i+1,end:i+10,items,ready:items.filter(a=>!a.issues.length).length})
  }
  return {demand,batches,paused:reserve.days<7||reserve.notes<7||batches.some(b=>b.ready<10)}
 }
 return {request,dashboard}
}
