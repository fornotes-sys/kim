import test from 'node:test'
import assert from 'node:assert/strict'
import {once} from 'node:events'
import {spawn} from 'node:child_process'
import {randomBytes} from 'node:crypto'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {DatabaseSync} from 'node:sqlite'
import {setTimeout as delay} from 'node:timers/promises'
import {getCACertificates} from 'node:tls'
import {load} from 'cheerio'
import {simpleParser} from 'mailparser'
import {mailFixture} from './mail-fixture.mjs'
import express from 'express'
import {revision} from './privacy.mjs'
import {visitReminders} from './visit-reminders.mjs'

const origin='https://parish.invalid'
const reader='reader@example.test'
const minute=60000
// Start at 07:50 Moscow time. Only the application's clock advances.
// The SMTP peer, its certificate and the test runner use real time.
const now=Date.parse('2098-01-01T07:50:00+03:00')

async function application(t){
 const {env,state,trust}=await mailFixture(t)
 trust()
 const home=mkdtempSync(join(tmpdir(),'kim-visit-'))
 const password=randomBytes(24).toString('hex')
 const boot=`
  import {mock} from 'node:test'
  import {subscribe} from 'node:diagnostics_channel'
  import {setDefaultCACertificates} from 'node:tls'
  import {Socket} from 'node:net'
  mock.timers.enable({apis:['Date','setInterval'],now:${now}})
  setDefaultCACertificates([process.env.TEST_CA])
  const connect=Socket.prototype.connect
  Socket.prototype.connect=function(...args){
   const options=Array.isArray(args[0])?args[0][0]:args[0]
   if(options?.host!=='127.0.0.1'||String(options.port)!==process.env.SMTP_PORT)throw Error('Only local SMTP allowed')
   return connect.apply(this,args)
  }
  globalThis.fetch=()=>{throw Error('No external requests')}
  subscribe('tracing:net.server.listen:asyncEnd',({server})=>process.send(server.address()))
  process.on('message',ms=>{mock.timers.tick(ms);process.send(Date.now())})
  await import('./server.mjs')
 `
 const child=spawn(process.execPath,['--input-type=module','-e',boot],{
  cwd:import.meta.dirname,stdio:['ignore','ignore','inherit','ipc'],
  env:{KIM_DATA:home,KIM_PASSWORD:password,KIM_KEY:randomBytes(32).toString('hex'),KIM_ORIGIN:origin,
   KIM_FORMS_REVISION:revision,PORT:'0',TEST_CA:getCACertificates('default')[0],
   SMTP_HOST:env.SMTP_HOST,SMTP_PORT:env.SMTP_PORT,SMTP_USER:env.SMTP_USER,SMTP_PASS:env.SMTP_PASS,SMTP_FROM:env.SMTP_FROM}
 })
 const done=once(child,'exit')
 let db,log
 t.after(async()=>{
  if(child.exitCode===null&&child.signalCode===null)child.kill()
  await done
  db?.close();log?.close()
  rmSync(home,{recursive:true,force:true})
 })
 const [addr]=await Promise.race([once(child,'message'),done.then(()=>{throw Error('Не запустился тестовый сервер')})])
 assert.equal(addr.address,'127.0.0.1')
 const base='http://127.0.0.1:'+addr.port
 // Polling can overlap the short write lock after the SMTP acknowledgement.
 db=new DatabaseSync(join(home,'subscriptions.sqlite'),{readOnly:true,timeout:3000})
 log=new DatabaseSync(join(home,'kim.sqlite'),{readOnly:true,timeout:3000})
 const rows=()=>db.prepare('SELECT * FROM visit_reminders ORDER BY requested').all()
 const topics=()=>db.prepare('SELECT topic FROM optins').all().map(row=>row.topic)
 const failures=()=>log.prepare("SELECT actor FROM activity WHERE kind='mailingError'").all().map(row=>row.actor)
 let cookie='',elapsed=0
 const call=async(path,data,status=200,source=origin)=>{
  const headers={origin:source}
  if(path.startsWith('/admin/'))headers.cookie=cookie
  const response=await fetch(base+path,{headers,redirect:'manual',method:data?'POST':'GET',body:data&&new URLSearchParams(data)})
  assert.equal(response.status,status,path.split('/').slice(0,3).join('/'))
  assert.match(response.headers.get('x-robots-tag'),/noindex/)
  if(path==='/admin/login')cookie=response.headers.get('set-cookie').split(';')[0]
  if(/^\/(confirm|unsubscribe|visit)\//.test(path)){
   assert.equal(response.headers.get('referrer-policy'),'no-referrer')
   assert.equal(response.headers.get('cache-control'),'no-store')
  }
  return response.text()
 }
 await call('/admin/login',{password},303)
 const csrf=load(await call('/admin/events'))('form[action="/admin/visit/schedule"] [name=csrf]').first().val()
 const schedule=fields=>call('/admin/visit/schedule',{csrf,day:'2098-01-02',service:'Учебная встреча',place:'Учебный зал',confirm:'yes',...fields},303)
 const advance=async(minutes,complete=()=>true)=>{
  const response=once(child,'message')
  child.send(minutes*minute)
  elapsed+=minutes
  assert.equal((await response)[0],now+elapsed*minute)
  for(let n=0;n<500&&!complete();n++)await delay(10)
  assert.ok(complete(),'Очередь не завершила отправку на минуте '+elapsed)
 }
 return {call,schedule,advance,rows,topics,failures,state}
}

