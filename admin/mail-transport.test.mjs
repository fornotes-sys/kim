import test from 'node:test'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {setTimeout as delay} from 'node:timers/promises'
import nodemailer from 'nodemailer'
import {simpleParser} from 'mailparser'
import {mailFixture} from './mail-fixture.mjs'
import {mailSettings} from './mail-settings.mjs'
import {mailTest} from './mail-test.mjs'
import {questionDesk} from './questions.mjs'

const visitor='reader@example.test'
const settings=env=>mailSettings({env,get:()=>({}),admin:{post(){}}})
function reply(parent,id,from=visitor,extra=[]){
 return ['From: '+from,'To: site@example.test','Subject: Re: Question','Message-ID: <'+id+'@example.test>',
  'In-Reply-To: '+parent,'References: '+parent,...extra,'Content-Type: text/plain; charset=utf-8',
  'Content-Transfer-Encoding: base64','',Buffer.from('Учебное уточнение').toString('base64'),''].join('\r\n')
}

test('SMTP и IMAP · недоверенный сертификат останавливает соединение до входа',{timeout:15000},async t=>{
 const {env,state}=await mailFixture(t)
 const connections=settings(env)
 await assert.rejects(connections.send(visitor,'Проверка','Учебное письмо'),/self.signed|certificate/i)
 const client=await connections.imapClient(connections.incoming)
 client.on('error',()=>client.close())
 try{await assert.rejects(client.connect(),/self.signed|certificate/i)}finally{client.close()}
 assert.equal(state.smtpLogins,0)
 assert.equal(state.imapLogins,0)
 assert.deepEqual(state.messages,[])
 assert.deepEqual(state.problems,[])
})

test('Проверка ящика · подтверждение только по заголовкам личного ответа через TLS',{timeout:15000},async t=>{
 const {env,state,trust}=await mailFixture(t)
 trust()
 const records=new Map()
 let submit
 const probe=mailTest({connections:settings(env),admin:{get(){},post(path,...steps){submit=steps.at(-1)}},
  get:k=>records.get(k)||{},save:(k,v)=>records.set(k,v),encrypt:s=>s,decrypt:s=>s})
 const action=action=>submit({body:{action,to:visitor},user:{}},{redirect:code=>assert.equal(code,303)})
 await action('send')
 assert.equal(probe().state,'waiting')
 const {messageId}=await simpleParser(state.messages[0])
 assert.match(messageId,/^<kim-test\..+@example\.test>$/)
 state.inbox.push(reply(messageId,'wrong','another@example.test'),reply(messageId,'auto',visitor,['X-Autorespond: yes']))
 await action('check')
 assert.equal(probe().state,'waiting')
 assert.equal(probe().error,false)
 state.inbox.push(reply(messageId,'correct'))
 await action('check')
 assert.equal(probe().state,'received')
 assert.deepEqual(state.fetched.map(f=>f.id),[2,1,3])
 assert.ok(state.fetched.every(f=>f.headersOnly))
 assert.equal(state.messages.length,1)
 assert.deepEqual(state.problems,[])
})

