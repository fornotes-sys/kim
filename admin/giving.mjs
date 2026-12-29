import {createHash,timingSafeEqual,randomUUID} from 'node:crypto'
import express from 'express'
import {rateLimit} from 'express-rate-limit'
import {validDay} from './readings.mjs'

export const goals={build:'На строительство храма',parish:'На содержание прихода'}
export function sign(data,password){
 const input={...data,Password:password}
 return createHash('sha256').update(Object.keys(input).sort().filter(k=>k!=='Token'&&typeof input[k]!=='object').map(k=>input[k]).join('')).digest('hex')
}
async function request(method,data){
 const r=await fetch('https://securepay.tinkoff.ru/v2/'+method,{method:'POST',redirect:'error',headers:{'Content-Type':'application/json'},body:JSON.stringify(data),signal:AbortSignal.timeout(8000)})
 if(!r.ok)throw Error('network')
 return r.json()
}
export function ledger(db,bank,origin,send=request){
 db.exec(`CREATE TABLE IF NOT EXISTS donations(
 id TEXT PRIMARY KEY, terminal TEXT, goal TEXT, amount INTEGER, created INTEGER,
 payment TEXT, state TEXT, net INTEGER DEFAULT 0, issue TEXT DEFAULT '', UNIQUE(terminal,payment))`)
 const get=id=>db.prepare('SELECT * FROM donations WHERE id=?').get(id)
 const run=(sql,...args)=>db.prepare(sql).run(...args)
 const busy=new Set()
 const ensure=ok=>{if(!ok)throw Error('check')}
 const config=()=>{
  const b=bank()
  ensure(b.mode==='test'&&b.secret&&/^(?:DEMO[0-9]+|[0-9]+DEMO)$/i.test(b.terminal)&&origin.startsWith('https://'))
  return b
 }
 const call=async(method,fields,terminal)=>{
  const b=config()
  ensure(b.terminal===terminal)
  const data={...fields,TerminalKey:terminal}
  return send(method,{...data,Token:sign(data,b.secret)})
 }
 async function start(id,goal,rubles){
  const {terminal}=config()
  ensure(typeof id==='string'&&/^[a-f0-9-]{36}$/.test(id)&&typeof goal==='string'&&Object.hasOwn(goals,goal)&&typeof rubles==='string'&&/^[1-9]\d{0,6}$/.test(rubles))
  const amount=Number(rubles)*100
  ensure(run("INSERT OR IGNORE INTO donations(id,terminal,goal,amount,created,state) VALUES(?,?,?,?,?,'STARTED')",id,terminal,goal,amount,Date.now()).changes)
  try{
   const r=await call('Init',{OrderId:id,Amount:amount,Description:goals[goal],PayType:'O',NotificationURL:origin+'/api/donations/notify',SuccessURL:origin+'/help.html?goal='+goal+'#giving',FailURL:origin+'/help.html?goal='+goal+'#giving'},terminal)
   if(r.Success===false){run("UPDATE donations SET state='DECLINED' WHERE id=? AND payment IS NULL",id);return}
   ensure(r.Success===true&&r.OrderId===id&&r.TerminalKey===terminal&&r.Amount===amount&&/^\d+$/.test(String(r.PaymentId)))
   ensure(typeof r.PaymentURL==='string')
   const u=new URL(r.PaymentURL)
   ensure(u.protocol==='https:'&&/^(?:[a-z0-9-]+\.)*(?:tbank|tinkoff)\.ru$/.test(u.hostname)&&!u.username&&!u.password&&!u.port)
   ensure(run("UPDATE donations SET payment=?,state=CASE WHEN state='STARTED' THEN 'NEW' ELSE state END WHERE id=? AND (payment IS NULL OR payment=?)",String(r.PaymentId),id,String(r.PaymentId)).changes)
   return u.href
  }catch{run("UPDATE donations SET issue='Проверить создание' WHERE id=?",id);throw Error('init')}
 }
 async function sync(id,cancel=false,notification=null){
  const row=get(id)
  ensure(row&&!busy.has(id))
  // A repeated cancellation is a local refusal, not a failed reconciliation.
  if(cancel)ensure(row.payment&&!row.issue&&['NEW','AUTHORIZED','CONFIRMED'].includes(row.state))
  busy.add(id)
  try{
   let payment=row.payment||notification
   if(!payment){
    const r=await call('CheckOrder',{OrderId:id},row.terminal)
    ensure(r.Success===true&&r.OrderId===id&&r.Payments?.length===1)
    payment=String(r.Payments[0].PaymentId)
   }
   ensure(/^\d+$/.test(payment))
   if(cancel){
    run("UPDATE donations SET issue='Отмена отправлена' WHERE id=?",id)
    const result=await call('Cancel',{PaymentId:payment},row.terminal)
    ensure(result.Success===true&&String(result.PaymentId)===payment)
   }
   const r=await call('GetState',{PaymentId:payment},row.terminal)
   ensure(r.Success===true&&r.TerminalKey===row.terminal&&String(r.PaymentId)===payment&&r.OrderId===id)
   const status=r.Status,closed=['REFUNDED','REVERSED','CANCELED','REJECTED','DEADLINE_EXPIRED']
   ensure(['CONFIRMED','AUTHORIZED','NEW','FORM_SHOWED','AUTHORIZING','CONFIRMING',...closed].includes(status))
   ensure(r.Amount===row.amount||(closed.includes(status)&&r.Amount===0))
   // Cancel can be acknowledged before GetState reflects the reversal.
   ensure(!cancel||closed.includes(status))
   ensure(!closed.includes(row.state)||closed.includes(status))
   ensure(row.state!=='CONFIRMED'||status==='CONFIRMED'||closed.includes(status))
   run("UPDATE donations SET payment=?,state=?,net=?,issue='' WHERE id=?",payment,status,status==='CONFIRMED'?row.amount:0,id)
  }catch{run("UPDATE donations SET issue='Требуется сверка' WHERE id=?",id);throw Error('sync')}
  finally{busy.delete(id)}
 }
 async function notify(data){
  const b=config()
  ensure(data&&typeof data.Token==='string'&&/^[a-f0-9]{64}$/.test(data.Token)&&!Object.hasOwn(data,'Password')&&timingSafeEqual(Buffer.from(data.Token),Buffer.from(sign(data,b.secret))))
  ensure(typeof data.OrderId==='string')
  const row=get(data.OrderId)
  ensure(row&&row.terminal===b.terminal&&data.TerminalKey===row.terminal&&(!row.payment||String(data.PaymentId)===row.payment))
  ensure(data.Amount===row.amount)
  await sync(row.id,false,String(data.PaymentId))
 }
 return {get,start,sync,notify,view(){
  let ready=false
  try{config();ready=true}catch{}
  return {ready,key:randomUUID(),rows:db.prepare('SELECT * FROM donations ORDER BY created DESC LIMIT 100').all(),
   totals:db.prepare("SELECT goal,sum(net) total FROM donations WHERE issue='' GROUP BY goal").all()}
 }}
}