test('Встреча · календарь, подтверждение и отказ SMTP, повтор, перенос, отписка и отмена через STARTTLS',{timeout:60000},async t=>{
 const {call,schedule,advance,rows,topics,failures,state}=await application(t)
 const message=async(index,subject,to=reader)=>{
  const mail=await simpleParser(state.messages[index])
  assert.equal(mail.subject,subject)
  assert.deepEqual(mail.to.value.map(v=>v.address),[to])
  assert.equal(mail.from.value[0].address,'site@example.test')
  return mail.text
 }
 const link=(text,prefix)=>{
  const url=text.split(/\r?\n/).find(s=>s.startsWith(origin+prefix))
  assert.ok(url,prefix)
  return new URL(url).pathname
 }
 const request=async email=>{
  const card=load(await call('/calendar.html'))('.visit-card form')
  assert.equal(card.length,1)
  const field=k=>card.find('[name='+k+']').val()
  return call(card.attr('action'),{email,adult:field('adult'),consent:field('consent'),rev:field('rev')})
 }
 const invitation='Подтвердите напоминание о богослужении'
 await schedule({op:'add',time:'08:00'})
 state.reject=true
 assert.match(await request(reader),/Не удалось отправить/)
 assert.equal(rows().length,0)
 assert.deepEqual(failures(),['Сайт'])
 assert.equal(state.messages.length,0)
 state.reject=false
 await request(reader)
 const first=await message(0,invitation)
 const id=rows()[0].visit
 await schedule({op:'move',id,rev:1,time:'08:10'})
 assert.match(await call(link(first,'/confirm/visit/'),{}),/устарела/)
 // An old, unusable confirmation must not block a request for the new time.
 await request(reader)
 await request(reader.toUpperCase())
 assert.equal(state.messages.length,2)
 const next=await message(1,invitation)
 assert.match(next,/08:10 по Москве/)
 const confirm=link(next,'/confirm/visit/')
 await call(confirm,{},403,'https://other.invalid')
 assert.equal(rows()[0].confirmed,null)
 await call(confirm,{})
 await call(confirm,{})
 assert.equal(rows()[0].due,now+20*minute)
 assert.deepEqual(topics(),[])
 // An independent opt-in and a second reminder must survive a scoped unsubscribe.
 await call('/subscribe',{email:reader,adult:'yes',topic:'news',consent:revision,source:'index'})
 await call(link(await message(2,'Подтвердите выбор писем прихода'),'/confirm/'),{})
 assert.deepEqual(topics(),['news'])
 const other='second@example.test'
 await request(other)
 await call(link(await message(3,invitation,other),'/confirm/visit/'),{})
 assert.equal(rows().length,2)
 assert.doesNotMatch(JSON.stringify(rows()),/example\.test/)
 const stop=link(next,'/unsubscribe/visit/')
 await call(stop,{},403,'https://other.invalid')
 assert.equal(rows().length,2)
 await call(stop,{})
 await call(stop,{})
 assert.equal(rows().length,1)
 assert.deepEqual(topics(),['news'])
 await advance(19)
 assert.equal(state.messages.length,4)
 const before=failures().length
 state.reject=true
 await advance(1,()=>failures().length===before+1)
 assert.equal(rows()[0].retry,now+35*minute)
 assert.equal(failures().at(-1),'Сайт')
 state.reject=false
 await advance(14)
 assert.equal(state.messages.length,4)
 await advance(1,()=>rows()[0].due===null)
 const reminder=await message(4,'Напоминание о богослужении',other)
 assert.ok(reminder.includes(origin+'/calendar.html#visit-'+id))
 assert.match(reminder,/08:10 по Москве/)
 await schedule({op:'move',id,rev:2,time:'09:00'})
 await advance(1,()=>rows()[0].revision===3)
 const moved=await message(5,'Богослужение перенесли',other)
 assert.match(moved,/Прежнее время.*08:10/)
 assert.match(moved,/09:00 по Москве/)
 assert.equal(rows()[0].due,now+70*minute)
 await advance(33)
 assert.equal(state.messages.length,6)
 await advance(1,()=>rows()[0].due===null)
 assert.match(await message(6,'Напоминание о богослужении',other),/09:00 по Москве/)
 await schedule({op:'remove',id,rev:3,cancel:'yes',note:'Встреча не состоится.'})
 await advance(1,()=>rows().length===0)
 assert.match(await message(7,'Богослужение отменено',other),/Встреча не состоится/)
 await advance(2)
 assert.deepEqual(topics(),['news'])
 assert.equal(state.messages.length,8)
 assert.equal(state.smtpLogins,10)
 assert.deepEqual(state.problems,[])
})

