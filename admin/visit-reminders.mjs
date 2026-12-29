import express from 'express'
import {rateLimit} from 'express-rate-limit'
import {DatabaseSync} from 'node:sqlite'
import {revision} from './privacy.mjs'

const day=86400000
const retryDelay=15*60000
const address=v=>typeof v==='string'&&v.length<=254&&!/[\x00-\x1f\x7f]/.test(v)&&/^[^\s,;<>@"\\]+@[^\s,;<>@"\\]+\.[^\s,;<>@"\\]+$/.test(v)

// Kept outside the content database so a site restore cannot undo an unsubscribe.
export function visitReminders({app,file,current,start,summary,mail,origin,encrypt,decrypt,hash,token,maintenance,formsEnabled=true,record=()=>{}}){
 const db=new DatabaseSync(file)
 db.exec(`PRAGMA busy_timeout=3000;
 CREATE TABLE IF NOT EXISTS visit_reminders(
 visit TEXT,person TEXT,contact TEXT,requested INTEGER,code TEXT UNIQUE,stop TEXT UNIQUE,
 confirmed INTEGER,revision INTEGER,starts INTEGER,due INTEGER,retry INTEGER DEFAULT 0,
 PRIMARY KEY(visit,person))`)
 const run=(sql,...args)=>db.prepare(sql).run(...args)
 const one=(sql,...args)=>db.prepare(sql).get(...args)
 const event=id=>current().find(r=>r.id===id)
 const pending=code=>one('SELECT * FROM visit_reminders WHERE code=? AND requested>?',hash(code),Date.now()-day)
 const drop=stop=>run('DELETE FROM visit_reminders WHERE stop=?',stop)
 // The offer revision is independent of the service revision stored in SQLite.
 const contact=p=>JSON.parse(decrypt(p.contact))
 const form=express.urlencoded({extended:false,limit:'2kb'})
 const limit=rateLimit({limit:10,windowMs:900000})
 const privatePage=(req,res,next)=>{
  res.set({'X-Robots-Tag':'noindex','Cache-Control':'no-store','Referrer-Policy':'no-referrer',
   'Content-Security-Policy':"default-src 'none'; style-src 'self'; form-action 'self'; frame-ancestors 'none'"})
  if(req.method==='POST'&&req.get('origin')!==origin)return res.sendStatus(403)
  next()
 }
 const reply=(res,message,button='')=>res.render('visit-reply',{message,button})
 const invalid=res=>reply(res,'Ссылка устарела или расписание изменилось. Откройте календарь и выберите встречу ещё раз.')
 const stopURL=code=>origin+'/unsubscribe/visit/'+code
 app.post('/visit/remind/:id',privatePage,limit,form,async(req,res)=>{
  if(maintenance||!formsEnabled||!mail.enabled)return res.sendStatus(503)
  const {email,adult,consent,rev}=req.body||{}
  const r=event(req.params.id)
  if(!r||r.cancelled||rev!==String(r.rev))return invalid(res)
  if(!address(email)||adult!=='yes'||consent!==revision)return reply(res,'Проверьте адрес почты и отметьте оба поля согласия.')
  const to=email.toLowerCase(),person=hash('visit:'+to),code=token(),stop=token(),now=Date.now()
  const existing=one('SELECT contact,stop FROM visit_reminders WHERE visit=? AND person=?',r.id,person)
  if(existing&&contact(existing).revision!==revision)drop(existing.stop)
  const changed=run(`INSERT INTO visit_reminders(visit,person,contact,requested,code,stop,revision,starts)
   VALUES(?,?,?,?,?,?,?,?) ON CONFLICT(visit,person) DO UPDATE SET
   contact=excluded.contact,requested=excluded.requested,code=excluded.code,stop=excluded.stop,
   revision=excluded.revision,starts=excluded.starts
   WHERE confirmed IS NULL AND (revision<>excluded.revision OR requested<=?)`,
   r.id,person,encrypt(JSON.stringify({to,stop,revision})),now,hash(code),hash(stop),r.rev,start(r),now-retryDelay).changes
  if(changed)try{
   await mail.notify(to,'Подтвердите напоминание о богослужении',[
    summary(r),
    'Чтобы получать письма только об этой встрече, откройте ссылку и нажмите «Подтвердить» в течение суток.',
    origin+'/confirm/visit/'+code,'Если вы не просили напомнить о встрече, ничего делать не нужно.',
    'Отказаться от писем об этой встрече',stopURL(stop)].join('\n'))
  }catch{
   run('DELETE FROM visit_reminders WHERE code=?',hash(code))
   record('mailingError')
   return reply(res,'Не удалось отправить письмо. Попробуйте позже.')
  }
  reply(res,'Проверьте почту. Ссылка действует сутки. Если вы уже подтвердили напоминание, повторно делать это не нужно.')
 })
 function confirm(req,res){
  if(maintenance||!formsEnabled)return res.sendStatus(503)
  const p=pending(req.params.code),r=p&&event(p.visit)
  if(!r||r.cancelled||r.rev!==p.revision||contact(p).revision!==revision)return invalid(res)
  if(req.method!=='POST')return reply(res,summary(r)+' Прислать вам напоминание и сообщать об изменениях в расписании?','Подтвердить')
  const now=Date.now(),due=start(r)-day
  run('UPDATE visit_reminders SET code=NULL,confirmed=?,due=? WHERE code=?',now,due>now?due:null,p.code)
  reply(res,due>now?'Напомним за день до службы и предупредим об изменениях.':'До службы меньше суток. Напишем, если расписание изменится.')
 }
 app.route('/confirm/visit/:code').all(privatePage).get(confirm).post(confirm)
 app.route('/unsubscribe/visit/:code').all(privatePage)
 .get((req,res)=>reply(res,'Отказаться от писем об этой встрече? Другие подписки сохранятся.','Отписаться'))
 .post((req,res)=>{
  drop(hash(req.params.code))
  reply(res,'Письма об этой встрече больше приходить не будут.')
 })

 let busy=false
 async function tick(){
  if(busy)return
  busy=true
  try{
   run('DELETE FROM visit_reminders WHERE confirmed IS NULL AND requested<=?',Date.now()-day)
   // During a restore the calendar may be older than subscriptions.sqlite.
   if(maintenance)return
   const rows=new Map(current().map(r=>[r.id,r]))
   for(const {visit} of db.prepare('SELECT DISTINCT visit FROM visit_reminders').all()){
    const r=rows.get(visit)
    if(!r)run('DELETE FROM visit_reminders WHERE visit=?',visit)
    else run('DELETE FROM visit_reminders WHERE visit=? AND confirmed IS NULL AND revision<>?',visit,r.rev)
   }
   if(!formsEnabled||!mail.enabled)return
   const pending=db.prepare('SELECT stop,visit,revision,due FROM visit_reminders WHERE confirmed IS NOT NULL AND retry<=?').all(Date.now())
   for(const item of pending){
    const row=rows.get(item.visit)
    if(!row||row.rev===item.revision&&(!item.due||item.due>Date.now()))continue
    // Recheck the meeting and consent after any earlier asynchronous delivery.
    const r=event(item.visit)
    if(!r||!mail.enabled)continue
    // Reserve the attempt before waiting on SMTP. A second worker may have
    // delivered it since the scan. A stopped worker leaves a bounded retry.
    const now=Date.now()
    const p=one(`UPDATE visit_reminders SET retry=?
     WHERE stop=? AND confirmed IS NOT NULL AND retry<=? AND (revision<>? OR due<=?)
     RETURNING *`,now+retryDelay,item.stop,now,r.rev,now)
    if(!p)continue
    const changed=r.rev!==p.revision
    const moved=start(r)!==p.starts
    const subject=r.cancelled?'Богослужение отменено':moved?'Богослужение перенесли':changed?'Изменилось объявление о богослужении':'Напоминание о богослужении'
    const due=changed&&moved?start(r)-day:p.due
    try{
     const {to,stop,revision:agreed}=contact(p)
     if(agreed!==revision){drop(p.stop);continue}
     const previous=new Date(p.starts).toLocaleString('ru-RU',{timeZone:'Europe/Moscow',dateStyle:'long',timeStyle:'short'})
     const message=[moved?'Прежнее время — '+previous+' по Москве.':'',
      r.cancelled?'Богослужение отменено.':'',summary(r),r.note,
      'Расписание и маршрут',origin+'/calendar.html#visit-'+r.id,'Отказаться от писем об этой встрече',stopURL(stop)]
     await mail.notify(to,subject,message.filter(Boolean).join('\n'))
     if(r.cancelled)drop(p.stop)
     else run('UPDATE visit_reminders SET revision=?,starts=?,due=?,retry=0 WHERE stop=?',r.rev,start(r),due>Date.now()?due:null,p.stop)
    }catch{
     run('UPDATE visit_reminders SET retry=? WHERE stop=?',Date.now()+retryDelay,p.stop)
     record('mailingError')
    }
   }
  }finally{busy=false}
 }
 const timer=setInterval(()=>tick().catch(()=>record('mailingError')),60000)
 timer.unref()
 return {tick,close(){clearInterval(timer);db.close()}}
}