export function giving({app,admin,db,get,save,decrypt,origin,check,maintenance}){
 const book=ledger(db,()=>{const b=get('bank');return {...b,secret:b.secret&&decrypt(b.secret)}},origin)
 app.post('/api/donations/notify',rateLimit({limit:120,windowMs:60000}),express.json({limit:'16kb'}),async(req,res)=>{
  if(maintenance)return res.set('Retry-After','900').sendStatus(503)
  try{await book.notify(req.body);res.type('text').send('OK')}catch{res.sendStatus(400)}
 })
 admin.post('/giving/:action',async(req,res)=>{
  if(!req.user.primary||req.body?.csrf!==req.user.csrf)return res.sendStatus(403)
  const {goal,id,amount,confirm}=req.body,action=req.params.action
  if(action==='report'){
   check(typeof goal==='string'&&Object.hasOwn(goals,goal))
   const report={}
   for(const key of ['period','needs','report','date','spent','raised','target']){
    const v=req.body[key]??''
    check(typeof v==='string'&&v.length<=800)
    report[key]=v.trim()
   }
   check(!report.date||validDay(report.date))
   for(const k of ['spent','raised','target'])check(!report[k]||/^\d{1,12}$/.test(report[k]))
   check(!report.target||Number(report.target)>0)
   check(![report.spent,report.raised,report.target].some(Boolean)||report.date,'Укажите дату сверки')
   save('report-'+goal,report)
   if(goal==='build')save('fund',report.target&&report.raised?{goal:Number(report.target),raised:Number(report.raised)}:{})
   return res.redirect(303,'/admin/build')
  }
  if(maintenance)return res.sendStatus(503)
  check(typeof id==='string'&&['init','sync','cancel'].includes(action))
  if(action==='cancel')check(confirm==='yes','Подтвердите возврат или отмену')
  try{
   if(action==='init'){
    const url=await book.start(id,goal,amount)
    if(url){
     // Keep form-action 'self'. Only the creating session gets the link, once.
     const key=randomUUID()
     req.user.demoPayment={url,goal,amount,key,until:Date.now()+60000}
     return res.redirect(303,'/admin/bank?demo='+key)
    }
    req.user.notice='Банк отказал в создании платежа'
   }else{
    await book.sync(id,action==='cancel')
    req.user.notice='Состояние сверено с банком'
   }
  }catch{req.user.notice='Операция не подтверждена. Проверьте сумму и статус в банке перед повтором.'}
  res.redirect(303,'/admin/bank')
 })
 return book
}
