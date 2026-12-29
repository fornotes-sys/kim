import {revision} from './privacy.mjs'
import {initWorship,expireNotes} from './worship.mjs'

import {scryptSync,randomBytes,timingSafeEqual} from 'node:crypto'
import {rateLimit} from 'express-rate-limit'
import express from 'express'

export function setup({connections,env,app,admin,db,save,get,origin,sessions,token,hash,encrypt,decrypt,record}){
 const {KIM_RECOVERY_TO:owner,KIM_NOTES_TO:parish}=env
 const address=s=>typeof s==='string'&&/^[^\s,;<>@]+@[^\s,;<>@]+\.[^\s,;<>@]+$/.test(s)
 const route=k=>get('delivery')[k]?JSON.parse(decrypt(get('delivery')[k])):{enabled:address(parish),to:parish||'',owner:owner||parish||''}
 const accepts=k=>connections.enabled&&route(k).enabled&&address(route(k).to)
 const ready=()=>Object.keys(kinds).some(accepts)
 const recovery=()=>connections.enabled&&address(owner)
 const send=connections.send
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
  if(!recovery())return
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
 db.exec('CREATE TABLE IF NOT EXISTS note_routes(id TEXT PRIMARY KEY REFERENCES notes(id) ON DELETE CASCADE, dest TEXT, dedup TEXT UNIQUE)')
 const delivery=()=>Object.fromEntries(Object.entries(kinds).map(([k,title])=>[k,{...route(k),title,open:!!accepts(k)}]))
 function configure(b,check){
  const k=b.kind
  check(typeof k==='string'&&Object.hasOwn(kinds,k))
  const r={enabled:b.enabled==='yes'}
  for(const key of ['to','owner','place','term']){
   check(typeof b[key]==='string'&&b[key].length<=180)
   r[key]=b[key].trim()
  }
  check(!r.enabled||(address(r.to)&&address(r.owner)&&r.place&&r.term),'Укажите место, срок, адрес доставки и почту ответственного')
  save('delivery',{...get('delivery'),[k]:encrypt(JSON.stringify(r))})
 }
 initWorship(db)
 let busy=false
 async function flush(){
  if(!connections.enabled||busy)return
  busy=true
  try{
   for(const n of db.prepare("SELECT * FROM notes WHERE state='pending' AND due<=? ORDER BY created LIMIT 10").all(Date.now())){
    try{
     const snapshot=db.prepare('SELECT dest FROM note_routes WHERE id=?').get(n.id)
     const to=snapshot?JSON.parse(decrypt(snapshot.dest)).to:parish
     if(!address(to))throw Error('delivery')
     await send(to,'КиМ · Записка № '+n.id.slice(0,8),kinds[n.kind]+'\n\n'+decrypt(n.body))
    }catch{
     run('UPDATE notes SET state=?,attempts=attempts+1,due=? WHERE id=?',n.attempts>=4?'failed':'pending',Date.now()+60000*2**n.attempts,n.id)
     if(n.attempts===4){
      record('failed')
      const responsible=route(n.kind).owner
      if(address(responsible))send(responsible,'КиМ · Ошибка доставки записки','Проверьте очередь в разделе «Записки» '+origin+'/admin/notes').catch(()=>{})
     }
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
  if(req.get('origin')!==origin)return res.sendStatus(403)
  const {kind,text,consent}=req.body||{}
  if(consent!==revision)return res.sendStatus(400)
  if(typeof kind!=='string'||!Object.hasOwn(kinds,kind)||typeof text!=='string'||!text.trim()||text.length>1200)return res.sendStatus(400)
  if(!accepts(kind))return res.sendStatus(503)
  const lines=text.split('\n').map(l=>l.trim()).filter(Boolean)
  if(kind!=='request'&&(lines.length>25||lines.some(l=>!/^([А-Яа-яЁё][А-Яа-яЁё -]{0,39})$/.test(l))))return res.sendStatus(400)
  const requestId=req.body.requestId
  if(requestId!==undefined&&(typeof requestId!=='string'||!/^[-a-f0-9]{36}$/.test(requestId)))return res.sendStatus(400)
  const dedup=requestId?hash(requestId):token(),id=token()
  if(db.prepare('SELECT id FROM note_routes WHERE dedup=?').get(dedup))return res.sendStatus(202)
  db.exec('BEGIN IMMEDIATE')
  try{
   run("INSERT INTO notes VALUES(?,?,?,?,'pending',0,0)",id,Date.now(),kind,encrypt(lines.join('\n')))
   run('INSERT INTO note_routes VALUES(?,?,?)',id,encrypt(JSON.stringify({...route(kind),consent})),dedup)
   db.exec('COMMIT')
  }catch(e){db.exec('ROLLBACK');throw e}
  record('note')
  res.sendStatus(202)
  flush()
 })
 const retry=id=>run("UPDATE notes SET state='pending',attempts=0,due=0 WHERE id=? AND state='failed'",id).changes&&flush()
 const inbox=()=>db.prepare("SELECT notes.*,(SELECT count(*) FROM readings WHERE readings.id=notes.id AND done IS NOT NULL) confirmed FROM notes ORDER BY state='sent',created DESC").all().map(n=>({...n,title:kinds[n.kind],body:decrypt(n.body)}))
 return {get enabled(){return connections.enabled},notify:send,get ready(){return ready()},get recovery(){return recovery()},valid,inbox,retry,configure,delivery}
}
