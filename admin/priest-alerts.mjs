import {voicePort,transcribe} from './max-voice.mjs'
import {maxInbox} from './max-inbox.mjs'
import express from 'express'
import {randomBytes,timingSafeEqual} from 'node:crypto'

const titles={question:'Новый вопрос священнику',letter:'Новое письмо прихожанина'}
const code=()=>randomBytes(8).toString('hex')
const events=Object.keys(titles)
const hour=3600000
const api='https://platform-api2.max.ru'
async function request(token,path,method='GET',body){
 const res=await fetch(api+path,{method,headers:{Authorization:token,'Content-Type':'application/json'},
  body:body?JSON.stringify(body):undefined,redirect:'error',signal:AbortSignal.timeout(10000)})
 if(!res.ok)throw Error('MAX')
 const result=await res.json()
 if(result.success===false)throw Error('MAX')
 return result
}
// Keep room for the heading and instructions within the MAX message limit.
export function messageParts(text){
 const parts=[]
 for(let start=0;start<text.length;){
  let end=Math.min(start+3600,text.length)
  if(end<text.length){
   const boundary=Math.max(text.lastIndexOf('\n',end-1),text.lastIndexOf(' ',end-1))
   if(boundary>start+2700)end=boundary+1
   if(/[\uD800-\uDBFF]/.test(text[end-1]))end--
  }
  parts.push(text.slice(start,end))
  start=end
 }
 return parts
}
const stamp=new Intl.DateTimeFormat('ru-RU',{dateStyle:'short',timeStyle:'short',timeZone:'Europe/Moscow'})
const historyLabel=id=>'История №'+id

// Keep the stored sequence, including letters imported later than their original date.
export function historyPages(q,created){
 const pages=[]
 let page=''
 const states={sending:'отправляется',failed:'отправка не подтверждена',unknown:'статус неизвестен'}
 function add(who,time,body){
  const parts=messageParts(body)
  parts.forEach((part,index)=>{
   const count=parts.length>1?' · '+(index+1)+'/'+parts.length:''
   const block=who+' · '+stamp.format(time)+count+'\n'+part
   if(page&&page.length+block.length+2>3700){
    pages.push(page)
    page=''
   }
   page+=(page?'\n\n':'')+block
  })
 }
 add('Прихожанин · вопрос',created,q.question)
 for(const r of q.replies||[]){
  if(r.state==='incoming')add('Прихожанин',r.time,r.body)
  else if(r.state==='sent')add('Священник',r.time,r.body)
  else add('Служебная отметка',r.time,'Ответ: '+(states[r.state]||'нет подтверждения')+'.')
 }
 if(page)pages.push(page)
 return pages
}

