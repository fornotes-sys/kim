import {topics,publicPath} from './topics.mjs'
import {step,moscow,validDay} from './readings.mjs'

const pilotIds=[...Array.from({length:12},(_,i)=>i+1),23,25,66,75]
export const rules=['rule-short','rule-morning','rule-evening','rule-thanks']
export const fullRules=['full-morning','full-evening','full-communion','full-thanks']
export const bookIds=['prayerbook',...rules,...fullRules]
const isBook=id=>bookIds.includes(id)
export const guarded=id=>(Number(id)>50&&Number(id)<=100)||isBook(id)
export const needsChecks=id=>Number(id)>0||isBook(id)

// Keep the card, queue and server-side release checks in agreement. The date
// is compared to the intended Moscow publication day, not the editor's clock.
export function editorialIssues(a,day){
 const issues=[]
 if(!a.author?.trim())issues.push('автор')
 if(!a.answer?.trim())issues.push('краткий ответ')
 if(!a.seo?.trim())issues.push('заголовок для поиска')
 if(!needsChecks(a.id))return issues
 if(!a.sourceNote?.trim()||!a.sourceBy)issues.push('сверка источника')
 if(!a.rightsNote?.trim()||!a.rightsBy)issues.push('право на публикацию')
 if(!a.linksOK)issues.push('ссылки и действие')
 if(!a.responsible?.trim())issues.push('ответственный за выпуск')
 if(!validDay(a.reviewDate)||a.reviewDate<=day)issues.push('дата разбора после выпуска')
 return issues
}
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
  const collection=list.filter(a=>needsChecks(a.id))
  const paths=collection.map(publicPath)
  const cards=collection.map(a=>{
   const release=a.rev&&[a.online,a.scheduled].find(r=>r?.rev===a.rev)
   const issues=editorialIssues(a,release?moscow(new Date(release.due)):day)
   if(!a.query?.trim())issues.push('запрос')
   if(!collection.some(n=>n.id===a.next&&n.id!==a.id))issues.push('связанный материал')
   if(paths.indexOf(publicPath(a))!==paths.lastIndexOf(publicPath(a)))issues.push('адрес')
   if(guarded(a.id)&&!a.permit)issues.push('допуск владельца')
   if(a.stage!=='approved'||!a.reviewer||!a.checked)issues.push('богословская проверка')
   if(!release)issues.push('выпуск этой версии')
   return {...a,issues,reviewDue:a.reviewDate&&a.reviewDate<=day}
  })
  const numbers=cards.filter(a=>Number(a.id)>=1&&Number(a.id)<=100).sort((a,b)=>a.id-b.id)
  const pilot=numbers.filter(a=>pilotIds.includes(+a.id)),books=cards.filter(a=>isBook(a.id))
  const batches=[]
  for(let i=0;i<100;i+=10){
   const items=numbers.filter(a=>+a.id>i&&+a.id<=i+10)
   batches.push({start:i+1,end:i+10,items,ready:items.filter(a=>!a.issues.length).length})
  }
  return {demand,batches,pilot,books,paused:reserve.days<7||reserve.notes<7||batches.some(b=>b.ready<10)}
 }
 return {request,dashboard}
}
