import {topics} from './topics.mjs'
import {questionMail} from './question-mail.mjs'
const day=86400000
const sendTimeout=120000
// Only an accepted SMTP reply ends the wait. Reading or editing does not restart it.
function deadlines(q){
 const last=q.replies?.at(-1)
 const turn=q.replies?.findLast(r=>r.state==='incoming'||r.state==='sent')
 const waiting=turn?.state==='sent'?null:turn?.time??q.created
 const checkMail=last?.state==='sending'?last.time+sendTimeout:
  ['failed','unknown'].includes(last?.state)?last.time:null
 return {waiting,checkMail}
}
const rights={
 read:'questions',unread:'questions',work:'replyQuestions',reply:'replyQuestions',
 draft:'draftQuestions',submit:'draftQuestions',approve:'reviewQuestions',
 revise:'reviewQuestions',publish:'publishQuestions',withdraw:'publishQuestions'
}
export function questionDesk({alerts,connections,db,admin,staff,mail,encrypt,decrypt,check,transaction,maintenance=false}){
 const columns=db.prepare('PRAGMA table_info(questions)').all()
 for(const name of ['rev','seen','live','activity']){
  if(!columns.some(c=>c.name===name))db.exec('ALTER TABLE questions ADD COLUMN '+name+' INTEGER NOT NULL DEFAULT 0')
 }
 db.exec('UPDATE questions SET activity=created WHERE activity=0; CREATE INDEX IF NOT EXISTS question_activity ON questions(activity,id)')
 db.exec('CREATE INDEX IF NOT EXISTS question_seen ON questions(seen,id)')
 const unpack=row=>({...JSON.parse(decrypt(row.payload)),id:row.id,activity:row.activity,created:row.created,rev:row.rev,seen:row.seen,live:row.live})
 const update=db.prepare('UPDATE questions SET rev=rev+1,payload=?,seen=?,live=?,activity=? WHERE id=? AND rev=?')
 function save(q){
  const {id,created,rev,seen,live,activity,...data}=q
  check(update.run(encrypt(JSON.stringify(data)),seen,live,activity,id,rev).changes===1,'Обновите страницу. Вопрос уже изменён.')
  q.rev++
 }
 let mailbox
 function reload(){
  mailbox?.stop()
  const config=connections.incoming
  const settings={IMAP_HOST:config.host,IMAP_PORT:config.port,IMAP_USER:config.user,IMAP_PASS:config.pass,
   IMAP_FOLDER:config.folder,SMTP_FROM:connections.from}
  mailbox=questionMail({onIncoming:(id,turn)=>alerts.queue('letter',id,turn),db,env:settings,transaction,unpack,save,clientFactory:()=>connections.imapClient(config)})
  if(maintenance)mailbox.status.state='Приём писем приостановлен на время обслуживания'
  else mailbox.start()
 }
 connections.onChange(reload)
 reload()
 // Cache only work flags and timestamps. Check deadlines even when rev stays unchanged.
 const progress=new Map()
 const one=db.prepare('SELECT * FROM questions WHERE id=?')
 function overview({filter,term,page}){
  const search=typeof term==='string'?term.trim().slice(0,80).toLowerCase():''
  const offset=Math.max(0,Math.trunc(Number(page)||0))*12
  const rows=[]
  const now=Date.now()
  let work=0,total=0,overdue=0,delivery=0
  for(const record of db.prepare('SELECT id,rev,seen FROM questions ORDER BY activity DESC,id DESC').iterate()){
   const cached=progress.get(record.id)
   let q
   if(cached?.rev!==record.rev){
    q=unpack(one.get(record.id))
    progress.set(q.id,{rev:q.rev,active:q.status==='В работе',...deadlines(q)})
   }
   const {active,waiting,checkMail}=progress.get(record.id)
   const late=waiting!==null&&waiting<=now-day
   const failed=checkMail!==null&&checkMail<=now
   if(active)work++
   if(late)overdue++
   if(failed)delivery++
   if(filter==='work'&&!active||filter==='new'&&record.seen||filter==='overdue'&&!late||filter==='delivery'&&!failed)continue
   if(!search&&(total<offset||rows.length===12)){total++;continue}
   q??=unpack(one.get(record.id))
   const last=q.replies?.at(-1),letter=last?.state==='incoming'
   const subject=letter?last.body:q.question
   if(search&&![q.question,subject,q.topic].join(' ').toLowerCase().includes(search))continue
   if(total++>=offset&&rows.length<12)rows.push({id:q.id,seen:q.seen,subject,letter,activity:q.activity})
  }
  return {rows,work,total,overdue,delivery,search,filter,page:offset/12}
 }
 function view(query){
  const unread=query.unread==='1'
  const before=Number(query.before),stamp=Number(query.stamp)
  const valid=n=>Number.isSafeInteger(n)&&n>0?n:Number.MAX_SAFE_INTEGER
  const rows=db.prepare('SELECT * FROM questions WHERE (activity,id)<(?,?) '+(unread?'AND seen=0 ':'')+'ORDER BY activity DESC,id DESC LIMIT 51')
   .all(valid(stamp),valid(before))
  if(/^[1-9]\d{0,14}$/.test(query.open)&&!rows.slice(0,50).some(r=>r.id===Number(query.open))){
   const selected=db.prepare('SELECT * FROM questions WHERE id=?').get(query.open)
   if(selected)rows.unshift(selected)
  }
  const page=rows.slice(0,50).map(row=>{
   const q=unpack(row),{waiting,checkMail}=deadlines(q)
   if(waiting!==null&&waiting<=Date.now()-day)q.overdueSince=waiting
   if(checkMail!==null&&checkMail<=Date.now())q.verifyDelivery=true
   return q
  })
  return {topics,mailbox:mailbox.status,open:Number(query.open),unread,rows:page,more:rows.length>50}
 }
 async function sendReply(q,actor,body){
   check(!maintenance&&mail.enabled,'Почта пока не настроена.')
   check(/^[^\s,;<>@"\\]+@[^\s,;<>@"\\]+\.[^\s,;<>@"\\]+$/.test(q.email),'Проверьте адрес получателя.')
   const entry={body,time:Date.now(),actor,state:'sending'}
   q.seen=1
   ;(q.replies??=[]).push(entry)
   q.status='В работе'
   const headers=mailbox.prepare(q,entry)
   try{
    const result=await mail.notify(q.email,'Ответ священника на ваш вопрос',entry.body,headers)
    entry.state=result?.accepted?.length===1?'sent':'failed'
   }catch{entry.state='failed'}
   if(entry.state==='sent')q.status='Отвечено'
   return entry
 }
 alerts.attach(async(draft,email)=>{
  const row=db.prepare('SELECT * FROM questions WHERE id=?').get(draft.qid)
  if(!row)return 'Вопрос не найден.'
  const q=unpack(row)
  if((q.replies?.length||0)!==draft.turn)return 'Переписка изменилась. Письмо не отправлено. Откройте последнее уведомление в MAX.'
  const last=q.replies?.at(-1)
  if(last?.state==='sending')return 'Предыдущее письмо ещё не подтверждено. Проверьте отправку в панели.'
  if(maintenance||!mail.enabled)return 'Почта отключена. Ответьте через панель после настройки SMTP.'
  const entry=await sendReply(q,email+' · MAX',draft.body)
  q.activity=Date.now()
  save(q)
  return entry.state==='sent'?'Почтовый сервер принял ответ.':'Отправка не подтверждена. Текст сохранён в панели.'
 })
 admin.post('/questions/:id',async(req,res)=>{
  const {op,csrf,rev}=req.body||{}
  const user=req.user
  const can=staff.view('questions',user).can
  if(csrf!==user.csrf||!can('questions')||typeof op!=='string'||!Object.hasOwn(rights,op)||!can(rights[op]))return res.sendStatus(403)
  const row=db.prepare('SELECT * FROM questions WHERE id=?').get(req.params.id)
  if(!row)return res.sendStatus(404)
  const q=unpack(row)
  if(String(q.rev)!==rev)return res.status(409).send('Вопрос уже изменён. Обновите страницу.')
  const actor=user.email
  const field=(key,max)=>{
   const value=req.body[key]
   check(typeof value==='string'&&value.trim()&&value.length<=max)
   return value.trim()
  }
  q.seen=op==='unread'?0:1
  const last=q.replies?.at(-1)
  if(last?.state==='sending'&&Date.now()-last.time<sendTimeout)return res.sendStatus(409)
  if(last?.state==='sending')last.state='unknown'
  if(op==='work')q.status='В работе'
  else if(op==='reply'){
   const entry=await sendReply(q,actor,field('body',6000))
   user.notice=entry.state==='sent'?'Почтовый сервер принял ответ.':'Отправка не подтверждена. Текст сохранён в истории.'
  }else if(!['read','unread'].includes(op)){
   check(q.visibility==='public','Автор выбрал личный ответ.')
   const d=q.draft
   if(op==='draft'){
    check(!q.live,'Сначала снимите ответ с сайта.')
    const title=field('title',300),answer=field('answer',6000)
    check(!/@|(?:\d[ ().+-]*){10}/.test(title+' '+answer),'Уберите адрес почты и телефон из публичного текста.')
    const category=req.body.category??''
    check(category===''||topics.some(t=>t.key===category),'Выберите тему из списка.')
    q.draft={title,answer,category,stage:'draft',author:actor}
   }else{
    const transition={submit:['draft','review'],approve:['review','approved'],revise:['review','draft'],publish:['approved','published'],withdraw:['published','draft']}[op]
    check(transition&&d?.stage===transition[0],'Сначала пройдите предыдущий этап.')
    if(op==='approve'){
     check(req.body.checked==='yes','Подтвердите проверку текста.')
     d.reviewer=actor
    }
    if(op==='publish')check(d.reviewer)
    if(op==='withdraw')delete d.reviewer
    d.stage=transition[1]
    q.live=Number(d.stage==='published')
   }
   ;(q.decisions??=[]).push({actor,time:Date.now(),stage:q.draft.stage})
  }
  q.activity=Date.now()
  save(q)
  res.redirect(303,'/admin/questions?open='+q.id+'#q-'+q.id)
 })
 return {
  view,overview,mailState:()=>mailbox.status.state,
  count:()=>db.prepare('SELECT count(*) AS n FROM questions WHERE seen=0').get().n,
  published:()=>db.prepare('SELECT * FROM questions WHERE live=1 ORDER BY id DESC').all().map(unpack)
   .filter(q=>q.visibility==='public'&&q.draft?.stage==='published'&&q.draft.reviewer)
   .map(({id,draft})=>({id,title:draft.title,answer:draft.answer,category:draft.category||""}))
 }
}
