// E3. Real application routes and SQLite schema, no external traffic or payment page visits.
import test from 'node:test'
import assert from 'node:assert/strict'
import {fork} from 'node:child_process'
import {randomBytes,randomUUID} from 'node:crypto'
import {once} from 'node:events'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {DatabaseSync} from 'node:sqlite'
import {isDeepStrictEqual} from 'node:util'
import {load} from 'cheerio'
import {goals,ledger,sign} from './giving.mjs'

const origin='https://parish.invalid',TerminalKey='DEMO123'
const notifyPath='/api/donations/notify'
const signed=(fields,secret)=>({...fields,Token:sign(fields,secret)})

async function application(cleanup,env,secret){
 const child=fork(join(import.meta.dirname,'mock-bank.mjs'),[],{env,execArgv:[],stdio:['ignore','ignore','inherit','ipc']})
 const done=once(child,'exit')
 async function stop(){
  if(child.exitCode===null&&child.signalCode===null)child.kill()
  await done
 }
 cleanup.defer(stop)
 const [address]=await Promise.race([
  once(child,'message',{signal:AbortSignal.timeout(30000)}),
  done.then(()=>{throw Error('Сервер репетиции не запустился')})
 ])
 assert.equal(address.address,'127.0.0.1')
 const pending=[],errors=[]
 function expect(method,fields,reply){
  pending.push({method,data:signed({...fields,TerminalKey},secret),reply})
 }
 child.on('message',({method,data})=>{
  const expected=pending.shift()
  if(!expected||expected.method!==method||!isDeepStrictEqual(expected.data,data))errors.push(method||'unknown')
  child.send(errors.length?null:expected.reply)
 })
 let cookie='',csrf=''
 async function request(path,status,form){
  const notify=path===notifyPath
  const headers=notify?{'Content-Type':'application/json'}:path.startsWith('/admin/')?{origin,cookie}:{}
  const body=notify?JSON.stringify(form):form?new URLSearchParams({csrf,...form}):undefined
  const response=await fetch('http://127.0.0.1:'+address.port+path,{method:form?'POST':'GET',headers,body,redirect:'manual',signal:AbortSignal.timeout(20000)})
  const text=await response.text()
  assert.deepEqual(errors,[],'Unexpected bank request or fields · '+path)
  assert.deepEqual(pending.map(x=>x.method),[],'Missing bank request · '+path)
  assert.equal(response.status,status,path)
  assert.equal(response.headers.get('x-robots-tag'),'noindex',path)
  if(path.startsWith('/admin/bank')){
   assert.match(response.headers.get('content-security-policy'),/form-action 'self'/)
   assert.equal(response.headers.get('cache-control'),'no-store')
  }
  if(notify&&status===503)assert.equal(response.headers.get('retry-after'),'900')
  assert.ok(!text.includes(secret)&&!text.includes(env.KIM_PASSWORD))
  if(path==='/admin/login')cookie=response.headers.get('set-cookie').split(';')[0]
  if(notify&&status===200)assert.equal(text,'OK')
  return form?response.headers.get('location'):load(text)
 }
 const read=path=>request(path,200)
 const post=(path,form,status=303)=>request('/admin/'+path,status,form)
 const notify=(data,status=200)=>request(notifyPath,status,signed(data,secret))
 assert.equal(await post('giving/init',{id:randomUUID()}),'/admin/login')
 await post('login',{password:env.KIM_PASSWORD})
 csrf=(await read('/admin/bank'))('input[name=csrf]').first().val()
 assert.ok(csrf)
 return {read,post,expect,notify,request,stop}
}

