import test from 'node:test'
import assert from 'node:assert/strict'
import {once} from 'node:events'
import {createServer} from 'node:http'
import {setTimeout as delay} from 'node:timers/promises'
import {spawn} from 'node:child_process'
import {createHash,randomBytes} from 'node:crypto'
import {DatabaseSync} from 'node:sqlite'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import fs from 'node:fs'
import {load} from 'cheerio'
import {revision} from './privacy.mjs'

const origin='https://parish.example.test',visitor='visitor@example.test',worker='staff@example.test'
const token='only-for-max-rehearsal',media='https://media.example.test/recording.ogg?ticket=temporary-voice'
const question='Учебный вопрос о расписании',answer='Исправленный учебный ответ',follow='Учебное уточнение'
const labels=message=>message.attachments?.[0]?.payload.buttons.flat().map(b=>b.text)??[]
async function listen(server){
 server.listen(0,'127.0.0.1')
 await once(server,'listening')
 const {port}=server.address()
 if(port<39100||port>39200)return port
 await new Promise(resolve=>server.close(resolve))
 return listen(server)
}
async function waitFor(find){
 for(let i=0;i<500;i++){
  const result=find()
  if(result)return result
  await delay(15)
 }
 assert.fail('Не дождались следующего этапа обмена MAX')
}

// The test peer receives actual multipart audio and returns synthetic text. No microphone or model.
async function transport(t){
 // 250 ms of synthetic silence, 48 kHz stereo. No Opus encoder needed during tests.
 // Encoded from 48,000 zero bytes with ffmpeg -f s16le -ar 48000 -ac 2 -i pipe:0 -c:a libopus -fflags +bitexact -f ogg pipe:1
 const ogg=Buffer.from('T2dnUwACAAAAAAAAAAAAAAAAAAAAABzVxfcBE09wdXNIZWFkAQI4AYC7AAAAAABPZ2dTAAAAAAAAAAAAAAAAAAABAAAASZW+VAEuT3B1c1RhZ3MGAAAAZmZtcGVnAQAAABQAAABlbmNvZGVyPUxhdmMgbGlib3B1c09nZ1MABBgwAAAAAAAAAAAAAAIAAAA+tUguDQMDAwMDAwMDAwMDAwP8//78//78//78//78//78//78//78//78//78//78//78//78//4=','base64')
 const state={messages:[],voice:[],downloads:0}
 const server=createServer(async(req,res)=>{
  try{
   const url=new URL(req.url,'http://127.0.0.1')
   const chunks=[]
   for await(const part of req)chunks.push(part)
   const bytes=Buffer.concat(chunks)
   const json=data=>{res.setHeader('content-type','application/json');res.end(JSON.stringify(data))}
   if(url.pathname==='/recording.ogg'){
    assert.equal(req.method,'GET')
    assert.equal(req.headers.authorization,undefined)
    assert.equal(url.searchParams.get('ticket'),'temporary-voice')
    state.downloads++
    res.setHeader('content-type','audio/ogg')
    return res.end(ogg)
   }
   if(url.pathname==='/inference'){
    assert.equal(req.method,'POST')
    assert.equal(req.headers.authorization,undefined)
    const form=await new Response(bytes,{headers:req.headers}).formData()
    assert.equal(form.get('language'),'ru')
    assert.equal(form.get('response_format'),'json')
    assert.match(form.get('prompt'),/литургия/)
    assert.doesNotMatch(form.get('prompt'),/example\.test|Учебный вопрос/)
    const wav=Buffer.from(await form.get('file').arrayBuffer())
    assert.equal(wav.toString('ascii',0,4),'RIFF')
    assert.equal(wav.readUInt16LE(22),1)
    assert.equal(wav.readUInt32LE(24),16000)
    assert.equal(wav.readUInt16LE(34),16)
    assert.equal(wav.length,44+8000)
    state.voice.push(state.text)
    return json({text:state.text})
   }
   assert.equal(req.headers.authorization,token)
   if(url.pathname==='/me')return json({user_id:7,name:'Учебный бот',is_bot:true})
   const body=JSON.parse(bytes)
   if(url.pathname==='/subscriptions'){
    assert.equal(body.url,origin+'/api/max/priest')
    assert.deepEqual(body.update_types,['message_created'])
    state.secret=body.secret
    return json({success:true})
   }
   assert.equal(url.pathname,'/messages')
   assert.equal(url.searchParams.get('disable_link_preview'),'true')
   const mid='bot.'+(state.messages.length+1)
   state.messages.push({...body,mid,uid:Number(url.searchParams.get('user_id'))})
   json({message:{body:{mid}}})
  }catch(error){state.error=error;res.writeHead(500).end()}
 })
 state.port=await listen(server)
 t.after(()=>{server.closeAllConnections();server.close()})
 return state
}

