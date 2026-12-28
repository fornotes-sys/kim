import {readFileSync} from 'node:fs'
const read=name=>readFileSync(new URL('../project/adults-90/'+name,import.meta.url),'utf8')
const {drafts,styles}=JSON.parse(read('month.json'))
const plan=read('releases.tsv').trim().split(/\r?\n/).slice(1).map(line=>{
 const [id,,date,,series,title,format,brief,,reading,link,condition,reviewers,,minutes]=line.split('\t')
 return {id,date:date.split('.').reverse().join('-'),series,title,format,brief,reading,link,condition,reviewers,minutes:+minutes}
})
const root='/articles/series'
export function series({admin,staff,db}){
 db.exec(`CREATE TABLE IF NOT EXISTS series_work(
 id TEXT PRIMARY KEY,date TEXT,body TEXT,checked INTEGER DEFAULT 0,
 reviewer TEXT DEFAULT '',audio TEXT DEFAULT '',image INTEGER DEFAULT 0,rev INTEGER DEFAULT 0)`)
 const init=db.prepare('INSERT OR IGNORE INTO series_work(id,date,body) VALUES(?,?,?)')
 for(const p of plan)init.run(p.id,p.date,drafts[p.id]||'')
 const find=db.prepare('SELECT * FROM series_work WHERE id=?')
 function item(p){
  const row={...p,...find.get(p.id)}
  row.todo=[]
  if(!row.checked)row.todo.push('текст')
  if(!row.reviewer)row.todo.push('согласование')
  if(p.minutes&&!row.audio)row.todo.push('запись')
  row.textReady=!!row.checked&&!!row.reviewer&&(p.id!=='L02'||!!row.image)
  if(p.id==='L02'&&!row.image)row.todo.push('ракурс и подпись')
  return row
 }
 admin.get(root,(req,res)=>{
  const {can}=staff.view('articles',req.user)
  if(!can('articles'))return res.sendStatus(403)
  const rows=plan.map(item).sort((a,b)=>a.date.localeCompare(b.date))
  const card=rows.find(p=>p.id===req.query.id)
  if(req.query.id&&!card)return res.sendStatus(404)
  res.render('series',{rows,card,styles,can,csrf:req.user.csrf,q:req.query})
 })
 admin.post(root,(req,res)=>{
  const {can}=staff.view('articles',req.user),b=req.body||{}
  if(!can('articles')||b.csrf!==req.user.csrf||!can(['approve','return'].includes(b.action)?'reviewArticles':'editArticles'))return res.sendStatus(403)
  const p=plan.find(p=>p.id===b.id)
  if(!p)return res.sendStatus(404)
  const r=item(p)
  if(String(r.rev)!==b.rev)return res.status(409).send('Версия изменилась. Откройте карточку заново.')
  if(b.action==='save'){
   if(typeof b.body!=='string'||b.body.length>30000||typeof b.date!=='string'||!/^\d{4}-\d\d-\d\d$/.test(b.date)||!Number.isFinite(Date.parse(b.date))||new Date(b.date).toISOString().slice(0,10)!==b.date)return res.sendStatus(400)
   if(b.body!==r.body||b.date!==r.date)Object.assign(r,{body:b.body,date:b.date,checked:0,reviewer:'',audio:'',image:0})
  }else if(b.action==='check'&&r.body.trim())r.checked=1
  else if(b.action==='approve'&&r.checked)r.reviewer=req.user.email||'Администратор'
  else if(b.action==='return')Object.assign(r,{checked:0,reviewer:'',audio:'',image:0})
  else if(b.action==='image'&&r.id==='L02')r.image=1-r.image
  else if(b.action==='audio'&&r.minutes&&r.reviewer&&typeof b.audio==='string'&&b.audio.length<=200)r.audio=b.audio.trim()
  else return res.sendStatus(400)
  const result=db.prepare('UPDATE series_work SET date=?,body=?,checked=?,reviewer=?,audio=?,image=?,rev=rev+1 WHERE id=? AND rev=?').run(r.date,r.body,r.checked,r.reviewer,r.audio,r.image,r.id,r.rev)
  if(!result.changes)return res.sendStatus(409)
  res.redirect(303,'/admin'+root+'?id='+r.id)
 })
}
