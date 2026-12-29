import test from 'node:test'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {setImmediate as tick} from 'node:timers/promises'
import {renderFile} from 'ejs'
import {fileURLToPath} from 'node:url'
import {audioURL,transcribe,transcriptText,wav} from './max-voice.mjs'
import {priestAlerts} from './priest-alerts.mjs'
import {questionDesk} from './questions.mjs'

const sampleURL='https://media.max.ru/test'
function sample(seconds=1){
 const bytes=seconds*32000
 const header=Buffer.from('524946460000000057415645666d74201000000001000100803e0000007d0000020010006461746100000000','hex')
 header.writeUInt32LE(36+bytes,4)
 header.writeUInt32LE(bytes,40)
 return Buffer.concat([header,Buffer.alloc(bytes)])
}
function environment(t){
 for(const name of ['KIM_WHISPER_PORT','KIM_MAX_MEDIA_HOSTS']){
  const value=process.env[name]
  t.after(()=>{if(value===undefined)delete process.env[name];else process.env[name]=value})
 }
 process.env.KIM_WHISPER_PORT='18765'
 process.env.KIM_MAX_MEDIA_HOSTS='cdn.example.test'
}

test('MAX · маркеры тишины не подменяют диктовку, содержательный текст сохраняется дословно',()=>{
 for(const value of [' [BLANK_AUDIO]\n[BLANK_AUDIO]. ','<|nospeech|>','[SILENCE] [NO_SPEECH]'])
  assert.throws(()=>transcriptText(value),/text/)
 for(const value of ['Ирина, литургия 12 января в 9:00.\nПриходите к началу.','Что означает [BLANK_AUDIO]?'])
  assert.equal(transcriptText(value),value)
})

test('MAX · диктовка ограничена адресом, объёмом, длительностью и проверкой прав',async t=>{
 environment(t)
 assert.equal(audioURL('https://cdn.example.test/a'),'https://cdn.example.test/a')
 for(const url of ['http://media.max.ru/a','https://max.ru.example.test','https://127.0.0.1','https://user@max.ru','https://max.ru:999'])
  assert.throws(()=>audioURL(url))
 const mock=t.mock.method(globalThis,'fetch',async()=>new Response('x',{headers:{'Content-Length':'11000000'}}))
 delete process.env.KIM_WHISPER_PORT
 await assert.rejects(transcribe(sampleURL),/disabled/)
 process.env.KIM_WHISPER_PORT='18765'
 await assert.rejects(transcribe(sampleURL,()=>false),/permission/)
 assert.equal(mock.mock.callCount(),0)
 await assert.rejects(transcribe(sampleURL),/download/)
 mock.mock.mockImplementation(async()=>new Response(Buffer.alloc(10*1024*1024+1)))
 await assert.rejects(transcribe(sampleURL),/size/)
 await assert.rejects(wav(Buffer.from('not audio')))
 await assert.rejects(wav(sample(181)))
 assert.equal((await wav(sample(180))).length,44+180*32000)
})