test('Одна очередь встреч · параллельная обработка, перезапуск после отказа и режим восстановления',async t=>{
 t.mock.timers.enable({apis:['Date'],now})
 const dir=mkdtempSync(join(tmpdir(),'kim-visit-workers-'))
 const file=join(dir,'subscriptions.sqlite')
 const sent=[],errors=[]
 let reject=true
 const row={id:'event',rev:1,starts:now+86400000}
 const mail={enabled:true,async notify(to){
  sent.push(to)
  if(reject)throw Error('SMTP')
 }}
 const workers=[]
 const db=new DatabaseSync(file)
 t.after(()=>{
  for(const job of workers)job.close()
  db.close()
  rmSync(dir,{recursive:true,force:true})
 })
 function launch(maintenance=false){
  const job=visitReminders({app:express(),file,origin,mail,maintenance,summary:()=>'',current:()=>maintenance?[]:[row],
   start:r=>r.starts,decrypt:value=>value,record:kind=>errors.push(kind)})
  workers.push(job)
  return job
 }
 launch()
 launch()
 db.prepare(`INSERT INTO visit_reminders(visit,person,contact,stop,confirmed,revision,starts,due)
  VALUES(?,?,?,?,?,?,?,?)`).run(row.id,'id',JSON.stringify({to:reader,stop:'test',revision}),'hash',now-1,row.rev,row.starts,now)
 // Both scans run before the first asynchronous SMTP result is handled.
 const tick=()=>Promise.all(workers.map(job=>job.tick()))
 await tick()
 assert.deepEqual(sent,[reader])
 assert.deepEqual(errors,['mailingError'])
 workers.pop().close()
 launch()
 t.mock.timers.tick(15*minute-1)
 await tick()
 assert.deepEqual(sent,[reader])
 reject=false
 t.mock.timers.tick(1)
 await tick()
 await tick()
 assert.deepEqual(sent,[reader,reader])
 assert.deepEqual(errors,['mailingError'])
 // The restored content snapshot can predate an independently stored reminder.
 await launch(true).tick()
 assert.equal(db.prepare('SELECT count(*) n FROM visit_reminders').get().n,1)
})
