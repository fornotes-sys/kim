import {formatReport} from './formats.mjs'
import {monthly} from './monthly.mjs'
import {publicCache} from './public-cache.mjs'
import {giving,goals} from './giving.mjs'
import {priestAlerts} from './priest-alerts.mjs'
import {mailTest} from './mail-test.mjs'
import {questionDesk} from './questions.mjs'
import {series} from './series.mjs'
import {reviewDesk} from './review-desk.mjs'
import {proofDesk} from './proof.mjs'
import {audioLibrary} from './narration.mjs'
import {visibility,visibilityPath} from './visibility.mjs'
import {registerMonitor} from './ai-routes.mjs'
import {registerWebmasters} from './webmasters.mjs'
import {moscow} from './readings.mjs'
import {revision,allowedVisit} from './privacy.mjs'
import {visitRows,visitRoutes} from './visit.mjs'
import {portal,pilotPreview} from './portal.mjs'
import {articles} from './articles.mjs'
import {draftBatches,packetLimit,privateProposals} from './article-proposals.mjs'
import multer from 'multer'
import {worship,today} from './worship.mjs'
import {seedPreviewNotes} from './preview-notes.mjs'
import {mailSettings} from './mail-settings.mjs'
import {setup} from './mail.mjs'
import {team} from './team.mjs'
import express from 'express'
import {rateLimit} from 'express-rate-limit'
import {decryptStored} from './backup-settings.mjs'
import {localBackups} from './local-backups.mjs'
import {portableCopies,mountPortable} from './portable-copies.mjs'
import {PhotoError} from './photo-plan.mjs'
import {photoUpload,photoPaths,preparePhotos} from './photos.mjs'
import {DatabaseSync} from 'node:sqlite'
import {randomBytes,createCipheriv,createHash} from 'node:crypto'
import {resolve,join} from 'node:path'
import fs from 'node:fs'
import {indexing,sitePolicy,seoControls,statusPage} from './seo.mjs'
import {validDay} from './readings.mjs'
import {docs,seed,names,states,renderDocument} from './site.mjs'