test('MAX · личная диктовка через HTTP, перезапуск с зашифрованным черновиком и продолжение по почте',{timeout:45000},async t=>{
 const peer=await transport(t)
 const dir=fs.mkdtempSync(join(tmpdir(),'kim-max-rehearsal-'))
 const password=randomBytes(20).toString('hex'),key=randomBytes(32).toString('hex')
 const env={PATH:process.env.PATH,KIM_DATA:dir,KIM_ORIGIN:origin,KIM_KEY:key,KIM_PASSWORD:password,
  KIM_FORMS_REVISION:revision,KIM_WHISPER_PORT:String(peer.port),KIM_MAX_MEDIA_HOSTS:'media.example.test',
  SMTP_HOST:'localhost',SMTP_USER:'test',SMTP_PASS:'mock',SMTP_FROM:'site@example.test',
  IMAP_HOST:'localhost',IMAP_USER:'test',IMAP_PASS:'mock'}
 let child,base,cookie,csrf,db,sequence=0,logs=''
 const stop=async()=>{
  db?.close()
  db=null
  if(child&&child.exitCode===null&&child.signalCode===null){
   const exit=once(child,'exit')
   child.kill()
   await exit
  }
 }
 t.after(async()=>{await stop();fs.rmSync(dir,{recursive:true,force:true})})
 const request=(path,options={})=>fetch(base+path,{redirect:'manual',signal:AbortSignal.timeout(6000),...options})
 const get=async path=>{
  const response=await request('/admin/'+path,{headers:{cookie}})
  assert.equal(response.status,200)
  return response.text()
 }
 const post=async(path,data)=>{
  const response=await request('/admin/'+path,{method:'POST',headers:{origin,cookie},body:new URLSearchParams({csrf,...data})})
  assert.equal(response.status,303,path)
  return response
 }
 const boot=async()=>{
  const reservation=createServer(),port=await listen(reservation)
  await new Promise(resolve=>reservation.close(resolve))
  base='http://127.0.0.1:'+port
  child=spawn(process.execPath,['--import','./mock-mail.mjs','--import','./mock-max-local.mjs','server.mjs'],
   {cwd:import.meta.dirname,env:{...env,PORT:String(port)},stdio:['ignore','pipe','pipe']})
  for(const stream of [child.stdout,child.stderr])stream.on('data',part=>{logs+=part})
  await Promise.race([once(child.stdout,'data'),once(child,'exit').then(()=>{throw Error('Сервер не запустился')})])
  cookie=csrf=''
  cookie=(await post('login',{password})).headers.get('set-cookie').split(';')[0]
  csrf=load(await get('routes'))('[name=csrf]').val()
  assert.ok(csrf)
  db=new DatabaseSync(join(dir,'kim.sqlite'),{readOnly:true})
 }
 const letters=()=>fs.existsSync(join(dir,'outbox'))?fs.readFileSync(join(dir,'outbox'),'utf8').trim().split('\n').map(s=>JSON.parse(s)):[]
 const message=(start,pattern,uid=55)=>waitFor(()=>{
  if(peer.error)throw peer.error
  return peer.messages.slice(start).find(m=>m.uid===uid&&pattern.test(m.text))
 })
 async function hook(text,{uid=55,ref,audio=false,mid='event.'+(++sequence)}={}){
  const before=peer.messages.length
  const body={mid,text,attachments:audio?[{type:'audio',payload:{url:media}}]:[]}
  const link=ref?{type:'reply',message:{mid:ref}}:undefined
  const response=await request('/api/max/priest',{method:'POST',
   headers:{'Content-Type':'application/json','X-Max-Bot-Api-Secret':peer.secret},
   body:JSON.stringify({update_type:'message_created',message:{sender:{user_id:uid},recipient:{chat_type:'dialog'},body,link}})})
  assert.equal(response.status,200)
  return before
 }
 // MAX can see an outgoing preview just before the application commits its callback key.
 const saved=key=>waitFor(()=>db.prepare('SELECT 1 FROM priest_max WHERE k=?').get(createHash('sha256').update(key).digest('hex')))
 const speak=async(ref,text)=>{
  peer.text=text
  return message(await hook(undefined,{audio:true,ref}),/проверьте текст письма|Не удалось подготовить/)
 }
 await boot()
 await post('users',{email:worker,role:'staff',password,rights:'replyQuestions'})
 await post('priest-alerts',{op:'connect',token})
 assert.match(peer.secret,/^[a-f0-9]{64}$/)
 await post('priest-alerts',{op:'pair',email:worker,question:'on',letter:'on'})
 const code=load(await get('routes'))('[role=status]').text().match(/\/link [a-f0-9]+/)[0]
 await message(await hook(code),/Уведомления подключены/)
 const form={topic:'Богослужение',email:visitor,name:'УчебноеИмя',question,'q-visibility':'private',consent:revision}
 const ask=await request('/api/questions',{method:'POST',headers:{origin},body:new URLSearchParams(form)})
 assert.equal(ask.status,201)
 const notice=await message(0,/Новый вопрос священнику №1/)
 await saved('notice:'+notice.mid)
 assert.doesNotMatch(notice.text,/Учебный вопрос/)
 const silent=await speak(notice.mid,'[BLANK_AUDIO]')
 assert.deepEqual(labels(silent),[],'При отсутствии речи не должно быть кнопки отправки')
 const preview=await speak(notice.mid,'Черновая расшифровка')
 assert.equal(preview.notify,false)
 await saved('review:55:'+preview.mid)
 assert.equal(letters().length,0)
 const edit=await message(await hook(answer,{ref:preview.mid}),/Исправленный учебный ответ/)
 await saved('review:55:'+edit.mid)
 assert.equal(edit.notify,false)
 assert.doesNotMatch(await get('questions?open=1'),/Черновая расшифровка|Исправленный учебный ответ/)
 const data=db.prepare(`SELECT data FROM priest_max UNION ALL SELECT payload FROM questions
  UNION ALL SELECT target FROM priest_alerts UNION ALL SELECT v FROM settings WHERE k='priestMax'`).all()
 const backup=data.map(row=>row.data).join('\n')
 for(const value of [visitor,question,answer,token,media,peer.secret,code.slice(6),'Черновая расшифровка',labels(edit)[0].split(' ')[1]])
  assert.ok(!backup.includes(value),'Открытые данные в SQLite')
 await stop()
 await boot()
 assert.equal(letters().length,0)
 await message(await hook(labels(preview)[0]),/недействительно/)
 await message(await hook(labels(edit)[0]),/принял ответ/)
 assert.equal(letters().length,1)
 assert.equal(letters()[0].to,visitor)
 assert.equal(letters()[0].text,answer)
 const first=letters()[0].messageId
 await stop()
 fs.writeFileSync(join(dir,'incoming'),['From: '+visitor,'Message-ID: <next@example.test>','In-Reply-To: '+first,
  'Content-Type: text/plain; charset=utf-8','',follow].join('\r\n'))
 const previous=peer.messages.length
 await boot()
 const letter=await message(previous,/Новое письмо/)
 await saved('notice:'+letter.mid)
 assert.doesNotMatch(letter.text,/Уточнение|уточнение/)
 const history=await message(await hook('История',{ref:letter.mid}),/История №1/)
 assert.match(history.text,/Учебный вопрос[\s\S]*Исправленный учебный ответ[\s\S]*Учебное уточнение/)
 assert.doesNotMatch(history.text,/Черновая расшифровка/)
 await saved('notice:'+history.mid)
 const last=await speak(history.mid,'Ответ на уточнение')
 await saved('review:55:'+last.mid)
 await message(await hook(labels(last)[0]),/принял ответ/)
 assert.equal(letters().length,2)
 assert.equal(letters()[1].inReplyTo,'<next@example.test>')
 assert.deepEqual(letters()[1].references,[first,'<next@example.test>'])
 assert.equal(letters()[1].text,'Ответ на уточнение')
 const panel=await get('questions?open=1')
 assert.match(panel,/staff@example\.test · MAX/)
 assert.match(panel,/Исправленный учебный ответ[\s\S]*Учебное уточнение[\s\S]*Ответ на уточнение/)
 assert.doesNotMatch(panel,/Черновая расшифровка|BLANK_AUDIO/)
 const publicPage=await request('/questions.html')
 assert.equal(publicPage.headers.get('x-robots-tag'),'noindex')
 assert.equal(publicPage.status,200)
 assert.doesNotMatch(await publicPage.text(),/Учебный вопрос|учебный ответ|Учебное уточнение|Ответ на уточнение|visitor@example\.test/)
 assert.equal((await request('/admin/questions?open=1')).status,303)
 assert.equal(peer.downloads,3)
 assert.deepEqual(peer.voice,['[BLANK_AUDIO]','Черновая расшифровка','Ответ на уточнение'])
 assert.ok(peer.messages.every(m=>m.uid===55&&!/УчебноеИмя|example\.test · MAX|visitor@example\.test/.test(m.text)))
 assert.doesNotMatch(logs,/УчебноеИмя|Черновая расшифровка|Исправленный учебный ответ|temporary-voice|only-for-max-rehearsal/)
 assert.equal(peer.error,undefined)
})