test('Письмо священника · SMTP STARTTLS, IMAP TLS, ответ в цепочку, повторный опрос и отказ',{timeout:20000},async t=>{
 const {env,state,trust}=await mailFixture(t)
 trust()
 const connections=settings(env)
 const db=new DatabaseSync(':memory:')
 db.exec('CREATE TABLE questions(id INTEGER PRIMARY KEY, created INTEGER NOT NULL, payload TEXT NOT NULL)')
 const insert=db.prepare('INSERT INTO questions VALUES(?,?,?)')
 for(const id of [1,2])insert.run(id,Date.now(),JSON.stringify({question:'Учебный вопрос '+id,email:visitor,visibility:'private'}))
 const events=[]
 let post,reload,incoming={}
 // Use the real transport clients. Trigger the same immediate poll as a mailbox settings change.
 const desk=questionDesk({db,connections:{from:connections.from,imapClient:connections.imapClient,
  get incoming(){return incoming},onChange(fn){reload=fn}},
  admin:{post(path,handler){assert.equal(path,'/questions/:id');post=handler}},
  alerts:{attach(){},queue(...args){events.push(args)}},staff:{view:()=>({can:()=>true})},
  mail:{enabled:connections.enabled,notify:connections.send},check:assert.ok,
  encrypt:s=>s,decrypt:s=>s,transaction(fn){
   db.exec('BEGIN')
   try{fn();db.exec('COMMIT')}catch(e){db.exec('ROLLBACK');throw e}
  }})
 t.after(()=>{incoming={};reload();db.close()})
 const row=id=>desk.view({}).rows.find(q=>q.id===id)
 const send=async(id,body)=>{
  const user={csrf:'csrf',email:'staff@example.test'}
  await post({user,params:{id},body:{op:'reply',csrf:user.csrf,rev:String(row(id).rev),body}},
   {redirect:code=>assert.equal(code,303)})
  return row(id).replies.at(-1)
 }
 async function poll(){
  incoming=connections.incoming
  reload()
  for(let i=0;i<500&&desk.mailState()==='Ожидает проверки';i++)await delay(10)
  assert.equal(desk.mailState(),'Почта проверена',JSON.stringify({commands:state.commands,errors:state.problems}))
 }
 const first=await send(1,'Первый учебный ответ')
 assert.equal(first.state,'sent')
 assert.equal(row(1).status,'Отвечено')
 const sent=await simpleParser(state.messages[0])
 assert.equal(sent.from.value[0].address,env.SMTP_FROM)
 assert.equal(sent.to.value[0].address,visitor)
 assert.equal(sent.text.trim(),first.body)
 assert.equal(sent.messageId,first.messageId)
 const other=await send(2,'Другая переписка')
 assert.notEqual(other.messageId,first.messageId)
 state.inbox.push(reply(sent.messageId,'unrelated','other@example.test'),
  reply(sent.messageId,'auto',visitor,['Auto-Submitted: auto-replied']),reply(sent.messageId,'incoming'))
 await poll()
 assert.deepEqual(state.fetched.filter(r=>!r.headersOnly).map(r=>r.id),[3])
 assert.equal(row(1).replies.at(-1).state,'incoming')
 assert.equal(row(1).replies.at(-1).body,'Учебное уточнение')
 assert.equal(row(1).seen,0)
 assert.equal(row(1).status,'В работе')
 assert.equal(row(2).replies.length,1)
 assert.deepEqual(events,[['letter',1,2]])
 const reads=state.fetched.length
 await poll()
 assert.equal(state.fetched.length,reads)
 state.inbox.push(reply(sent.messageId,'auto-alt',visitor,['X-Autoreply: yes']),
  reply(sent.messageId,'automatic',visitor,['Precedence: auto_reply']),
  reply(sent.messageId,'report').replace('text/plain; charset=utf-8','multipart/report; report-type=delivery-status; boundary="test"'),
  reply(sent.messageId,'two-senders',visitor,['From: second@example.test']),
  reply(sent.messageId,'auto-vacation',visitor,['X-Autorespond: yes']))
 await poll()
 assert.equal(row(1).replies.length,2,'Автоответы не добавляются к личным письмам')
 assert.deepEqual(state.fetched.filter(r=>!r.headersOnly).map(r=>r.id),[3])
 state.validity++
 await poll()
 assert.equal(row(1).replies.length,2)
 assert.equal(events.length,1)
 state.reject=true
 const failed=await send(1,'Ответ для проверки отказа')
 assert.equal(failed.state,'failed')
 assert.equal(row(1).status,'В работе')
 assert.equal(desk.overview({filter:'delivery'}).delivery,1)
 assert.equal(state.messages.length,2)
 state.reject=false
 await poll()
 assert.equal(state.messages.length,2)
 const retry=await send(1,failed.body)
 assert.equal(retry.state,'sent')
 assert.notEqual(retry.messageId,failed.messageId)
 const next=await simpleParser(state.messages[2])
 assert.equal(next.messageId,retry.messageId)
 assert.equal(next.inReplyTo,'<incoming@example.test>')
 assert.deepEqual(next.references,[sent.messageId,next.inReplyTo])
 assert.equal(desk.overview({filter:'delivery'}).delivery,0)
 assert.equal(state.smtpLogins,4)
 assert.equal(state.imapLogins,5)
 assert.ok(state.commands.includes('EXAMINE'))
 assert.ok(!state.commands.includes('SELECT'))
 assert.deepEqual(state.problems,[])
})

test('SMTP · прямое TLS-соединение с проверкой сертификата в режиме 465',{timeout:15000},async t=>{
 const {env,state,trust}=await mailFixture(t,true)
 trust()
 // Exercise the configured 465 path on a random loopback port. The client and TLS settings stay intact.
 const transport=nodemailer.createTransport
 t.mock.method(nodemailer,'createTransport',options=>{
  assert.equal(options.host,'127.0.0.1')
  assert.equal(options.port,465)
  assert.equal(options.secure,true)
  assert.equal(options.tls.rejectUnauthorized,true)
  return transport({...options,port:env.SMTP_PORT})
 })
 await settings({...env,SMTP_PORT:'465'}).send(visitor,'Проба','Сообщение для проверки')
 assert.equal(state.messages.length,1)
 assert.equal(state.smtpLogins,1)
 const message=await simpleParser(state.messages[0])
 assert.equal(message.to.value[0].address,visitor)
 assert.equal(message.subject,'Проба')
 assert.deepEqual(state.problems,[])
})
