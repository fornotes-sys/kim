import {initWorship,expireNotes} from './worship.mjs'
import nodemailer from 'nodemailer'
import {scryptSync,randomBytes,timingSafeEqual} from 'node:crypto'
import {rateLimit} from 'express-rate-limit'
import express from 'express'

export function setup({env,app,admin,db,save,get,origin,sessions,token,hash,encrypt,decrypt,record}){
 const {SMTP_HOST:host,SMTP_USER:user,SMTP_PASS:pass,SMTP_FROM:from,KIM_RECOVERY_TO:owner,KIM_NOTES_TO:parish}=env
 const port=Number(env.SMTP_PORT||465)
 const address=s=>typeof s==='string'&&/^[^\s,;<>@]+@[^\s,;<>@]+\.[^\s,;<>@]+$/.test(s)
 const smtp=host&&user&&pass&&address(from)&&nodemailer.createTransport({host,port,secure:port===465,requireTLS:true,auth:{user,pass},connectionTimeout:10000,socketTimeout:20000})
 const routes=Object.fromEntries(['health','repose','request'].map(kind=>{
  const prefix='KIM_NOTES_'+kind.toUpperCase()+'_'
  const to=env[prefix+'TO']??parish
  return [kind,{to,enabled:!!smtp&&address(to)&&env[prefix+'OPEN']!=='0',
   place:env[prefix+'PLACE'],time:env[prefix+'TIME'],owner:env[prefix+'OWNER']}]
 }))
 const ready=Object.values(routes).some(r=>r.enabled),recovery=!!smtp&&address(owner)
 const send=(to,subject,text)=>smtp.sendMail({from,to,subject,text,disableFileAccess:true,disableUrlAccess:true})
 const limit=n=>rateLimit({limit:n,windowMs:900000,message:'Слишком много попыток. Попробуйте через 15 минут.'})
 const derive=(v,salt)=>scryptSync(v,salt,64,{N:32768,maxmem:67108864})
 function change(v){
  const salt=token()
  save('login',{salt,digest:derive(v,salt).toString('hex')})
 }
 if(!get('login').salt)change(env.KIM_PASSWORD)
 function valid(v){
  const {salt,digest}=get('login')
  return typeof v==='string'&&v.length<=256&&timingSafeEqual(derive(v,salt),Buffer.from(digest,'hex'))
 }
 let links=[]
 admin.post('/forgot',limit(3),(req,res)=>{
  res.render('reset',{step:'sent'})
  if(!recovery)return
  const code=token(),now=Date.now()
  links=links.filter(l=>l.until>now)
  links.push({id:hash(code),until:now+900000})
  send(owner,'КиМ · Восстановление доступа','Для смены пароля откройте ссылку в течение 15 минут. Если вы не запрашивали смену, проигнорируйте письмо.\n'+origin+'/admin/reset#'+code).catch(()=>console.error('Не удалось отправить ссылку'))
 })
 admin.get('/reset',(req,res)=>res.render('reset',{step:'form'}))
 admin.get('/reset.js',(req,res)=>res.type('js').send("document.querySelector('[name=code]').value=location.hash.slice(1);history.replaceState(null,'',location.pathname)"))
 admin.post('/reset',limit(10),(req,res)=>{
  const {code,password,repeat}=req.body||{}
  if(typeof code!=='string'||!links.some(l=>l.until>Date.now()&&l.id===hash(code)))return res.status(400).render('reset',{step:'invalid'})
  if(typeof password!=='string'||password.length<16||password.length>256||password!==repeat)return res.status(400).send('Введите одинаковые пароли от 16 до 256 символов. Откройте ссылку из письма ещё раз.')
  change(password)
  links=[]
  sessions.clear()
  res.redirect(303,'/admin/login')
 })

 const kinds={health:'О здравии',repose:'Об упокоении',request:'Молитва общины'}
 db.exec('CREATE TABLE IF NOT EXISTS notes(id TEXT PRIMARY KEY, created INTEGER, kind TEXT, body TEXT, state TEXT, attempts INTEGER, due INTEGER)')
 const run=(sql,...args)=>db.prepare(sql).run(...args)
 initWorship(db)
 let busy=false
 async function flush(){
  if(!smtp||busy)return
  busy=true
  try{
   for(const n of db.prepare("SELECT * FROM notes WHERE state='pending' AND due<=? ORDER BY created LIMIT 10").all(Date.now())){
    try{
     if(!address(routes[n.kind]?.to))throw Error('route')
     await send(routes[n.kind].to,'КиМ · Записка № '+n.id.slice(0,8),kinds[n.kind]+'\n\n'+decrypt(n.body))
    }catch{
     run('UPDATE notes SET state=?,attempts=attempts+1,due=? WHERE id=?',n.attempts>=4?'failed':'pending',Date.now()+60000*2**n.attempts,n.id)
     if(n.attempts===4)record('failed')
     continue
    }
    run("UPDATE notes SET state='sent' WHERE id=?",n.id)
   }
  }catch{console.error('Ошибка очереди записок')}finally{busy=false}
 }
 function tick(){
  expireNotes(db)
  flush()
 }
 tick()
 setInterval(tick,60000).unref()
 app.post('/notes',limit(15),express.json({limit:'10kb'}),(req,res)=>{
  if(!ready)return res.sendStatus(503)
  if(req.get('origin')!==origin)return res.sendStatus(403)
  const {kind,text,submission}=req.body||{}
  if(typeof kind!=='string'||!Object.hasOwn(kinds,kind)||typeof text!=='string'||!text.trim()||text.length>1200)return res.sendStatus(400)
  if(!routes[kind].enabled)return res.sendStatus(503)
  const lines=text.split('\n').map(l=>l.trim()).filter(Boolean)
  if(kind!=='request'&&(lines.length>25||lines.some(l=>!/^([А-Яа-яЁё][А-Яа-яЁё -]{0,39})$/.test(l))))return res.sendStatus(400)
  if(submission!==undefined&&(typeof submission!=='string'||!/^[a-f0-9-]{36}$/.test(submission)))return res.sendStatus(400)
  const id=submission?hash('note:'+submission):token(),body=lines.join('\n')
  const existing=db.prepare('SELECT kind,body FROM notes WHERE id=?').get(id)
  if(existing)return res.sendStatus(existing.kind===kind&&decrypt(existing.body)===body?202:409)
  run("INSERT INTO notes VALUES(?,?,?,?,'pending',0,0)",id,Date.now(),kind,encrypt(body))
  record('note')
  res.sendStatus(202)
  flush()
 })
 const retry=id=>run("UPDATE notes SET state='pending',attempts=0,due=0 WHERE id=? AND state='failed'",id).changes&&flush()
 const inbox=()=>db.prepare("SELECT n.*, i.rite,(SELECT count(done) FROM readings r WHERE r.id=n.id) AS completed FROM notes n LEFT JOIN intentions i ON i.id=n.id ORDER BY state='sent',created DESC").all().map(n=>({...n,title:kinds[n.kind],body:decrypt(n.body)}))
 return {routes,enabled:!!smtp,notify:async(...a)=>{if(!smtp)throw Error();return send(...a)},ready,recovery,valid,inbox,retry}
}