const env=process.env, port=Number(env.PORT||3010)
const renderMode=env.KIM_RENDER_MODE
const fullPreview=renderMode==='preview'
const workstation=new URL(import.meta.url).searchParams.has('local')
const durable=workstation||renderMode==='persistent'
// The bootstrap validates the storage and credentials before opening these modes.
if((fullPreview||renderMode==='persistent')&&!new URL(import.meta.url).searchParams.has(renderMode))throw Error('На Render запустите render-editorial.mjs.')
const viewingOnly=renderMode==='review'||fullPreview
const previewDay=fullPreview?today():null
const previewSections=['articles','notes','questions','events','build','merch','contacts','visibility','routes','users','bank','metrics','backups','log']
if(renderMode&&(!['review','preview','persistent'].includes(renderMode)||!env.KIM_ORIGIN?.startsWith('https://')))throw Error('Проверьте режим редакции и адрес HTTPS.')
const origin=env.KIM_ORIGIN||'http://127.0.0.1:'+port
if(workstation&&(renderMode||origin!=='http://127.0.0.1:'+port))throw Error('Для местной редакции нужен адрес на этом компьютере.')
const key=Buffer.from(env.KIM_KEY||'','hex')
if(!/^[a-f0-9]{64}$/i.test(env.KIM_KEY||'')||!env.KIM_PASSWORD||env.KIM_PASSWORD.length<16||env.KIM_PASSWORD.length>256)throw Error('Нужны KIM_KEY и KIM_PASSWORD')
if(new URL(origin).origin!==origin||(!origin.startsWith('https://')&&origin!=='http://127.0.0.1:'+port))throw Error('Укажите HTTPS-адрес без пути')
process.umask(0o077)
const home=resolve(env.KIM_DATA||join(import.meta.dirname,'data')), copies=join(home,'backups')
if(home.startsWith(docs))throw Error('Храните данные вне docs')
fs.mkdirSync(copies,{recursive:true})
const db=new DatabaseSync(join(home,'kim.sqlite'))
db.exec('PRAGMA busy_timeout=3000;PRAGMA journal_mode=WAL;CREATE TABLE IF NOT EXISTS items(id TEXT PRIMARY KEY,doc TEXT NOT NULL);CREATE TABLE IF NOT EXISTS settings(k TEXT PRIMARY KEY,v TEXT NOT NULL);CREATE TABLE IF NOT EXISTS media(id TEXT PRIMARY KEY,data BLOB NOT NULL)')
const put=r=>db.prepare('INSERT OR REPLACE INTO items VALUES(?,?)').run(r.id,JSON.stringify(r))
const list=()=>db.prepare('SELECT doc FROM items').all().map(row=>JSON.parse(row.doc)).sort((a,b)=>a.position-b.position)
const get=k=>JSON.parse(db.prepare('SELECT v FROM settings WHERE k=?').get(k)?.v||'{}')
const save=(k,v)=>db.prepare('INSERT OR REPLACE INTO settings VALUES(?,?)').run(k,JSON.stringify(v))
function transaction(work){
 db.exec('BEGIN IMMEDIATE')
 try{work();db.exec('COMMIT')}catch(e){db.exec('ROLLBACK');throw e}
}
if(!get('init').done)transaction(()=>{seed().forEach(put);save('init',{done:true})})
function encrypt(value){
 const iv=randomBytes(12),c=createCipheriv('aes-256-gcm',key,iv)
 return Buffer.concat([iv,c.update(value,'utf8'),c.final(),c.getAuthTag()]).toString('base64')
}
const decrypt=value=>decryptStored(key,value)
if(durable){
 const proof=get('render-key-v1').data
 if(!proof)save('render-key-v1',{data:encrypt('kim-persistent-v1')})
 else if(decrypt(proof)!=='kim-persistent-v1')throw Error('Проверьте ключ постоянного хранилища.')
}
const hash=v=>createHash('sha256').update(v).digest('hex')
const app=express(),sessions=new Map()
app.disable('x-powered-by')
// One local reverse proxy must overwrite X-Forwarded-For with the socket peer.
if(env.KIM_TRUST_LOCAL_PROXY==='1')app.set('trust proxy',(address,hop)=>hop===0&&['127.0.0.1','::1','::ffff:127.0.0.1'].includes(address))
const maintenance=fullPreview||env.KIM_MAINTENANCE==='1'
const offline=maintenance||workstation
const policy=indexing({origin,get,maintenance})
if(renderMode||workstation){
 if(policy.configured())throw Error('На Render индексация должна быть выключена.')
 app.locals.viewingOnly=viewingOnly
 app.locals.fullPreview=fullPreview
 app.locals.durable=durable
 app.locals.workstation=workstation
 const resources=new Set(['/admin/panel.css','/admin/studio.css','/admin/studio.js','/admin/article-form.js','/assets/img/emblem-small.webp','/assets/fonts/OldStandard-Regular.woff2'])
 if(fullPreview){
  for(const path of ['today','notes/worship','home.css','worship.js','photos.css','photos.js',...previewSections])resources.add('/admin/'+path)
 }
 app.use((req,res,next)=>{
  res.set({'X-Robots-Tag':'noindex, nofollow','Cache-Control':'private, no-store','Referrer-Policy':'no-referrer'})
  if(workstation&&req.get('host')!=='127.0.0.1:'+port)return res.sendStatus(403)
  const read=['GET','HEAD'].includes(req.method)
  if(req.path==='/healthz'&&read)return res.status(app.locals.editorialReady?200:503).type('text').send(app.locals.editorialReady?'ok':'starting')
  if(durable&&!read&&!req.path.startsWith('/admin/'))return res.status(503).send('Приём временно закрыт.')
  if(!viewingOnly)return next()
  if(read&&['/','/admin','/admin/'].includes(req.path))return res.redirect(303,fullPreview?'/admin/today':'/admin/articles')
  if(fullPreview){
   if(read&&/^\/assets\/img\/(?:[a-z0-9_-]+\/)*[a-z0-9_-]+\.(?:jpg|jpeg|png|webp|svg)$/i.test(req.path))return next()
   if(req.method==='POST'&&['/admin/today','/admin/notes/worship'].includes(req.path))return next()
  }
  if(read&&(resources.has(req.path)||['/admin/articles','/admin/login','/robots.txt'].includes(req.path)))return next()
  if(req.method==='POST'&&['/admin/login','/admin/exit'].includes(req.path))return next()
  return res.sendStatus(read?404:403)
 })
}
sitePolicy(app,{policy,origin,maintenance})
const formsEnabled=!renderMode&&!offline&&env.KIM_FORMS_REVISION===revision
if(!formsEnabled)app.post(['/api/questions','/notes','/subscribe','/confirm/:code'],(req,res)=>res.status(503).set('Cache-Control','no-store').send('Приём временно закрыт.'))
app.set('views',import.meta.dirname)
app.set('view engine','ejs')
class Invalid extends Error{}
function check(condition,message='Проверьте заполнение полей'){if(!condition)throw new Invalid(message)}
const token=()=>randomBytes(32).toString('hex')
const cookie='kim_session'
const opts={httpOnly:true,sameSite:'strict',secure:origin.startsWith('https:'),path:'/admin'}
const admin=express.Router()
app.use('/admin',admin)
admin.use((req,res,next)=>{
 res.set({'Cache-Control':'no-store','Content-Security-Policy':"default-src 'self'; img-src 'self' blob:; frame-ancestors 'none'; form-action 'self'; object-src 'none'; base-uri 'none'",'X-Content-Type-Options':'nosniff','Referrer-Policy':'same-origin'})
 if(req.method==='POST'&&req.get('origin')!==origin)return res.sendStatus(403)
 req.sid=req.headers.cookie?.match(/(?:^|; *)kim_session=([a-f0-9]{64})/)?.[1]
 const session=sessions.get(req.sid)
 req.user=session?.until>Date.now()?session:null
 next()
})
admin.use('/visibility',express.urlencoded({extended:false,limit:'512kb'}))
admin.use('/articles',express.urlencoded({extended:false,limit:'256kb'}))
admin.use(express.urlencoded({extended:false,limit:'32kb'}))
for(const asset of ['studio.css','home.css','studio.js','article-form.js','photos.css','photos.js'])admin.get('/'+asset,(req,res)=>res.sendFile(join(import.meta.dirname,asset)))
admin.get('/worship.js',(req,res)=>res.sendFile(join(import.meta.dirname,'worship.js')))
admin.get('/panel.css',(req,res)=>res.sendFile(join(import.meta.dirname,'panel.css')))
admin.get("/series.css",(req,res)=>res.sendFile(join(import.meta.dirname,"series.css")))
const mailRouter=express.Router()
const mailEnv=workstation?{KIM_PASSWORD:env.KIM_PASSWORD,KIM_MAINTENANCE:'1'}:fullPreview?{KIM_PASSWORD:env.KIM_PASSWORD}:env
const connections=mailSettings({env:mailEnv,get,save,encrypt,decrypt,admin:mailRouter,sessions})
const mail=setup({connections,record:k=>staff.record(k),env:mailEnv,app,admin,db,save,get,origin,sessions,token,hash,encrypt,decrypt})
if(fullPreview)transaction(()=>seedPreviewNotes({db,encrypt,day:previewDay}))
if(durable&&env.KIM_SAMPLE_NOTES==='1'&&!get('sample-notes-v1').initialized){
 transaction(()=>{
  // Never mix sample and imported notes, even when upgrading an existing deployment.
  const day=today()
  const empty=['notes','note_routes','intentions','readings'].every(t=>!db.prepare('SELECT 1 FROM '+t+' LIMIT 1').get())
  if(empty)seedPreviewNotes({db,encrypt,day})
  save('sample-notes-v1',{initialized:true,day:empty?day:null})
 })
}
if(durable)app.locals.sampleDay=get('sample-notes-v1').day||null
const staff=team({app,admin,db,file:join(home,'subscriptions.sqlite'),mail,check,encrypt,decrypt,token,origin,hash,get,save})
const local=localBackups({db,copies,key,record:staff.record,keepHourly:durable?24:undefined})
const portable=workstation?portableCopies({home}):null
let lastCPU=process.cpuUsage(),lastTime=performance.now(),lastNotice=0
setInterval(()=>{
 const now=performance.now(),diff=process.cpuUsage(lastCPU)
 const pct=(diff.user+diff.system)/(now-lastTime)/10
 lastCPU=process.cpuUsage()
 lastTime=now
 if(pct>70&&Date.now()-lastNotice>3600000){
  lastNotice=Date.now()
  staff.record('overload','Сервер · '+Math.round(pct)+' % одного ядра за 5 минут')
 }
},300000).unref()
admin.get('/login',(req,res)=>res.render('login',{question:req.query.question,articles:req.query.section==='articles',notes:(fullPreview||durable)&&req.query.section==='notes',recovery:mail.recovery,error:false}))
admin.post('/login',rateLimit({windowMs:900000,limit:10,skipSuccessfulRequests:true,message:'Слишком много попыток. Повторите через 15 минут.'}),(req,res)=>{
 let user=staff.login(req.body?.email??'',req.body?.password)
 if(viewingOnly&&user)user=user.primary?{role:'staff',email:'Просмотр',permissions:fullPreview?[...previewSections,'worship']:['articles'],review:true}:null
 if(!user)return res.status(401).render('login',{question:req.body?.question,articles:req.body?.section==='articles',notes:(fullPreview||durable)&&req.body?.section==='notes',recovery:mail.recovery,error:true})
 for(const [sid,s] of sessions)if(s.until<=Date.now()||sid===req.sid)sessions.delete(sid)
 const id=token(),life=8*3600000
 staff.record('access',user.email)
 sessions.set(id,{...user,until:Date.now()+life,csrf:token()})
 const allowed=staff.allowed(user)
 let target=staff.home(user)
 if((fullPreview||durable)&&req.body?.section==='notes'&&allowed.notes)target='/admin/notes'
 if(req.body?.section==='articles'&&allowed.articles)target='/admin/articles'
 if(/^[1-9]\d{0,14}$/.test(req.body?.question)&&allowed.questions)target='/admin/questions?open='+req.body.question+'#q-'+req.body.question
 res.cookie(cookie,id,{...opts,maxAge:life}).redirect(303,target)
})
admin.use((req,res,next)=>{
 if(req.user&&(viewingOnly?req.user.review===true:staff.current(req.user)))return next()
 if((fullPreview||durable)&&['/notes','/notes/worship'].includes(req.path)&&req.method==='GET')return res.redirect(303,'/admin/login?section=notes')
 if(req.path==='/articles'&&req.method==='GET')return res.redirect(303,'/admin/login?section=articles')
 if(req.path==='/questions'&&/^[1-9]\d{0,14}$/.test(req.query.open))return res.redirect(303,'/admin/login?question='+req.query.open)
 res.redirect(303,'/admin/login')
})
admin.get('/mailbox.js',(req,res)=>res.sendFile(join(import.meta.dirname,'mailbox.js')))
const payments=giving({app,admin,db,get,save,decrypt,origin,check,maintenance:offline})
const reports=()=>{
 const fund=get('fund')
 return {build:{...get('report-build'),target:fund.goal??get('report-build').target,raised:fund.raised??get('report-build').raised},parish:get('report-parish')}
}
admin.post('/notes/delivery',(req,res)=>{
 if(!req.user.primary||req.body?.csrf!==req.user.csrf)return res.sendStatus(403)
 mail.configure(req.body,check)
 res.redirect(303,'/admin/notes')
})
admin.use(mailRouter)
if(portable){
 admin.get('/portable.css',(_req,res)=>res.sendFile(join(import.meta.dirname,'portable.css')))
 mountPortable(admin,portable)
}
const testView=mailTest({admin,connections,get,save,encrypt,decrypt})
admin.get('/',(req,res)=>res.redirect(staff.home(req.user)))
admin.post('/exit',(req,res)=>{
 if(req.body?.csrf!==req.user.csrf)return res.sendStatus(403)
 sessions.delete(req.sid);res.clearCookie(cookie,opts).redirect(303,'/admin/login')
})
db.exec('CREATE TABLE IF NOT EXISTS questions(id INTEGER PRIMARY KEY, created INTEGER NOT NULL, payload TEXT NOT NULL)')
const alerts=priestAlerts({maintenance:offline,app,admin,db,mail,origin,staff,get,save,encrypt,decrypt,hash,check})
const topics=["Крещение","Подготовка к таинствам","Богослужение","Пост","Церковная жизнь","Другое"]
app.post('/api/questions',rateLimit({windowMs:900000,limit:15}),express.urlencoded({extended:false,limit:'64kb'}),(req,res)=>{
 if(req.get('origin')!==origin)return res.sendStatus(403)
 if(!mail.enabled)return res.sendStatus(503)
 const {topic,question,name='',email,'q-visibility':visibility,consent}=req.body||{}
 if(consent!==revision||!topics.includes(topic)||!['private','public'].includes(visibility)||
    typeof question!=='string'||!question.trim()||question.length>4000||
    typeof name!=='string'||name.length>100||typeof email!=='string'||email.length>254||
    !/^[^\s,;<>@"\\]+@[^\s,;<>@"\\]+\.[^\s,;<>@"\\]+$/.test(email))return res.sendStatus(400)
 const payload=encrypt(JSON.stringify({topic,question:question.trim(),name:name.trim(),email,visibility,consent}))
 const now=Date.now()
 transaction(()=>{
  const id=db.prepare('INSERT INTO questions(created,payload,activity) VALUES(?,?,?)').run(now,payload,now).lastInsertRowid
  alerts.queue('question',id,0)
 })
 res.status(201).json({received:true})
})
const desk=questionDesk({maintenance:offline,alerts,connections,db,admin,staff,mail,encrypt,decrypt,check,transaction})
const services=worship(db,mail,check)
function shell(user){
 const names=staff.allowed(user)
 if(user.primary)names.mailbox='Почта'
 return {names,deskEnabled:!!names.articles&&!viewingOnly,primary:user.primary,account:user.email,csrf:user.csrf,
  printAllowed:staff.writable(user,'notes','worship'),unreadCount:names.questions?desk.count():0}
}
admin.get('/today',dashboard)
admin.post('/today',(req,res)=>req.body?.csrf===req.user.csrf?dashboard(req,res):res.sendStatus(403))
function dashboard(req,res){
 const input=req.method==='POST'?req.body:{day:req.query.day,filter:req.query.filter,page:req.query.page}
 const ctx=shell(req.user),day=input.day??previewDay??today()
 const service=ctx.printAllowed?services.view(day):null
 const pending=service?.groups.filter(g=>!g.done)||[]
 const counts=['health','repose'].map(kind=>pending.filter(g=>g.kind===kind).reduce((n,g)=>n+g.names.length,0))
 const links=[]
 if(ctx.primary){
  for(const item of connections.view())links.push({title:item.kind==='smtp'?'Исходящая почта':'Входящая почта',ok:!offline&&item.connected&&!(item.kind==='imap'&&desk.mailState().startsWith('Ошибка')),warning:offline?'Приостановлено':item.connected?'Ошибка проверки':'Настроить →',url:'/admin/mailbox#'+item.kind})
  const bot=alerts.view()
  if(!formsEnabled)links.push({title:'Формы сайта',ok:false,url:'/admin/metrics',warning:'Приём закрыт'})
  const noteErrors=db.prepare("SELECT count(*) n FROM notes WHERE state='failed' OR (state='pending' AND attempts>0)").get().n
  if(noteErrors)links.push({title:'Доставка записок',ok:false,url:'/admin/notes',warning:'Проверить · '+noteErrors})
  if(bot.mailErrors)links.push({title:'Почтовые уведомления',ok:false,url:'/admin/routes',warning:'Проверить · '+bot.mailErrors})
  links.push({title:'MAX',ok:!offline&&bot.connected&&bot.bindings.some(b=>b.valid&&b.kinds.length)&&!bot.maxErrors,url:'/admin/routes#max',warning:offline?'Приостановлено':bot.maxErrors?'Ошибка доставки':bot.connected?'Проверить получателей':'Настроить'})
 }
 res.render('today',{...ctx,review:ctx.deskEnabled?queueFor(req.user):null,section:'today',day,now:today(),counts,links,backupWarning:ctx.primary?(local.warning()||portable?.warning()||''):'',
  inbox:ctx.names.questions?desk.overview(input):null})
}
admin.get('/notes/worship',(req,res)=>{
 if(!staff.writable(req.user,'notes','worship'))return res.sendStatus(403)
 panel(req,res,{section:'notes'})
})
admin.post('/notes/worship',(req,res)=>{
 if(!staff.writable(req.user,'notes','worship')||req.body?.csrf!==req.user.csrf)return res.sendStatus(403)
 let message
 transaction(()=>{message=services.change(req.body)})
 req.user.notice=message
 const query=new URLSearchParams({day:req.body.day})
 for(const key of ['from','to'])if(req.body[key])query.set(key,req.body[key])
 res.redirect(303,'/admin/notes?'+query+(req.body.returnTo==='register'?'#all-notes':'#lists'))
})
const editions=series({shell,app,admin,staff,db,mail,origin,maintenance:offline,workstation,transaction})
const editorial=articles(db,check)
const proofs=workstation?proofDesk({admin,staff,db,editorial,editions,shell}):null
function queueFor(user,query){
 return reviewDesk(editorial.progress(user.email),editions.queue(user.email),query)
}
admin.get('/articles/desk',(req,res)=>{
 const ctx=shell(req.user)
 if(!ctx.deskEnabled)return res.sendStatus(403)
 const desk=queueFor(req.user,req.query)
 res.render('review-desk',{...ctx,section:'articles',desk,proof:proofs?.summary(req.user,desk)})
})
// Keep the private packet outside both the public checkout and the web root.
const canImportDrafts=batch=>!maintenance&&!get(batch.receipt).done
function loadDrafts(bytes,actor,expected){
 let packet,added
 try{packet=privateProposals(bytes,expected)}
 catch{throw new Invalid('Выберите исходный файл подборки без изменений. Черновики не добавлены.')}
 const {batch}=packet
 transaction(()=>{
  check(canImportDrafts(batch),'Подборка уже загружена или идёт обслуживание сайта.')
  added=editorial.importBatch(packet,actor)
  save(batch.receipt,{done:true,added,at:Date.now()})
 })
 return {added,filter:batch.filter}
}
for(const batch of draftBatches.filter(canImportDrafts)){
 const path=join(home,batch.name)
 if(!fs.existsSync(path))continue
 try{
  const stat=fs.statSync(path)
  check(stat.isFile()&&stat.size<=packetLimit)
  loadDrafts(fs.readFileSync(path),undefined,batch)
 }catch{console.warn('Не удалось добавить черновики №'+batch.label+'. Проверьте файл и доступ к базе.')}
}
const receivePacket=multer({storage:multer.memoryStorage(),limits:{fileSize:packetLimit,files:1,fields:1,fieldSize:128}}).single('packet')
admin.post('/articles/drafts',(req,res,next)=>{
 const {can}=staff.view('articles',req.user)
 if(!can('articles')||!can('editArticles')||maintenance)return res.sendStatus(403)
 receivePacket(req,res,err=>{
  if(err)return next(new Invalid('Проверьте файл подборки.'))
  if(req.body?.csrf!==req.user.csrf)return res.sendStatus(403)
  try{
   const {added,filter}=loadDrafts(req.file?.buffer,req.user.email||'Администратор')
   req.user.notice='Добавлено в черновики — '+added+'. Сохранённые статьи остались без изменений.'
   res.redirect(303,'/admin/articles?filter='+filter)
  }catch(e){next(e)}
 })
})
visitRoutes(admin,get,save,check,{app,list,mail,origin,encrypt,decrypt,hash,token,
 file:join(home,'subscriptions.sqlite'),maintenance:offline,formsEnabled,record:(k,actor)=>staff.record(k,actor)})
admin.get('/articles/pilot/:id',(req,res)=>{
 if(!staff.view('articles',req.user).can('articles'))return res.sendStatus(403)
 const id=req.params.id
 if(!/^(0[1-9]|[1-9]\d|100)$/.test(id))return res.sendStatus(404)
 const view=editorial.view({})
 const doc=[...view.rows,...view.missing].find(a=>a.id===id)
 if(!doc)return res.sendStatus(404)
 res.set({'Referrer-Policy':'no-referrer','X-Robots-Tag':'noindex'}).send(pilotPreview(doc,editorial.render))
})
function checkReadings(){
 const day=moscow()
 if(get('readingAlert').date===day||!get('routes').readings?.length)return
 const {days,notes}=editorial.reserve(day)
 if(Math.min(days,notes)<7){
  staff.record('readings','Календарь')
  save('readingAlert',{date:day})
 }
}
checkReadings()
setInterval(checkReadings,3600000).unref()
admin.post('/articles',(req,res)=>{
 const {can}=staff.view('articles',req.user)
 if(!can('articles')||req.body?.csrf!==req.user.csrf)return res.sendStatus(403)
 const review=['approve','return'].includes(req.body.op)
 const permit=['allow','revoke'].includes(req.body.op)
 if(permit&&(!req.user.primary||!can('publishArticles')))return res.sendStatus(403)
 const publishing=permit||['publish','schedule','cancel','withdraw'].includes(req.body.op)
 const op=req.body.op
 if(op==='withdraw'&&req.user.role!=='admin')return res.sendStatus(403)
 if(op==='approvePublish'){
  if(!can('priestArticles')&&!(can('editArticles')&&can('reviewArticles')&&can('publishArticles')))return res.sendStatus(403)
 }else if(op!=='read'&&!(['save','plan'].includes(op)&&can('priestArticles'))&&!can(publishing?'publishArticles':review?'reviewArticles':'editArticles'))return res.sendStatus(403)
 let id
 transaction(()=>{id=editorial.change(req.body,req.user.email||'Администратор',can,req.user.primary===true)})
 req.user.notice=permit?(req.body.op==='allow'?'Версия допущена к проверке священником. Публикации нет.':'Допуск отозван. Публикации и отложенные выпуски карточки сняты.'):publishing?'Статус выпуска обновлён.':'Изменения сохранены в редакции. Публикация не изменена.'
 if(op==='approvePublish')req.user.notice='Статья согласована и опубликована. Теперь её можно открыть на сайте.'
 if(op==='read')req.user.notice='Вы отметили эту версию как прочитанную.'
 if(op==='plan')req.user.notice='Сроки сохранены. Публикация и расписание не изменились.'
 if(publishing||op==='approvePublish')staff.record('content',req.user.email)
 const params=new URLSearchParams()
 if(id)params.set('id',id)
 for(const key of ['q','topic','status','sort','filter','page']){
  const value=req.query[key]
  if(typeof value==='string'&&value&&value.length<=200)params.set(key,value)
 }
 res.redirect(303,'/admin/articles'+(params.size?'?'+params:''))
})
const stats=visibility(db,check,editorial.live,origin)
const webmasters=registerWebmasters({db,env,origin,get,save,check,transaction,maintenance:offline,live:editorial.live,admin,staff})
const monitor=registerMonitor({db,env,origin,get,save,check,maintenance:offline,live:editorial.live,admin,staff})
const months=monthly(db,check,origin)
const formatStats=formatReport(db,check)
admin.post('/visibility/formats',(req,res)=>{
 const {can}=staff.view('visibility',req.user)
 if(!can('visibility')||!can('importVisibility')||req.body?.csrf!==req.user.csrf)return res.sendStatus(403)
 check(req.body.verified==='yes','Сверьте данные перед загрузкой.')
 const rows=formatStats.parse(req.body.raw)
 transaction(()=>formatStats.apply(rows))
 staff.record('settings',req.user.email)
 res.redirect(303,'/admin/visibility?formats=1#formats')
})
admin.post('/visibility/month',(req,res)=>{
 const {can}=staff.view('visibility',req.user)
 if(!can('visibility')||!can('importVisibility')||req.body?.csrf!==req.user.csrf)return res.sendStatus(403)
 transaction(()=>months.save(req.body))
 staff.record('settings',req.user.email)
 res.redirect(303,'/admin/visibility?month='+req.body.month+'#month')
})
if(renderMode||workstation)admin.post('/visibility/indexing',(_req,res)=>res.sendStatus(403))
else seoControls({admin,policy,origin,save,staff,check})
admin.post('/visibility',(req,res)=>{
 const {can}=staff.view('visibility',req.user)
 if(!can('visibility')||!can('importVisibility')||req.body?.csrf!==req.user.csrf)return res.sendStatus(403)
 const {op}=req.body
 const raw=typeof req.body.raw==='string'?req.body.raw.replaceAll('\r\n','\n'):''
 const rows=stats.parse(raw)
 if(op==='preview')return panel(req,res,{section:'visibility',preview:rows,raw})
 check(op==='import'&&req.user.reportHash===hash(raw),'Сначала проверьте сводку')
 transaction(()=>stats.apply(rows))
 delete req.user.reportHash
 req.user.notice='Загружено строк — '+rows.length
 res.redirect(303,visibilityPath(req.query))
})
admin.get('/:section',(req,res)=>panel(req,res))
function panel(req,res,{section=req.params.section,preview=null,raw=''}={}){
 if(preview)req.user.reportHash=hash(raw)
 const names=staff.allowed(req.user)
 if(req.user.primary)names.mailbox='Почта'
 if(!Object.hasOwn(names,section))return res.sendStatus(404)
 if(req.query.edit!==undefined&&!staff.writable(req.user,section))return res.sendStatus(403)
 const items=list().filter(i=>i.section===section)
 const edit=items.find(i=>i.id===req.query.edit)
 const bank=get('bank')
 const search=section==='visibility'?stats.view(req.query):null
 const service=section==='notes'&&staff.writable(req.user,'notes','worship')?
  services.view(req.query.day??previewDay??today(),req.query.from,req.query.to):null
 const snapshotInfo=section==='backups'?local.view(req.query.verify):{}
 if(portable&&req.user.primary&&section==='backups'){
  snapshotInfo.portable={...portable.view(),notice:req.user.portableResult}
  delete req.user.portableResult
 }
 res.render('panel',{...shell(req.user),formsEnabled,goals,reports:reports(),delivery:section==='notes'&&req.user.primary?mail.delivery():null,demoPayment:section==='bank'&&req.user.primary&&req.user.demoPayment?.until>Date.now()&&req.user.demoPayment.key===req.query.demo?req.user.demoPayment:null,payments:section==='bank'&&req.user.primary?payments.view():null,ownerView:req.user.primary,visits:section==='events'&&req.user.primary?visitRows(get('visit').rows||[]):null,alerts:section==='routes'&&req.user.primary?alerts.view():null,probe:section==='mailbox'?testView():null,testNotice:req.user.testNotice,mailNotice:req.user.mailNotice,connections:section==='mailbox'?connections.view():null,unreadCount:names.questions?desk.count():0,questions:section==='questions'?desk.view(req.query):null,report:section==='visibility'?{indexing:req.user.primary?policy.view():null,...search,webmasters:webmasters.view(search),showWeb:req.query.web==='1',ai:monitor.view(req.query),showAI:req.query.ai==='1',formats:formatStats.view(req.query.end||moscow()),showFormats:req.query.formats==='1',monthly:months.view(req.query),showMonth:!!req.query.month,preview,raw}:null,editor:section==='articles'?{...editorial.view(req.query,req.user.email),uploadDrafts:draftBatches.filter(canImportDrafts).map(b=>b.name)}:null,...staff.view(section,req.user),notes:section==='notes'?mail.inbox():[],ready:mail.ready,section,names,states,items,edit,form:!!edit||req.query.edit==='new',csrf:req.user.csrf,
 service,album:section==='events'&&(edit?.kind==='album'||req.query.kind==='album'),
 bank:{terminal:bank.terminal,configured:!!bank.secret,mode:bank.mode},metrics:get('metrics'),fund:get('fund'),...snapshotInfo,notice:req.user.notice})
 if(section==='mailbox'){delete req.user.mailNotice;delete req.user.testNotice}
 if(section==='bank')delete req.user.demoPayment
 delete req.user.notice
}
admin.post('/:section',photoUpload,async(req,res)=>{
 const s=req.params.section,b=req.body
 if(!staff.current(req.user)||!staff.writable(req.user,s,b?.action)||b?.csrf!==req.user.csrf)return res.sendStatus(403)
 let message='Изменения сохранены'
 const field=(k,n=180)=>{const v=b[k]??'';check(typeof v==='string'&&v.length<=n);return v.trim()}
 const amount=k=>{const v=field(k,12);check(/^\d{1,12}$/.test(v),'Укажите сумму в целых рублях');return Number(v)}
 if(['users','routes','contacts'].includes(s))staff.update(s,b,req.user)
 else if(s==='notes'){mail.retry(field('id'));message='Повторная отправка запрошена'}else if(s==='backups'){
  try{message='Новая копия. '+local.create(req.user.email)}
  catch{throw new Invalid(local.warning()||'Не удалось создать копию. Проверьте хранилище.')}
 }else if(s==='metrics'){
  const ya=field('ya'),ga=field('ga').toUpperCase(),active=b.active==='on'
  check(!ya||/^[1-9]\d{3,11}$/.test(ya),'Нужен числовой номер счётчика')
  check(!ga||/^G-[A-Z0-9]{5,20}$/.test(ga),'Нужен идентификатор G-…')
  check(!active||ya||ga,'Добавьте хотя бы один счётчик')
  save(s,{ya,ga,active})
 }else if(s==='bank'){
  const prev=get(s)
  if(offline&&b.action==='check')return res.sendStatus(503)
  if(b.action==='clear'){save(s,{});message='Реквизиты удалены из текущей базы'}
  else if(b.action==='check'){
   const PaymentId=field('payment',30),TerminalKey=prev.terminal
   check(prev.secret&&/^\d+$/.test(PaymentId),'Введите идентификатор существующего платежа')
   try{
    const Token=hash(decrypt(prev.secret)+PaymentId+TerminalKey)
    const result=await fetch('https://securepay.tinkoff.ru/v2/GetState',{method:'POST',redirect:'error',signal:AbortSignal.timeout(8000),headers:{'Content-Type':'application/json'},body:JSON.stringify({TerminalKey,PaymentId,Token})})
    const data=await result.json()
    message=result.ok&&data.Success===true&&String(data.PaymentId)===PaymentId?'Статус платежа · '+data.Status:'Банк не подтвердил платёж. Код '+String(data.ErrorCode||result.status).slice(0,15)
   }catch{message='Нет ответа банка или ключ сервера не подходит'}
  }else{
   const terminal=field('terminal'),mode=field('mode'),password=field('secret',256)
   check(/^[A-Za-z0-9_-]{3,64}$/.test(terminal)&&['test','live'].includes(mode))
   check(password||(terminal===prev.terminal&&prev.mode===mode&&prev.secret),'Для нового терминала или режима введите пароль')
   save(s,{terminal,mode,secret:password?encrypt(password):prev.secret})
  }
 }else if(s==='build'&&b.action==='fund'){
  if(!field('goal')&&!field('raised'))save('fund',{})
  else{const goal=amount('goal');check(goal>0);save('fund',{goal,raised:amount('raised')})}
  const f=get('fund')
  save('report-build',{...get('report-build'),target:f.goal??'',raised:f.raised??'',date:new Date().toLocaleDateString('sv-SE',{timeZone:'Europe/Moscow'})})
 }else{
  const id=field('id')||token()
  const prev=list().find(r=>r.id===id)
  const stale='Запись изменилась. Откройте свежую версию.'
  check(!b.id||(prev?.section===s&&prev.rev===Number(field('rev'))),stale)
  const title=field('title',120),position=Number(field('position')),date=field('date')
  check(title&&Number.isInteger(position)&&position>=0&&position<=9999)
  check(!date||/^\d{4}-\d{2}-\d{2}$/.test(date))
  const status=field('status')
  check(!status||states.includes(status))
  const eventConfirmed=s==='events'&&b.eventConfirmed==='yes'
  const venue=s==='events'?field('venue',160):'',address=s==='events'?field('address',300):''
  if(eventConfirmed)check(validDay(date)&&venue&&address,'Укажите точную дату, площадку и адрес мероприятия')
  const item={id,section:s,title,eventConfirmed,venue,address,body:field('body',4000),position,date,status,
    wasPublic:!!(prev?.published||prev?.wasPublic),price:s==='merch'&&field('price')?amount('price'):'',published:b.action==='publish',rev:(prev?.rev||1)+1}
  const {media,fields}=await preparePhotos({section:s,prev,b,files:req.files,hash})
  if(sessions.get(req.sid)!==req.user||req.user.until<=Date.now()||!staff.current(req.user))return res.sendStatus(403)
  transaction(()=>{
   // Another editor may have saved the same record while images were being decoded.
   const current=db.prepare('SELECT doc FROM items WHERE id=?').get(id)
   check(current?JSON.parse(current.doc).rev===prev?.rev:!prev,stale)
   const insert=db.prepare('INSERT OR IGNORE INTO media VALUES(?,?)')
   for(const [key,bytes] of media)insert.run(key,bytes)
   put({...item,...fields})
  })
  message=item.published?'Опубликовано на серверной версии сайта':'Сохранено в черновиках. На сайте не отображается.'
 }
 if(['merch','events','build'].includes(s))staff.record('content',req.user.email)
 if(['bank','metrics'].includes(s))staff.record('settings',req.user.email)
 req.user.notice=message
 res.redirect(303,'/admin/'+s)
})
app.get('/media/:id',(req,res)=>{
 const path='/media/'+req.params.id
 if(!list().some(r=>r.published&&photoPaths(r).includes(path)))return res.sendStatus(404)
 const row=db.prepare('SELECT data FROM media WHERE id=?').get(req.params.id)
 if(!row)return res.sendStatus(404)
 res.set('Cache-Control','no-cache').type('webp').send(Buffer.from(row.data))
})
admin.get('/image/:id',(req,res)=>{
 const allowed=staff.allowed(req.user)
 if(!list().some(r=>allowed[r.section]&&photoPaths(r).includes('/media/'+req.params.id)))return res.sendStatus(403)
 const row=db.prepare('SELECT data FROM media WHERE id=?').get(req.params.id)
 if(!row)return res.sendStatus(404)
 res.type('webp').send(Buffer.from(row.data))
})
app.use((req,res,next)=>{
 if(formsEnabled&&req.headers.referer&&allowedVisit(req)&&get('metrics').active)stats.record(req,res)
 next()
})
app.use(publicCache(db))
const pageHTML=(page,privateView=false)=>renderDocument(page,list(),privateView||workstation?{}:get('metrics'),get('fund'),mail.ready,mail.enabled,page==='questions'?desk.published():[],['contacts','calendar','index'].includes(page)?get('visit').rows||[]:[],mail.delivery(),formsEnabled)
const narration=audioLibrary(join(home,'narration'),editorial.live)
app.get('/narration/:name',narration.serve)
app.post('/materials/request-topic',rateLimit({windowMs:900000,limit:8}),express.urlencoded({extended:false,limit:'1kb'}),(req,res)=>{
 if(req.get('sec-fetch-site')==='cross-site'||!editorial.requestTopic(req.body?.topic))return res.sendStatus(400)
 res.set('Referrer-Policy','no-referrer').redirect(303,'/materials/?thanks=1#requested')
})
const decorate=portal({app,origin,editorial,editions,answers:desk.published,reports,player:narration.player,pageHTML,indexable:res=>res.locals.canIndex===true})
app.use('/assets',express.static(join(docs,'assets')))
app.get('/statistics.js',(req,res)=>res.sendFile(join(import.meta.dirname,'statistics.js')))
app.get('/notes.js',(req,res)=>res.sendFile(join(import.meta.dirname,'notes.js')))
app.get(/^\/(?:([a-z]+)\.html)?$/,(req,res)=>{
 const page=req.params[0]||'index'
 if(!fs.existsSync(join(docs,page+'.html')))return statusPage(res,404)
 res.set('Cache-Control','no-cache').send(decorate(page,pageHTML(page),req,res))
})
app.use((req,res)=>statusPage(res,404))
app.use((err,req,res,next)=>{
 if(res.headersSent)return next(err)
 if(req.method==='GET'&&!req.path.startsWith('/admin/')&&!(err instanceof Invalid))return statusPage(res,500)
 const known=err instanceof Invalid||err instanceof PhotoError
 res.status(known?400:500).type('text').send(known?err.message:'Ошибка сервера. Проверьте конфигурацию и доступность хранилища.')
})
function auto(){setTimeout(auto,local.tick()).unref()}
auto()
export const server=app.listen(port,renderMode&&env.RENDER==='true'?'0.0.0.0':'127.0.0.1',()=>console.log(origin+'/admin/'))
export function editorialReady(){
 if(app.locals.editorialReady)return
 app.locals.editorialReady=true
 if(portable){
  void portable.tick()
  const timer=setInterval(()=>void portable.tick(),60000)
  timer.unref()
  server.once('close',()=>clearInterval(timer))
 }
}