test('E3 · две цели в одном журнале, повтор уведомления, сверка и закрытие без изменения публичных сумм',async t=>{
 await using cleanup=new AsyncDisposableStack()
 const dir=mkdtempSync(join(tmpdir(),'kim-bank-'))
 cleanup.defer(()=>rmSync(dir,{recursive:true,force:true}))
 const env={KIM_ORIGIN:origin,KIM_KEY:randomBytes(32).toString('hex'),KIM_PASSWORD:randomUUID(),KIM_DATA:dir,PORT:'0'}
 const secret=randomUUID()
 const {read,post,expect,notify,request,stop}=await application(cleanup,env,secret)
 const db=new DatabaseSync(join(dir,'kim.sqlite'),{readOnly:true})
 cleanup.defer(()=>db.close())
 const order=tx=>db.prepare('SELECT * FROM donations WHERE id=?').get(tx.OrderId)
 function state(tx,status,net=0,issue=''){
  const row=order(tx)
  assert.deepEqual([row.state,row.net,row.issue],[status,net,issue])
 }
 const initForm='form[action="/admin/giving/init"]'
 assert.equal((await read('/admin/bank'))(initForm).length,0)
 await post('bank',{mode:'test',terminal:TerminalKey,secret})
 await post('giving/report',{goal:'build',date:'2026-12-01',target:'900',raised:'180',spent:'10'})
 await post('giving/report',{goal:'parish',date:'2026-12-02',target:'700',raised:'110',spent:'45'})
 async function publicSums(){
  const home=await read('/'),build=await read('/build.html')
  assert.equal(home('[data-fund-pct]').text(),'20%')
  assert.match(home('[data-fund-sums]').text(),/Собрано 180 ₽ из 900 ₽/)
  assert.match(build('#reports').text(),/Собрано 180 ₽ из 900 ₽/)
  for(const key of ['build','parish']){
   const page=await read('/help.html?goal='+key)
   assert.equal(page('#giving-'+key+' [aria-current=true]').length,1)
   assert.match(page('#giving-build').text(),/Цель 900 ₽ · Собрано 180 ₽ · Потрачено 10 ₽/)
   assert.match(page('#giving-parish').text(),/Цель 700 ₽ · Собрано 110 ₽ · Потрачено 45 ₽/)
   assert.equal(page('#giving form,a[href*="securepay"],form[action*="/giving/"]').length,0)
  }
 }
 async function start(goal,rubles,PaymentId,{offline=false,skipLink=false}={}){
  const bank=await read('/admin/bank')
  const OrderId=bank(initForm+' input[name=id]').val(),Amount=rubles*100
  assert.ok(OrderId)
  const form={id:OrderId,amount:String(rubles),goal}
  const tx={OrderId,TerminalKey,PaymentId,Amount,Success:true,Status:'NEW'}
  const back=origin+'/help.html?goal='+goal+'#giving'
  const host=goal==='build'?'securepay.tinkoff.ru':'securepay.tbank.ru'
  const PaymentURL='https://'+host+'/test/'+PaymentId+'?demo=yes&form=1'
  await post('giving/init',{...form,csrf:'invalid'},403)
  expect('Init',{OrderId,Amount,Description:goals[goal],PayType:'O',NotificationURL:origin+notifyPath,SuccessURL:back,FailURL:back},offline?null:{...tx,PaymentURL})
  const next=await post('giving/init',form)
  if(offline)assert.equal(next,'/admin/bank')
  else{
   assert.match(next,/^\/admin\/bank\?demo=[0-9a-f-]{36}$/)
   const selector='a[href*="securepay"]'
   if(!skipLink){
    const link=(await read(next))(selector)
    assert.equal(link.attr('href'),PaymentURL)
    assert.equal(link.attr('rel'),'noopener noreferrer')
    assert.equal(link.closest('details[open]').length,1)
   }
   assert.equal((await read('/admin/bank'))(selector).length,0)
   assert.equal((await read(next))(selector).length,0)
  }
  assert.equal(order(tx).goal,goal)
  assert.equal(order(tx).amount,Amount)
  assert.equal(await post('giving/init',form),'/admin/bank')
  if(offline)state(tx,'STARTED',0,'Проверить создание')
  else state(tx,'NEW')
  return tx
 }
 const status=(tx,reply=tx)=>expect('GetState',{PaymentId:tx.PaymentId},reply)
 const sync=tx=>post('giving/sync',{id:tx.OrderId})
 const cancel=tx=>post('giving/cancel',{id:tx.OrderId,confirm:'yes'})
 async function totals(build,parish){
  const bank=await read('/admin/bank')
  const actual=bank('p').map((_,p)=>bank(p).text()).get().filter(x=>x.includes('подтверждено в тесте'))
  const expected=Object.entries({build,parish}).filter(([,n])=>n!==null).map(([k,n])=>goals[k]+' · подтверждено в тесте '+n+' ₽')
  assert.deepEqual(actual.sort(),expected.sort())
 }
 const a=await start('build',321,'101')
 const b=await start('parish',432,'102')
 await publicSums() // Both return pages are public, neither is proof of payment.
 await totals(0,0)
 const confirmed={...a,Status:'CONFIRMED'}
 await request(notifyPath,400,{...confirmed,Token:'0'.repeat(64)})
 for(const patch of [{Amount:1},{PaymentId:b.PaymentId},{OrderId:b.OrderId},{TerminalKey:'DEMO999'}])await notify({...confirmed,...patch},400)
 state(a,'NEW')
 status(a,{...a,Status:'AUTHORIZED'})
 await notify(confirmed)
 state(a,'AUTHORIZED')
 await totals(0,0)
 for(let i=0;i<2;i++){status(a,confirmed);await notify(confirmed)}
 state(a,'CONFIRMED',32100)
 status(b,{...b,OrderId:a.OrderId,Status:'CONFIRMED'})
 await sync(b)
 state(b,'NEW',0,'Требуется сверка')
 await totals(321,null)
 status(b,{...b,Status:'CONFIRMED'})
 await sync(b)
 state(b,'CONFIRMED',43200)
 await totals(321,432)
 await publicSums()

 // An interrupted order may be recovered by order id. Authorization alone is not income.
 const c=await start('build',543,'103',{offline:true})
 expect('CheckOrder',{OrderId:c.OrderId},{OrderId:c.OrderId,Success:true,Payments:[{PaymentId:c.PaymentId}]})
 status(c,{...c,Status:'AUTHORIZED'})
 await sync(c)
 state(c,'AUTHORIZED')
 await post('giving/cancel',{id:c.OrderId},400)
 const reversed={...c,Status:'REVERSED',Amount:0}
 expect('Cancel',{PaymentId:c.PaymentId},reversed)
 status(c,reversed)
 await cancel(c)
 state(c,'REVERSED')
 await cancel(c)
 state(c,'REVERSED')
 const d=await start('parish',654,'104',{skipLink:true})
 const canceled={...d,Status:'CANCELED'}
 expect('Cancel',{PaymentId:d.PaymentId},canceled)
 status(d,canceled)
 await cancel(d)
 state(d,'CANCELED')
 await totals(321,432)

 // A cancellation acknowledgement without a conclusive GetState cannot settle the order.
 const refunded={...a,Status:'REFUNDED',Amount:0}
 expect('Cancel',{PaymentId:a.PaymentId},refunded)
 status(a,confirmed)
 await cancel(a)
 state(a,'CONFIRMED',32100,'Требуется сверка')
 await totals(0,432)
 await cancel(a)
 status(a,refunded)
 await sync(a)
 state(a,'REFUNDED')
 status(a,refunded)
 await notify(confirmed) // late callback cannot credit it again
 state(a,'REFUNDED')
 status(b,{...b,Status:'PARTIAL_REFUNDED',Amount:12300})
 await sync(b)
 state(b,'CONFIRMED',43200,'Требуется сверка')
 await totals(0,0)
 status(b,{...b,Status:'REFUNDED',Amount:0})
 await sync(b)
 state(b,'REFUNDED')
 await totals(0,0)
 await publicSums()
 assert.equal(db.prepare('SELECT count(*) AS n FROM donations').get().n,4)

 await stop()
 const offline=await application(cleanup,{...env,KIM_MAINTENANCE:'1'},secret)
 await offline.notify(confirmed,503)
 await offline.post('giving/sync',{id:a.OrderId},503)
 state(a,'REFUNDED')
 t.diagnostic('4 учебных заказа, 2 цели, публичные суммы неизменны, обслуживание без обращения к банку')
})

test('E3 · ссылка на форму требует HTTPS и адрес банка без логина и нестандартного порта',async t=>{
 const db=new DatabaseSync(':memory:')
 t.after(()=>db.close())
 const config={terminal:TerminalKey,secret:randomUUID(),mode:'test'}
 for(const PaymentURL of [
  'http://securepay.tbank.ru/test','https://securepay.tinkoff.ru.invalid/test',
  'https://other-tbank.ru/test','https://demo@securepay.tinkoff.ru/test',
  'https://securepay.tbank.ru:8443/test',['https://securepay.tbank.ru/test']
 ]){
  const book=ledger(db,()=>config,origin,async(_,fields)=>({...fields,PaymentURL,PaymentId:'1',Success:true}))
  const id=randomUUID()
  await assert.rejects(book.start(id,'build','10'),/init/)
  assert.equal(book.get(id).payment,null)
  assert.equal(book.get(id).net,0)
 }
})
