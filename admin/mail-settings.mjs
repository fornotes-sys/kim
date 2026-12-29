import dns from 'node:dns/promises'
import ipaddr from 'ipaddr.js'
import nodemailer from 'nodemailer'
import {ImapFlow} from 'imapflow'
import {rateLimit} from 'express-rate-limit'

const ports={smtp:[465,587],imap:[993]}
const kinds=Object.keys(ports)
const email=/^[^\s,;<>@"\\]+@[^\s,;<>@"\\]+\.[^\s,;<>@"\\]+$/
const domain=/^(?=.{1,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/i
const usable=c=>!!(c.host&&c.user&&c.pass&&(c.folder||email.test(c.from)))
async function endpoint(c){
 if(!c.managed)return {host:c.host}
 const addresses=await dns.lookup(c.host,{all:true,order:'ipv4first'})
 if(!addresses.length||addresses.some(({address})=>ipaddr.process(address).range()!=='unicast'))
  throw Object.assign(Error(),{code:'ADDRESS'})
 return {host:addresses[0].address,servername:c.host}
}
async function options(c){
 const target=await endpoint(c)
 return {...target,port:c.port,auth:{user:c.user,pass:c.pass},connectionTimeout:10000,
  socketTimeout:20000,tls:{rejectUnauthorized:true,minVersion:'TLSv1.2',...(target.servername?{servername:target.servername}:{})}}
}
async function smtpClient(c){
 return nodemailer.createTransport({...await options(c),secure:c.port===465,requireTLS:true,
  greetingTimeout:10000,disableFileAccess:true,disableUrlAccess:true})
}
async function imapClient(c){
 return new ImapFlow({...await options(c),secure:true,logger:false,disableAutoIdle:true})
}
async function verify(kind,c){
 if(kind==='smtp'){
  const client=await smtpClient(c)
  try{await client.verify()}finally{client.close?.()}
 }else{
  const client=await imapClient(c)
  client.on('error',()=>client.close())
  try{
   await client.connect()
   try{await client.mailboxOpen(c.folder,{readOnly:true})}
   catch{throw Object.assign(Error(),{code:'FOLDER'})}
  }finally{client.close()}
 }
}
function explain(e){
 if(e.authenticationFailed||e.code==='EAUTH'||e.responseCode===535)return 'Проверьте логин, пароль приложения и доступ к протоколу.'
 if(e.code==='FOLDER')return 'Вход выполнен, но папка недоступна. Проверьте её название.'
 if(e.code==='ADDRESS')return 'Укажите публичный сервер почтового провайдера.'
 if(['ENOTFOUND','EAI_AGAIN','EDNS'].includes(e.code))return 'Не удалось найти сервер. Проверьте его имя.'
 if(/CERT|TLS|SSL/.test(e.code||''))return 'Не удалось проверить защищённое соединение. Проверьте имя сервера и порт.'
 return 'Соединение не установлено. Проверьте сервер, порт и доступ к почте.'
}
export function mailSettings({env,get,save,encrypt,decrypt,admin,sessions}){
 const defaults={
  smtp:{host:env.SMTP_HOST,user:env.SMTP_USER,pass:env.SMTP_PASS,port:Number(env.SMTP_PORT||465),from:env.SMTP_FROM},
  imap:{host:env.IMAP_HOST,user:env.IMAP_USER,pass:env.IMAP_PASS,port:Number(env.IMAP_PORT||993),folder:env.IMAP_FOLDER||'INBOX'}
 }
 const read=kind=>{
  const record=get('mail-'+kind)
  return record.data?JSON.parse(decrypt(record.data)):{...defaults[kind],version:record.version||0}
 }
 const active={smtp:read('smtp'),imap:read('imap')}
 const listeners=[]
 const view=()=>kinds.map(kind=>{
  const {pass,...fields}=active[kind]
  return {...fields,kind,hasPassword:!!pass,connected:usable(active[kind]),ports:ports[kind]}
 })
 // Restored databases may hold credentials even when the process has no mail environment.
 if(env.KIM_MAINTENANCE==='1'){
  const unavailable=async()=>{throw Error('maintenance')}
  admin.post('/mailbox/:kind',(req,res)=>res.sendStatus(503))
  return {paused:true,enabled:false,view,onChange(){},incoming:{},send:unavailable,imapClient:unavailable}
 }
 const limit=rateLimit({windowMs:900000,limit:30,message:'Повторите проверку позже.'})
 admin.post('/mailbox/:kind',(req,res,next)=>{
  if(!req.user.primary||req.body?.csrf!==req.user.csrf)return res.sendStatus(403)
  next()
 },limit,async(req,res)=>{
  const {kind}=req.params,b=req.body
  if(!kinds.includes(kind)||!['test','apply','reset'].includes(b.action))return res.sendStatus(400)
  const old=active[kind],version=old.version+1
  const finish=(text,saved=false)=>{
   const message=kind.toUpperCase()+' · '+text
   const json=req.get('accept')==='application/json'
   if(saved||!json)req.user.mailNotice={kind,message}
   if(json)return res.json({text:message,saved,version})
   res.redirect(303,'/admin/mailbox#'+kind)
  }
  if(String(old.version)!==b.version)return res.sendStatus(409)
  let next
  if(b.action==='reset'){
   if(b.confirm!=='yes'||!old.managed)return res.sendStatus(400)
   next={...defaults[kind],version}
  }else{
   const key=kind==='smtp'?'from':'folder'
   if(!['host','port','user','pass',key].every(k=>typeof b[k]==='string'&&!/[\x00-\x1f\x7f]/.test(b[k])))return res.sendStatus(400)
   const host=b.host.trim().toLowerCase(),port=Number(b.port),user=b.user.trim(),value=b[key].trim()
   if(!domain.test(host)||!ports[kind].includes(port)||!user||user.length>254||b.pass.length>1024||
      !value||value.length>254||(kind==='smtp'&&!email.test(value)))return finish('Проверьте адрес сервера, порт и поля ящика.')
   const same=host===old.host&&user===old.user&&port===old.port
   const pass=b.pass||(same&&old.pass)
   if(!pass)return finish('Введите пароль приложения. При смене сервера, порта или логина он нужен заново.')
   next={host,user,port,pass,[key]:value,managed:true,version}
   try{await verify(kind,next)}catch(e){return finish(explain(e)+' Настройки не изменены.')}
   if(sessions.get(req.sid)!==req.user||req.user.until<=Date.now())return res.sendStatus(403)
   if(active[kind]!==old)return res.sendStatus(409)
   if(b.action==='test')return finish('Соединение проверено. '+(kind==='smtp'?'Вход выполнен, письмо не отправлялось.':'Папка доступна для чтения.')+' Настройки не изменены.')
   next.checked=Date.now()
  }
  save('mail-'+kind,next.managed?{version,data:encrypt(JSON.stringify(next))}:{version})
  active[kind]=next
  for(const reload of listeners)reload()
  finish(next.managed?'Соединение проверено. Настройки применены.':'Используются настройки сервера.',true)
 })
 return {view,onChange:fn=>listeners.push(fn),get enabled(){return usable(active.smtp)},
  get from(){return active.smtp.from},get incoming(){return active.imap},
  imapClient,
  async send(to,subject,text,thread={}){
   const c=active.smtp
   if(!usable(c))throw Error('SMTP')
   const client=await smtpClient(c)
   try{return await client.sendMail({...thread,from:c.from,to,subject,text,disableFileAccess:true,disableUrlAccess:true})}
   finally{client.close?.()}
  }}
}
