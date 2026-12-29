import {formats} from './formats.mjs'
import express from 'express'
import {rateLimit} from 'express-rate-limit'
import {moscow,step,validDay} from './readings.mjs'
import {fileURLToPath} from 'node:url'
import {styles,plan,prepareSeries} from './series-data.mjs'

const root='/articles/series'
function rights(user,can){
 const priest=can('priestArticles')
 const edit=priest||can('editArticles'),review=priest||can('reviewArticles'),publish=priest||can('publishArticles')
 return {edit,review,publish,combined:edit&&review&&publish,withdraw:user.role==='admin',media:can('editArticles')}
}

export function series({shell,app,admin,staff,db,mail,origin,maintenance,workstation,transaction}){
 transaction(()=>prepareSeries(db))
 const find=db.prepare(`SELECT w.*,s.links,p.rev AS online,p.date AS releasedOn,p.body AS releasedBody
  FROM series_work w LEFT JOIN series_sources s USING(id)
  LEFT JOIN series_public p ON p.id=w.id AND p.body IS NOT NULL WHERE w.id=?`)
 function item(p){
  const row={...p,...find.get(p.id)}
  row.sources=JSON.parse(row.links||'[]')
  if(row.id==='L05'&&row.links)row.title='Как проверить объявление о встрече'
  const [need,context,alternative]=formats[p.id[0]]
  Object.assign(row,{need,context,alternative,duration:row.body.trim()?Math.ceil(row.body.trim().split(/\s+/).length/150):0})
  row.todo=[]
  if(!row.checked)row.todo.push('текст')
  if(!row.reviewer)row.todo.push('согласование')
  if(p.minutes&&!row.audio)row.todo.push('запись')
  row.textReady=!!row.body.trim()&&!!row.checked&&!!row.reviewer&&(p.id!=='L02'||!!row.image)
  if(p.id==='L02'&&!row.image)row.todo.push('ракурс и подпись')
  return row
 }
 const published=r=>r.online!=null&&r.textReady&&r.date===r.releasedOn&&r.body===r.releasedBody
 // The public list, navigation and issue page all use the same frozen text.
 const released=db.prepare("SELECT id,title,body,date,rev FROM series_public WHERE body IS NOT NULL AND date<=? ORDER BY date DESC,id")
 function live(){
  return released.all(moscow()).flatMap(row=>{
   const p=plan.find(p=>p.id===row.id)
   return p&&row.body.trim()?[{...p,...row}]:[]
  })
 }
 function page(res,r,preview,thanks=false){
  const parts=r.body.trim().split(/\n\s*\n/).map(text=>({text,heading:text.length<90&&
   (/^(Пн|Вт|Ср|Чт|Пт|Сб|Вс),/.test(text)||!/[.!?…»]$/.test(text)&&!text.includes('\n'))}))
  const next=preview?null:live().find(a=>a.id===r.link.split(' ')[0])
  res.set({'X-Robots-Tag':'noindex','Referrer-Policy':'no-referrer','Cache-Control':'private, no-store'})
  res.render('issue',{canonical:origin+'/materials/?edition='+r.id,r,parts,preview,next,thanks,news:mail.enabled})
 }
 app.get('/issue.css',(req,res)=>res.sendFile(fileURLToPath(new URL('./issue.css',import.meta.url))))
 app.get('/materials/',(req,res,next)=>{
  if(!Object.hasOwn(req.query,'edition'))return next()
  const r=live().find(a=>a.id===req.query.edition)
  if(!r)return res.sendStatus(404)
  page(res,r,false,req.query.thanks==='1')
 })
 app.post('/materials/feedback',rateLimit({limit:12,windowMs:900000}),express.urlencoded({extended:false,limit:'1kb'}),(req,res)=>{
  if(maintenance||req.get('origin')!==origin)return res.sendStatus(403)
  const {edition,answer,adult}=req.body||{}
  if(adult!=='yes'||!['useful','continue','difficult'].includes(answer)||!live().some(r=>r.id===edition))return res.sendStatus(400)
  db.prepare('INSERT INTO format_feedback VALUES(?,?,?,1) ON CONFLICT(day,kind,answer) DO UPDATE SET n=n+1').run(moscow(),edition[0],answer)
  res.redirect(303,'/materials/?edition='+edition+'&thanks=1')
 })
 admin.get(root+'/preview/:id',(req,res)=>{
  if(!staff.view('articles',req.user).can('articles'))return res.sendStatus(403)
  const p=plan.find(a=>a.id===req.params.id)
  if(!p||!item(p).body.trim())return res.sendStatus(404)
  page(res,item(p),true)
 })
 admin.get(root,(req,res)=>{
  const {can}=staff.view('articles',req.user)
  if(!can('articles'))return res.sendStatus(403)
  const rows=plan.map(item).sort((a,b)=>a.date.localeCompare(b.date))
  const card=rows.find(p=>p.id===req.query.id)
  if(req.query.id&&!card)return res.sendStatus(404)
  const feedback=db.prepare('SELECT kind,answer,sum(n) n90,sum(CASE WHEN day>=? THEN n ELSE 0 END) n28 FROM format_feedback WHERE day BETWEEN ? AND ? GROUP BY kind,answer').all(step(moscow(),-27),step(moscow(),-89),moscow())
  res.render('series',{...shell(req.user),section:'articles',feedback,published,rows,card,styles,can,workstation,
   rights:rights(req.user,can),today:moscow(),csrf:req.user.csrf,q:req.query})
 })
 const update=db.prepare(`UPDATE series_work SET checkedBy=?,checkedAt=?,date=?,body=?,checked=?,reviewer=?,audio=?,image=?,rev=rev+1
  WHERE id=? AND rev=?`)
 const release=db.prepare('INSERT OR REPLACE INTO series_public(id,rev,stamp,body,date,title) VALUES(?,?,?,?,?,?)')
 const remove=db.prepare('DELETE FROM series_public WHERE id=?')
 function change(r,b,actor){
  if(String(r.rev)!==b.rev)return 409
  const action=b.action,now=moscow()
  const reset=()=>Object.assign(r,{checked:0,checkedBy:'',checkedAt:'',reviewer:'',audio:'',image:0})
  const check=()=>Object.assign(r,{checked:1,checkedBy:actor,checkedAt:now})
  if(action==='save'||action==='approvePublish'){
   if(typeof b.body!=='string'||b.body.length>30000||!validDay(b.date))return 400
   const body=b.body.replace(/\r\n?/g,'\n')
   if(body!==r.body||b.date!==r.date){
    reset()
    Object.assign(r,{body,date:b.date})
   }else if(action==='save')return 303
   if(action==='approvePublish'){
    if(!r.body.trim()||r.id==='L02'&&!r.image)return 400
    check()
    r.reviewer=actor
    r.textReady=true
   }
  }else if(action==='check'&&r.body.trim()&&!r.checked)check()
  else if(action==='approve'&&r.checked&&!r.reviewer)r.reviewer=actor
  else if(action==='return'&&r.checked)reset()
  else if(action==='image'&&r.id==='L02')r.image=1-r.image
  else if(action==='audio'&&r.minutes&&r.reviewer&&typeof b.audio==='string'&&b.audio.length<=200)r.audio=b.audio.trim()
  else if(!['publish','withdraw'].includes(action))return 400
  const publishing=action==='publish'||action==='approvePublish'
  if(publishing&&(!r.textReady||r.date>now||b.confirm!=='yes'||published(r)))return 400
  if(action==='withdraw'&&(r.online==null||b.confirm!=='yes'))return 400
  if(!update.run(r.checkedBy,r.checkedAt,r.date,r.body,r.checked,r.reviewer,r.audio,r.image,r.id,r.rev).changes)return 409
  if(publishing)release.run(r.id,r.rev+1,Date.now(),r.body,r.date,r.title)
  if(action==='withdraw')remove.run(r.id)
  return 303
 }
 admin.post(root,(req,res)=>{
  const {can}=staff.view('articles',req.user),b=req.body||{}
  const a=rights(req.user,can)
  const actions=new Map([['save',a.edit],['check',a.edit],['approve',a.review],['return',a.review],
   ['image',a.media],['audio',a.media],['publish',a.publish],['withdraw',a.withdraw],['approvePublish',a.combined]])
  if(!can('articles')||b.csrf!==req.user.csrf||!actions.get(b.action))return res.sendStatus(403)
  const p=plan.find(p=>p.id===b.id)
  if(!p)return res.sendStatus(404)
  let result
  transaction(()=>{result=change(item(p),b,req.user.email||'Администратор')})
  if(result===409)return res.status(409).send('Версия изменилась. Откройте карточку заново.')
  if(result!==303)return res.status(result).send('Проверьте текст, дату и подтверждения. Изменения не сохранены.')
  if(['publish','withdraw','approvePublish'].includes(b.action))staff.record('content',req.user.email)
  res.redirect(303,'/admin'+root+'?id='+p.id)
 })
 return ()=>live().map(({id,series,title,body,format})=>({id,title,body,format,series,answer:series+' '+format}))
}
