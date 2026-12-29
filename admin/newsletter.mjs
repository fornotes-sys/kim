import {revision} from './privacy.mjs'
import express from 'express'
import {rateLimit} from 'express-rate-limit'
import {DatabaseSync} from 'node:sqlite'

export const channels={
 news:'Новости прихода',
 family:'Семейные выпуски и занятия дома',
 opening:'Одно письмо, когда появится помещение для встреч'
}
const label=keys=>keys.map(k=>channels[k]).join(' · ')
const day=86400000
export function newsletter({app,admin,db,file,mail,encrypt,decrypt,token,origin,hash,record,can,current,sources,address}){
 // This file is deliberately independent of the content restore point.
 const store=new DatabaseSync(file)
 store.exec(`PRAGMA busy_timeout=3000;
 CREATE TABLE IF NOT EXISTS pending(person TEXT PRIMARY KEY,email TEXT,source TEXT,requested INTEGER,code TEXT UNIQUE,topics TEXT);
 CREATE TABLE IF NOT EXISTS optins(id TEXT PRIMARY KEY,person TEXT,topic TEXT,email TEXT,source TEXT,requested INTEGER,confirmed INTEGER,stop TEXT UNIQUE,UNIQUE(person,topic));
 CREATE TABLE IF NOT EXISTS receipt(person TEXT,topic TEXT,stamp INTEGER,reason TEXT);
 CREATE TABLE IF NOT EXISTS bulletin(id TEXT PRIMARY KEY,topic TEXT,subject TEXT,body TEXT,created INTEGER);
 CREATE TABLE IF NOT EXISTS delivery(issue TEXT,person TEXT,stamp INTEGER,status TEXT,PRIMARY KEY(issue,person));`)
 for(const table of ['pending','optins']){
  if(!store.prepare('PRAGMA table_info('+table+')').all().some(col=>col.name==='consent_version')){
   store.exec('ALTER TABLE '+table+' ADD COLUMN consent_version TEXT')
  }
 }
 const run=(sql,...args)=>store.prepare(sql).run(...args)
 const one=(sql,...args)=>store.prepare(sql).get(...args)
 const all=(sql,...args)=>store.prepare(sql).all(...args)
 const atomic=fn=>{
  store.exec('BEGIN IMMEDIATE')
  try{const r=fn();store.exec('COMMIT');return r}
  catch(e){store.exec('ROLLBACK');throw e}
 }
 const active=(where='',...params)=>all('SELECT * FROM optins '+where+' ORDER BY confirmed DESC',...params).map(c=>({...c,email:decrypt(c.email)}))
 const stop=(id,reason)=>atomic(()=>{
  const c=one('SELECT * FROM optins WHERE id=?',id)
  if(!c)return false
  run('INSERT INTO receipt VALUES(?,?,?,?)',c.person,c.topic,Date.now(),reason)
  if(reason!=='completed')run('DELETE FROM pending WHERE person=?',c.person)
  run('DELETE FROM optins WHERE id=?',id)
  return true
 })
 const counts=()=>all(`SELECT b.id,b.topic,b.subject,b.created,
 count(d.person) attempted,sum(CASE WHEN d.status='accepted' THEN 1 ELSE 0 END) accepted
 FROM bulletin b LEFT JOIN delivery d ON b.id=d.issue GROUP BY b.id ORDER BY b.created DESC LIMIT 20`)
 function view(user){
  if(user.bulletin?.until<Date.now())delete user.bulletin
  return {contacts:active(),channels,issues:counts(),preview:user.bulletin,
   legacy:db.prepare('SELECT count(*) n FROM contacts WHERE confirmed IS NOT NULL').get().n}
 }
 const permit=(req,right)=>req.user&&current(req.user)&&can(req.user,'contacts')&&can(req.user,right)
 admin.get('/contacts.csv',(req,res)=>{
  if(!permit(req,'exportCSV'))return res.sendStatus(403)
  const topic=req.query.topic??'news'
  if(!['news','family'].includes(topic))return res.sendStatus(400)
  const rows=active('WHERE topic=?',topic).map(c=>[c.email,channels[c.topic],sources[c.source],new Date(c.confirmed).toISOString(),origin+'/unsubscribe/'+c.stop]
   .map(v=>'"'+(/^[=+@-]/.test(v)?"'":'')+v.replaceAll('"','""')+'"').join(';'))
  res.attachment('contacts.csv').type('text/csv').send('\ufeffПочта;Тема;Источник;Подтверждение UTC;Ссылка отписки\r\n'+rows.join('\r\n'))
 })
 function reply(res,message,button=''){
  res.set({'X-Robots-Tag':'noindex','Cache-Control':'no-store','Referrer-Policy':'no-referrer','Content-Security-Policy':"default-src 'none'; style-src 'self'; form-action 'self'; frame-ancestors 'none'"}).render('subscription',{message,button})
 }
 const expire=()=>{
  run('DELETE FROM pending WHERE requested<=?',Date.now()-day)
  db.prepare('DELETE FROM contacts WHERE confirmed IS NULL AND requested<=?').run(Date.now()-day)
 }
 expire()
 setInterval(expire,3600000).unref()
 app.post('/subscribe',rateLimit({limit:30,windowMs:900000}),express.urlencoded({extended:false,limit:'3kb'}),async(req,res)=>{
  if(!mail.enabled||req.get('origin')!==origin)return res.sendStatus(403)
  const {email,source,consent,adult,topic}=req.body||{}
  const topics=[...new Set([topic].flat())]
  if(consent!==revision)return reply(res.status(400),'Обновите страницу, прочитайте условия подписки и подтвердите согласие.')
  if(!address(email)||adult!=='yes'||typeof source!=='string'||!Object.hasOwn(sources,source)||
   !topics.length||topics.some(t=>typeof t!=='string'||!Object.hasOwn(channels,t)))return reply(res,'Укажите свою почту, выберите хотя бы одну тему и подтвердите согласие.')
  const to=email.toLowerCase(),person=hash('newsletter:'+to),now=Date.now(),code=token()
  expire()
  const changed=run(`INSERT INTO pending(person,email,source,requested,code,topics,consent_version) VALUES(?,?,?,?,?,?,?) ON CONFLICT(person) DO UPDATE SET
   requested=excluded.requested,source=excluded.source,code=excluded.code,topics=excluded.topics,email=excluded.email,consent_version=excluded.consent_version WHERE requested<?`,
   person,encrypt(to),source,now,hash(code),topics.join(','),revision,now-900000).changes
  if(changed)try{
   await mail.notify(to,'Подтвердите выбор писем прихода','Вы выбрали следующие письма.\n'+label(topics)+'\nОткройте ссылку и подтвердите выбор в течение суток. Остальные подписки сохранятся. Если вы не оставляли заявку, ничего делать не нужно.\n'+origin+'/confirm/'+code)
  }catch{
   run('DELETE FROM pending WHERE code=?',hash(code))
   return reply(res,'Не удалось отправить письмо. Повторите позже.')
  }
  reply(res,'Проверьте почту. Ссылка действует сутки. Повторный запрос возможен через 15 минут.')
 })
 app.post('/subscribe/manage',rateLimit({limit:5,windowMs:900000}),express.urlencoded({extended:false,limit:'1kb'}),async(req,res)=>{
  if(!mail.enabled||req.get('origin')!==origin)return res.sendStatus(403)
  const {email}=req.body||{}
  if(!address(email))return reply(res,'Проверьте адрес почты.')
  const to=email.toLowerCase(),person=hash('newsletter:'+to)
  const rows=all('SELECT topic,stop FROM optins WHERE person=?',person)
  if(rows.length){
   const links=rows.map(c=>channels[c.topic]+'\n'+origin+'/unsubscribe/'+c.stop)
   try{await mail.notify(to,'Ваши письма прихода','Чтобы отказаться от выбранной темы, откройте ссылку под её названием и нажмите «Отписаться».\n\n'+links.join('\n\n'))}
   catch{record('mailingError')}
  }
  reply(res,'Если на эту почту оформлены подписки, мы отправим ссылки для отписки.')
 })
 const pending=code=>one('SELECT * FROM pending WHERE code=? AND requested>? AND consent_version=?',hash(code),Date.now()-day,revision)
 const expired='Ссылка уже использована или устарела.'
 app.get('/confirm/:code',(req,res)=>{
  const p=pending(req.params.code)
  return p?reply(res,'Подтвердите свой выбор. '+label(p.topics.split(','))+'. Другие подписки сохранятся.','Подтвердить'):reply(res,expired)
 })
 app.post('/confirm/:code',(req,res)=>{
  if(req.get('origin')!==origin)return res.sendStatus(403)
  const p=pending(req.params.code)
  if(!p)return reply(res,expired)
  atomic(()=>{
   for(const topic of p.topics.split(',')){
    if(topic==='opening'&&one("SELECT 1 FROM delivery WHERE issue='opening' AND person=?",p.person))continue
    run('INSERT OR IGNORE INTO optins(id,person,topic,email,source,requested,confirmed,stop,consent_version) VALUES(?,?,?,?,?,?,?,?,?)',token(),p.person,topic,p.email,p.source,p.requested,Date.now(),token(),p.consent_version)
   }
   run('DELETE FROM pending WHERE person=?',p.person)
  })
  if(p.topics.split(',').includes('news'))db.prepare('DELETE FROM contacts WHERE id=?').run(p.person)
  record('contact')
  reply(res,'Выбор подтверждён. Разовое извещение приходит только один раз.')
 })
 app.get('/unsubscribe/:code',(req,res)=>{
  const c=one('SELECT topic FROM optins WHERE stop=?',req.params.code)
  reply(res,'Отписаться от писем «'+channels[c?.topic||'news']+'»? Остальные подписки сохранятся.','Отписаться')
 })
 app.post('/unsubscribe/:code',(req,res)=>{
  if(req.get('origin')!==origin)return res.sendStatus(403)
  const c=one('SELECT id FROM optins WHERE stop=?',req.params.code)
  const removed=c?stop(c.id,'unsubscribe'):db.prepare('DELETE FROM contacts WHERE stop=? AND confirmed IS NOT NULL').run(req.params.code).changes
  if(removed)record('unsubscribe')
  reply(res,removed?'Вы отписались от выбранных писем.':expired)
 })
 admin.post('/contacts/issue',async(req,res)=>{
  const b=req.body||{}
  if(!permit(req,'sendBulletin')||b.csrf!==req.user.csrf)return res.sendStatus(403)
  const back=message=>{req.user.notice=message;res.redirect(303,'/admin/contacts')}
  if(b.action==='cancel'){delete req.user.bulletin;return back('Предпросмотр закрыт.')}
  if(!mail.enabled)return res.sendStatus(400)
  if(b.action==='preview'||b.action==='resume'){
   const source=b.action==='preview'?b:typeof b.issue==='string'&&one('SELECT topic,subject,body FROM bulletin WHERE id=?',b.issue)
   if(!source)return res.sendStatus(400)
   const {topic,subject,body}=source
   if(topic==='opening'&&!req.user.primary)return res.sendStatus(403)
   if(typeof topic!=='string'||!Object.hasOwn(channels,topic)||typeof subject!=='string'||!subject.trim()||subject.length>160||/[\r\n]/.test(subject)||
    typeof body!=='string'||!body.trim()||body.length>6000)return res.sendStatus(400)
   const issue=topic==='opening'?'opening':hash(JSON.stringify([topic,subject.trim(),body.trim()]))
   delete req.user.bulletin
   const prior=one('SELECT * FROM bulletin WHERE id=?',issue)
   if(prior&&(prior.subject!==subject.trim()||prior.body!==body.trim()))return back('Извещение уже подготовлено. Проверьте журнал отправок.')
   const ids=all(`SELECT id FROM optins WHERE topic=? AND NOT EXISTS
    (SELECT 1 FROM delivery WHERE person=optins.person AND issue=?) ORDER BY confirmed,id LIMIT 25`,topic,issue).map(r=>r.id)
   req.user.bulletin={issue,nonce:token(),topic,subject:subject.trim(),body:body.trim(),ids,until:Date.now()+900000}
   return back(ids.length?'Проверьте письмо и число получателей.':'Новых получателей для этого выпуска нет.')
  }
  const p=req.user.bulletin
  if(b.action!=='send'||!p||p.nonce!==b.nonce||p.until<Date.now()||!p.ids.length||b.confirm!=='yes'||
    (p.topic==='opening'&&(!req.user.primary||b.room!=='yes')))return res.sendStatus(403)
  delete req.user.bulletin
  run('INSERT OR IGNORE INTO bulletin VALUES(?,?,?,?,?)',p.issue,p.topic,p.subject,p.body,Date.now())
  const saved=one('SELECT * FROM bulletin WHERE id=?',p.issue)
  if(saved.body!==p.body||saved.subject!==p.subject)return res.sendStatus(409)
  let accepted=0,attempted=0
  for(const id of p.ids){
   if(!permit(req,'sendBulletin')||!mail.enabled)break
   const c=one('SELECT * FROM optins WHERE id=? AND topic=?',id,p.topic)
   if(!c||!run("INSERT OR IGNORE INTO delivery VALUES(?,?,?,'pending')",p.issue,c.person,Date.now()).changes)continue
   attempted++
   try{
    await mail.notify(decrypt(c.email),p.subject,p.body+'\n\n'+channels[p.topic]+'\nОтписаться от этих писем\n'+origin+'/unsubscribe/'+c.stop)
    run("UPDATE delivery SET status='accepted' WHERE issue=? AND person=?",p.issue,c.person)
    if(p.topic==='opening')stop(c.id,'completed')
    accepted++
   }catch{run("UPDATE delivery SET status='unknown' WHERE issue=? AND person=?",p.issue,c.person)}
  }
  record(accepted===attempted?'bulletin':'mailingError',req.user.email)
  return back('Почтовый сервер принял '+accepted+' из '+attempted+'. Повторная отправка тем же адресатам заблокирована.')
 })
 return {view,stop}
}