export function priestAlerts({app,admin,db,mail,origin,staff,get,save,encrypt,decrypt,hash,check,call=request,maintenance=false}){
 const url=origin+'/api/max/priest'
 const run=(s,...a)=>db.prepare(s).run(...a)
 const one=(s,...a)=>db.prepare(s).get(...a)
 const all=(s,...a)=>db.prepare(s).all(...a)
 const seal=data=>encrypt(JSON.stringify(data))
 const open=value=>JSON.parse(decrypt(value))
 const config=()=>get('priestMax').data?open(get('priestMax').data):null
 db.exec(`CREATE TABLE IF NOT EXISTS priest_alerts(id INTEGER PRIMARY KEY,kind TEXT,qid INTEGER,turn INTEGER,target TEXT,tries INTEGER DEFAULT 0,due INTEGER,status TEXT,created INTEGER);
 CREATE TABLE IF NOT EXISTS priest_max(k TEXT PRIMARY KEY,data TEXT,expires INTEGER);
 CREATE INDEX IF NOT EXISTS pending_priest ON priest_alerts(status,due);`)
 const put=(key,data,ttl)=>run('INSERT OR REPLACE INTO priest_max VALUES(?,?,?)',hash(key),seal(data),Date.now()+ttl)
 function lookup(key){
  const r=one('SELECT data,expires FROM priest_max WHERE k=? AND expires>?',hash(key),Date.now())
  if(!r)return
  const value=open(r.data)
  if(value.qid&&!value.until)value.until=r.expires
  return value
 }
 const remove=key=>run('DELETE FROM priest_max WHERE k=?',hash(key))
 function authorized(person){
  if(person.owner)return true
  const row=one('SELECT role,permissions,version FROM staff WHERE email=?',person.email)
  return row&&row.version===person.version&&(row.role==='admin'||JSON.parse(row.permissions).includes('replyQuestions'))
 }
 function choices(){
  return [{owner:true,email:'Администратор'},...all('SELECT email,version FROM staff ORDER BY email').filter(authorized)]
 }
 function view(){
  const cfg=config()
  let mailErrors=0,maxErrors=0
  for(const row of all("SELECT target FROM priest_alerts WHERE status='failed' OR (status='pending' AND tries>0)")){
   if(open(row.target).uid)maxErrors++
   else mailErrors++
  }
  return {paused:maintenance,voice:!!voicePort(),mailErrors,maxErrors,connected:!!cfg,name:cfg?.name,choices:choices(),bindings:(cfg?.bindings||[]).map(b=>({
   id:b.id,email:b.email,kinds:b.kinds,valid:authorized(b)})),
   failed:one("SELECT count(*) n FROM priest_alerts WHERE status='failed'").n,
   pending:one("SELECT count(*) n FROM priest_alerts WHERE status='pending'").n}
 }
 function targets(kind){
  return [...(get('routes')[kind]||[]).map(email=>({email})),
   ...(config()?.bindings||[]).filter(b=>b.kinds.includes(kind)&&authorized(b))]
 }
 let running=false,answer
 function queue(kind,qid,turn){
  if(maintenance)return
  const time=Date.now()
  for(const person of targets(kind))run("INSERT INTO priest_alerts(kind,qid,turn,target,due,status,created) VALUES(?,?,?,?,?,'pending',?)",kind,qid,turn,seal(person),time,time)
  staff.record(kind,'Сайт',true)
  setImmediate(flush)
 }
 async function tell(cfg,uid,text,{buttons=[],quiet=false}={}){
  const body={text}
  if(quiet)body.notify=false
  if(buttons.length)body.attachments=[{type:'inline_keyboard',payload:{
   buttons:buttons.map(label=>[{type:'message',text:label}])
  }}]
  const result=await call(cfg.token,'/messages?user_id='+encodeURIComponent(uid)+'&disable_link_preview=true','POST',body)
  const mid=result.message?.body?.mid
  if(!mid)throw Error('MAX')
  return mid
 }
 function permitHistory(notice){
  const key='history:'+notice.id+':'+historyLabel(notice.qid)
  const previous=lookup(key)
  if(previous?.until>=notice.until&&binding(previous.uid,previous.id,previous.kind))return
  const {uid,id,kind,qid,until}=notice
  put(key,{uid,id,kind,qid,until},until-Date.now())
 }
 function binding(uid,id,kind){
  return config()?.bindings.find(b=>b.uid===uid&&b.id===id&&b.kinds.includes(kind)&&authorized(b))
 }
 const inbox=maxInbox({db,hash,open,config,authorized,tell,history})
 // Seed existing bindings from retained successful notifications once.
 if(!maintenance&&!get('maxInboxSeed').done){
  for(const row of all("SELECT * FROM priest_alerts WHERE status='sent' AND created>=? ORDER BY id",Date.now()-7*24*hour)){
   const t=open(row.target)
   if(t.uid&&binding(t.uid,t.id,row.kind))inbox.grant(t,row)
  }
  save('maxInboxSeed',{done:true})
 }
 async function deliver(row){
  const t=open(row.target)
  const title=titles[row.kind]+' №'+row.qid
  const link=origin+'/admin/questions?open='+row.qid+'#q-'+row.qid
  if(t.uid){
   if(!binding(t.uid,t.id,row.kind))return 'removed'
   const label='Читать №'+row.qid+(row.turn?'.'+row.turn:'')
   const mid=await tell(config(),t.uid,title+'\nНажмите «'+label+'», чтобы открыть текст в личном чате.\nОткрыть в панели: '+link,{buttons:[label,historyLabel(row.qid),'Меню']})
   if(!binding(t.uid,t.id,row.kind))return 'removed'
   inbox.grant(t,row)
   const notice={uid:t.uid,id:t.id,kind:row.kind,qid:row.qid,turn:row.turn,until:Date.now()+7*24*hour}
   put('notice:'+mid,notice,7*24*hour)
   put('read:'+t.id+':'+label,notice,7*24*hour)
   permitHistory(notice)
  }else{
   if(!get('routes')[row.kind]?.includes(t.email))return 'removed'
   const info=await mail.notify(t.email,'КиМ · '+title,title+'\n\nОткрыть переписку в панели прихода\n'+link+'\n\nПожалуйста, не отвечайте на это уведомление.')
   if(!info?.accepted?.length)throw Error('SMTP')
  }
  return 'sent'
 }
 async function drain(){
  if(maintenance||running)return
  running=true
  try{
   const time=Date.now()
   run('DELETE FROM priest_max WHERE expires<=?',time)
   run('DELETE FROM priest_alerts WHERE created<?',time-7*24*hour)
   for(const row of all("SELECT * FROM priest_alerts WHERE status='pending' AND due<=? ORDER BY id LIMIT 30",time)){
    try{
     const state=await deliver(row)
     run('UPDATE priest_alerts SET status=? WHERE id=?',state,row.id)
    }catch{
     run('UPDATE priest_alerts SET tries=tries+1,due=?,status=? WHERE id=?',Date.now()+60000*2**row.tries,row.tries>=4?'failed':'pending',row.id)
    }
   }
   await inbox.remind()
  }finally{running=false}
 }
 function flush(){return drain().catch(()=>console.error('Не удалось проверить очередь уведомлений'))}
 if(!maintenance){
  setInterval(flush,60000).unref()
  setImmediate(flush)
 }
 let configuring=false
 admin.post('/priest-alerts',async(req,res)=>{
  if(maintenance)return res.sendStatus(503)
  const b=req.body||{},u=req.user
  if(!u.primary||b.csrf!==u.csrf)return res.sendStatus(403)
  if(configuring)return res.sendStatus(409)
  const cfg=config()
  const done=notice=>{u.notice=notice;res.redirect(303,'/admin/routes')}
  const persist=v=>save('priestMax',v?{data:seal(v)}:{})
  if(b.op==='retry'){
   run("UPDATE priest_alerts SET status='pending',tries=0,due=0 WHERE status='failed'")
   setImmediate(flush)
   return done('Повторная отправка запланирована.')
  }
  if(b.op==='connect'){
   check(!cfg&&origin.startsWith('https://')&&!new URL(origin).port,'Укажите публичный HTTPS-адрес сайта на порту 443 в KIM_ORIGIN.')
   check(typeof b.token==='string'&&/^[!-~]{12,512}$/.test(b.token))
   configuring=true
   try{
    const bot=await call(b.token,'/me')
    check(bot.is_bot&&bot.user_id)
    const secret=randomBytes(32).toString('hex')
    await call(b.token,'/subscriptions','POST',{url,secret,update_types:['message_created']})
    persist({token:b.token,secret,name:bot.name||bot.username||'Бот прихода',bindings:[]})
    return done('Бот подключён. Создайте код для священника.')
   }catch{return done('Не удалось подключить MAX. Проверьте токен и доступность сайта по HTTPS.')}
   finally{configuring=false}
  }
  check(cfg)
  if(b.op==='disconnect'){
   configuring=true
   persist(null)
   inbox.forget()
   run('DELETE FROM priest_max')
   try{await call(cfg.token,'/subscriptions?url='+encodeURIComponent(url),'DELETE')}
   catch{return done('Бот отключён в панели. Проверьте удаление подписки в MAX.')}
   finally{configuring=false}
   return done('Бот и привязки отключены.')
  }
  if(b.op==='remove'){
   inbox.forget({id:b.id})
   cfg.bindings=cfg.bindings.filter(p=>p.id!==b.id)
   persist(cfg)
   return done('Получатель отключён.')
  }
  const kinds=events.filter(k=>b[k]==='on')
  check(kinds.length,'Выберите хотя бы одно событие.')
  if(b.op==='pair'){
   const person=choices().find(p=>p.email===b.email)
   check(person&&!cfg.bindings.some(p=>p.email===person.email&&authorized(p)),'Сначала отключите прежнюю привязку.')
   const pin=code()
   put('pair:'+pin,{...person,id:code(),kinds},600000)
   put('active:'+person.email,{pin},600000)
   return done('Одноразовый код для '+person.email+' действует 10 минут. Передайте его лично. В диалоге с ботом отправьте /link '+pin)
  }
  check(b.op==='edit')
  const target=cfg.bindings.find(p=>p.id===b.id)
  check(target&&authorized(target))
  // Enabling an event again must not reactivate old confirmations.
  for(const kind of target.kinds)if(!kinds.includes(kind))(target.epochs??={})[kind]=code()
  target.kinds=kinds
  inbox.forget(target)
  persist(cfg)
  return done('События MAX сохранены.')
 })
 async function readMessage(cfg,uid,notice){
  const expires=notice.until||Date.now()+600000
  if(notice.uid!==uid||expires<=Date.now()||!binding(uid,notice.id,notice.kind))return
  const row=one('SELECT payload FROM questions WHERE id=?',notice.qid)
  if(!row)return
  const q=open(row.payload)
  const entry=notice.turn?q.replies?.[notice.turn-1]:null
  if(notice.turn&&entry?.state!=='incoming')return
  const text=entry?entry.body:q.question
  const page=notice.page||0
  const parts=messageParts(text)
  if(!parts[page])return
  const label=(entry?'Письмо по вопросу №':'Вопрос №')+notice.qid+' · '+q.topic
  const suffix=parts.length>1?' · '+(page+1)+' из '+parts.length:''
  const next=page+1<parts.length?'Далее №'+notice.qid+'.'+notice.turn+'.'+(page+2):null
  const hint=(q.replies?.length||0)===notice.turn?
   'Выберите «Ответить» на этом сообщении и напишите ответ. Бот попросит подтверждение.':
   'В переписке уже есть более поздние сообщения. Отвечайте на последнее уведомление.'
  const mid=await tell(cfg,uid,label+suffix+'\n\n'+parts[page]+'\n\n'+hint,{buttons:next?[next,historyLabel(notice.qid)]:[historyLabel(notice.qid)],quiet:true})
  const ttl=expires-Date.now()
  if(ttl<=0||!binding(uid,notice.id,notice.kind))return
  inbox.opened(notice.id,notice.qid)
  const target={...notice,until:expires}
  put('notice:'+mid,target,ttl)
  permitHistory(target)
  if(next)put('read:'+notice.id+':'+next,{...target,page:page+1},ttl)
 }
 async function history(cfg,uid,source){
  const until=source?.until||Date.now()+600000
  if(!source||source.uid!==uid||until<=Date.now()||!binding(uid,source.id,source.kind))
   return tell(cfg,uid,'История недоступна. Откройте актуальное уведомление.')
  const row=one('SELECT created,payload FROM questions WHERE id=?',source.qid)
  if(!row)return tell(cfg,uid,'Переписка недоступна.')
  const q=open(row.payload)
  const pages=historyPages(q,row.created)
  const last=pages.length-1
  const page=source.historyPage??last
  if(!pages[page])return
  const buttons=[],links=[]
  const nav=(label,to)=>{
   const text=label+' №'+source.qid+'.'+(to+1)
   buttons.push(text)
   links.push({text,to})
  }
  if(page>1)nav('Начало',0)
  if(page>0)nav('Ранее',page-1)
  if(page<last)nav('Дальше',page+1)
  if(page<last-1)nav('Последние',last)
  buttons.push(historyLabel(source.qid))
  if(page===last){
   inbox.refresh()
   buttons.push(...inbox.actions({id:source.id,kinds:[source.kind]},source.qid))
  }
  const hint=page===last?'Выберите «Ответить» на этом сообщении, чтобы продолжить переписку.'+(voicePort()?' Можно записать голосовой ответ.':''):
   'Для ответа перейдите к последней странице.'
  const heading='История №'+source.qid+' · '+q.topic+' · '+(page+1)+' из '+pages.length+' · МСК'
  const mid=await tell(cfg,uid,heading+'\n\n'+pages[page]+'\n\n'+hint,{buttons,quiet:true})
  const ttl=until-Date.now()
  if(ttl<=0||!binding(uid,source.id,source.kind))return
  inbox.opened(source.id,source.qid)
  const target={uid,id:source.id,kind:source.kind,qid:source.qid,turn:q.replies?.length||0,until}
  put('notice:'+mid,{...target,historyPage:page,archive:page!==last},ttl)
  permitHistory(target)
  for(const {text,to} of links)put('history:'+target.id+':'+text,{...target,historyPage:to},ttl)
 }
 const recording=new Set()
 const currentDraft=(uid,draft)=>{
  if(!draft||draft.uid!==uid||draft.archive||!(draft.until>Date.now()))return false
  const person=binding(uid,draft.id,draft.kind)
  return person&&person.epochs?.[draft.kind]===draft.epoch
 }
 const validVoice=(uid,notice)=>{
  if(!currentDraft(uid,notice))return false
  const row=one('SELECT payload FROM questions WHERE id=?',notice.qid)
  if(!row)return false
  const replies=open(row.payload).replies||[]
  return replies.length===notice.turn&&replies.at(-1)?.state!=='sending'
 }
 async function review(cfg,uid,notice,body){
  const pin=code().slice(0,12)
  const ttl=Math.min(600000,notice.until-Date.now())
  if(ttl<=0||!validVoice(uid,notice))return tell(cfg,uid,'Переписка изменилась. Откройте её заново.')
  const key='draft:'+uid+':'+pin
  put(key,{...notice,voice:true,body},ttl)
  const preview='Вопрос №'+notice.qid+' · проверьте текст письма, особенно имена, даты и церковные слова.\n\n'+body+
   '\n\nЧтобы исправить письмо, ответьте на это сообщение новой записью или полным текстом. Подтвердите отправку в течение '+Math.ceil(ttl/60000)+' мин. или отмените её.'
  try{
   const mid=await tell(cfg,uid,preview,{quiet:true,buttons:['Отправить '+pin,'Отменить '+pin]})
   if(lookup(key)&&validVoice(uid,notice))put('review:'+uid+':'+mid,{pin},ttl)
   else remove(key)
  }catch(err){remove(key);throw err}
 }
 async function dictate(cfg,uid,notice,audio,oldKey){
  const say=text=>tell(cfg,uid,text,{quiet:true})
  if(!validVoice(uid,notice))return say('Ответьте на последнее сообщение нужной переписки в личном чате.')
  if(!voicePort())return say('Распознавание голоса отключено. Ответьте текстом.')
  if(recording.has(uid)||recording.size>=2)return say('Распознавание занято. Повторите запись чуть позже.')
  if(oldKey)remove(oldKey)
  recording.add(uid)
  try{
   await say('Распознаю ответ на вопрос №'+notice.qid+'. Письмо пока не отправлено.')
   const body=await transcribe(audio.payload?.url,()=>validVoice(uid,notice))
   if(!binding(uid,notice.id,notice.kind))return
   return await review(cfg,uid,notice,body)
  }catch{
   if(binding(uid,notice.id,notice.kind))return say('Не удалось подготовить текст. Письмо не отправлено. Откройте вопрос заново и ответьте текстом или записью до 3 минут и 10 МиБ.')
  }finally{recording.delete(uid)}
 }
 async function handle(cfg,message){
  const uid=String(message.sender?.user_id)
  const text=typeof message.body?.text==='string'?message.body.text.trim():''
  const attachments=message.body?.attachments??[]
  if(!Array.isArray(attachments)||attachments.some(a=>!a||typeof a.type!=='string'))return
  const audio=attachments.find(a=>a.type==='audio')
  const mid=message.body?.mid
  if(message.link&&message.link.type!=='reply'||message.recipient?.chat_type!=='dialog'||message.sender?.is_bot||!/^\d+$/.test(uid)||typeof mid!=='string'||!mid||(!text&&!audio)||lookup('seen:'+mid))return
  put('seen:'+mid,{},24*hour)
  const say=(body,options)=>tell(cfg,uid,body,options)
  if(!audio&&text.startsWith('/link ')){
   const pin=text.slice(6).trim(),person=lookup('pair:'+pin)
   if(!person||lookup('active:'+person.email)?.pin!==pin||!authorized(person)||cfg.bindings.some(p=>p.uid===uid||p.email===person.email))return say('Код недействителен или привязка уже существует.')
   remove('pair:'+pin)
   remove('active:'+person.email)
   cfg.bindings.push({...person,uid})
   save('priestMax',{data:seal(cfg)})
   return say('Уведомления подключены. Нажмите «Читать» для одного сообщения или «История» для всей переписки. Ответить можно с последней страницы. Для списка вопросов напишите «Меню».',{buttons:['Меню']})
  }
  const person=cfg.bindings.find(p=>p.uid===uid&&authorized(p))
  if(!person)return
  const quoted=message.link?.type==='reply'&&lookup('notice:'+message.link.message?.mid)
  const edit=message.link?.type==='reply'&&lookup('review:'+uid+':'+message.link.message?.mid)
  const editKey=edit&&'draft:'+uid+':'+edit.pin
  const previous=edit&&lookup(editKey)
  if(edit&&!previous)return say('Черновик уже закрыт. Откройте вопрос заново.')
  if(audio){
   if(text||attachments.length!==1)return say('Отправьте одну запись без подписи в ответ на вопрос.')
   const source=previous||(quoted&&{...quoted,epoch:person.epochs?.[quoted.kind]})
   return dictate(cfg,uid,source,audio,editKey)
  }
  if(previous){
   if(!validVoice(uid,previous))return say('Откройте актуальную переписку.')
   if(attachments.some(a=>a.type!=='share')||text.length>3600)return say('Нужен полный текст до 3600 знаков. Предыдущий черновик остаётся активным.')
   remove(editKey)
   return review(cfg,uid,previous,text)
  }
  const cancel=text.match(/^Отменить ([a-f0-9]{12})$/i)
  if(cancel){
   const key='draft:'+uid+':'+cancel[1].toLowerCase()
   if(!lookup(key)?.voice)return say('Черновик уже закрыт.')
   remove(key)
   return say('Черновик отменён. Письмо не отправлено.')
  }
  if(message.link?.type!=='reply'){
   const response=inbox.command(cfg,person,text)
   if(response)return response
  }
  if(/^история$/i.test(text)&&quoted)return history(cfg,uid,{...quoted,historyPage:undefined})
  if(/^(История|Начало|Ранее|Дальше|Последние) №\d+(?:\.\d+)?$/.test(text))
   return history(cfg,uid,lookup('history:'+person.id+':'+text))
  if(quoted&&quoted.uid!==uid)return
  if(quoted?.archive)return say('Откройте последнюю страницу переписки.',{buttons:[historyLabel(quoted.qid)]})
  if(/^(Читать|Далее) №[0-9.]+$/.test(text)||(quoted&&/^читать$/i.test(text))){
   const source=/^читать$/i.test(text)?quoted:lookup('read:'+person.id+':'+text)
   if(!source||source.uid!==uid||!binding(uid,source.id,source.kind))return say('Уведомление недоступно или срок его действия истёк.')
   return readMessage(cfg,uid,source)
  }
  const confirm=text.match(/^Отправить ([a-f0-9]{12})$/i)
  if(confirm){
   const key='draft:'+uid+':'+confirm[1].toLowerCase()
   const draft=lookup(key)
   if(message.link||attachments.length||!currentDraft(uid,draft))return say('Подтверждение недействительно. Начните заново.')
   remove(key)
   if(draft.voice&&!validVoice(uid,draft))return say('Переписка изменилась. Письмо не отправлено.')
   const result=await answer(draft,person.email)
   if(!binding(uid,draft.id,draft.kind))return
   return say('Вопрос №'+draft.qid+'. '+result,{buttons:[historyLabel(draft.qid)]})
  }
  const notice=quoted
  if(!notice||notice.uid!==uid||!binding(uid,notice.id,notice.kind))return say('Откройте «Меню» или выберите «Ответить» на уведомлении за последние семь дней.',{buttons:['Меню']})
  if(text.length>4000||message.body.attachments?.some(a=>a.type!=='share'))return say('Пришлите только текст до 4000 знаков.')
  const pin=code().slice(0,12)
  put('draft:'+uid+':'+pin,{...notice,body:text,epoch:person.epochs?.[notice.kind]},Math.min(600000,notice.until-Date.now()))
  return tell(cfg,uid,'Вопрос №'+notice.qid+'. Для отправки ответа по почте нажмите кнопку в течение 10 минут или напишите команду\nОтправить '+pin+'\nБез подтверждения письмо не уйдёт.',{buttons:['Отправить '+pin]})
 }
 app.post('/api/max/priest',(req,res,next)=>{
  if(maintenance)return res.sendStatus(503)
  const cfg=config(),secret=req.get('X-Max-Bot-Api-Secret')||''
  if(!cfg||!/^[a-f0-9]{64}$/.test(secret)||!timingSafeEqual(Buffer.from(secret),Buffer.from(cfg.secret)))return res.sendStatus(403)
  req.priestBot=cfg
  next()
 },express.json({limit:'128kb'}),(req,res)=>{
  const cfg=config()
  // Start validating and claiming the message before acknowledging the webhook.
  // Voice decoding and SMTP still complete asynchronously.
  const task=cfg&&cfg.secret===req.priestBot.secret&&req.body?.update_type==='message_created'&&req.body.message
   ?handle(cfg,req.body.message).catch(()=>console.error('Не удалось обработать сообщение MAX')):undefined
  res.sendStatus(200)
  return task
 })
 return {queue,view,flush,attach(fn){answer=fn}}
}
