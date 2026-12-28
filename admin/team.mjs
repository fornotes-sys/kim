import {selected,sections} from './return.mjs'
import express from 'express'
import {rateLimit} from 'express-rate-limit'
import {scryptSync,timingSafeEqual} from 'node:crypto'
import {names} from './site.mjs'
const roles={admin:'Администратор',staff:'Сотрудник'}
const grants={
 visibility:{importVisibility:'Загружать отчёты и проверки цитирования'},
 articles:{editArticles:'Редактировать и импортировать',reviewArticles:'Богословская проверка',publishArticles:'Публиковать и снимать материалы'},
 merch:{editMerch:'Изменять и публиковать товары'},
 events:{editEvents:'Изменять и публиковать фотографии'},
 build:{editBuild:'Изменять и публиковать этапы',fund:'Менять суммы сбора'},
 notes:{worship:'Подготовка к богослужению и отметки',retry:'Повторять отправку'},log:{},
 contacts:{exportCSV:'Выгружать CSV',removeContact:'Удалять контакты'},
 routes:{editRoutes:'Настраивать получателей'},
 bank:{checkBank:'Проверять статус платежа',editBank:'Менять и отключать терминал'},
 metrics:{editMetrics:'Менять счётчики'},backups:{snapshot:'Создавать копии'}
}
const edits={merch:'editMerch',events:'editEvents',build:'editBuild',notes:'retry',contacts:'removeContact',routes:'editRoutes',bank:'editBank',metrics:'editMetrics',backups:'snapshot'}
const legacy={watch:['log'],editor:['merch','editMerch','events','editEvents','build','editBuild','fund','log'],clerk:['notes','retry','log']}
const events={readings:'Запас чтений или бесед меньше семи дней',note:'Новая записка',failed:'Ошибка пересылки записки',content:'Изменение материалов',backup:'Создана копия',alarm:'Ошибка копирования или проверки',access:'Вход в панель',team:'Изменение прав или уведомлений',contact:'Подтверждена подписка',unsubscribe:'Отписка',settings:'Изменение настроек'}
const sources={community:'Мой приход',index:'Главная',prayer:'Молитва',merch:'Мерч',events:'Фотогалерея',build:'Строительство',other:'Другие страницы'}
const address=v=>typeof v==='string'&&v.length<=254&&/^[a-z0-9._+-]+@[a-z0-9.-]+\.[a-z]{2,}$/i.test(v)
const derive=(v,s)=>scryptSync(v,s,64,{N:32768,maxmem:67108864})
export function team({weeklyEnabled,app,admin,db,mail,check,encrypt,decrypt,token,origin,hash,get,save}){
 db.exec(`CREATE TABLE IF NOT EXISTS staff(email TEXT PRIMARY KEY,role TEXT,salt TEXT,digest BLOB,version TEXT);
 CREATE TABLE IF NOT EXISTS activity(id INTEGER PRIMARY KEY,stamp INTEGER,kind TEXT,actor TEXT,status TEXT);
 CREATE TABLE IF NOT EXISTS contacts(id TEXT PRIMARY KEY,email TEXT,source TEXT,requested INTEGER,confirmed INTEGER,code TEXT,stop TEXT)`)
 const run=(q,...a)=>db.prepare(q).run(...a)
 const all=(q,...a)=>db.prepare(q).all(...a)
 const member=email=>db.prepare('SELECT * FROM staff WHERE email=?').get(email)
 if(!all('PRAGMA table_info(staff)').some(c=>c.name==='permissions'))
  db.exec("ALTER TABLE staff ADD COLUMN permissions TEXT NOT NULL DEFAULT '[]'")
 for(const [role,rights] of Object.entries(legacy))
  run("UPDATE staff SET role='staff',permissions=? WHERE role=?",JSON.stringify(rights),role)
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
  if(!email)return mail.valid(password)?{role:'admin',email:'Администратор',primary:true}:null
  const row=member(email)
  const digest=derive(password,row?.salt||'unknown')
  if(row&&timingSafeEqual(digest,row.digest))return {role:row.role,email,version:row.version,permissions:JSON.parse(row.permissions)}
 }
 const can=(u,k)=>u.role==='admin'||u.permissions.includes(k)
 const allowed=u=>Object.fromEntries(Object.entries(names).filter(([k])=>can(u,k)))
 const current=u=>u.primary||member(u.email)?.version===u.version
 const home=u=>'/admin/'+Object.keys(allowed(u))[0]
 function writable(u,s,action){
  if(s==='users')return u.role==='admin'
  if(!Object.hasOwn(edits,s)||!can(u,s))return false
  const key=s==='notes'&&action==='worship'?'worship':s==='build'&&action==='fund'?'fund':s==='bank'&&action==='check'?'checkBank':edits[s]
  return can(u,key)
 }
 function view(section,u){
  const data={grants,can:k=>can(u,k),write:writable(u,section),roles,events,sources,enabled:mail.enabled}
  if(section==='users'||section==='routes')data.users=all('SELECT email,role,permissions FROM staff ORDER BY email').map(r=>({...r,permissions:JSON.parse(r.permissions)}))
  if(section==='routes')data.routes=get('routes')
  if(section==='log')data.activity=all('SELECT * FROM activity ORDER BY id DESC LIMIT 200').map(a=>({...a,actor:u.role==='admin'||u.email===a.actor?a.actor:a.actor.includes('@')?'Сотрудник':a.actor}))
  if(section==='contacts')data.contacts=confirmed()
  return data
 }
 function update(section,b,actor){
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
    const rights=[]
    if(b.role==='staff'){
     const selected=[b.rights??[]].flat()
     for(const [section,actions] of Object.entries(grants)){
      const extra=Object.keys(actions).filter(k=>selected.includes(k))
      if(selected.includes(section)||extra.length)rights.push(section,...extra)
     }
     check(rights.length,'Выберите хотя бы один раздел или действие сотрудника')
    }
    run('INSERT OR REPLACE INTO staff(email,role,salt,digest,version,permissions) VALUES(?,?,?,?,?,?)',email,b.role,salt,pw?derive(pw,salt):old.digest,token(),JSON.stringify(rights))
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
  record('team',actor.email)
 }
 const confirmed=()=>all('SELECT * FROM contacts WHERE confirmed IS NOT NULL ORDER BY confirmed DESC').map(c=>({...c,email:decrypt(c.email)}))
 admin.get('/contacts.csv',(req,res)=>{
  if(!req.user||!current(req.user)||!can(req.user,'exportCSV'))return res.sendStatus(403)
  const rows=confirmed().filter(c=>c.general).map(c=>[c.email,sources[c.source],new Date(c.confirmed).toISOString(),origin+'/unsubscribe/'+c.stop].map(v=>'"'+(/^[=+@-]/.test(v)?"'":'')+v+'"').join(';'))
  res.attachment('contacts.csv').type('text/csv').send('\ufeffПочта;Источник;Подтверждение UTC;Ссылка отписки\r\n'+rows.join('\r\n'))
 })
 function reply(res,message,button=''){
  res.set({'Cache-Control':'no-store','Referrer-Policy':'no-referrer','Content-Security-Policy':"default-src 'none'; style-src 'self'; form-action 'self'; frame-ancestors 'none'"}).render('subscription',{message,button})
 }
 app.post('/subscribe',rateLimit({limit:30,windowMs:900000}),express.urlencoded({extended:false,limit:'3kb'}),async(req,res)=>{
  if(!mail.enabled||req.get('origin')!==origin)return res.sendStatus(403)
  const {email,source,consent}=req.body||{}
  if(!address(email)||consent!=='yes'||typeof source!=='string'||!Object.hasOwn(sources,source))return reply(res,'Проверьте почту и согласие на рассылку.')
  if(req.body.weekly==='yes'&&!weeklyEnabled)return res.sendStatus(403)
  const keys=selected(req.body.topics)
  if(req.body.weekly==='yes'&&!keys)return reply(res,'Выберите хотя бы одну тему.')
  const weekly=req.body.weekly==='yes'?encrypt(keys):null
  const to=email.toLowerCase(),id=hash('newsletter:'+to),now=Date.now()
  run('DELETE FROM contacts WHERE confirmed IS NULL AND requested<?',now-86400000)
  const code=token()
  const changed=run('INSERT INTO contacts(id,email,source,requested,confirmed,code,stop,weekly,general,manage,chosen) VALUES(?,?,?,?,NULL,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET general=excluded.general,manage=excluded.manage,chosen=excluded.chosen,weekly=excluded.weekly,requested=excluded.requested,source=excluded.source,code=excluded.code WHERE confirmed IS NULL AND requested<?',id,encrypt(to),source,now,hash(code),token(),weekly,weekly?0:1,token(),weekly?now:null,now-900000).changes
  if(!changed&&weekly){
   const existing=db.prepare('SELECT * FROM contacts WHERE id=? AND confirmed IS NOT NULL AND (asked IS NULL OR asked<?)').get(id,now-900000)
   if(existing){
    const manage=existing.manage||token()
    run('UPDATE contacts SET manage=?,asked=? WHERE id=?',manage,now,id)
    try{await mail.notify(to,'Ваши темы · Кирилл и Мефодий','Чтобы выбрать темы, откройте настройки. Если вы не запрашивали письмо, ничего делать не нужно.\n'+origin+'/weekly/'+manage)}catch{}
   }
  }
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
  app.get(path,(req,res)=>{
   const row=confirm&&db.prepare('SELECT weekly FROM contacts WHERE code=?').get(hash(req.params.code))
   const keys=row?.weekly?decrypt(row.weekly):''
   const names=sections.filter(([k])=>keys.includes(k)).map(s=>s[1]).join(', ')
   reply(res,confirm?(keys?'Получать раз в неделю материалы по выбранным темам? '+names:'Получать новости прихода по электронной почте?'):'Перестать получать новости прихода?',confirm?'Подписаться':'Отписаться')
  })
  app.post(path,(req,res)=>{
   if(req.get('origin')!==origin)return res.sendStatus(403)
   const result=confirm?run('UPDATE contacts SET confirmed=?,code=NULL WHERE code=? AND requested>?',Date.now(),hash(req.params.code),Date.now()-86400000):run('DELETE FROM contacts WHERE stop=? AND confirmed IS NOT NULL',req.params.code)
   if(result.changes)record(confirm?'contact':'unsubscribe')
   reply(res,!result.changes?'Ссылка уже использована или устарела.':confirm?'Подписка подтверждена.':'Вы отписались от новостей.')
  })
 }
 return {home,writable,login,current,allowed,record,view,update}
}