// No network or persistent fixtures. Tokens stand in for the server's encrypted blobs.
async function setup(t){
 environment(t)
 const db=new DatabaseSync(':memory:')
 t.after(()=>db.close())
 db.exec(`CREATE TABLE questions(id INTEGER PRIMARY KEY, created INTEGER NOT NULL, payload TEXT NOT NULL);
  CREATE TABLE staff(email TEXT,role TEXT,permissions TEXT,version INTEGER);
  INSERT INTO staff VALUES('helper@example.test','staff','["replyQuestions"]',1)`)
 let now=Date.now(),seq=0
 t.mock.method(Date,'now',()=>now)
 const routes=new Map(),api={post:(path,...handlers)=>routes.set(path,handlers)}
 const blobs=new Map(),store=new Map(),bot=[],letters=[]
 const encrypt=text=>{const key=String(++seq);blobs.set(key,text);return key}
 const decrypt=key=>blobs.get(key)
 const get=name=>store.get(name)||{},save=(name,value)=>store.set(name,value)
 const check=ok=>assert.ok(ok)
 const staff={record(){},view:()=>({can:()=>true})}
 const connection={incoming:{},from:'site@example.test',onChange(){}}
 const binding={id:'a',uid:'55',email:'helper@example.test',version:1,kinds:['question','letter']}
 const secret='a'.repeat(64)
 const configure=bindings=>save('priestMax',{data:encrypt(JSON.stringify({secret,token:'fake',bindings}))})
 configure([binding])
 const state={text:'Проверьте время литургии.',fail:false}
 const mail={enabled:true,notify:async(to,subject,text,thread)=>{
  letters.push({to,subject,text,thread})
  if(state.fail)throw Error('offline')
  return {accepted:[to]}
 }}
 const call=async(token,path,method,body)=>{
  assert.equal(token,'fake')
  assert.match(path,/user_id=55&disable_link_preview=true/)
  const mid='bot.'+(++seq)
  bot.push({mid,...body,buttons:body.attachments?.[0]?.payload.buttons.flat().map(b=>b.text)})
  return {message:{body:{mid}}}
 }
 const shared={db,admin:api,staff,encrypt,decrypt,mail,check}
 const alerts=priestAlerts({...shared,app:api,origin:'https://example.test',get,save,hash:k=>k,call})
 const desk=questionDesk({...shared,alerts,connections:connection,transaction:f=>f()})
 const question={question:'Учебный вопрос',topic:'Расписание',email:'visitor@example.test',visibility:'private'}
 const insert=(id,age=0,extra={})=>db.prepare('INSERT INTO questions(id,created,activity,payload) VALUES(?,?,?,?)')
  .run(id,now-age,now,encrypt(JSON.stringify({...question,...extra})))
 insert(1)
 alerts.queue('question',1,0)
 await alerts.flush()
 await tick()
 const notice=bot.at(-1).mid
 const mock=t.mock.method(globalThis,'fetch',async(url,options)=>{
  if(url===sampleURL){
   assert.equal(options.headers,undefined)
   assert.equal(options.redirect,'error')
   return new Response(sample())
  }
  assert.equal(url,'http://127.0.0.1:18765/inference')
  assert.equal(options.redirect,'error')
  assert.equal(options.body.get('language'),'ru')
  assert.equal(options.body.get('file').size,32044)
  assert.match(options.body.get('prompt'),/литургия.*панихида/)
  assert.doesNotMatch(options.body.get('prompt'),/visitor|Учебный вопрос/)
  state.recognized?.()
  return Response.json({text:state.text})
 })
 const hook=async(text,ref,{audio=false,uid=55,chat='dialog',url=sampleURL,link='reply',mid='in.'+(++seq)}={})=>{
  const message={sender:{user_id:uid},recipient:{chat_type:chat},body:{mid,text},
   link:ref?{type:link,message:{mid:ref}}:undefined}
  if(audio)message.body.attachments=[{type:'audio',payload:{url}}]
  const handlers=routes.get('/api/max/priest')
  const req={body:{update_type:'message_created',message},get:()=>secret}
  const res={sendStatus:status=>assert.equal(status,200)}
  let pending
  handlers[0](req,res,()=>{pending=handlers.at(-1)(req,res)})
  await pending
  return bot.at(-1)
 }
 const voice=(ref=notice,options={})=>hook(undefined,ref,{...options,audio:true})
 const edit=kinds=>routes.get('/priest-alerts')[0]({user:{primary:true,csrf:'test'},
  body:{op:'edit',csrf:'test',id:'a',...kinds}},{redirect:status=>assert.equal(status,303)})
 return {db,desk,alerts,save,bot,voice,hook,edit,letters,mock,notice,state,insert,advance:ms=>now+=ms}
}

