import express from 'express'
import {rateLimit} from 'express-rate-limit'
import {scryptSync,timingSafeEqual} from 'node:crypto'
import {names} from './site.mjs'
const roles={watch:'Наблюдатель',editor:'Редактор',clerk:'Записки'}
const pages={watch:['log'],editor:['merch','events','build','log'],clerk:['notes','log']}
const events={note:'Новая записка',failed:'Ошибка пересылки записки',content:'Изменение материалов',backup:'Создана копия',alarm:'Ошибка копирования или проверки',access:'Вход в панель',team:'Изменение прав или уведомлений',contact:'Подтверждена подписка',unsubscribe:'Отписка',settings:'Изменение настроек'}
const sources={index:'Главная',prayer:'Молитва',merch:'Мерч',events:'Фотогалерея',build:'Строительство',other:'Другие страницы'}
const address=v=>typeof v==='string'&&v.length<=254&&/^[a-z0-9._+-]+@[a-z0-9.-]+\.[a-z]{2,}$/i.test(v)
const derive=(v,s)=>scryptSync(v,s,64,{N:32768,maxmem:67108864})
export function team({app,admin,db,mail,check,encrypt,decrypt,token,origin,hash,get,save}){
 db.exec(`CREATE TABLE IF NOT EXISTS staff(email TEXT PRIMARY KEY,role TEXT,salt TEXT,digest BLOB,version TEXT);
 CREATE TABLE IF NOT EXISTS activity(id INTEGER PRIMARY KEY,stamp INTEGER,kind TEXT,actor TEXT,status TEXT);
 CREATE TABLE IF NOT EXISTS contacts(id TEXT PRIMARY KEY,email TEXT,source TEXT,requested INTEGER,confirmed INTEGER,code TEXT,stop TEXT)`)
 const run=(q,...a)=>db.prepare(q).run(...a)
 const all=(q,...a)=>db.prepare(q).all(...a)
 const member=email=>db.prepare('SELECT * FROM staff WHERE email=?').get(email)
 function record(kind,actor='Сайт'){
  const dest=get('routes')[kind]||[]
  const id=run('INSERT INTO activity(stamp,kind,actor,status) VALUES(?,?,?,?)',Date.now(),kind,actor,dest.length?'В очереди':'Только журнал').lastInsertRowid
  run('DELETE FROM activity WHERE id<=?',id-1000)
  if(dest.length)Promise.allSettled(dest.map(to=>mail.notify(to,'КиМ · '+events[kind],events[kind]+'\n'+origin+'/admin/log'))).then(results=>{
   const ok=results.filter(r=>r.status==='fulfilled').length
   run('UPDATE activity SET status=? WHERE id=?','Принято SMTP '+ok+' из '+dest.length,id)
  })
 }
 function login(email,password){
  if(typeof email!=='string'||typeof password!=='string'||password.length>256)return
  email=email.trim().toLowerCase()
  if(!email)return mail.valid(password)?{role:'owner',email:'Владелец'}:null
  const row=member(email)
  const digest=derive(password,row?.salt||'unknown')
  if(row&&timingSafeEqual(digest,row.digest))return {role:row.role,email,version:row.version}
 }
 const allowed=u=>u.role==='owner'?names:Object.fromEntries(pages[u.role].map(k=>[k,names[k]]))
 const current=u=>u.role==='owner'||member(u.email)?.version===u.version
 function view(section,u){
  const data={roles,events,sources,enabled:mail.enabled}
  if(section==='users'||section==='routes')data.users=all('SELECT email,role FROM staff ORDER BY email')
  if(section==='routes')data.routes=get('routes')
  if(section==='log')data.activity=all('SELECT * FROM activity ORDER BY id DESC LIMIT 200').map(a=>({...a,actor:u.role==='owner'||u.email===a.actor?a.actor:a.actor.includes('@')?'Сотрудник':a.actor}))
  if(section==='contacts')data.contacts=confirmed()
  return data
 }
 function update(section,b){
  if(section==='users'){
   const email=String(b.email).trim().toLowerCase()
   check(address(email))
   if(b.action==='remove'){
    run('DELETE FROM staff WHERE email=?',email)
    const routes=get('routes')
    for(const k of Object.keys(routes))routes[k]=routes[k].filter(v=>v!==email)
    save('routes',routes)
   }else{
    const old=member(email),pw=b.password
    check(typeof b.role==='string'&&Object.hasOwn(roles,b.role))
    check((old&&!pw)||(typeof pw==='string'&&pw.length>=16&&pw.length<=256),'Пароль должен содержать от 16 до 256 символов')
    const salt=pw?token():old.salt
    run('INSERT OR REPLACE INTO staff VALUES(?,?,?,?,?)',email,b.role,salt,pw?derive(pw,salt):old.digest,token())
   }
  }else if(section==='routes'){
   const routes={}
   for(const k of Object.keys(events)){
    const value=b[k]??''
    check(typeof value==='string'&&value.length<=2048)
    routes[k]=[...new Set(value.toLowerCase().split(/[,;\s]+/).filter(Boolean))]
    check(routes[k].length<=10&&routes[k].every(address),'Проверьте получателей. До десяти адресов на событие.')
   }
   save('routes',routes)
  }else{
   check(typeof b.id==='string')
   run('DELETE FROM contacts WHERE id=?',b.id)
   return
  }
  record('team','Владелец')
 }
 const confirmed=()=>all('SELECT * FROM contacts WHERE confirmed IS NOT NULL ORDER BY confirmed DESC').map(c=>({...c,email:decrypt(c.email)}))
 admin.get('/contacts.csv',(req,res)=>{
  if(req.user?.role!=='owner')return res.sendStatus(403)
  const rows=confirmed().map(c=>[c.email,sources[c.source],new Date(c.confirmed).toISOString(),origin+'/unsubscribe/'+c.stop].map(v=>'"'+(/^[=+@-]/.test(v)?"'":'')+v+'"').join(';'))
  res.attachment('contacts.csv').type('text/csv').send('\ufeffПочта;Источник;Подтверждение UTC;Ссылка отписки\r\n'+rows.join('\r\n'))
 })
 function reply(res,message,button=''){
  res.set({'Cache-Control':'no-store','Referrer-Policy':'no-referrer','Content-Security-Policy':"default-src 'none'; style-src 'self'; form-action 'self'; frame-ancestors 'none'"}).render('subscription',{message,button})
 }
 app.post('/subscribe',rateLimit({limit:30,windowMs:900000}),express.urlencoded({extended:false,limit:'3kb'}),async(req,res)=>{
  if(!mail.enabled||req.get('origin')!==origin)return res.sendStatus(403)
  const {email,source,consent}=req.body||{}
  if(!address(email)||consent!=='yes'||typeof source!=='string'||!Object.hasOwn(sources,source))return reply(res,'Проверьте почту и согласие на рассылку.')
  const to=email.toLowerCase(),id=hash('newsletter:'+to),now=Date.now()
  run('DELETE FROM contacts WHERE confirmed IS NULL AND requested<?',now-86400000)
  const code=token()
  const changed=run('INSERT INTO contacts VALUES(?,?,?,?,NULL,?,?) ON CONFLICT(id) DO UPDATE SET requested=excluded.requested,source=excluded.source,code=excluded.code WHERE confirmed IS NULL AND requested<?',id,encrypt(to),source,now,hash(code),token(),now-900000).changes
  if(changed)try{
   await mail.notify(to,'Подтвердите подписку на новости прихода','Для подписки откройте ссылку и нажмите «Подписаться» в течение суток. Если вы не запрашивали подписку, проигнорируйте письмо.\n'+origin+'/confirm/'+code)
  }catch{
   run('DELETE FROM contacts WHERE code=?',hash(code))
   return reply(res,'Не удалось отправить письмо. Повторите позже.')
  }
  reply(res,'Проверьте почту. Для новой подписки подтвердите адрес по ссылке из письма.')
 })
 for(const action of ['confirm','unsubscribe']){
  const confirm=action==='confirm',path='/'+action+'/:code'
  app.get(path,(req,res)=>reply(res,confirm?'Получать новости прихода по электронной почте?':'Перестать получать новости прихода?',confirm?'Подписаться':'Отписаться'))
  app.post(path,(req,res)=>{
   if(req.get('origin')!==origin)return res.sendStatus(403)
   const result=confirm?run('UPDATE contacts SET confirmed=?,code=NULL WHERE code=? AND requested>?',Date.now(),hash(req.params.code),Date.now()-86400000):run('DELETE FROM contacts WHERE stop=? AND confirmed IS NOT NULL',req.params.code)
   if(result.changes)record(confirm?'contact':'unsubscribe')
   reply(res,!result.changes?'Ссылка уже использована или устарела.':confirm?'Подписка подтверждена.':'Вы отписались от новостей.')
  })
 }
 return {login,current,allowed,record,view,update}
}
