import {formats} from './formats.mjs'
import express from 'express'
import {rateLimit} from 'express-rate-limit'
import {moscow,step} from './readings.mjs'
import {fileURLToPath} from 'node:url'
import {readFileSync} from 'node:fs'
const read=name=>readFileSync(new URL('../project/adults-90/'+name,import.meta.url),'utf8')
const {drafts,styles}=JSON.parse(read('month.json'))
const plan=read('releases.tsv').trim().split(/\r?\n/).slice(1).map(line=>{
 const [id,,date,,series,title,format,brief,,reading,link,condition,reviewers,,minutes]=line.split('\t')
 return {id,date:date.split('.').reverse().join('-'),series,title,format,brief,reading,link,condition,reviewers,minutes:+minutes}
})
const root='/articles/series'
export function series({shell,app,admin,staff,db,mail,origin,maintenance}){
 db.exec(`CREATE TABLE IF NOT EXISTS series_work(
 id TEXT PRIMARY KEY,date TEXT,body TEXT,checked INTEGER DEFAULT 0,
 reviewer TEXT DEFAULT '',audio TEXT DEFAULT '',image INTEGER DEFAULT 0,rev INTEGER DEFAULT 0)`)
 const columns=db.prepare('PRAGMA table_info(series_work)').all()
 if(!columns.some(c=>c.name==='checkedBy'))db.exec("ALTER TABLE series_work ADD COLUMN checkedBy TEXT DEFAULT ''")
 if(!columns.some(c=>c.name==='checkedAt'))db.exec("ALTER TABLE series_work ADD COLUMN checkedAt TEXT DEFAULT ''")
 const init=db.prepare('INSERT OR IGNORE INTO series_work(id,date,body) VALUES(?,?,?)')
 for(const p of plan)init.run(p.id,p.date,drafts[p.id]||'')
 const find=db.prepare('SELECT * FROM series_work WHERE id=?')
 function item(p){
  const row={...p,...find.get(p.id)}
  const [need,context,alternative]=formats[p.id[0]]
  Object.assign(row,{need,context,alternative,duration:row.body.trim()?Math.ceil(row.body.trim().split(/\s+/).length/150):0})
  row.todo=[]
  if(!row.checked)row.todo.push('текст')
  if(!row.reviewer)row.todo.push('согласование')
  if(p.minutes&&!row.audio)row.todo.push('запись')
  row.textReady=!!row.checked&&!!row.reviewer&&(p.id!=='L02'||!!row.image)
  if(p.id==='L02'&&!row.image)row.todo.push('ракурс и подпись')
  return row
 }
 db.exec(`CREATE TABLE IF NOT EXISTS series_public(id TEXT PRIMARY KEY,rev INTEGER,stamp INTEGER);
 CREATE TABLE IF NOT EXISTS format_feedback(day TEXT,kind TEXT,answer TEXT,n INTEGER,PRIMARY KEY(day,kind,answer))`)
 const released=db.prepare('SELECT rev FROM series_public WHERE id=?')
 const published=r=>r.textReady&&r.date<=moscow()&&released.get(r.id)?.rev===r.rev
 const live=()=>plan.map(item).filter(published).sort((a,b)=>b.date.localeCompare(a.date))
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
  res.render('series',{...shell(req.user),section:'articles',feedback,published,rows,card,styles,can,csrf:req.user.csrf,q:req.query})
 })
 admin.post(root,(req,res)=>{
  const {can}=staff.view('articles',req.user),b=req.body||{}
  if(!can('articles')||b.csrf!==req.user.csrf||!can(['publish','withdraw'].includes(b.action)?'publishArticles':['approve','return'].includes(b.action)?'reviewArticles':'editArticles'))return res.sendStatus(403)
  if(b.action==='withdraw'&&req.user.role!=='admin')return res.sendStatus(403)
  const p=plan.find(p=>p.id===b.id)
  if(!p)return res.sendStatus(404)
  const r=item(p)
  if(String(r.rev)!==b.rev)return res.status(409).send('Версия изменилась. Откройте карточку заново.')
  if(b.action==='publish'||b.action==='withdraw'){
   if(b.action==='withdraw'&&!published(r))return res.sendStatus(400)
   if(b.action==='publish'&&(!r.textReady||r.date>moscow()||b.confirm!=='yes'||published(r)))return res.sendStatus(400)
   const result=db.prepare('UPDATE series_work SET rev=rev+1 WHERE id=? AND rev=?').run(r.id,r.rev)
   if(!result.changes)return res.sendStatus(409)
   if(b.action==='publish')db.prepare('INSERT OR REPLACE INTO series_public VALUES(?,?,?)').run(r.id,r.rev+1,Date.now())
   else db.prepare('DELETE FROM series_public WHERE id=?').run(r.id)
   staff.record('content',req.user.email)
   return res.redirect(303,'/admin'+root+'?id='+r.id)
  }
  if(published(r))return res.status(409).send('Сначала снимите выпуск с сайта.')
  if(b.action==='save'){
   if(typeof b.body!=='string'||b.body.length>30000||typeof b.date!=='string'||!/^\d{4}-\d\d-\d\d$/.test(b.date)||!Number.isFinite(Date.parse(b.date))||new Date(b.date).toISOString().slice(0,10)!==b.date)return res.sendStatus(400)
   if(b.body!==r.body||b.date!==r.date)Object.assign(r,{body:b.body,date:b.date,checked:0,reviewer:'',audio:'',image:0})
  }else if(b.action==='check'&&r.body.trim())r.checked=1
  else if(b.action==='approve'&&r.checked)r.reviewer=req.user.email||'Администратор'
  else if(b.action==='return')Object.assign(r,{checked:0,reviewer:'',audio:'',image:0})
  else if(b.action==='image'&&r.id==='L02')r.image=1-r.image
  else if(b.action==='audio'&&r.minutes&&r.reviewer&&typeof b.audio==='string'&&b.audio.length<=200)r.audio=b.audio.trim()
  else return res.sendStatus(400)
  if(b.action==='check'){r.checkedBy=req.user.email||'Администратор';r.checkedAt=moscow()}
  if(!r.checked){r.checkedBy='';r.checkedAt=''}
  const result=db.prepare('UPDATE series_work SET checkedBy=?,checkedAt=?,date=?,body=?,checked=?,reviewer=?,audio=?,image=?,rev=rev+1 WHERE id=? AND rev=?').run(r.checkedBy,r.checkedAt,r.date,r.body,r.checked,r.reviewer,r.audio,r.image,r.id,r.rev)
  if(!result.changes)return res.sendStatus(409)
  res.redirect(303,'/admin'+root+'?id='+r.id)
 })
 return ()=>live().map(({id,series,title,body,format})=>({id,title,body,format,series,answer:series+' '+format}))
}