test('MAX · личный предварительный просмотр, правка, отмена и однократное подтверждение',async t=>{
 const {db,desk,voice,hook,letters,notice,mock,bot}=await setup(t)
 await voice(notice,{chat:'chat'})
 await voice(notice,{uid:56})
 await voice(notice,{link:'forward'})
 await hook('Подпись',notice,{audio:true})
 assert.equal(mock.mock.callCount(),0)
 assert.match((await voice(notice,{url:'https://example.test/test'})).text,/Письмо не отправлено/)
 const first=await voice()
 assert.match(first.text,/время литургии/)
 assert.equal(first.notify,false)
 assert.doesNotMatch(JSON.stringify(db.prepare('SELECT * FROM priest_max').all()),/литургии|media.max|visitor/)
 await hook(first.buttons[1])
 assert.match((await hook(first.buttons[0])).text,/недействительно/)
 const second=await voice()
 const replacement=await voice(second.mid)
 assert.match((await hook(second.buttons[0])).text,/недействительно/)
 const corrected=await hook('Исправленный ответ',replacement.mid)
 assert.match(corrected.text,/Исправленный ответ/)
 assert.match((await hook(replacement.buttons[0])).text,/недействительно/)
 assert.equal(letters.length,0)
 assert.match((await hook(corrected.buttons[0],null,{mid:'confirm'})).text,/принял ответ/)
 const count=bot.length
 await hook(corrected.buttons[0],null,{mid:'confirm'})
 assert.equal(bot.length,count)
 assert.match((await hook(corrected.buttons[0])).text,/недействительно/)
 assert.equal(letters.length,1)
 assert.equal(letters[0].to,'visitor@example.test')
 assert.equal(letters[0].text,'Исправленный ответ')
 assert.ok(letters[0].thread.messageId)
 assert.equal(desk.view({}).rows[0].replies[0].actor,'helper@example.test · MAX')
 assert.equal(desk.published().length,0)
 const calls=mock.mock.callCount()
 await voice()
 assert.equal(mock.mock.callCount(),calls)
 const history=await hook('История',notice)
 const next=await voice(history.mid)
 await hook(next.buttons[0])
 assert.equal(letters[1].thread.inReplyTo,letters[0].thread.messageId)
 assert.equal(letters[1].text,'Проверьте время литургии.')
})

test('MAX · отказ распознавания, срок, запрет события, устаревшая ветка и отзыв прав',async t=>{
 const {db,voice,hook,edit,letters,bot,state,advance,mock,notice}=await setup(t)
 delete process.env.KIM_WHISPER_PORT
 assert.match((await voice()).text,/отключено/)
 assert.equal(mock.mock.callCount(),0)
 process.env.KIM_WHISPER_PORT='18765'
 for(const value of ['','а'.repeat(3601),'...']){
  state.text=value
  assert.match((await voice()).text,/Письмо не отправлено/)
 }
 state.text='Учебная диктовка'
 const expired=await voice()
 advance(600001)
 assert.match((await hook(expired.buttons[0])).text,/недействительно/)
 const withdrawn=await voice()
 await edit({letter:'on'})
 await edit({letter:'on',question:'on'})
 assert.match((await hook(withdrawn.buttons[0])).text,/недействительно/)
 const stale=await voice()
 const current=await hook('Ответ текстом',notice)
 await hook(current.buttons[0])
 assert.match((await hook(stale.buttons[0])).text,/изменилась/)
 const history=await hook('История',notice)
 const revoked=await voice(history.mid)
 state.recognized=()=>db.exec('UPDATE staff SET version=version+1')
 const count=bot.length
 await voice(history.mid)
 await hook(revoked.buttons[0])
 assert.equal(bot.length,count+1)
 assert.doesNotMatch(bot.at(-1).text,/Учебная диктовка/)
 assert.equal(letters.length,1)
})

test('Сегодня · ожидание от последнего входящего и независимая от почты тревога',async t=>{
 const {db,alerts,desk,insert,voice,hook,state,advance,save}=await setup(t)
 const day=86400000
 insert(2,2*day,{replies:[{state:'sent',time:Date.now()-day},{state:'incoming',time:Date.now(),body:'Уточнение'}]})
 insert(3,3*day,{replies:[{state:'sent',time:Date.now()-day}]})
 insert(4,2*day,{replies:[{state:'sending',time:Date.now()}]})
 assert.equal(desk.overview({}).delivery,0)
 advance(120000)
 assert.equal(desk.overview({filter:'delivery'}).rows[0].id,4)
 assert.equal(desk.overview({}).overdue,1)
 state.fail=true
 save('routes',{question:['test@example.test']})
 alerts.queue('question',2,0)
 await alerts.flush()
 assert.equal(alerts.view().mailErrors,1)
 assert.equal(alerts.view().maxErrors,0)
 const preview=await voice()
 assert.match((await hook(preview.buttons[0])).text,/не подтверждена/)
 assert.equal(desk.overview({filter:'delivery'}).delivery,2)
 const q=desk.view({open:1})
 assert.ok(q.rows.find(row=>row.id===1).verifyDelivery)
 const html=await renderFile(fileURLToPath(new URL('./questions.ejs',import.meta.url)),{questions:q,csrf:'',can:()=>true,unreadCount:2,enabled:true})
 assert.match(html,/Прежде чем отвечать снова/)
 advance(day)
 db.prepare('UPDATE questions SET activity=?,seen=1,rev=rev+1 WHERE id=2').run(Date.now())
 assert.deepEqual(desk.overview({filter:'overdue'}).rows.map(r=>r.id).sort(),[1,2,4])
 state.fail=false
 await alerts.flush()
 assert.equal(alerts.view().mailErrors,0)
 const history=await hook('История №1')
 const retry=await hook('Ответ после проверки в почте',history.mid)
 await hook(retry.buttons[0])
 assert.equal(desk.overview({filter:'overdue'}).total,2)
 assert.equal(desk.overview({filter:'delivery'}).total,1)
 await tick()
})

