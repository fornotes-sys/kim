import {test} from 'node:test'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {randomUUID} from 'node:crypto'
import {ledger,sign} from './giving.mjs'
function stub(t){
 const db=new DatabaseSync(':memory:')
 t.after(()=>db.close())
 const b={mode:'test',terminal:'123DEMO',secret:'test'}
 const tx={PaymentId:'17',Success:true,TerminalKey:b.terminal,Status:'NEW',PaymentURL:'https://securepay.tinkoff.ru/pay'}
 const id=randomUUID()
 const book=ledger(db,()=>b,'https://parish.invalid',async(method,p)=>{
  assert.equal(p.Token,sign(p,b.secret))
  if(method==='Init'){
   Object.assign(tx,{OrderId:p.OrderId,Amount:p.Amount})
   if(tx.offline)throw Error('offline')
  }
  if(method==='CheckOrder')return {OrderId:id,Success:true,Payments:[{PaymentId:'17'}]}
  if(method==='Cancel')tx.Status=tx.Status==='CONFIRMED'?'REFUNDED':'CANCELED'
  return {...tx}
 })
 return {book,id,tx,b,notify:()=>book.notify({...tx,Token:sign(tx,b.secret)})}
}
for(const goal of ['build','parish'])test('E3 · '+goal+' · повтор, подмена суммы, сверка и полный возврат',async t=>{
 const {book,id,tx,notify}=stub(t)
 await book.start(id,goal,'300')
 await assert.rejects(book.start(id,goal,'300'))
 assert.equal(book.get(id).net,0)
 tx.Status='CONFIRMED'
 await assert.rejects(book.notify({...tx,Token:'0'.repeat(64)}))
 tx.Amount++
 await assert.rejects(notify())
 await assert.rejects(book.sync(id))
 assert.equal(book.get(id).net,0)
 tx.Amount--
 await notify();await notify()
 assert.equal(book.view().totals[0].total,30000)
 assert.equal(book.get(id).goal,goal)
 await book.sync(id,true)
 assert.equal(book.get(id).net,0)
 await assert.rejects(book.sync(id,true))
})
test('E3 · потеря связи при создании, восстановление и отмена',async t=>{
 const {book,id,tx}=stub(t)
 tx.offline=true
 await assert.rejects(book.start(id,'build','10'))
 assert.equal(book.get(id).net,0)
 delete tx.offline
 await book.sync(id)
 await book.sync(id,true)
 assert.equal(book.get(id).state,'CANCELED')
})
test('E3 · отказ, запрет боевого терминала, неверная цель',async t=>{
 const {book,id,tx,b}=stub(t)
 await assert.rejects(book.start(id,'other','100'))
 tx.Success=false
 await book.start(id,'parish','100')
 assert.equal(book.get(id).state,'DECLINED')
 b.mode='live'
 await assert.rejects(book.start(randomUUID(),'build','100'))
})
