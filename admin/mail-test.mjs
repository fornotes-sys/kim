import {randomUUID,createHash} from 'node:crypto'
import {simpleParser} from 'mailparser'
import {rateLimit} from 'express-rate-limit'

const lifetime=30*60*1000
const address=/^[a-z0-9_+%-]+(?:\.[a-z0-9_+%-]+)*@(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,63}$/i
const fields=['From','In-Reply-To','References','Auto-Submitted','List-ID','Precedence','X-Autoreply','X-Autorespond','Content-Type']
export async function matchesReply(headers,probe){
 const m=await simpleParser(headers,{skipTextToHtml:true})
 const from=m.from?.value||[]
 if(from.length!==1||from[0].address?.toLowerCase()!==probe.to.toLowerCase())return false
 if(m.headerLines.filter(h=>h.key==='from').length!==1||m.headerLines.some(h=>['list-id','x-autoreply','x-autorespond'].includes(h.key))||
    !/^no$/i.test(m.headers.get('auto-submitted')||'no')||
    /bulk|list|junk|auto_reply/i.test(m.headers.get('precedence')||'')||
    m.headers.get('content-type')?.value==='multipart/report')return false
 const ids=[m.inReplyTo,m.references].flat().join(' ').match(/<[^<>\s]+>/g)||[]
 return ids.includes(probe.id)
}
export function mailTest({admin,connections,get,save,encrypt,decrypt,now=Date.now}){
 if(connections.paused){
  const unavailable=(req,res)=>res.sendStatus(503)
  admin.get('/mail-test',unavailable)
  admin.post('/mail-test',unavailable)
  return ()=>({ready:false,paused:true})
 }
 const key='mail-test'
 const config=()=>createHash('sha256').update(JSON.stringify(connections.view())).digest('hex')
 const record=get(key)
 let probe=record.data?JSON.parse(decrypt(record.data)):null
 let checking=false
 function store(next){
  save(key,{sentAt:next?.started??get(key).sentAt,...(next?{data:encrypt(JSON.stringify(next))}:{})})
  probe=next
 }
 if(probe&&probe.config!==config())store(null)
 if(probe?.state==='sending')store({...probe,state:'uncertain'})
 connections.onChange(()=>store(null))
 function view(){
  const ready=connections.view().every(s=>s.connected)
  if(probe&&now()-probe.started>86400000)store(null)
  if(probe?.state==='waiting'&&now()>=probe.deadline)store({...probe,state:'expired'})
  if(!probe)return {ready}
  const {state,to,started,accepted,deadline,last,error,received}=probe
  return {ready,state,to,started,accepted,deadline,last,error,received}
 }
 async function check(){
  if(checking||view().state!=='waiting')return
  const p=probe,c=connections.incoming
  checking=true
  let client,found=false,error=false
  try{
   client=await connections.imapClient(c)
   client.on('error',()=>client.close())
   await client.connect()
   const box=await client.mailboxOpen(c.folder,{readOnly:true})
   if(box.exists){
    const hits=await client.search({or:[{header:{'In-Reply-To':p.id}},{header:{References:p.id}}]},{uid:true})
    if(!Array.isArray(hits))throw Error()
    for(const uid of hits.slice(-25).reverse()){
     const item=await client.fetchOne(String(uid),{headers:fields},{uid:true})
     if(item?.headers&&await matchesReply(item.headers,p)){found=true;break}
    }
   }
  }catch{error=true}finally{client?.close();checking=false}
  if(probe!==p)return
  const last=now()
  store({...p,last,error,state:last>=p.deadline?'expired':found?'received':'waiting',received:found?last:undefined})
 }
 const tick=()=>check().catch(()=>console.error('Не удалось обновить состояние проверки почты'))
 setInterval(tick,60000).unref()
 void tick()
 const owner=(req,res,next)=>req.user.primary?next():res.sendStatus(403)
 admin.get('/mail-test',owner,(req,res)=>res.render('mail-test',{probe:view(),csrf:req.user.csrf}))
 const limit=rateLimit({windowMs:900000,limit:30,message:'Повторите проверку позже.'})
 admin.post('/mail-test',owner,(req,res,next)=>req.body?.csrf===req.user.csrf?next():res.sendStatus(403),limit,async(req,res)=>{
  const {action,to}=req.body
  const done=()=>res.redirect(303,'/admin/mailbox#mail-test')
  if(action==='check'){await check();return done()}
  if(action==='cancel'){
   if(probe?.state==='waiting'&&String(probe.started)===req.body.started)store(null)
   return done()
  }
  if(action!=='send'||!view().ready)return res.sendStatus(400)
  const reject=message=>{req.user.testNotice=message;return done()}
  if(typeof to!=='string'||to.length>254||!address.test(to.trim())||to.trim().toLowerCase()===connections.from.toLowerCase())
   return reject('Укажите другой адрес, на котором вы можете открыть письмо и ответить.')
  if(['waiting','sending'].includes(probe?.state))return reject('Проверка уже запущена.')
  const started=now()
  if(started-(get(key).sentAt||0)<60000)return reject('Повторная отправка доступна через минуту.')
  const id='<kim-test.'+randomUUID()+'@'+connections.from.split('@').at(-1)+'>'
  const p={id,to:to.trim(),state:'sending',started,config:config()}
  store(p)
  try{
   const result=await connections.send(p.to,'КиМ · Проверка почты '+id.slice(10,18),
    'Это тестовое письмо из панели прихода. Нажмите «Ответить» и отправьте короткий ответ с этого же адреса. Не создавайте новое письмо. Если вы не запрашивали проверку, просто проигнорируйте это письмо.',{messageId:id})
   if(!result?.accepted?.length)throw Error()
   const accepted=now()
   if(probe===p)store({...p,state:'waiting',accepted,deadline:accepted+lifetime})
  }catch{if(probe===p)store({...p,state:'uncertain'})}
  return done()
 })
 return view
}