test('MAX · два одновременных подтверждения одной переписки дают одно письмо',async t=>{
 const {voice,hook,letters,desk}=await setup(t)
 const first=await voice()
 const second=await voice()
 await Promise.all([hook(first.buttons[0]),hook(second.buttons[0])])
 assert.equal(letters.length,1)
 assert.equal(desk.view({}).rows[0].replies.length,1)
})

test('Обслуживание · сохранённые SMTP, IMAP, MAX и очередь из копии остаются без сетевых вызовов',async t=>{
 const {mailSettings}=await import('./mail-settings.mjs')
 const {mailTest}=await import('./mail-test.mjs')
 const db=new DatabaseSync(':memory:')
 t.after(()=>db.close())
 db.exec('CREATE TABLE questions(id INTEGER PRIMARY KEY, created INTEGER NOT NULL, payload TEXT NOT NULL); CREATE TABLE staff(email TEXT,role TEXT,permissions TEXT,version INTEGER)')
 const routes=new Map()
 const api={post:(path,fn)=>routes.set(path,fn),get(){}}
 const token={uid:'55',owner:true,id:'demo',kinds:['question']}
 const settings={priestMax:{bindings:[token]},'mail-smtp':{host:'mail.example.test',user:'test',pass:'mock',from:'test@example.test'},
  'mail-imap':{host:'mail.example.test',user:'test',pass:'mock',folder:'INBOX'},'mail-test':{state:'waiting'}}
 const unchanged=structuredClone(settings)
 const get=name=>settings[name]?{data:JSON.stringify(settings[name])}:{}
 const save=t.mock.fn(),encrypt=s=>s,decrypt=s=>s
 const shared={admin:api,get,save,encrypt,decrypt}
 const connections=mailSettings({...shared,env:{KIM_MAINTENANCE:'1'}})
 assert.equal(connections.enabled,false)
 await assert.rejects(connections.send(),/maintenance/)
 await assert.rejects(connections.imapClient(),/maintenance/)
 assert.equal(mailTest({...shared,connections})().paused,true)
 const mail={enabled:false,notify:t.mock.fn()},call=t.mock.fn(),staff={record:t.mock.fn()}
 const alerts=priestAlerts({...shared,app:api,db,staff,mail,call,hash:s=>s,maintenance:true})
 const desk=questionDesk({...shared,alerts,connections,db,staff,mail,maintenance:true})
 db.prepare("INSERT INTO priest_alerts(kind,qid,turn,target,due,status,created) VALUES('question',1,0,?,0,'pending',?)").run(JSON.stringify(token),Date.now())
 await alerts.flush()
 await tick()
 assert.equal(alerts.view().pending,1)
 assert.equal(alerts.view().paused,true)
 assert.match(desk.mailState(),/приостановлен/)
 for(const route of ['/mail-test','/mailbox/:kind','/api/max/priest','/priest-alerts']){
  const status=await routes.get(route)({},{sendStatus:code=>code})
  assert.equal(status,503)
 }
 assert.equal(mail.notify.mock.callCount(),0)
 assert.equal(call.mock.callCount(),0)
 assert.equal(save.mock.callCount(),0)
 assert.deepEqual(settings,unchanged)
})
