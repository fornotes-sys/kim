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
 const find=db.prepare(`SELECT w.*,s.links,p.rev AS online,p.date AS releasedOn,p.body AS releasedBody,
   p.version AS onlineVersion,v.version,coalesce(v.editor,'') AS editor,v.editedAt
  FROM series_work w LEFT JOIN series_sources s USING(id)
  LEFT JOIN series_versions v ON v.id=w.id AND v.version=(SELECT max(version) FROM series_versions WHERE id=w.id)
  LEFT JOIN series_public p ON p.id=w.id AND p.body IS NOT NULL WHERE w.id=?`)
 const readBy=db.prepare('SELECT actor,stamp FROM series_reads WHERE id=? AND version=? ORDER BY stamp,actor')
 const earlier=db.prepare('SELECT version,date,body,editor,editedAt FROM series_versions WHERE id=? AND version<? ORDER BY version DESC')
 const published=r=>r.online!=null&&r.textReady&&r.version===r.onlineVersion&&r.date===r.releasedOn&&r.body===r.releasedBody
 function item(p,actor){
  const row={...p,...find.get(p.id)}
  row.version??=1
  row.readers=readBy.all(row.id,row.version)
  row.read=row.readers.some(reader=>reader.actor===actor)
  row.sources=JSON.parse(row.links||'[]')
  if(row.id==='L05'&&row.links)row.title='Как проверить объявление о встрече'
  const [need,context,alternative]=formats[p.id[0]]
  Object.assign(row,{need,context,alternative,duration:row.body.trim()?Math.ceil(row.body.trim().split(/\s+/).length/150):0})
  row.todo=[]
  if(!row.checked)row.todo.push('текст')
  if(!row.reviewer)row.todo.push('согласование')
  if(p.minutes&&!row.audio)row.todo.push('запись')
  row.textReady=!!row.body.trim()&&!!row.checked&&!!row.reviewer&&(p.id!=='L02'||!!row.image)
  row.current=published(row)
  if(p.id==='L02'&&!row.image)row.todo.push('ракурс и подпись')
  return row
 }
 const queue=actor=>plan.map(p=>item(p,actor)).sort((a,b)=>a.date.localeCompare(b.date))
 // The public list, navigation and issue page all use the same frozen text.
 const released=db.prepare("SELECT id,title,body,date,rev FROM series_public WHERE body IS NOT NULL AND date<=? ORDER BY date DESC,id")
 function live(){
  return released.all(moscow()).flatMap(row=>{
   const p=plan.find(p=>p.id===row.id)
   return p&&row.body.trim()?[{...p,...row}]:[]
  })
 }
 function page(res,r,preview,thanks=false,csrf=null){
  const parts=r.body.trim().split(/\n\s*\n/).map(text=>({text,heading:text.length<90&&
   (/^(Пн|Вт|Ср|Чт|Пт|Сб|Вс),/.test(text)||!/[.!?…»]$/.test(text)&&!text.includes('\n'))}))
  const next=preview?null:live().find(a=>a.id===r.link.split(' ')[0])
  res.set({'X-Robots-Tag':'noindex','Referrer-Policy':'same-origin','Cache-Control':'private, no-store'})
  res.render('issue',{canonical:origin+'/materials/?edition='+r.id,r,parts,preview,csrf,next,thanks,news:mail.enabled})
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
  const row=p&&item(p,req.user.email)
  if(!row?.body.trim())return res.sendStatus(404)
  page(res,row,true,false,req.user.csrf)
 })
 admin.get(root,(req,res)=>{
  const {can}=staff.view('articles',req.user)
  if(!can('articles'))return res.sendStatus(403)
  const rows=queue(req.user.email)
  const card=rows.find(p=>p.id===req.query.id)
  if(req.query.id&&!card)return res.sendStatus(404)
  const history=card?earlier.all(card.id,card.version).map(v=>({...v,readers:readBy.all(card.id,v.version)})):[]
  const feedback=db.prepare('SELECT kind,answer,sum(n) n90,sum(CASE WHEN day>=? THEN n ELSE 0 END) n28 FROM format_feedback WHERE day BETWEEN ? AND ? GROUP BY kind,answer').all(step(moscow(),-27),step(moscow(),-89),moscow())
  res.render('series',{...shell(req.user),section:'articles',feedback,published,rows,card,history,styles,can,workstation,
   rights:rights(req.user,can),today:moscow(),csrf:req.user.csrf,q:req.query})
 })
 const update=db.prepare(`UPDATE series_work SET checkedBy=?,checkedAt=?,date=?,body=?,checked=?,reviewer=?,audio=?,image=?,rev=rev+1
  WHERE id=? AND rev=?`)
 const release=db.prepare('INSERT OR REPLACE INTO series_public(id,rev,stamp,body,date,title,version) VALUES(?,?,?,?,?,?,?)')
 const remove=db.prepare('DELETE FROM series_public WHERE id=?')
 const mark=db.prepare('INSERT INTO series_reads(id,version,actor,stamp) VALUES(?,?,?,?) ON CONFLICT(id,version,actor) DO NOTHING')
 const previous=db.prepare('SELECT body,date FROM series_versions WHERE id=? AND version=?')
 const append=db.prepare(`INSERT INTO series_versions(id,version,date,body,editor,editedAt)
  SELECT ?,coalesce(max(version),0)+1,?,?,?,? FROM series_versions WHERE id=? RETURNING version`)
 function change(r,b,actor){
  if(String(r.rev)!==b.rev)return 409
  const action=b.action,now=moscow()
  // Reading is personal and must not invalidate another employee's open form.
  if(action==='read'){
   if(!r.body.trim())return 400
   mark.run(r.id,r.version,actor,Date.now())
   return 303
  }
  let edited=false
  const reset=()=>Object.assign(r,{checked:0,checkedBy:'',checkedAt:'',reviewer:'',audio:'',image:0})
  const check=()=>Object.assign(r,{checked:1,checkedBy:actor,checkedAt:now})
  if(action==='restore'){
   if(b.confirm!=='yes'||typeof b.version!=='string'||!/^[1-9]\d*$/.test(b.version)||Number(b.version)>=r.version)return 400
   const snapshot=previous.get(r.id,Number(b.version))
   if(!snapshot||snapshot.body===r.body&&snapshot.date===r.date)return 400
   reset()
   Object.assign(r,snapshot)
   edited=true
  }else if(action==='save'||action==='approvePublish'){
   if(typeof b.body!=='string'||b.body.length>30000||!validDay(b.date))return 400
   const body=b.body.replace(/\r\n?/g,'\n')
   if(body!==r.body||b.date!==r.date){
    reset()
    Object.assign(r,{body,date:b.date})
    edited=true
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
  if(publishing&&(!r.textReady||r.date>now||b.confirm!=='yes'||!edited&&published(r)))return 400
  if(action==='withdraw'&&(r.online==null||b.confirm!=='yes'))return 400
  if(!update.run(r.checkedBy,r.checkedAt,r.date,r.body,r.checked,r.reviewer,r.audio,r.image,r.id,r.rev).changes)return 409
  const stamp=Date.now()
  if(edited)r.version=append.get(r.id,r.date,r.body,actor,stamp,r.id).version
  if(action==='approve'||action==='approvePublish')mark.run(r.id,r.version,actor,stamp)
  if(publishing)release.run(r.id,r.rev+1,stamp,r.body,r.date,r.title,r.version)
  if(action==='withdraw')remove.run(r.id)
  return 303
 }
 admin.post(root,(req,res)=>{
  const {can}=staff.view('articles',req.user),b=req.body||{}
  const a=rights(req.user,can)
  const actions=new Map([['read',true],['restore',a.edit],['save',a.edit],['check',a.edit],['approve',a.review],['return',a.review],
   ['image',a.media],['audio',a.media],['publish',a.publish],['withdraw',a.withdraw],['approvePublish',a.combined]])
  if(!can('articles')||b.csrf!==req.user.csrf||!actions.get(b.action))return res.sendStatus(403)
  const p=plan.find(p=>p.id===b.id)
  if(!p)return res.sendStatus(404)
  let result
  transaction(()=>{result=change(item(p),b,req.user.email||'Администратор')})
  if(result===409)return res.status(409).send('Версия изменилась. Откройте карточку заново.')
  if(result!==303)return res.status(result).send('Проверьте текст, дату и подтверждения. Изменения не сохранены.')
  if(['publish','withdraw','approvePublish'].includes(b.action))staff.record('content',req.user.email)
  const params=new URLSearchParams({id:p.id})
  for(const key of ['f','s','find','sort']){
   const value=req.query[key]
   if(typeof value==='string'&&value&&value.length<=120)params.set(key,value)
  }
  res.redirect(303,'/admin'+root+'?'+params)
 })
 const editions=()=>live().map(({id,series,title,body,format})=>({id,title,body,format,series,answer:series+' '+format}))
 editions.queue=queue
 editions.applyProof=(id,version,body,actor)=>{
  const p=plan.find(p=>p.id===id)
  if(!db.isTransaction||!p||typeof actor!=='string'||!actor.trim()||
   typeof body!=='string'||body.length>30000||!body.isWellFormed()||body.includes('\0'))throw Error('Проверьте правку выпуска.')
  const r=item(p),clean=s=>s.replace(/\r\n?/g,'\n').trim()
  const text=clean(body)
  if(r.version!==version||!r.body.trim()||!text||text===clean(r.body))throw Error('Проверьте текст и версию выпуска.')
  // Use the ordinary save action, never an action, date or approval from the file.
  if(change(r,{action:'save',rev:String(r.rev),date:r.date,body:text},actor)!==303)throw Error('Правка выпуска не сохранена.')
  return id
 }
 return editions
}
