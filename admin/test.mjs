import {revision} from './privacy.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import fs from 'node:fs'
import {tmpdir} from 'node:os'
import {randomBytes} from 'node:crypto'
import {load} from 'cheerio'

test('Панель, публикация и проверка копии',async t=>{
 const dir=fs.mkdtempSync(tmpdir()+'/kim-'),password=randomBytes(20).toString('hex')
 const base='http://127.0.0.1:32178'
 const key=randomBytes(32).toString('hex')
 const child=spawn(process.execPath,['--import','./mock-mail.mjs','server.mjs'],{env:{...process.env,
 KIM_FORMS_REVISION:revision,SMTP_HOST:'localhost',SMTP_USER:'test',SMTP_PASS:'test',SMTP_FROM:'site@example.test',KIM_NOTES_TO:'parish@example.test',KIM_RECOVERY_TO:'admin@example.test',PORT:'32178',KIM_ORIGIN:base,KIM_DATA:dir,KIM_PASSWORD:password,KIM_KEY:key},stdio:['ignore','pipe','inherit']})
 t.after(async()=>{if(child.kill())await once(child,'exit');fs.rmSync(dir,{recursive:true,force:true})})
 await Promise.race([once(child.stdout,'data'),once(child,'exit').then(()=>{throw Error('startup')})])
 let cookie='',csrf=''
 const call=(path,body,origin=base)=>fetch(base+path,{headers:{cookie,origin},redirect:'manual',method:body?'POST':'GET',body})
 const post=(s,fields,origin)=>call('/admin/'+s,new URLSearchParams({csrf,...fields}),origin)
 const read=async path=>{const r=await call(path);assert.equal(r.status,200,path);return r.text()}
 assert.equal((await call('/admin/events')).status,303)
 assert.equal((await call('/admin/articles/pilot/01')).status,303)
 assert.equal((await call('/admin/articles?id=01')).status,303)
 assert.equal((await post('login',{password},'https://example.org')).status,403)
 const ask=new URLSearchParams({topic:'Пост',question:'<b>Проверка</b>',email:'asker@example.test','q-visibility':'private'})
 assert.equal((await call('/admin/questions')).status,303)
 assert.equal((await call('/api/questions',ask,'https://example.org')).status,403)
 assert.equal((await call('/api/questions',new URLSearchParams())).status,400)
 assert.equal((await call('/api/questions',ask)).status,400)
 ask.set('consent','outdated')
 assert.equal((await call('/api/questions',ask)).status,400)
 ask.set('consent',revision)
 assert.equal((await call('/api/questions',ask)).status,201)
 cookie=(await post('login',{password})).headers.get('set-cookie').split(';')[0]
 assert.equal((await post('metrics',{})).status,403)
 csrf=load(await read('/admin/merch'))('[name=csrf]').val()
 const first=load(await read('/admin/today'))
 assert.equal(first('.mail .row').length,1)
 assert.equal(first('.print button:disabled').length,1)
 assert.equal(first('.status').length,3)
 assert.equal((await post('today',{csrf:'wrong',term:'Проверка'})).status,403)
 assert.equal(load(await (await post('today',{term:'проверка'})).text())('.mail .row').length,1)
 assert.equal(load(await (await post('today',{term:'нет такого вопроса'})).text())('.mail .row').length,0)
 const schedule={op:'add',day:'2098-01-01',time:'10:30'}
 assert.equal((await post('visit/schedule',schedule)).status,400)
 assert.equal((await post('visit/schedule',{...schedule,confirm:'yes'})).status,303)
 assert.equal((await post('visit/schedule',{...schedule,confirm:'yes'})).status,400)
 assert.equal(load(await read('/'))('.vis-strip time').attr('datetime'),'2098-01-01T10:30:00+03:00')
 for(const path of ['/calendar.html','/contacts.html'])assert.match(await read(path),/10:30 по Москве/)
 assert.equal((await post('visit/schedule',{...schedule,op:'remove'})).status,400)
 const visitCard=load(await read('/admin/events'))('form[action="/admin/visit/schedule"]').has('[name=cancel]').first()
 const cancel={op:'remove',id:visitCard.find('[name=id]').val(),rev:visitCard.find('[name=rev]').val(),cancel:'yes'}
 assert.equal((await post('visit/schedule',cancel)).status,303)
 assert.equal((await post('visit/schedule',cancel)).status,400)
 assert.match(await read('/contacts.html'),/Дату следующего богослужения пока не объявили/)
 assert.equal((await call('/admin/articles/pilot/101')).status,404)
 for(const id of ['13','51','82','99','100']){
  const r=await call('/admin/articles/pilot/'+id)
  assert.equal(r.status,200)
  assert.equal(r.headers.get('x-robots-tag'),'noindex')
  assert.equal(load(await r.text())('#material-'+id).length,1)
 }
 assert.equal((await call('/materials/request-topic',new URLSearchParams({topic:'личные слова'}))).status,400)
 assert.equal((await call('/materials/request-topic',new URLSearchParams({topic:'road'}))).status,303)
 assert.match(await read('/admin/articles'),/Дорога и переезд · 28 дней — 1/)
 for(let i=1;i<=12;i++){
  const id=String(i).padStart(2,'0')
  const result=await call('/admin/articles/pilot/'+id)
  assert.equal(result.headers.get('x-robots-tag'),'noindex')
  assert.equal(result.headers.get('cache-control'),'no-store')
  const page=load(await result.text())
  assert.ok(page('#material-'+id+' .km-text').text().length>200)
  const href=page('.km-action').attr('href')
  if(i===12||i===9||i===10)assert.equal(href,'/contacts.html#'+(i===12?'route':'rector'))
  else{
   const kind=[6,7,8].includes(i)?'repose':'health'
   assert.equal(href,'/prayer.html?kind='+kind+'#note')
   const note=load(await read(href))
   assert.equal(note('#note #prayer-kind').val(),kind)
   assert.ok(note('#print-prayer').length)
  }
 }
 const seoScreen=await read('/admin/visibility')
 assert.match(seoScreen,/Индексация портала/)
 assert.match(seoScreen,/Закрыта/)
 assert.match(seoScreen,/Автоматическая проверка цитирования · выключена/)
 assert.equal(load(seoScreen)('#ai .ai-setting').length,4)
 assert.equal((await post('visibility/ai',{op:'configure',mode:'on',provider:'google',accept:'yes'})).status,400)
 assert.equal((await post('visibility/ai',{op:'configure',mode:'off',provider:'openai',csrf:'bad'})).status,403)
 assert.equal((await post('visibility/ai',{op:'configure',mode:'off',provider:'openai'})).status,303)
 assert.equal((await call('/admin/visibility?aiMonth=bad')).status,400)
 assert.equal((await call('/ai-monitor.mjs')).status,404)
 assert.equal((await post('visibility/indexing',{mode:'open',confirm:base})).status,400)
 assert.equal((await call('/')).headers.get('x-robots-tag'),'noindex')
 const priestInbox=await read('/admin/questions')
 const config={host:'smtp.example.test',port:'465',user:'site@example.test',pass:randomBytes(20).toString('hex'),from:'site@example.test',version:'0',action:'test'}
 const settings='/admin/mailbox'
 const applyMail=async(kind,data,status=303)=>{
  const response=await post('mailbox/'+kind,data)
  assert.equal(response.status,status)
  if(status===303)return read(settings)
 }
 assert.match(await read(settings),/Проверить SMTP/)
 await applyMail('smtp',{...config,csrf:'no'},403)
 assert.match(await applyMail('smtp',config),/Вход выполнен/)
 assert.match(await applyMail('smtp',{...config,host:'private.example.test'}),/публичный сервер/)
 assert.match(await applyMail('smtp',{...config,action:'apply',pass:'wrong'}),/Проверьте логин/)
 const connected=await applyMail('smtp',{...config,action:'apply',port:'587'})
 assert.match(connected,/Настройки применены/)
 assert.ok(!connected.includes(config.pass))
 await applyMail('smtp',config,409)
 const existing={...config,version:'1',port:'587',pass:''}
 assert.match(await applyMail('smtp',{...existing,host:'different.example.test'}),/нужен заново/)
 assert.match(await applyMail('smtp',existing),/Вход выполнен/)
 const incomingConfig={...config,host:'imap.example.test',folder:'INBOX',port:'993'}
 assert.match(await applyMail('imap',{...incomingConfig,folder:'bad'}),/папка недоступна/)
 assert.match(await applyMail('imap',{...incomingConfig,action:'apply'}),/Настройки применены/)
 assert.match(await applyMail('imap',{...incomingConfig,version:'1',pass:''}),/Папка доступна/)
 assert.ok(!fs.existsSync(dir+'/outbox'))
 for(const kind of ['smtp','imap']){
  assert.match(await applyMail(kind,{version:'1',action:'reset',confirm:'yes'}),/Используются настройки сервера/)
 }
 assert.match(priestInbox,/&lt;b&gt;Проверка/)
 assert.match(priestInbox,/Только личный ответ/)
 assert.equal(load(await read('/'))('[data-q-form] option').length,6)
 const route='articles/series',desk='/admin/'+route
 const deskPage=load(await read(desk))
 assert.equal(deskPage('article').length,52)
 assert.match(deskPage('body').text(),/с текстом 19/)
 assert.equal(load(await read(desk+'?f=запись'))('article').length,17)
 const card=()=>read(desk+'?id=V01')
 assert.match(await card(),/двенадцать/i)
 const move=async(action,rev,fields={})=>(await post(route,{action,id:'V01',rev,...fields})).status
 assert.equal(await move('check',0,{csrf:''}),403)
 assert.equal(await move('approve',0),400)
 assert.equal(await move('check',0),303)
 assert.equal(await move('approve',0),409)
 assert.equal(await move('approve',1),303)
 assert.equal(await move('audio',2,{audio:'checked.wav'}),303)
 assert.match(await card(),/Готово к передаче/)
 assert.equal(await move('save',3,{date:'2027-02-29',body:'test'}),400)
 assert.equal(await move('save',3,{date:'2027-01-03',body:'<script>test</script>'}),303)
 const changed=await card()
 assert.match(changed,/текст, согласование, запись/)
 assert.doesNotMatch(changed,/checked.wav|<script>/)
 assert.equal((await call('/project/adults-90/month.json')).status,404)
 for(const s of ['merch','events','build','bank','metrics','backups'])await read('/admin/'+s)
 const edition='/materials/?edition=V01'
 assert.equal((await call(edition)).status,404)
 assert.match(await read(desk+'/preview/V01'),/&lt;script&gt;test/)
 assert.equal(await move('publish',4,{confirm:'yes'}),400)
 assert.equal(await move('save',4,{date:'2020-01-01',body:'Тестовая глава для просмотра'}),303)
 assert.equal(await move('check',5),303)
 assert.equal(await move('approve',6),303)
 assert.equal(await move('publish',7),400)
 assert.equal((await call(edition)).status,404)
 assert.equal(await move('publish',7,{confirm:'yes'}),303)
 assert.equal((await call(edition)).headers.get('x-robots-tag'),'noindex')
 assert.match(await read(edition),/Тестовая глава/)
 assert.match(await read('/materials/'),/edition=V01/)
 assert.equal(await move('save',8,{date:'2020-01-01',body:'Замена'}),303)
 assert.match(await read(edition),/Тестовая глава/)
 assert.doesNotMatch(await read(edition),/Замена/)
 assert.match(await read(desk+'/preview/V01'),/Замена/)
 assert.equal(await move('withdraw',8,{confirm:'yes'}),409)
 const feedback=new URLSearchParams({edition:'V01',answer:'continue'})
 assert.equal((await call('/materials/feedback',feedback)).status,400)
 feedback.set('adult','yes')
 assert.equal((await call('/materials/feedback',feedback)).status,303)
 assert.match(await read(desk),/Хочу продолжение · 1 за 28/)
 assert.equal(await move('withdraw',9),400)
 assert.equal(await move('withdraw',9,{confirm:'yes'}),303)
 assert.equal((await call(edition)).status,404)
 assert.doesNotMatch(await read('/materials/'),/edition=V01/)
 assert.equal((await call('/materials/feedback',feedback)).status,400)
 assert.equal((await post('visibility/formats',{verified:'yes',raw:moscow()+';W;opens;42'})).status,303)
 assert.match(await read('/admin/visibility?formats=1'),/Сейчас — 42/)
 const monthInput={month:'2026-03',scope:'online',rev:'0',visitors:'80',returning:'20',verified:'yes'}
 assert.equal((await post('visibility/month',{...monthInput,returning:'81'})).status,400)
 assert.equal((await post('visibility/month',monthInput)).status,303)
 assert.equal((await post('visibility/month',monthInput)).status,400)
 assert.match(await read('/admin/visibility?month=2026-03'),/Вернулись за 28 дней — 25 %/)
 const before=await read('/events.html')
 const f=new FormData()
 f.set('csrf',csrf);f.set('title','Тест <script>');f.set('photo',new Blob([fs.readFileSync('../docs/assets/img/emblem-small.webp')]),'photo.webp')
 assert.equal((await call('/admin/events',f)).status,303)
 assert.equal(await read('/events.html'),before)
 const row=load(await read('/admin/events'))('a.row').first()
 const id=row.attr('href').split('=')[1],image=row.find('img').attr('src').replace('/admin/image/','/media/')
 assert.equal((await call(image)).status,404)
 const fields={id,rev:2,title:'Тест <script>',action:'publish'}
 assert.equal((await post('events',fields)).status,303)
 assert.equal((await post('events',fields)).status,400)
 assert.match(await read('/events.html'),/Тест &lt;script&gt;/)
 assert.equal((await call(image)).status,200)
 for(const [section,id] of [['merch','product0'],['build','temporary']]){
  assert.equal((await post(section,{id,rev:1,title:'Проверяем',action:'publish'})).status,303)
  assert.match(await read('/'+section+'.html'),/Проверяем/)
 }
 await post('build',{action:'fund',goal:200,raised:100})
 assert.match(await read('/'),/50%/)
 assert.equal((await post('metrics',{ga:'<script>'})).status,400)
 await post('metrics',{active:'on',ya:'123456789'})
 const homepage=await read('/')
 assert.doesNotMatch(homepage,/ym\(|mc\.yandex|googletagmanager|data-ya=/)
 assert.match(homepage,/data-stats/)
 assert.match(await read('/about.html'),/data-ya="123456789"/)
 const secret=randomBytes(24).toString('hex')
 assert.equal((await post('bank',{terminal:'example',mode:'test',secret})).status,303)
 assert.ok(!(await read('/admin/bank')).includes(secret))
 await post('backups',{})
 const copiesView=load(await read('/admin/backups'))
 assert.match(copiesView('body').text(),/Исправна/)
 assert.equal(copiesView('.backup-figures dd').length,3)
 assert.doesNotMatch(copiesView('.backup-figures').text(),/Нет данных/)
 assert.ok(!copiesView('body').text().includes(dir))
 const path=dir+'/backups/'+fs.readdirSync(dir+'/backups').filter(x=>x.endsWith('.sqlite')).sort().at(-1)
 assert.ok(!fs.readFileSync(path).includes(secret))
 // E0. Boot the snapshot on a separate loopback port with no outbound services.
 const restored=dir+'/restore'
 fs.mkdirSync(restored)
 fs.copyFileSync(path,restored+'/kim.sqlite')
 const url='http://127.0.0.1:32179'
 const replica=spawn(process.execPath,['--import','./mock-mail.mjs','server.mjs'],{
  env:{KIM_DATA:restored,KIM_KEY:key,KIM_PASSWORD:password,KIM_ORIGIN:url,PORT:'32179'},
  stdio:['ignore','pipe','inherit']
 })
 try{
  await Promise.race([once(replica.stdout,'data'),once(replica,'exit').then(()=>{throw Error('restore startup')})])
  for(const [route,pattern] of [['/',/50%/],['/events.html',/Тест &lt;script&gt;/],['/merch.html',/Проверяем/]]){
   const response=await fetch(url+route)
   assert.equal(response.status,200)
   assert.match(await response.text(),pattern)
  }
  const photo=await fetch(url+image)
  assert.equal(photo.status,200)
  assert.deepEqual(await photo.arrayBuffer(),await (await call(image)).arrayBuffer())
 }finally{
  if(replica.kill())await once(replica,'exit')
 }
 fs.appendFileSync(path,'!')
 assert.match(await read('/admin/today'),/Файл последней копии изменился/)
 assert.match(await read('/admin/backups'),/Контрольная сумма не совпала/)
 assert.match(load(await read('/admin/today'))('.backup-warning').text(),/не прошла проверку/)
 assert.equal((await post('backups',{})).status,303)
 assert.equal(load(await read('/admin/today'))('.backup-warning').length,0)
 assert.match(await read('/'),/Подать записку/)
 const front=load(await read('/'))
 for(const place of ['.vis-strip','#mobile-menu','.prayer__copy','.colophon__nav']){
  assert.equal(front(place+' a[href="/molitvy/"]').length,1,place)
 }
 assert.equal(front('.prayer__copy a[href="prayer.html"]').length,1)
 assert.equal(load(await read('/prayer.html'))('main a[href="/molitvy/"]').length,1)
 assert.match(await read('/prayer.html'),/Отправить в приход/)
 const noteRoute={kind:'health',place:'Тестовое место',term:'До начала службы',to:'parish@example.test',owner:'admin@example.test'}
 assert.equal((await post('notes/delivery',{...noteRoute,csrf:'no'})).status,403)
 assert.equal((await post('notes/delivery',noteRoute)).status,303)
 const note=(kind,text,requestId,consent=revision)=>fetch(base+'/notes',{method:'POST',headers:{origin:base,'Content-Type':'application/json'},body:JSON.stringify({kind,text,requestId,consent})})
 assert.equal((await note('health','Марии',undefined,'')).status,400)
 assert.equal((await note('health','Марии')).status,503)
 assert.match(await read('/prayer.html'),/print-prayer/)
 assert.equal((await post('notes/delivery',{...noteRoute,enabled:'yes'})).status,303)
 assert.equal((await note('health','Марии\n'.repeat(26))).status,400)
 const noteKey='00000000-0000-0000-0000-000000000001'
 for(let i=0;i<2;i++)assert.equal((await note('health','Марии',noteKey)).status,202)
 assert.equal(load(await read('/admin/notes'))('.note-item').length,1)
 const report={goal:'parish',date:'2026-12-29',raised:'150',spent:'10',needs:'Свет <script>'}
 assert.equal((await post('giving/report',report)).status,303)
 const help=load(await read('/help.html?goal=parish'))
 assert.equal(help('#giving-parish script').length,0)
 assert.match(help('#giving-parish').text(),/Собрано 150/)
 assert.doesNotMatch(help('#giving-build').text(),/Собрано 150/)
 assert.equal(help('#giving a[aria-current]').length,1)
 assert.equal((await post('giving/report',{...report,date:''})).status,400)
 assert.equal((await note('request','Сбой <script>')).status,202)
 const inbox=await read('/admin/notes')
 assert.match(inbox,/Принято почтовым сервером/)
 assert.match(inbox,/В очереди/)
 const pathW='/admin/notes',legacyW=pathW+'/worship'
 const pageW=load(inbox)
 assert.equal(pageW('main h1').text().trim(),'Записки и поминовения')
 assert.equal(pageW('#rail a[href="/admin/notes"][aria-current="page"]').length,1)
 assert.equal(pageW('a[href="/admin/notes/worship"]').length,0)
 const day=pageW('[name=day]').val(),noteId=pageW('#choose [name=id]').val()
 assert.equal(pageW('#choose [name=id]').length,1)
 assert.equal(pageW('#choose form[action="/admin/notes/worship"]').length,1)
 assert.equal(pageW('.note-item').length,2)
 assert.equal(pageW('#all-notes[open] .note-item summary').length,2)
 assert.match(pageW('.note-item[data-state=new] summary').text(),/О здравии.*Марии/s)
 assert.equal(pageW('.note-item[data-state=request] summary').text().includes('Сбой'),false)
 assert.equal(pageW('.note-item[data-state=request] form[action="/admin/notes/worship"]').length,0)
 const legacyPage=load(await read(legacyW+'?day='+day))
 assert.equal(legacyPage('#choose [name=id]').val(),noteId)
 assert.equal(legacyPage('.note-item').length,2)
 assert.equal((await call(pathW+'?day=2026-02-31')).status,400)
 assert.equal((await call(legacyW+'?from=2026-01-02&to=2026-01-01')).status,400)
 const filtered=load(await read(pathW+'?day='+day+'&from=2099-01-01'))
 assert.equal(filtered('#choose [name=id]').length,0)
 assert.equal(filtered('.note-item').length,2)
 assert.equal(load(await read('/admin/today?day='+day))('.print a[href="'+pathW+'?day='+day+'#choose"]').length,1)
 const assign={day,op:'assign',id:noteId,rite:'forty'}
 assert.equal((await post('notes/worship',{...assign,csrf:'wrong'})).status,403)
 const period='?day='+day+'&from='+day+'&to='+day
 const periodPage=load(await read(legacyW+period))
 for(const key of ['from','to'])assert.equal(periodPage('#choose input[name='+key+']').val(),day)
 assert.equal((await post('notes/worship',{...assign,from:'2099-01-01'})).status,400)
 assert.equal((await post('notes/worship',{...assign,from:day,to:'2026-02-31'})).status,400)
 const assigned=await post('notes/worship',{...assign,from:day,to:day})
 assert.equal(assigned.status,303)
 assert.equal(assigned.headers.get('location'),pathW+period+'#lists')
 const afterAssign=load(await read(pathW+period))
 for(const key of ['from','to'])assert.equal(afterAssign('.sheet input[name='+key+']').val(),day)
 assert.equal(afterAssign('#assigned a').first().attr('href'),period)
 const rowSelector='.note-item[data-rite=forty]'
 const pendingRow=afterAssign(rowSelector)
 assert.equal(pendingRow.attr('data-state'),'waiting')
 assert.match(pendingRow.find('summary').text(),/Сорокоуст.*Нет отметки.*Ожидает.*0 из 40.*осталось 40/s)
 assert.equal(pendingRow.find('[name=selected]').val(),noteId)
 assert.equal(pendingRow.find('[name=key]').val(),afterAssign('.sheet [name=key]').val())
 assert.equal((await post('notes/worship',assign)).status,400)
 const homeSheet=load(await read('/admin/today?day='+day))
 assert.equal(homeSheet('.stats b').first().text(),'1')
 assert.equal(homeSheet('.print a[href="'+pathW+'?day='+day+'#all-notes"]').length,1)
 assert.equal(homeSheet('.action').attr('href'),pathW+'?day='+day+'#lists')
 const sheet=load(await read(pathW+'?day='+day))
 assert.equal(sheet('.sheet .roll').text(),'Марии')
 assert.equal(sheet('.sheet').length,1)
 assert.equal(sheet('.sheet form[action="/admin/notes/worship"]').length,1)
 const done={day,op:'done',key:sheet('.sheet [name=key]').val()}
 const confirmed=await post('notes/worship',{...done,from:'2099-01-01'})
 assert.equal(confirmed.status,303)
 assert.equal(confirmed.headers.get('location'),pathW+'?day='+day+'&from=2099-01-01#lists')
 assert.equal((await post('notes/worship',done)).status,400)
 const markedRow=load(await read(pathW))(rowSelector)
 assert.match(markedRow.find('summary').text(),/Помянуто.*1 из 40.*осталось 39/s)
 assert.equal(markedRow.find('button[name=op]').attr('value'),'undo')
 assert.equal(markedRow.find('[name=returnTo]').val(),'register')
 assert.equal(markedRow.find('.nd-paper').text().includes('Нет отметки'),true)
 assert.match(await read(pathW),/Осталось 39/)
 assert.equal(load(await read('/admin/today?day='+day))('.print .action').length,0)
 assert.match(await read('/admin/notes'),/Поминовение подтверждено вручную/)
 assert.match(inbox,/Сбой &lt;script&gt;/)
 await post('forgot',{})
 const messages=fs.readFileSync(dir+'/outbox','utf8').trim().split('\n').map(l=>JSON.parse(l))
 assert.equal(messages[0].to,'parish@example.test')
 assert.match(messages[0].text,/О здравии\n\nМарии/)
 assert.equal(messages.at(-1).to,'admin@example.test')
 const code=messages.at(-1).text.split('#')[1],repeat=randomBytes(20).toString('hex')
 const reset={code,password:repeat,repeat}
 assert.equal((await post('reset',reset)).status,303)
 assert.equal((await call('/admin/notes')).status,303)
 assert.equal((await post('reset',reset)).status,400)
 assert.equal((await post('login',{password})).status,401)
 const login=await post('login',{password:repeat})
 assert.equal(login.status,303)
 cookie=login.headers.get('set-cookie').split(';')[0]
 csrf=load(await read('/admin/notes'))('[name=csrf]').val()
 for(const section of ['users','log','routes','contacts'])await read('/admin/'+section)
 const importPage=load(await read('/admin/articles'))
 const ids=importPage('[name=ids]').val()
 assert.equal(ids.split(',').length,12)
 assert.equal((await post('articles',{op:'import',ids})).status,303)
 assert.equal((await post('articles',{op:'import',ids})).status,400)
 assert.equal(load(await read('/admin/articles'))('.story').length,12)
 const ruleIds=importPage('[name=batch][value=rules]').parent().find('[name=ids]').val()
 assert.equal(ruleIds.split(',').length,4)
 const requestRules={op:'import',batch:'rules',ids:ruleIds}
 assert.equal((await post('articles',requestRules)).status,303)
 assert.equal((await post('articles',requestRules)).status,400)
 for(const id of ruleIds.split(',')){
  const page=load(await read('/admin/articles?id='+id))
  const links=page('#prayer-index a')
  assert.ok(links.length>=4)
  links.each((_,el)=>assert.equal(page(page(el).attr('href')).length,1))
  assert.equal(page('nav[aria-label="Другие главы молитвослова"] a').length,3)
  assert.equal(page('[value=publish],[value=submit],[value=schedule]').length,0)
  assert.equal((await post('articles',{id,op:'publish',rev:1})).status,400)
 }
 const short=load(await read('/admin/articles?id=rule-short'))
 assert.equal(short('[name=rightsNote],[name=responsible],[name=reviewDate]').length,3)
 const shortFields=Object.fromEntries(['title','body','answer','seo'].map(k=>[k,short('[name='+k+']').val()]))
 const rule=(op,rev,data={})=>post('articles',{id:'rule-short',op,rev,...data}).then(r=>r.status)
 assert.equal(await rule('save',1,{...shortFields,...testChecks()}),303)
 assert.equal(await rule('allow',2),400)
 assert.equal(load(await read('/admin/articles?id=rule-short'))('button[value=allow]').length,1)
 assert.equal(await rule('allow',2,{confirm:'yes',csrf:'wrong'}),403)
 assert.equal(await rule('allow',2,{confirm:'yes'}),303)
 assert.equal(load(await read('/admin/articles?id=rule-short'))('button[value=submit]').length,1)
 assert.equal(await rule('revoke',3,{confirm:'yes'}),303)
 assert.equal(await rule('submit',4),400)
 const fullIds=importPage('[name=batch][value=full]').parent().find('[name=ids]').val()
 assert.equal(fullIds.split(',').length,4)
 const fullRequest={op:'import',batch:'full',ids:fullIds}
 assert.equal((await post('articles',fullRequest)).status,303)
 assert.equal((await post('articles',fullRequest)).status,400)
 for(const id of fullIds.split(',')){
  const page=load(await read('/admin/articles?id='+id))
  const body=page('textarea[name=body]').val()
  assert.equal(page('textarea[name=body]').attr('maxlength'),'40000')
  assert.ok(page('#prayer-index a').length>=12)
  assert.ok(body.includes('́')&&body.endsWith('.html)'))
  assert.equal(page('[value=publish],[value=submit],[value=schedule]').length,0)
  assert.equal((await call('/molitvy/read/'+id+'/')).status,404)
  if(id==='full-communion'){
   assert.ok(body.length>30000)
   const save={id,op:'save',rev:1,body:body.replaceAll('\n','\r\n'),title:page('[name=title]').val(),answer:page('[name=answer]').val()}
   assert.equal((await post('articles',save)).status,303)
   const saved=load(await read('/admin/articles?id='+id))
   assert.equal(saved('textarea[name=body]').val(),body)
  }
 }
 const ownerCookie=cookie,ownerCsrf=csrf
 const email='observer@example.test',pw=randomBytes(18).toString('hex')
 assert.equal((await post('users',{email,password:pw,role:'staff',rights:'log'})).status,303)
 assert.equal((await post('routes',{note:email+', manager@example.test'})).status,303)
 assert.equal((await note('repose','Иоанна')).status,202)
 const letters=()=>fs.readFileSync(dir+'/outbox','utf8').trim().split('\n').map(l=>JSON.parse(l))
 const qAction=async(id,rev,op,fields={},expected=303)=>{
  const response=await post('questions/'+id,{rev,op,...fields})
  assert.equal(response.status,expected,op+' '+rev)
 }
 const publicCopy={category:'work',title:'Вопрос для сайта',answer:'Ответ <b>текст</b>'}
 assert.equal(load(priestInbox)('nav .q-count').text(),'1')
 await qAction(1,0,'draft',publicCopy,400)
 await qAction(1,0,'read',{csrf:'wrong'},403)
 await qAction(1,0,'read')
 assert.equal(load(await read('/admin/questions?unread=1'))('article').length,0)
 await qAction(1,1,'unread')
 await qAction(1,2,'work')
 await qAction(1,3,'reply',{body:'Сбой доставки'})
 const failedPage=await read('/admin/questions')
 assert.match(failedPage,/В работе/)
 assert.match(failedPage,/Сбой доставки/)
 await qAction(1,5,'reply',{body:'Личное письмо'})
 await qAction(1,5,'reply',{body:'Личное письмо'},409)
 assert.match(await read('/admin/questions'),/Отвечено/)
 assert.match(letters().find(m=>m.text==='Личное письмо').messageId,/^<kim[.].+@example[.]test>$/)
 assert.equal(letters().filter(m=>m.to==='asker@example.test'&&m.text==='Личное письмо').length,1)
 ask.set('q-visibility','public')
 ask.set('question','Исходный вопрос')
 assert.equal((await call('/api/questions',ask)).status,201)
 await qAction(2,0,'draft',{...publicCopy,answer:'asker@example.test'},400)
 await qAction(2,0,'draft',publicCopy)
 await qAction(2,1,'publish',{},400)
 await qAction(2,1,'submit')
 await qAction(2,2,'approve',{},400)
 await qAction(2,2,'revise')
 await qAction(2,3,'submit')
 await qAction(2,4,'approve',{checked:'yes'})
 await qAction(2,5,'draft',publicCopy)
 await qAction(2,6,'publish',{},400)
 await qAction(2,6,'submit')
 await qAction(2,7,'approve',{checked:'yes'})
 assert.doesNotMatch(await read('/questions.html'),/Вопрос для сайта/)
 const answerPath='/materials/?q=Вопрос'
 assert.doesNotMatch(await read(answerPath),/answer-2/)
 await qAction(2,8,'publish')
 for(const path of [answerPath,'/materials/topic/work/']){
  const catalog=await read(path)
  assert.match(catalog,/questions.html#answer-2/)
  assert.doesNotMatch(catalog,/asker@example.test|Исходный вопрос|Личное письмо/)
 }
 const faq=await read('/questions.html')
 assert.match(faq,/Вопрос для сайта/)
 assert.match(faq,/&lt;b&gt;текст/)
 assert.doesNotMatch(faq,/asker@example.test|Исходный вопрос|Личное письмо/)
 await qAction(2,9,'withdraw')
 assert.doesNotMatch(await read(answerPath),/answer-2/)
 assert.equal((await call('/materials/topic/work/')).status,404)
 assert.doesNotMatch(await read('/questions.html'),/Вопрос для сайта/)
 const alerts=letters().filter(m=>[email,'manager@example.test'].includes(m.to))
 assert.equal(alerts.length,2)
 assert.ok(alerts.every(m=>!m.text.includes('Иоанна')))
 const signin=await fetch(base+'/admin/login',{method:'POST',headers:{origin:base},body:new URLSearchParams({email,password:pw}),redirect:'manual'})
 const observer=signin.headers.get('set-cookie').split(';')[0]
 cookie=observer
 assert.equal((await call(desk)).status,403)
 const activity=await read('/admin/log')
 assert.match(activity,/Новая записка/)
 csrf=load(activity)('[name=csrf]').val()
 assert.equal((await call(settings)).status,404)
 await applyMail("smtp",config,403)
 await qAction(1,5,'reply',{body:'Тест'},403)
 for(const page of ['questions','bank','visibility','articles','notes','notes/worship','contacts','users','routes','backups','contacts.csv','image/aaa'])assert.ok([403,404].includes((await call('/admin/'+page)).status))
 assert.equal((await post('users',{email,role:'admin'})).status,403)
 for(const op of ['configure','recover','review'])assert.equal((await post('visibility/ai',{op})).status,403)
 assert.equal((await post('notes/worship',done)).status,403)
 cookie=ownerCookie;csrf=ownerCsrf
 const loginStaff=async()=>{
  const result=await fetch(base+'/admin/login',{method:'POST',headers:{origin:base},body:new URLSearchParams({email,password:pw}),redirect:'manual'})
  cookie=result.headers.get('set-cookie').split(';')[0]
  return result.headers.get('location')
 }
 // Reading parish notes grants neither preparation nor delivery settings.
 assert.equal((await post('users',{email,role:'staff',rights:'notes'})).status,303)
 assert.equal(await loginStaff(),pathW)
 const notesOnly=load(await read(pathW))
 csrf=notesOnly('[name=csrf]').val()
 assert.ok(notesOnly('.note-item').length)
 assert.equal(notesOnly('.note-item form[action="/admin/notes/worship"],.nd-filters,.nd-rite,.nd-paper,#assigned').length,0)
 assert.match(notesOnly('.note-item summary').text(),/Помянуто/)
 assert.equal(notesOnly('#choose,#lists,.sheet,form[action="/admin/notes/delivery"]').length,0)
 assert.equal((await call(legacyW)).status,403)
 assert.equal((await post('notes/worship',done)).status,403)
 assert.equal((await post('notes/delivery',noteRoute)).status,403)
 cookie=ownerCookie;csrf=ownerCsrf
 assert.equal((await post('users',{email,role:'staff',rights:'worship'})).status,303)
 assert.equal(await loginStaff(),'/admin/today')
 const preparer=load(await read(pathW+'?day='+day))
 assert.ok(preparer('.note-item').length)
 assert.equal(preparer('.sheet').length,1)
 assert.equal(preparer('form[action="/admin/notes/delivery"]').length,0)
 assert.equal((await call(legacyW)).status,200)
 cookie=ownerCookie;csrf=ownerCsrf
 const rights=new URLSearchParams({csrf,email,role:'staff'})
 for(const k of ['merch','editArticles','editEvents','fund','contacts','checkBank','users','visibility','importVisibility'])rights.append('rights',k)
 assert.equal((await call('/admin/users',rights)).status,303)
 cookie=observer
 assert.equal((await call('/admin/log')).status,303)
 assert.equal(await loginStaff(),'/admin/merch')
 const restricted=load(await read('/admin/today'))
 assert.equal(restricted('.mail,.print,.status,[href="/admin/mailbox"],[href^="/admin/notes"]').length,0)
 const page=await read('/admin/merch')
 csrf=load(page)('[name=csrf]').val()
 const staffReport=load(await read('/admin/visibility?ai=1'))
 assert.equal(staffReport('#ai').length,1)
 assert.equal(staffReport('.ai-options').length,0)
 for(const op of ['configure','recover'])assert.equal((await post('visibility/ai',{op,mode:'off',provider:'google'})).status,403)
 assert.equal(await rule('allow',4,{primary:'true',confirm:'yes'}),403)
 const draft={...testChecks(),id:'01',op:'save',rev:1,title:'Пробная редакция',answer:'О здравии',seo:'Проверенный ответ',author:'Редактор',body:'Текст <script>тест</script>'}
 assert.equal((await post('articles',draft)).status,303)
 assert.equal((await post('articles',draft)).status,400)
 const preview=await read('/admin/articles?id=01')
 assert.match(preview,/&lt;script&gt;/)
 const evidence=load(preview)('[data-source-review]')
 assert.ok(evidence.is('[open]'))
 assert.match(evidence.find('[role=alert]').text(),/отличается от сверенной/)
 assert.ok(evidence.find('a[rel~="noreferrer"][href^="https://"]').length)
 const original=load(await read('/admin/articles?id=01&version=1'))('[data-source-review]')
 assert.equal(original.length,1)
 assert.equal(original.find('[role=alert]').length,0)
 assert.equal((await post('articles',{id:'01',rev:2,op:'submit'})).status,303)
 assert.equal((await post('articles',{id:'01',rev:3,op:'approve'})).status,403)
 assert.equal((await post('articles',{id:'01',rev:3,op:'publish'})).status,403)
 assert.ok(!page.includes('?edit='))
 assert.equal((await call('/admin/merch?edit=new')).status,403)
 await read('/admin/events?edit=new')
 await read('/admin/contacts')
 assert.equal((await call('/admin/contacts.csv')).status,403)
 assert.equal((await call('/admin/users')).status,404)
 for(const s of ['merch','bank','contacts','build','users'])assert.equal((await post(s,{})).status,403)
 assert.equal((await post('build',{action:'fund',goal:200,raised:30})).status,303)
 cookie=ownerCookie;csrf=ownerCsrf
 const publicPages=new Map()
 for(const {href} of (await import('./navigation.mjs')).directory){
  const [path,id]=href.split('#')
  if(!publicPages.has(path))publicPages.set(path,load(await read(path)))
  const page=publicPages.get(path)
  if(id)assert.equal(page('#'+id).length,1,href)
  assert.equal(page('main').length,1,href)
 }
 const directoryPage=load(await read('/materials/'))
 assert.equal(directoryPage('.km-result').length,0)
 assert.equal(directoryPage('main a[href="/calendar.html#gospel"]').length,1)
 assert.equal(load(await read('/materials/?q=исповедь'))('main a[href="/questions.html"]').length,1)
 assert.equal((await call('/materials/unknown/')).status,404)
 assert.equal((await post('articles',{id:'01',rev:3,op:'publish'})).status,400)
 assert.equal((await post('articles',{id:'01',rev:3,op:'approve',reviewer:'Рецензент'})).status,303)
 assert.equal((await post('articles',{id:'01',rev:4,op:'publish'})).status,303)
 const prayerList=load(await read('/molitvy/'))
 assert.equal(prayerList('.pb-row').length,1)
 assert.equal(prayerList('.pb-row a').first().text(),draft.title)
 assert.equal((await call('/molitvy/read/rule-short/')).status,404)
 const prayerPage=load(await read('/molitvy/read/01/'))
 assert.equal(prayerPage('.pb-read h1').text(),draft.title)
 assert.equal(prayerPage('.pb-read article script').length,0)
 assert.ok(prayerPage('[data-mark]').length>0)
 const urlArticle='/molitvy/o-zdravii/'
 const published=await call(urlArticle)
 assert.equal(published.headers.get('x-robots-tag'),'noindex')
 const $article=load(await published.text())
 assert.equal($article('h1').text(),draft.title)
 assert.equal($article('link[rel=canonical]').attr('href'),base+urlArticle)
 const graph=JSON.parse($article('script[type="application/ld+json"]').text())['@graph']
 assert.deepEqual(graph.map(n=>n['@type']),['Organization','WebSite','BreadcrumbList','Article'])
 assert.equal(graph.at(-1).author.name,'Редактор')
 assert.equal($article('.km-text script').length,0)
 assert.equal($article('.km-next a').length,0)
 assert.equal((await call('/sitemap-articles.xml')).status,404)
 assert.equal(load(await read('/materials/?q=здоровье'))('.km-result').length,1)
 assert.equal(load(await read('/materials/?q=каждыйдень'))('.km-result').length,0)
 assert.equal(load(await read('/prayer.html?kind=repose'))('#prayer-kind option[selected]').val(),'repose')
 assert.equal(load(await read('/help.html?goal=build'))('#giving a[href^="mailto:"]').length,2)
 assert.equal((await post('articles',{...draft,rev:4,title:'Приватная версия'})).status,303)
 assert.equal(load(await read(urlArticle))('h1').text(),draft.title)
 assert.equal(load(await read('/molitvy/read/01/'))('.pb-read h1').text(),draft.title)
 const token=load(await read('/admin/articles?id=01'))('[name=token]').val()
 assert.equal((await post('articles',{id:'01',op:'withdraw',token})).status,303)
 assert.equal((await call(urlArticle)).status,404)
 assert.equal((await call('/molitvy/read/01/')).status,404)
 assert.equal(load(await read('/molitvy/'))('.pb-row').length,0)
 assert.equal((await post('users',{email,role:'admin'})).status,303)
 await loginStaff()
 await read('/admin/users')
 await read('/admin/contacts.csv')
 const extraAdmin=cookie
 assert.equal((await call('/admin/mail-test')).status,403)
 assert.equal((await post('mail-test',{action:'send',to:'second@example.test'})).status,403)
 cookie=ownerCookie
 await post('users',{email,action:'remove'})
 cookie=extraAdmin
 assert.equal((await call('/admin/contacts.csv')).status,403)
 cookie=observer
 assert.equal((await call('/admin/log')).status,303)
 cookie=ownerCookie
 assert.match(await read('/'),/Подписаться на новости/)
 const subscriber='reader@example.test'
 const sub=new URLSearchParams({email:subscriber,source:'merch'})
 await call('/subscribe',sub)
 assert.ok(!letters().some(m=>m.to===subscriber))
 const agreement=load(await read('/'))('form[action="/subscribe"] [name=consent]').val()
 assert.equal(agreement,revision)
 sub.set('consent',agreement)
 await call('/subscribe',sub)
 assert.ok(!letters().some(m=>m.to===subscriber))
 sub.set('adult','yes')
 sub.set('topic','news')
 sub.append('topic','family')
 for(const prior of ['yes','2025-01-01']){
  sub.set('consent',prior)
  assert.equal((await call('/subscribe',sub)).status,400)
  assert.ok(!letters().some(m=>m.to===subscriber))
 }
 sub.set('consent',agreement)
 await call('/subscribe',sub)
 assert.ok(!(await read('/admin/contacts.csv')).includes(subscriber))
 const confirm=new URL(letters().at(-1).text.split('\n').at(-1)).pathname
 await read(confirm)
 assert.ok(!(await read('/admin/contacts.csv')).includes(subscriber))
 await call(confirm,new URLSearchParams())
 const csv=await read('/admin/contacts.csv')
 assert.ok(csv.includes(subscriber))
 assert.ok((await read('/admin/contacts')).includes(subscriber))
 await call(csv.match(/\/unsubscribe\/[a-f0-9]+/)[0],new URLSearchParams())
 assert.ok(!(await read('/admin/contacts.csv')).includes(subscriber))
 await call('/subscribe/manage',new URLSearchParams({email:subscriber}))
 assert.match(letters().at(-1).text,/Семейные выпуски/)
 assert.doesNotMatch(letters().at(-1).text,/Новости прихода/)
 const familyCSV='/admin/contacts.csv?topic=family'
 assert.match(await read(familyCSV),/reader@example.test/)
 const issue=(action,fields={})=>post('contacts/issue',{action,...fields})
 const newsDraft={topic:'family',subject:'Пробный выпуск',body:'Только для проверки'}
 const nonce=async()=>load(await read('/admin/contacts'))('input[name=nonce]').val()
 assert.equal((await issue('preview',newsDraft)).status,303)
 const send={nonce:await nonce(),confirm:'yes'}
 assert.equal((await issue('send',{...send,confirm:''})).status,403)
 assert.equal((await issue('send',send)).status,303)
 assert.equal((await issue('send',send)).status,403)
 assert.equal(letters().filter(m=>m.to===subscriber&&m.text.includes(newsDraft.body)).length,1)
 await issue('preview',newsDraft)
 assert.equal((await issue('send',{confirm:'yes',nonce:await nonce()})).status,403)
 const opener='opening@example.test'
 const notify=new URLSearchParams({email:opener,source:'index',adult:'yes',topic:'opening',consent:revision})
 await call('/subscribe',notify)
 const link=new URL(letters().at(-1).text.split('\n').at(-1)).pathname
 assert.match(await read(link),/Одно письмо/)
 await call(link,new URLSearchParams())
 assert.ok(!(await read('/admin/contacts.csv')).includes(opener))
 assert.equal((await call('/admin/contacts.csv?topic=opening')).status,400)
 await issue('preview',{...newsDraft,topic:'opening'})
 const openFields={nonce:await nonce(),confirm:'yes'}
 assert.equal((await issue('send',openFields)).status,403)
 assert.equal((await issue('send',{...openFields,room:'yes'})).status,303)
 assert.ok(!(await read('/admin/contacts')).includes(opener))
 assert.equal(letters().filter(m=>m.to===opener&&m.text.includes(newsDraft.body)).length,1)
 await issue('preview',{...newsDraft,body:'Другой выпуск'})
 const pendingNonce=await nonce()
 await call((await read(familyCSV)).match(/\/unsubscribe\/[a-f0-9]+/)[0],new URLSearchParams())
 await issue('send',{nonce:pendingNonce,confirm:'yes'})
 assert.ok(!letters().some(m=>m.text.includes('Другой выпуск')))
 const probePath='/admin/mail-test'
 const probeAction=(action,fields={})=>post('mail-test',{action,...fields})
 const destination='second@example.test'
 assert.equal((await probeAction('send',{to:destination})).status,400)
 await applyMail('imap',{...incomingConfig,version:'2',action:'apply'})
 const countBefore=letters().length
 assert.equal((await probeAction('send',{to:destination,csrf:'no'})).status,403)
 await probeAction('send',{to:'site@example.test'})
 await probeAction('send',{to:'a@example.test,b@example.test'})
 assert.equal(letters().length,countBefore)
 assert.equal((await probeAction('send',{to:destination})).status,303)
 const testMessage=letters().at(-1)
 assert.equal(testMessage.to,destination)
 assert.match(testMessage.messageId,/^<kim-test\./)
 assert.match(await read(probePath),/data-state="waiting"/)
 await probeAction('send',{to:destination})
 assert.equal(letters().length,countBefore+1)
 await probeAction('check')
 assert.match(await read(probePath),/data-state="waiting"/)
 const started=load(await read(probePath))('[name=started]').val()
 await probeAction('cancel',{started})
 assert.match(await read(probePath),/data-state="idle"/)
 await probeAction('send',{to:destination})
 assert.equal(letters().length,countBefore+1)
 await post('exit',{})
 assert.equal((await call('/admin/bank')).status,303)
})

import {DatabaseSync} from 'node:sqlite'
import {initWorship,worship,expireNotes} from './worship.mjs'
test('Сорокоуст — 40 разных литургий, повторная печать, отмена и хранение',t=>{
 const db=new DatabaseSync(':memory:')
 t.after(()=>db.close())
 db.exec("CREATE TABLE notes(id TEXT PRIMARY KEY, created INTEGER, state TEXT); INSERT INTO notes VALUES('a',0,'sent'),('b',0,'sent'),('c',0,'sent')")
 initWorship(db)
 const mail={inbox:()=>db.prepare('SELECT * FROM notes').all().map(n=>({...n,body:'Тест',kind:n.id==='c'?'repose':'health'}))}
 const s=worship(db,mail,assert.ok)
 const day=i=>new Date(Date.UTC(2020,0,i*3+1)).toISOString().slice(0,10)
 const assign=(rite,id)=>s.change({op:'assign',day:day(1),rite,id})
 assert.throws(()=>assign('prayer','c'))
 assign('forty',['a','b'])
 assign('memorial','c')
 assert.equal(s.view(day(0)).groups.length,0)
 const group=i=>s.view(day(i)).groups[0]
 const run=(i,op)=>s.change({op,day:day(i),key:group(i).key})
 assert.equal(group(1).names.length,2)
 assert.equal(s.view(day(1)).groups.length,2)
 run(1,'print');run(1,'print')
 assert.equal(group(1).items[0].total,0)
 run(1,'unprint')
 assert.equal(group(1).printed,false)
 assert.throws(()=>s.change({day:'2099-01-01',op:'done',key:s.view('2099-01-01').groups[0].key}))
 for(let i=1;i<=40;i++){
  assert.equal(group(i).items[0].total,i-1)
  run(i,'done')
  assert.throws(()=>run(i,'done'))
  expireNotes(db)
 }
 assert.equal(group(41),undefined)
 run(40,'undo')
 assert.equal(group(41).items[0].total,39)
 run(41,'done')
 expireNotes(db,Date.now()+31*86400000)
 assert.equal(db.prepare('SELECT count(*) n FROM readings').get().n,0)
 assert.deepEqual(mail.inbox().map(n=>n.id),['c'])
})

test('Часть списка, тёзки, устаревшая вкладка и отмена по одной записке',t=>{
 const db=new DatabaseSync(':memory:')
 t.after(()=>db.close())
 db.exec("CREATE TABLE notes(id TEXT PRIMARY KEY); INSERT INTO notes VALUES('a'),('b'),('c')")
 initWorship(db)
 const mail={inbox:()=>['a','b','c'].map(id=>({id,created:0,body:'Тест',kind:'health'}))}
 const s=worship(db,mail,assert.ok),day='2025-01-01'
 s.change({op:'assign',day,rite:'forty',id:['a','b','c']})
 const group=done=>s.view(day).groups.find(g=>g.done===done)
 s.change({op:'print',day,key:group(false).key})
 const partial={day,key:group(false).key,scope:'selected',op:'done'}
 assert.throws(()=>s.change(partial))
 assert.throws(()=>s.change({...partial,selected:['a','other']}))
 s.change({...partial,selected:['a','b']})
 assert.throws(()=>s.change({...partial,selected:'c'}))
 assert.deepEqual(group(false).items.map(x=>x.id),['c'])
 s.change({...partial,op:'undo',key:group(true).key,selected:'b'})
 assert.equal(group(false).printed,true)
 assert.deepEqual(group(false).items.map(x=>x.id),['b','c'])
 assert.deepEqual(group(true).items.map(x=>x.id),['a'])
 assert.deepEqual(s.view('2025-01-02').assigned.map(x=>x.total),[1,0,0])
})

import {articles} from './articles.mjs'
import {prayerRows} from './prayerbook.mjs'
function testChecks(){
 return {author:'Автор',sourceNote:'Тестовое издание',verified:'yes',rightsNote:'Тестовое разрешение',rightsOK:'yes',linksOK:'yes',responsible:'Редактор',reviewDate:step(moscow(),28)}
}
test('Редакция — замечания, согласование, поиск и восстановление без переноса согласования',t=>{
 const db=new DatabaseSync(':memory:')
 t.after(()=>db.close())
 const store=articles(db,assert.ok)
 const send=(op,rev,data={})=>store.change({id:'03',op,rev:String(rev),...data},'Тест',()=>true)
 send('import',0,{ids:store.view({}).missing.filter(x=>Number(x.id)<=12).map(x=>x.id).join(',')})
 send('save',1,{...testChecks(),title:'Ребёнок',seo:'Ребёнок',answer:'Ответ',body:'Текст'})
 assert.equal(store.view({q:'ребенок'}).rows.some(x=>x.id==='03'),true)
 send('submit',2)
 assert.throws(()=>send('return',3))
 send('return',3,{comment:'Проверить источник'})
 send('submit',4)
 send('approve',5,{reviewer:'Проверяющий'})
 assert.equal(store.view({id:'03'}).current.stage,'approved')
 send('restore',6,{version:'1'})
 const saved=store.view({id:'03',version:'6'})
 assert.equal(saved.current.stage,'draft')
 assert.equal(saved.shown.stage,'approved')
 assert.equal(saved.current.doc.title,'Молитва родителей о детях')
 assert.equal(saved.versions.length,7)
})

import {releases} from './releases.mjs'
test('Выпуск по Москве, отмена, сохранение проверенного снимка и снятие',t=>{
 const db=new DatabaseSync(':memory:')
 t.after(()=>db.close())
 const store=articles(db,assert.ok),rel=releases(db,assert.ok)
 const send=(op,rev,data={})=>store.change({id:'01',op,rev:String(rev),...data},'Редактор',()=>true)
 send('import',0,{ids:store.view({}).missing.filter(x=>Number(x.id)<=12).map(x=>x.id).join(',')})
 const fields={...testChecks(),reviewDate:'2099-12-30',title:'Публикация',seo:'Поиск',answer:'Ответ',body:'Текст'}
 send('save',1,fields);send('submit',2);send('approve',3,{reviewer:'Проверяющий'})
 const now=Date.parse('2026-12-28T15:00:00Z')
 const job={id:'01',op:'schedule',when:'2026-12-28T19:00',rev:'4'}
 assert.throws(()=>rel.update({...job,when:'2026-12-28T17:59'},'Тест',now))
 rel.update(job,'Тест',now)
 const token=rel.status('01',now).scheduled.token
 rel.update({id:'01',op:'cancel',token},'Тест',now)
 assert.equal(rel.live(now+3600000).length,0)
 rel.update(job,'Тест',now)
 send('save',4,{...fields,title:'Новая редакция'})
 assert.equal(rel.live(now+3599999).length,0)
 assert.equal(rel.live(now+3600000)[0].title,fields.title)
 assert.throws(()=>rel.update({id:'01',op:'withdraw',token},'Тест',now+3600000))
})

import express from 'express'
import {portal,search} from './portal.mjs'
test('Карта открытых адресов, поиск без аналитики и ссылки на блоки',async t=>{
 const app=express(),origin='https://parish.example.test'
 const rows=['prayer.html','prayer.html','/treby/'].map((path,i)=>({
  id:String(i+5).padStart(2,'0'),path,title:'Тема '+i,seo:'Заголовок '+i,body:'Об упокоении',answer:'Ответ',author:'Автор',reviewer:'Подпись',checked:1,due:2
 }))
 portal({app,origin,indexable:true,editorial:{live:()=>rows,render:x=>x},
  pageHTML:(_,privateView)=>'<html><head><title>Страница</title>'+(privateView?'':'<script src="/metrics.js"></script>')+'</head><body><main></main></body></html>'})
 const server=app.listen(0,'127.0.0.1')
 await once(server,'listening')
 t.after(()=>server.close())
 const read=path=>fetch('http://127.0.0.1:'+server.address().port+path)
 const xml=load(await (await read('/sitemap-articles.xml')).text(),{xml:true})
 assert.deepEqual(xml('loc').map((i,n)=>xml(n).text()).get(),['/treby/'].map(path=>origin+path))
 const result=await read('/materials/?q=упокой')
 assert.equal(result.headers.get('x-robots-tag'),'noindex')
 assert.equal(result.headers.get('referrer-policy'),'no-referrer')
 const $=load(await result.text())
 assert.equal($('script[src="/metrics.js"]').length,0)
 assert.equal($('.km-result').length,3)
 assert.equal($('.km-result').first().attr('href'),'/prayer.html#material-05')
 assert.equal((await read('/treby/')).headers.get('x-robots-tag'),null)
})

import {readings,moscow,step,supply,renderDay} from './readings.mjs'
test('Календарь • московская полночь, запас, 148 чтений без пропусков и приватность бесед',()=>{
 const before=new Date('2026-12-31T20:59:59Z'),after=new Date('2026-12-31T21:00:00Z')
 assert.equal(moscow(before),'2026-12-31')
 assert.equal(moscow(after),'2027-01-01')
 assert.equal(step('2028-02-28',1),'2028-02-29')
 assert.equal(supply([],'2026-12-28').days,148)
 assert.equal(supply([],'2027-05-19').days,6)
 assert.equal(supply([{id:'day-2027-01-22'}],'2027-01-21').notes,0)
 const source=fs.readFileSync('../docs/calendar.html','utf8')
 const day=(date,live=[])=>load(renderDay(source,date,{live:()=>live,render:x=>x},'https://example.test',after))
 for(let i=0;i<148;i++){
  const date=step('2026-12-28',i),r=readings.get(date),$=day(date)
  assert.equal($('#gospel').length,1)
  assert.equal($('#gospel time').attr('datetime'),date)
  assert.ok($('#gospel').text().includes(r.ref))
  assert.ok(!$.html().includes(r.note||"NO_DRAFT_TEXT"))
  assert.equal($('#gospel a').first().attr('href'),r.bible)
  assert.ok($('.kc-services').text().includes('не объявили'))
 }
 assert.equal(day('2027-02-29')('#gospel time').attr('datetime'),'2027-01-01')
 assert.equal(day('2027-05-25')('.rg-label').length,0)
 const live=[{id:'day-2027-01-07',body:'Проверенный текст',reviewer:'Рецензент',author:'Автор'}]
 assert.match(day('2027-01-07',live)('.rg-note').text(),/Проверенный текст/)
 assert.equal(day('2027-01-08',live)('.rg-note').length,0)
 assert.equal(readings.get('2027-01-19').ref,'Мф.3:13-17')
})
test('Независимый импорт второй партии и 30 бесед',t=>{
 const db=new DatabaseSync(':memory:')
 t.after(()=>db.close())
 const store=articles(db,assert.ok)
 for(const [batch,n] of [['second',12],['third',26],['days',30]]){
  const v=store.view({})
  const ids=v.missing.filter(a=>v.batch(a.id)===batch).map(a=>a.id)
  assert.equal(ids.length,n)
  const request={op:'import',batch,ids:ids.join(',')}
  store.change(request,'Тест',()=>true)
  assert.throws(()=>store.change(request,'Тест',()=>true))
 }
 assert.equal(store.view({}).count,68)
 assert.equal(store.view({id:'22'}).doc.ws,'68')
 assert.equal(store.live().length,0)
})

import {visibility} from './visibility.mjs'
import {EventEmitter} from 'node:events'
import {audioLibrary,manifest} from './narration.mjs'
import {topicsFor,publicPath} from './topics.mjs'
test('Поиск и ИИ — раздельные источники, повторы, пустые периоды, защита личных данных',t=>{
 const db=new DatabaseSync(':memory:')
 t.after(()=>db.close())
 const stats=visibility(db,assert.ok)
 const day=moscow(),raw=day+';Яндекс;/;100;5\n'+day+';ChatGPT;/;8;2'
 assert.equal(stats.view().summary[0].current,null)
 for(const bad of [raw+'\n'+raw,day+';Google;/;1;2',day+';Google;/prayer.html?name=X;3;2',day+';Google;/admin/notes;1;1'])assert.throws(()=>stats.parse(bad))
 stats.apply(stats.parse(raw));stats.apply(stats.parse(raw))
 const res=Object.assign(new EventEmitter(),{statusCode:200,getHeader:()=> 'text/html'})
 for(const dnt of ['1','0'])stats.record({method:'GET',path:'/',headers:{referer:'https://chatgpt.com/private?q=text',dnt}},res)
 res.emit('finish')
 const report=stats.view()
 assert.deepEqual(report.summary.map(x=>x.current),[{n:100,k:5},{n:8,k:2},{n:1,k:0}])
 assert.ok(!JSON.stringify(report).includes('private'))
 assert.ok(report.summary.every(x=>x.before===null))
})
test('Озвучка привязана к тексту и доступна только в открытой версии',t=>{
 const dir=fs.mkdtempSync(tmpdir()+'/km-audio-')
 t.after(()=>fs.rmSync(dir,{recursive:true,force:true}))
 const a={id:'50',body:'> Господи, помоги.',title:'Проба'}
 const [track]=manifest([a])
 for(const opening of ['Святые Кирилл и Мефодий','Святые равноапостольные Кирилл и Мефодий']){
  const phrase=opening+', помолитесь обо мне Господу.'
  const parts=manifest([{id:'11',body:'> '+phrase}])
  assert.deepEqual(parts.map(p=>p.text),[phrase])
 }
 const library=audioLibrary(dir,()=>[])
 fs.writeFileSync(dir+'/'+track.name,'fixture')
 assert.match(library.player(a),/preload="none"/)
 assert.equal(library.player({...a,body:'Обновление'}),'')
 assert.equal(library.serve({params:{name:track.name}},{sendStatus:n=>n}),404)
})
test('50 тем имеют подборки, уникальные ссылки и данные редакционного плана',t=>{
 const db=new DatabaseSync(':memory:')
 t.after(()=>db.close())
 const plan=articles(db,assert.ok).view({}).missing.filter(a=>Number(a.id)<=50||a.id.startsWith("day-"))
 const pages=plan.filter(x=>!x.id.startsWith('day-'))
 assert.equal(pages.length,50)
 assert.ok(pages.every(a=>topicsFor(a.id).length>0))
 assert.equal(new Set(pages.map(publicPath)).size,50)
 assert.equal(manifest(plan).length,52)
 assert.equal(pages.filter(a=>+a.id>=25)[0].id,'50')
 assert.equal(readings.size,148)
 assert.equal(readings.get('2027-03-15').commentary,null)
})

test('IMAP · две темы одного автора, повтор, смена UIDVALIDITY, защита личных ответов',async t=>{
 const {DatabaseSync}=await import('node:sqlite')
 const {questionMail}=await import('./question-mail.mjs')
 const db=new DatabaseSync(':memory:')
 t.after(()=>db.close())
 db.exec('CREATE TABLE questions(id INTEGER PRIMARY KEY,payload TEXT)')
 const save=q=>db.prepare('INSERT OR REPLACE INTO questions VALUES(?,?)').run(q.id,JSON.stringify(q))
 const unpack=row=>JSON.parse(row.payload)
 const read=id=>unpack(db.prepare('SELECT * FROM questions WHERE id=?').get(id))
 const transaction=fn=>{
  db.exec('BEGIN')
  try{fn();db.exec('COMMIT')}catch(e){db.exec('ROLLBACK');throw e}
 }
 let validity=1,offline=false
 const messages=[]
 const clientFactory=opts=>({
  on(){},close(){},async connect(){assert.equal(opts.secure,true);if(offline)throw Error()},
  async mailboxOpen(folder,options){
   assert.equal(folder,'INBOX')
   assert.equal(options.readOnly,true)
   return {exists:messages.length,uidNext:messages.length+1,uidValidity:validity}
  },
  async search(){return messages.map((_,i)=>i+1)},
  async fetchOne(uid,query,options){
   assert.equal(options.uid,true)
   const source=messages[Number(uid)-1]
   if(query.headers)return {size:source.length,headers:source.subarray(0,source.indexOf('\r\n\r\n')+4)}
   return {source,internalDate:new Date()}
  }
 })
 const env={SMTP_FROM:'site@example.test',IMAP_HOST:'example.test',IMAP_USER:'site',IMAP_PASS:'mock'}
 const received=[]
 const connect=()=>questionMail({db,env,unpack,save,transaction,clientFactory,onIncoming:(id,turn)=>received.push([id,turn])})
 const service=connect()
 const recipient='visitor@example.test'
 function sent(id){
  const entry={state:'sent',time:Date.now(),body:'Ответ'}
  return service.prepare({id,email:recipient,replies:[entry],seen:1,status:'Отвечено'},entry).messageId
 }
 const a=sent(1),b=sent(2)
 assert.notEqual(a,b)
 function incoming(parent,id,from=recipient,extra='',body='Спасибо',type='text/plain'){
  messages.push(Buffer.from(['From: '+from,'Message-ID: <'+id+'@example.test>',
   'In-Reply-To: '+parent,extra+'Content-Type: '+type+'; charset=utf-8','Content-Transfer-Encoding: base64',
   '',Buffer.from(body).toString('base64')].join('\r\n')))
 }
 incoming(b,'ok')
 incoming(a,'forged','other@example.test')
 incoming(a,'auto',recipient,'Auto-Submitted: auto-replied\r\n')
 incoming(a,'ambiguous',recipient,'References: '+b+'\r\n')
 incoming('<missing@example.test>','missing')
 incoming(b,'ok')
 incoming('<ok@example.test>','next',recipient,'','<p>Второе письмо</p>','text/html')
 offline=true
 await service.poll()
 assert.match(service.status.state,/Ошибка/)
 offline=false
 await service.poll()
 assert.equal(service.status.state,'Почта проверена')
 assert.equal(read(1).replies.length,1)
 const q=read(2)
 assert.equal(q.replies.length,3)
 assert.equal(q.replies[1].body,'Спасибо')
 assert.equal(q.replies[2].body,'Второе письмо')
 assert.equal(q.seen,0)
 assert.equal(q.status,'В работе')
 validity++
 await connect().poll()
 assert.equal(read(2).replies.length,3)
 assert.deepEqual(received,[[2,2],[2,3]])
 const next={time:Date.now(),body:'Ещё ответ',state:'sending'}
 q.replies.push(next)
 assert.equal(service.prepare(q,next).inReplyTo,'<next@example.test>')
 incoming(a,'after',recipient,'References: '+a+'\r\n')
 await service.poll()
 assert.equal(read(1).replies.length,2)
})

test('Проверка почты · только ответ с нужного адреса на текущее письмо',async()=>{
 const {matchesReply}=await import('./mail-test.mjs')
 const p={id:'<kim-test.123@example.test>',to:'second@example.test'}
 const match=(thread,extra='',from=p.to)=>matchesReply(Buffer.from('From: '+from+'\r\n'+thread+'\r\n'+extra+'\r\n'),p)
 const direct='In-Reply-To: '+p.id
 assert.ok(await match(direct))
 assert.ok(await match('References: <previous@example.test> '+p.id))
 assert.ok(!await match('In-Reply-To: <kim-test.other@example.test>'))
 assert.ok(!await match(direct,'','third@example.test'))
 assert.ok(!await match(direct,'Auto-Submitted: auto-replied\r\n'))
 assert.ok(!await match(direct,'List-ID: mailing-list\r\n'))
 assert.ok(!await match('Subject: Re: '+p.id))
})

test('Уведомления и ответ из личного диалога MAX с подтверждением',async t=>{
 const dir=fs.mkdtempSync(tmpdir()+'/priest-'),password=randomBytes(20).toString('hex')
 const base='http://127.0.0.1:32179',origin='https://parish.example.test'
 const child=spawn(process.execPath,['--import','./mock-mail.mjs','--import','./mock-max.mjs','server.mjs'],{env:{...process.env,
 KIM_FORMS_REVISION:revision,SMTP_HOST:'localhost',SMTP_USER:'test',SMTP_PASS:'test',SMTP_FROM:'site@example.test',PORT:'32179',KIM_ORIGIN:origin,
 KIM_DATA:dir,KIM_PASSWORD:password,KIM_KEY:randomBytes(32).toString('hex')},stdio:['ignore','pipe','inherit']})
 t.after(async()=>{if(child.kill())await once(child,'exit');fs.rmSync(dir,{recursive:true,force:true})})
 await Promise.race([once(child.stdout,'data'),once(child,'exit').then(()=>{throw Error('startup')})])
 let cookie='',csrf=''
 const call=(path,data)=>fetch(base+path,{method:data?'POST':'GET',headers:{origin,cookie},redirect:'manual',body:data?new URLSearchParams({csrf,...data}):undefined})
 const login=await call('/admin/login',{password})
 cookie=login.headers.get('set-cookie').split(';')[0]
 const routes=async()=>load(await (await call('/admin/routes')).text())
 csrf=(await routes())('[name=csrf]').val()
 const manage=(op,fields={})=>call('/admin/priest-alerts',{op,...fields})
 assert.equal((await manage('connect',{csrf:'bad'})).status,403)
 assert.equal((await manage('connect',{token:'mock-token-never-used'})).status,303)
 const lines=file=>fs.existsSync(dir+'/'+file)?fs.readFileSync(dir+'/'+file,'utf8').trim().split('\n').map(l=>JSON.parse(l)):[]
 const bot=()=>lines('bot'),letters=()=>lines('outbox')
 const secret=bot().find(m=>m.path==='/subscriptions').body.secret
 assert.equal((await manage('pair',{email:'Администратор',question:'on',letter:'on'})).status,303)
 const command=(await routes())('[role=status]').text().match(/\/link [a-f0-9]+/)[0]
 const hook=(mid,text,ref='',uid=55,type='dialog',key=secret)=>fetch(base+'/api/max/priest',{method:'POST',
  headers:{'Content-Type':'application/json','X-Max-Bot-Api-Secret':key},body:JSON.stringify({update_type:'message_created',
   message:{sender:{user_id:uid},recipient:{chat_type:type},body:{mid,text},link:ref?{type:'reply',message:{mid:ref}}:undefined}})})
 const until=async fn=>{for(let i=0;i<100;i++){if(fn())return;await new Promise(r=>setTimeout(r,20))}assert.fail('Нет ожидаемого события')}
 assert.equal((await hook('no',command,'',55,'dialog','bad')).status,403)
 await hook('pair',command)
 await until(()=>bot().at(-1).body.text?.includes('подключены'))
 const recipient='priest@example.test'
 assert.equal((await call('/admin/routes',{question:recipient,letter:'other@example.test'})).status,303)
 const ask=async question=>call('/api/questions',{consent:revision,topic:'Пост',email:'visitor@example.test',question,'q-visibility':'private'})
 assert.equal((await ask('Личный текст'+'я'.repeat(3600)+' Конец вопроса')).status,201)
 await until(()=>letters().length===1&&bot().at(-1).body.text?.includes('№1'))
 const notice=bot().at(-1)
 const deep=await fetch(base+'/admin/questions?open=1',{redirect:'manual'})
 assert.equal(deep.headers.get('location'),'/admin/login?question=1')
 assert.equal(load(await (await fetch(base+'/admin/login?question=1')).text())('[name=question]').val(),'1')
 assert.equal(letters()[0].to,recipient)
 assert.ok(letters()[0].text.includes('/admin/questions?open=1'))
 assert.doesNotMatch(letters()[0].text+notice.body.text,/visitor|Личный текст/)
 await hook('wrong','Ответ',notice.mid,56)
 await hook('group','Ответ',notice.mid,55,'chat')
 assert.equal(bot().at(-1).mid,notice.mid)
 const button=item=>item.body.attachments[0].payload.buttons[0][0]
 assert.deepEqual(button(notice),{type:'message',text:'Читать №1'})
 await hook('read-group',button(notice).text,'',55,'chat')
 await hook('read-wrong',button(notice).text,'',56)
 assert.equal(bot().at(-1).mid,notice.mid)
 await hook('menu-group','Меню','',55,'chat')
 await hook('menu-other','Меню','',56)
 assert.equal(bot().at(-1).mid,notice.mid)
 let seq=0
 const tap=async text=>{
  const last=bot().at(-1).mid
  await hook('tap'+(++seq),text)
  await until(()=>bot().at(-1).mid!==last)
  return bot().at(-1)
 }
 const labels=m=>m.body.attachments[0].payload.buttons.flat().map(b=>b.text)
 assert.equal(button(await tap('/menu')).text,'Новые · 1')
 const list=await tap('Новые · 1')
 assert.doesNotMatch(list.body.text,/visitor|Личный текст/)
 assert.match((await tap(button(list).text)).body.text,/История №1/)
 assert.ok(labels(await tap('Меню')).includes('Ждут ответа · 1'))
 const delay=await tap('Отложить №1.0')
 assert.match((await tap(button(delay).text)).body.text,/Напомню/)
 assert.ok(labels(await tap('Меню')).includes('Напоминания · 1'))
 await tap('В архив №1.0')
 assert.ok(labels(await tap('Меню')).includes('Архив · 1'))
 await tap('Вернуть №1.0')
 await tap('Завтра в 10:00 №1.0')
 await hook('read-first',button(notice).text)
 await until(()=>bot().at(-1).body.text.includes('Личный текст'))
 const first=bot().at(-1)
 assert.equal(first.body.notify,false)
 assert.ok(first.body.text.length<=4000)
 assert.doesNotMatch(first.body.text,/visitor@example/)
 assert.match(first.body.text,/Вопрос №1 · Пост/)
 await hook('read-second',button(first).text)
 await until(()=>bot().at(-1).body.text.includes('Конец вопроса'))
 const second=bot().at(-1)
 assert.equal(second.body.notify,false)
 await hook('reply','Личный ответ',second.mid)
 const confirm=()=>bot().at(-1).body.text?.match(/Отправить [a-f0-9]{12}/)?.[0]
 await until(confirm)
 const pin=confirm()
 assert.equal(button(bot().at(-1)).text,pin)
 assert.equal(letters().length,1)
 await hook('confirm',pin)
 await until(()=>bot().at(-1).body.text?.includes('принял ответ'))
 await hook('confirm',pin)
 await hook('again',pin)
 await until(()=>bot().at(-1).body.text?.includes('Подтверждение недействительно'))
 assert.equal(letters().length,2)
 const afterAnswer=labels(await tap('Меню'))
 assert.ok(afterAnswer.includes('Отвеченные · 1')&&afterAnswer.includes('Напоминания · 0'))
 await tap('В архив №1.0')
 await hook('stale','Второй ответ',notice.mid)
 await until(confirm)
 await hook('stale-confirm',confirm())
 await until(()=>bot().at(-1).body.text?.includes('изменилась'))
 assert.equal(letters().length,2)
 assert.equal(letters()[1].to,'visitor@example.test')
 assert.equal(letters()[1].text,'Личный ответ')
 const page=await (await call('/admin/questions?open=1')).text()
 assert.match(page,/Администратор · MAX/)
 assert.match(page,/Отвечено/)
 assert.doesNotMatch(await (await call('/questions.html')).text(),/Личный ответ/)
 const replyHeaders=['From: visitor@example.test','Message-ID: <another@example.test>',
  'In-Reply-To: '+letters()[1].messageId,'Content-Type: text/plain; charset=utf-8','','Личное уточнение']
 fs.writeFileSync(dir+'/incoming',replyHeaders.join('\r\n'))
 const incoming={action:'apply',host:'imap.example.test',user:'site',port:'993',folder:'INBOX',pass:'mock',version:0}
 assert.equal((await call('/admin/mailbox/imap',incoming)).status,303)
 await until(()=>letters().length===3&&bot().at(-1).body.text?.includes('Новое письмо'))
 assert.equal(letters()[2].to,'other@example.test')
 const followUp=bot().at(-1)
 assert.doesNotMatch(letters()[2].text+followUp.body.text,/visitor|Личное уточнение/)
 assert.ok(labels(await tap('Меню')).includes('Ждут ответа · 1'))
 assert.match((await tap('В архив №1.0')).body.text,/изменился/)
 await hook('read-email',button(followUp).text)
 await until(()=>bot().at(-1).body.text.includes('Личное уточнение'))
 assert.doesNotMatch(bot().at(-1).body.text,/visitor@example/)
 const historyButton=notice.body.attachments[0].payload.buttons[1][0].text
 assert.equal(historyButton,'История №1')
 const beforeHistory=bot().length
 await hook('unauthorized-history',historyButton,'',56)
 await hook('group-history',historyButton,'',55,'chat')
 assert.equal(bot().length,beforeHistory)
 await hook('other-question','История №999')
 await until(()=>bot().at(-1).body.text.includes('История недоступна'))
 await hook('history',historyButton)
 await until(()=>bot().at(-1).body.text.startsWith('История №1 ·'))
 const latest=bot().at(-1)
 assert.equal(latest.body.notify,false)
 assert.match(latest.body.text,/2 из 2.*МСК/)
 assert.match(latest.body.text,/Конец вопроса[\s\S]*Священник[\s\S]*Личный ответ[\s\S]*Прихожанин[\s\S]*Личное уточнение/)
 assert.doesNotMatch(latest.body.text,/visitor@example|Администратор/)
 assert.ok(latest.body.text.length<=4000)
 await hook('earlier',button(latest).text)
 await until(()=>bot().at(-1).body.text.includes('1 из 2'))
 const earlier=bot().at(-1)
 assert.match(earlier.body.text,/Личный текст/)
 assert.ok(earlier.body.text.length<=4000)
 await hook('archive-reply','Проба',earlier.mid)
 await until(()=>bot().at(-1).body.text.includes('последнюю страницу'))
 assert.equal(letters().length,3)
 await hook('newer',button(earlier).text)
 await until(()=>bot().at(-1).body.text===latest.body.text)
 await hook('follow','Уточняющий ответ',bot().at(-1).mid)
 await until(confirm)
 await hook('follow-confirm',confirm())
 await until(()=>letters().length===4)
 assert.equal(letters()[3].inReplyTo,'<another@example.test>')
 assert.equal(letters()[3].to,'visitor@example.test')
 assert.equal((await call('/admin/mailbox/imap',{...incoming,version:1})).status,303)
 await hook('refresh-history','История',notice.mid)
 await until(()=>bot().at(-1).body.text.includes('Уточняющий ответ'))
 assert.match(bot().at(-1).body.text,/Личное уточнение[\s\S]*Уточняющий ответ/)
 const id=(await routes())('[name=id]').first().val()
 await hook('old-read','Читать',notice.mid)
 await until(()=>bot().at(-1).body.text.includes('более поздние'))
 assert.equal((await manage('remove',{id})).status,303)
 const lastMid=bot().at(-1).mid
 await hook('after-removal',button(notice).text)
 await hook('revoked-history',historyButton)
 await hook('revoked-menu','Меню')
 assert.equal(bot().at(-1).mid,lastMid)
 assert.equal((await ask('Другой вопрос')).status,201)
 await until(()=>letters().length===5)
 assert.ok(!bot().some(m=>m.body.text?.includes('№2')))
})

test('MAX · длинные письма делятся без пропусков и разрыва символов',async()=>{
 const {messageParts}=await import('./priest-alerts.mjs')
 for(const text of ['а'.repeat(3599)+'🙏ещё','Длинная строка.\n'.repeat(12000),'ф'.repeat(200000)]){
  const parts=messageParts(text)
  assert.equal(parts.join(''),text)
  assert.ok(parts.every(s=>s.length<=3600&&s.isWellFormed()))
 }
})

test('51–100, молитвослов и правила остаются черновиками даже с правом выпуска',t=>{
 const db=new DatabaseSync(':memory:')
 t.after(()=>db.close())
 const store=articles(db,assert.ok)
 for(const [batch,n] of [['fourth',50],['book',1],['rules',4],['full',4]]){
  const v=store.view({})
  const ids=v.missing.filter(a=>v.batch(a.id)===batch).map(a=>a.id)
  assert.equal(new Set(ids).size,n)
  store.change({op:'import',batch,ids:ids.join(',')},'Редактор',()=>true)
  for(const id of ids){
   const {doc,current,html,cycles}=store.view({id})
   if(batch==="fourth")assert.equal(cycles.length,1)
   assert.equal(current.stage,'draft')
   assert.ok(doc.answer && doc.answer.length<=800 && html.length>180 && doc.body.length<=v.bodyLimit(id))
   for(const op of ['submit','approve','schedule','publish'])assert.throws(()=>store.change({id,op,rev:'1'},'Редактор',()=>true),/черновиках/)
  }
 }
 assert.equal(store.view({}).count,59)
 assert.deepEqual(store.live(),[])
})

test('MAX · история включает исходный вопрос и только переданные тексты переписки',async()=>{
 const {historyPages}=await import('./priest-alerts.mjs')
 const q={question:'Начало беседы',email:'private@example.test',draft:{answer:'Секретный черновик'},replies:[
  {time:10,state:'failed',body:'Несохранённое письмо'},
  {time:20,state:'sent',actor:'staff@example.test',body:'Ответ один'},
  {time:30,state:'incoming',body:'Длинное письмо '+'а'.repeat(199970)+' Конец'},
  {time:40,state:'sent',body:'Последняя реплика'}
 ]}
 const pages=historyPages(q,1),all=pages.join('\n')
 assert.ok(pages.length>50&&pages.every(page=>page.length<=3700))
 assert.match(all,/Начало беседы[\s\S]*отправка не подтверждена[\s\S]*Ответ один[\s\S]*Длинное письмо[\s\S]*Конец[\s\S]*Последняя реплика/)
 assert.doesNotMatch(all,/example.test|Секретный черновик|Несохранённое письмо/)
})

test('Все разделы доступны через подвал и мобильное меню, включая вложенные страницы',async()=>{
 const {renderPage,docs}=await import('./site.mjs')
 const {directory}=await import('./navigation.mjs')
 const pages=fs.readdirSync(docs).filter(f=>/^[a-z]+\.html$/.test(f))
 const required=new Set(['/materials/',...directory.map(x=>x.href),...pages.filter(p=>p!=='index.html').map(p=>'/'+p)])
 for(const file of pages){
  const $=load(renderPage(file.slice(0,-5),[],{},{},false,false))
  for(const nav of ['#mobile-menu .mobile-menu__list','.colophon__nav']){
   const paths=$(nav+' a').map((_,el)=>new URL($(el).attr('href'),'https://kim.test/').href.slice('https://kim.test'.length)).get()
   assert.equal(paths.length,new Set(paths).size,file+' '+nav)
   for(const href of required)assert.ok(paths.includes(href),file+' '+nav+' '+href)
  }
 }
})

test('MAX · сроки, повтор после сбоя, отмена после ответа, изоляция и страницы',async t=>{
 const {DatabaseSync}=await import('node:sqlite')
 const {maxInbox}=await import('./max-inbox.mjs')
 const db=new DatabaseSync(':memory:')
 t.after(()=>db.close())
 db.exec('CREATE TABLE questions(id INTEGER PRIMARY KEY, rev INTEGER DEFAULT 0, payload TEXT, activity INTEGER)')
 const p={id:'a',uid:'1',kinds:['question']},other={...p,id:'b',uid:'2'}
 const cfg={bindings:[p,other]},out=[]
 let fail=false,valid=true
 const inbox=maxInbox({db,hash:s=>s,open:JSON.parse,config:()=>cfg,authorized:()=>valid,
  tell:async(_,uid,text,options)=>{if(fail)throw Error();out.push({uid,text,...options})}})
 t.mock.timers.enable({apis:['Date'],now:Date.UTC(2026,11,28,21,30)})
 const hour=3600000
 for(let i=1;i<=6;i++){
  db.prepare("INSERT INTO questions(id,payload,activity) VALUES(?,'{}',?)").run(i,i)
  inbox.grant(p,{qid:i,kind:'question',turn:0,created:Date.now()})
 }
 await inbox.command(cfg,other,'Новые')
 assert.match(out.at(-1).text,/пусто/)
 await inbox.command(cfg,p,'Новые · стр. 2')
 assert.deepEqual(out.at(-1).buttons,['Открыть №1.0','Новые · стр. 1','Меню'])
 await inbox.command(cfg,p,'Через 3 часа №1.0')
 await inbox.command(cfg,p,'Завтра в 10:00 №2.0')
 assert.match(out.at(-1).text,/30.12.(?:20)?26.*10:00/)
 await inbox.command(cfg,p,'Через час №3.0')
 await inbox.command(cfg,p,'Снять напоминание №3.0')
 await inbox.command(cfg,p,'В архив №4.0')
 db.prepare('UPDATE questions SET rev=1,payload=? WHERE id=5').run(JSON.stringify({replies:[{state:'sent'}]}))
 out.length=0
 t.mock.timers.tick(3*hour-1)
 await inbox.remind()
 assert.equal(out.length,0)
 t.mock.timers.tick(1)
 fail=true
 await inbox.remind()
 fail=false
 t.mock.timers.tick(15*60000)
 await inbox.remind()
 await inbox.remind()
 assert.equal(out.length,1)
 assert.match(out[0].text,/№1 /)
 t.mock.timers.tick(21*hour)
 await inbox.remind()
 await inbox.remind()
 assert.equal(out.length,2)
 assert.match(out[1].text,/№6 /)
 valid=false
 t.mock.timers.tick(24*hour)
 await inbox.remind()
 assert.equal(out.length,2)
})

import {upcoming} from './visit.mjs'
test('E2 · расписание по Москве, прошедшие и неверные даты исключены',()=>{
 const rows=['11:00','10:00','09:00','25:00'].map(time=>({day:'2028-02-29',time}))
 rows.push({day:'2028-02-30',time:'12:00'})
 assert.deepEqual(upcoming(rows,Date.parse('2028-02-29T06:00:00Z')).map(x=>x.time),['10:00','11:00'])
 assert.deepEqual(upcoming(rows,Date.parse('2028-02-29T08:00:00Z')),[])
})

import {preparation} from './readings.mjs'
test('E4 · запас обрывается при пропуске и учитывает московскую полночь',()=>{
 const day='2027-05-01', at=Date.parse(day+'T00:00:00+03:00')
 const plan=preparation(id=>id==='day-'+day?{scheduled:{due:at}}:id==='day-2027-05-03'?{}:{online:true},day)
 assert.equal(plan.fortnight.length,14)
 assert.equal(plan.reserve.notes,2)
 assert.equal(preparation(()=>({scheduled:{due:at+1}}),day).reserve.notes,0)
 assert.equal(preparation(()=>({online:true}),day).reserve.notes,24)
})
test('E4 · черновик на выбранное чтение, права и повторы',t=>{
 const db=new DatabaseSync(':memory:')
 t.after(()=>db.close())
 const store=articles(db,assert.ok), b={op:'newDay',day:'2027-05-02'}
 assert.throws(()=>store.change(b,'А',()=>false))
 assert.throws(()=>store.change({...b,day:'2027-05-25'},'А',()=>true))
 const id=store.change(b,'А',()=>true)
 assert.equal(store.view({id}).current.stage,'draft')
 assert.throws(()=>store.change(b,'А',()=>true))
 assert.equal(store.live().length,0)
})
test('E4 · соответствие чтений и сезонные ссылки только для выпущенных материалов',()=>{
 assert.equal(readings.get('2027-05-02').ref,'Ин.1:1-17')
 assert.equal(readings.get('2027-05-24').ref,'Мф.5:14-19')
 const source=fs.readFileSync('../docs/calendar.html','utf8')
 const links=(day,live=[])=>load(renderDay(source,day,{live:()=>live,render:x=>x},'https://example.test'))('.rg-season a')
 const live=[{id:'22',path:'calendar.html',title:'Памятка'}]
 assert.equal(links('2027-05-11').length,0)
 assert.equal(links('2027-05-11',live).attr('href'),'/calendar.html#material-22')
 assert.equal(links('2027-05-12',live).length,0)
})

test('E5 · все намерения, переходы и циклы, анализ спроса без поисковых фраз',t=>{
 const db=new DatabaseSync(':memory:')
 t.after(()=>db.close())
 const store=articles(db,assert.ok),view=store.view({})
 const pages=view.missing.filter(a=>Number(a.id)>0)
 assert.equal(pages.length,100)
 assert.ok(pages.every(a=>topicsFor(a.id).length>0))
 assert.equal(new Set(pages.map(publicPath)).size,100)
 assert.equal(store.groups(pages).length,12)
 assert.deepEqual(store.groups(store.live()),[])
 assert.equal(view.library.batches.length,10)
 assert.ok(view.library.paused)
 assert.ok(!store.requestTopic('someone@example.org'))
 assert.ok(store.requestTopic('work'))
 assert.deepEqual(view.library.demand,[])
 assert.equal(store.view({}).library.demand[0].n28,1)
 assert.equal(publicPath(pages.find(a=>a.id==='82')),'/calendar.html#material-82')
})

test('E5 · 28 и 90 дней, темы, источники и общие адреса без удвоения',t=>{
 const db=new DatabaseSync(':memory:')
 t.after(()=>db.close())
 const report=visibility(db,assert.ok,()=>[{id:'61',path:'/molitvy/o-rabote/'},{id:'12',path:'contacts.html'}])
 const day=moscow()
 report.apply(report.parse([day+';Google;/molitvy/o-rabote/;54;8',step(day,-28)+';Google;/materials/topic/work/;10;3',day+';Алиса;/contacts.html;4;1'].join('\n')))
 const work=period=>report.view({period}).byTopic.find(r=>r.title==='Работа и новое дело')
 assert.equal(work('28').before.k,3)
 assert.equal(work('90').current.k,11)
 assert.equal(report.view().byTopic.find(r=>r.title==='Несколько тем').current.n,4)
})

import {monthly,ratio} from './monthly.mjs'
import {publicCache} from './public-cache.mjs'
test('E6 · сводка разделяет онлайн и местные обращения, периоды и проверенные цели',t=>{
 const db=new DatabaseSync(':memory:')
 t.after(()=>db.close())
 const check=assert.ok,stats=visibility(db,check)
 db.exec('CREATE TABLE donations(terminal TEXT,goal TEXT,created INTEGER,state TEXT,issue TEXT,net INTEGER)')
 const insert=db.prepare('INSERT INTO donations VALUES(?,?,?,?,?,?)')
 const stamp=Date.parse('2025-02-28T21:05:00Z')
 insert.run('DEMO123','build',stamp,'CONFIRMED','',9000)
 insert.run('123DEMO','parish',stamp,'CONFIRMED','',500)
 insert.run('stub','build',stamp,'REFUNDED','',0)
 insert.run('stub','build',stamp,'CONFIRMED','',22200)
 insert.run('stub','parish',stamp,'NEW','',0)
 insert.run('stub','parish',stamp,'CONFIRMED','проверить',15000)
 const report=monthly(db,check)
 const b={month:'2025-03',scope:'online',verified:'yes',rev:'0',visitors:'100',returning:'15',noteStart:'0',noteDone:'0'}
 assert.throws(()=>report.save({...b,verified:'no'}))
 assert.throws(()=>report.save({...b,returning:'someone@example.org'}))
 report.save(b)
 assert.throws(()=>report.save(b))
 stats.apply(stats.parse('2025-03-01;Google;/;100;5\n2024-02-28;Яндекс;/;40;1'))
 const v=report.view({month:b.month,feast:'2025-03-28',prior:'2024-03-26'})
 assert.equal(v.scopes[0].returns,'15 %')
 assert.equal(v.scopes[0].notes,'нет данных')
 assert.equal(v.scopes[1].returns,'нет данных')
 assert.equal(v.funding[0].net,22200)
 assert.equal(v.funding[0].share,'50 %')
 assert.equal(v.funding[1].net,0)
 assert.equal(v.funding[1].started,2)
 assert.equal(v.periods[1].ctr,'5 %')
 assert.equal(v.periods[2].clicks,1)
 assert.equal(ratio(null,1),'нет данных')
 assert.throws(()=>report.view({month:b.month,prior:'x'}))
})
test('E6 · кэш сбрасывается сразу после правки, исключает личные адреса, cookies и параметры',t=>{
 const db=new DatabaseSync(':memory:')
 t.after(()=>db.close())
 db.exec('CREATE TABLE article_releases(withdrawn INTEGER,due INTEGER)')
 const middleware=publicCache(db)
 let builds=0
 function hit(url,headers={}){
  const res={statusCode:200,locals:{canIndex:false},getHeader:n=>n==='Cache-Control'?'no-cache':undefined,
   set(){},removeHeader(){},send:body=>body}
  return middleware({originalUrl:url,method:'GET',headers},res,()=>res.send(String(++builds)))
 }
 assert.equal(hit('/'),hit('/'))
 db.exec('INSERT INTO article_releases VALUES(NULL,0)')
 assert.equal(hit('/'),'2')
 for(const path of ['/admin/','/prayer.html','/help.html','/materials/?q=test','/materials/?edition=G01','/confirm/abc','/unsubscribe/key']){
  assert.notEqual(hit(path),hit(path))
 }
 assert.notEqual(hit('/',{cookie:'a=b'}),hit('/',{cookie:'a=b'}))
})

import {formatReport} from './formats.mjs'
test('E6 · шесть серий, отчёт без персональных данных и повторного учёта',t=>{
 const db=new DatabaseSync(':memory:')
 t.after(()=>db.close())
 const report=formatReport(db,assert.ok)
 const day=moscow()
 const raw=day+';G;downloads;12\n'+step(day,-28)+';G;downloads;3'
 for(const bad of [raw+';name@example.org',day+';C;health;3',raw+'\n'+raw,day+';P;contacts;-1'])assert.throws(()=>report.parse(bad))
 report.apply(report.parse(raw))
 report.apply(report.parse(raw))
 const [a,b]=report.view(day).summary
 assert.equal(a.current.n,12)
 assert.equal(a.before.n,3)
 assert.equal(b.current.n,15)
 assert.equal(b.before,undefined)
})

test('Навигация по живым публикациям, темам и вопросам прихода',async t=>{
 const app=express(),origin='https://parish.example.test'
 const rows=[]
 const source='<html><head><title>Тест</title></head><body><ul class="mobile-menu__list"></ul><main><details id="baptism"><summary>Подготовка к крещению</summary><p>Беседа</p></details></main></body></html>'
 const decorate=portal({app,origin,indexable:false,editorial:{live:()=>rows,render:x=>x},pageHTML:()=>source})

 const add=(id,path,title)=>rows.push({id,path,title,body:title,answer:'Ответ',author:'Автор',reviewer:'Редактор',checked:1,due:2})
 add('04','/molitvy/pered-ekzamenom/','Перед экзаменом')
 add('43','/molitvy/pered-ekzamenom/','Защита диплома')
 add('40','/prosveshchenie/azbuki/','Кириллица')
 const home=load(decorate('index',source,{query:{}},{set(){}}))

 assert.equal(home('main').html(),load(source)('main').html())
 const server=app.listen(0,'127.0.0.1')
 await once(server,'listening')
 t.after(()=>server.close())
 const read=async path=>load(await (await fetch('http://127.0.0.1:'+server.address().port+path)).text())
 const all=await read('/materials/')
 assert.equal(all('.km-entry').length,3)
 assert.equal(all('[data-save]').length,3)
 assert.equal(all('.km-topics a[href*="loss"]').length,0)
 const filtered=await read('/materials/topic/family/?q=диплома')
 assert.equal(filtered('.km-result').attr('href'),'/molitvy/pered-ekzamenom/#material-43')
 assert.equal(filtered('[data-count] a').first().attr('href'),'/materials/topic/family/')
 assert.equal(filtered('.km-topics a[href*="letters"]').attr('href'),'/materials/topic/letters/?q='+encodeURIComponent('диплома'))
 const faq=await read('/materials/?q=крещение')
 assert.equal(faq('.km-result').attr('href'),'/questions.html#baptism')
 const story=await read('/prosveshchenie/azbuki/')
 assert.equal(story('.km-action').attr('href'),'/materials/topic/letters/')
 assert.equal(story('.km-next a').length,0)
})

import {suggestions} from './search.mjs'
import {sourceReview} from './source-review.mjs'

test('Сверка 100 исходников относится только к сохранённому тексту и не ставит подпись',t=>{
 const db=new DatabaseSync(':memory:')
 t.after(()=>db.close())
 const editor=articles(db,assert.ok)
 const rows=editor.view({}).missing.filter(a=>+a.id>0)
 const records=fs.readFileSync('../project/source-review.tsv','utf8').trimEnd().split(/\r?\n/).slice(1)
 assert.equal(records.length,100)
 assert.deepEqual(records.map(s=>s.split('\t')[0]),rows.map(a=>a.id).sort((a,b)=>a-b))
 for(const a of rows){
  const review=sourceReview(a)
  assert.ok(review?.matches&&review.finding&&review.basis&&review.question&&review.references.length,a.id)
  assert.match(review.date,/^\d{2}\.\d{2}\.\d{4}$/)
  assert.equal(!!(a.sourceBy||a.linksOK||a.author||a.reviewer||a.checked||a.evidence),false)
  for(const ref of review.references){
   if(ref.href)assert.equal(new URL(ref.href).protocol,'https:')
   else{
    assert.match(ref.label,/^(?:admin|docs|project)\/[\w./-]+$/)
    assert.ok(!ref.label.includes('..')&&fs.statSync('../'+ref.label).isFile(),ref.label)
   }
  }
  for(const key of ['body','answer','title','seo'])assert.equal(sourceReview({...a,[key]:a[key]+'!'}).matches,false,key)
  assert.ok(sourceReview({...a,body:a.body.replaceAll('\n','\r\n')}).matches)
 }
 assert.equal(sourceReview({id:'day-2027-01-01'}),null)
 assert.deepEqual(editor.live(),[])
})

import {maps} from './seo.mjs'
import {renderPage as renderPortalPage} from './site.mjs'
test('100 материалов · запросы, короткие ответы, общие страницы и источники',async t=>{
 const db=new DatabaseSync(':memory:')
 t.after(()=>db.close())
 const editor=articles(db,assert.ok)
 // This synthetic fixture exercises rendering without releasing any draft.
 const rows=editor.view({}).missing.filter(a=>Number(a.id)>0).map(a=>({...a,author:'Автор',reviewer:'Редактор',due:1,checked:1}))
 const base=a=>publicPath(a).split('#')[0]
 const urls=new Set(rows.map(base))
 assert.equal(rows.length,100)
 assert.equal(urls.size,65)
 assert.equal(suggestions.size,100)
 const table=path=>fs.readFileSync(new URL('../project/'+path,import.meta.url),'utf8').trimEnd().split(/\r?\n/).slice(1).map(l=>l.split('\t'))
 const ws=new Map(table('wordstat/annual.tsv').map(row=>[row[0],row]))
 const plan=table('editorial-100.tsv')
 for(const a of rows)assert.equal(search(rows,a.query.toUpperCase()+'?')[0]?.id,a.id,a.query)
 const revised={...rows[0],title:'Тема',answer:'Ответ',body:'Текст',seo:'Свой заголовок',query:'Редакционная фраза'}
 assert.deepEqual(search([revised],rows[0].query),[])
 assert.deepEqual(search([revised],'редакционная фраза'),[revised])
 for(const field of ['seo','answer','query','ws'])assert.equal(new Set(rows.map(a=>a[field])).size,100,field)
 for(const a of rows){
  const hint=suggestions.get(a.id),source=ws.get(a.ws)
  assert.deepEqual(plan[+a.id-1].slice(8,12),[source[1],...source.slice(4,7)],a.id)
  assert.equal(a.answer,hint.answer,a.id)
  assert.equal(a.seo,hint.seo,a.id)
  assert.ok(a.answer.length>40&&a.answer.length<=800&&a.seo.length<=200&&hint.note,a.id)
  assert.ok(!a.body.startsWith(a.answer),a.id)
  const paths=hint.links.map(id=>base(rows.find(b=>b.id===id)))
  assert.ok(paths.length>=2&&paths.length<=3&&!paths.includes(base(a))&&new Set(paths).size===paths.length,a.id)
 }
 const app=express(),origin='https://parish.invalid'
 const pageHTML=page=>renderPortalPage(page,[],{},{},false,true,[{id:15,title:'Вопрос',answer:'Ответ'}],[],{},true)
 const decorate=portal({app,origin,indexable:false,editorial:{live:()=>rows,render:editor.render},pageHTML})
 app.get('/',(req,res)=>res.send(decorate('index',pageHTML('index'),req,res)))
 app.get(/^\/([a-z]+)\.html$/,(req,res)=>res.send(decorate(req.params[0],pageHTML(req.params[0]),req,res)))
 const server=app.listen(0,'127.0.0.1')
 await once(server,'listening')
 t.after(()=>server.close())
 const read=async path=>{
  const r=await fetch('http://127.0.0.1:'+server.address().port+path)
  assert.equal(r.status,200,path)
  assert.equal(r.headers.get('x-robots-tag'),'noindex',path)
  return load(await r.text())
 }
 const titles=new Set(),descriptions=new Set(),anchors=new Map(),destinations=[]
 const home=await read('/')
 anchors.set('/',new Set(home('[id]').map((_,el)=>el.attribs.id).get()))
 const form=home('#questions form[action="/api/questions"]')
 assert.equal(form.find('[name="q-visibility"]:checked').val(),'private')
 assert.equal(form.find('[name="email"][required]').length,1)
 const links=new Set(rows.map(publicPath))
 const xml=maps(origin,rows,[...urls].filter(u=>u.endsWith('.html')).map(u=>u.slice(1)))
 const locations=['pages','articles'].flatMap(part=>{
  const $=load(xml.get('/sitemap-'+part+'.xml'),{xml:true})
  return $('loc').map((_,el)=>$(el).text().slice(origin.length)).get()
 })
 assert.deepEqual(locations.sort(),[...urls].sort())
 for(const path of urls){
  const $=await read(path)
  assert.equal($('link[rel=canonical]').length,1,path)
  assert.equal($('h1').length,1,path)
  assert.equal($('link[rel=canonical]').attr('href'),origin+path,path)
  anchors.set(path,new Set($('[id]').map((_,el)=>$(el).attr('id')).get()))
  for(const el of $('[data-narration] a,.km-index a,.km-answer a').toArray()){
   const ref=new URL($(el).attr('href'),origin+path)
   if(ref.origin===origin)destinations.push(ref)
  }
  assert.equal($('meta[name=description]').length,1,path)
  assert.ok($('meta[name=description]').attr('content')?.trim(),path)
  assert.equal($('meta[property="og:url"]').attr('content'),origin+path)
  titles.add($('title').text())
  descriptions.add($('meta[name=description]').attr('content'))
  const graph=JSON.parse($('script[type="application/ld+json"]').last().text())['@graph']
  const items=rows.filter(a=>base(a)===path).sort((a,b)=>a.id-b.id)
  assert.equal(graph.filter(x=>x['@type']==='Article').length,items.length,path)
  if(items.length>1)assert.deepEqual($('.km-index a').map((_,el)=>$(el).attr('href')).get(),items.map(a=>'#material-'+a.id))
  for(const a of items){
   const el=$('#material-'+a.id),node=graph.find(x=>x.url===origin+publicPath(a))
   assert.equal(el.length,1,a.id)
   assert.equal($('[id="short-answer-'+a.id+'"]').length,1,a.id)
   assert.equal(el.find('#short-answer-'+a.id+' p').text(),a.answer,a.id)
   if(a.id==='15')assert.equal(el.find('[data-narration] a[href="/#questions"]').length,1)
   if(a.id==='16')assert.equal(el.find('[data-narration] a[href="/help.html?goal=build#giving"]').length,1)
   assert.equal(el.find('#short-answer-'+a.id+' a').first().attr('href'),path+'#short-answer-'+a.id)
   assert.equal(node.description,a.answer)
   assert.equal(node.headline,a.title)
   assert.equal(node.mainEntityOfPage,origin+path)
   const citations=el.find('[data-narration] a[href^="https://"]').map((_,x)=>$(x).attr('href')).get()
   const register=new Set(sourceReview(a).references.map(r=>r.href).filter(Boolean))
   const directions=citations.filter(h=>h.startsWith('https://yandex.ru/maps/?text='))
   assert.equal(directions.length,a.id==='12'?1:0)
   assert.deepEqual(node.citation||[],[...new Set(citations.filter(h=>!directions.includes(h)))])
   for(const link of node.citation||[])assert.ok(register.has(new URL(link).href),a.id+' '+link)
   assert.ok(!$.html().includes(suggestions.get(a.id).note))
   assert.equal($('[data-source-review]').length,0)
   assert.ok(!$.text().includes(sourceReview(a).question))
   const next=el.find('.km-next a').toArray().map(x=>x.attribs.href)
   assert.ok(next.length>=2&&next.every(u=>links.has(u)&&u.split('#')[0]!==path),a.id)
   assert.equal(new Set(next.map(u=>u.split('#')[0])).size,next.length)
  }
 }
 for(const url of destinations){
  assert.ok(anchors.has(url.pathname),url.href)
  if(url.hash)assert.ok(anchors.get(url.pathname).has(url.hash.slice(1)),url.href)
 }
 assert.equal(titles.size,65)
 assert.equal(descriptions.size,65)
 const path='/treby/'
 const before=(await read(path))('title').text()
 rows.reverse()
 assert.equal((await read(path))('title').text(),before)
 const only=rows.find(a=>a.id==='100')
 rows.splice(0,rows.length,only)
 const single=await read(path)
 assert.equal(single('h1').text(),only.title)
 assert.equal(single('.km-next a,.km-index a').length,0)
 assert.equal(single('meta[name=description]').attr('content'),only.answer)
})

test('Поисковые рекомендации не заменяют работу редактора и не открывают выпуск',t=>{
 const db=new DatabaseSync(':memory:')
 t.after(()=>db.close())
 const editor=articles(db,assert.ok)
 for(const batch of ['first','second','third','fourth']){
  const v=editor.view({})
  const ids=v.missing.filter(a=>v.batch(a.id)===batch).map(a=>a.id).join(',')
  editor.change({op:'import',batch,ids},'Редактор',()=>true)
  assert.throws(()=>editor.change({op:'import',batch,ids},'Редактор',()=>true))
 }
 assert.equal(editor.view({}).count,100)
 const sameHost=editor.view({id:'40'}).evidence.references.filter(r=>r.href?.includes('pravenc.ru'))
 assert.equal(sameHost.length,2)
 assert.notEqual(sameHost[0].label,sameHost[1].label)
 const previous=editor.view({id:'100'}).doc
 editor.change({...previous,op:'save',rev:'1',answer:'Своя версия',seo:'Свой заголовок',body:'Текст редактора'},'Редактор',()=>true)
 const edited=articles(db,assert.ok).view({id:'100'})
 assert.equal(edited.evidence.matches,false)
 assert.equal(editor.view({id:'100',version:'1'}).evidence.matches,true)
 assert.equal(edited.doc.answer,'Своя версия')
 assert.equal(edited.doc.body,'Текст редактора')
 assert.equal(edited.suggestion.body,previous.body)
 assert.deepEqual(edited.suggestion.links.map(a=>a.id),suggestions.get('100').links)
 assert.equal(edited.suggestion.answer,previous.answer)
 assert.equal(edited.versions.length,2)
 assert.equal(editor.view({id:'100'}).doc.seo,'Свой заголовок')
 assert.equal(edited.current.stage,'draft')
 assert.deepEqual(editor.live(),[])
})

test('E5 · перед выпуском проверяются карточка и дата разбора по Москве',t=>{
 const db=new DatabaseSync(':memory:')
 t.after(()=>db.close())
 const store=articles(db,assert.ok),rel=releases(db,assert.ok)
 const {library,missing,batch}=store.view({})
 assert.deepEqual(library.pilot.map(a=>a.id),['01','02','03','04','05','06','07','08','09','10','11','12','23','25','66','75'])
 assert.equal(library.books.length,9)
 const prayerGroups=new Map(prayerRows(library.books).map(a=>[a.id,a.groups]))
 assert.equal(prayerGroups.size,9)
 for(const topics of prayerGroups.values())assert.ok(topics.length)
 assert.deepEqual(prayerGroups.get('full-thanks'),['Благодарность','Причащение'])
 assert.deepEqual(prayerGroups.get('full-communion'),['Причащение'])
 for(const id of ['full-morning','full-evening'])assert.deepEqual(prayerGroups.get(id),['Каждый день'])
 assert.equal(new Set(missing.filter(a=>!a.id.startsWith('day-')).map(publicPath)).size,109)
 store.change({op:'import',batch:'first',ids:missing.filter(a=>batch(a.id)==='first').map(a=>a.id).join(',')},'Редактор',()=>true)
 const fields={...testChecks(),title:'Пример',answer:'Ответ',seo:'Поиск',body:'Текст'}
 let rev=1
 const send=(op,data={})=>{store.change({id:'01',op,rev:String(rev),...data},'Редактор',()=>true);rev++}
 for(const key of ['verified','sourceNote','rightsNote','rightsOK','linksOK','responsible','reviewDate']){
  send('save',{...fields,[key]:'',sourceBy:'Ложная подпись',rightsBy:'Ложная подпись'})
  assert.throws(()=>send('submit'),/карточку/)
 }
 send('save',{...fields,reviewDate:moscow()})
 assert.throws(()=>send('submit'),/дата разбора/)
 send('save',fields)
 send('submit')
 send('approve',{reviewer:'Рецензент'})
 const job={id:'01',op:'schedule',rev:String(rev),when:fields.reviewDate+'T00:00'}
 assert.throws(()=>rel.update(job,'Выпуск'),/дата разбора/)
 rel.update({...job,when:step(fields.reviewDate,-1)+'T23:59'},'Выпуск')
 assert.equal(store.view({}).library.pilot[0].issues.length,0)
 assert.equal(store.live().length,0)
})

test('E5 · адресный допуск, повторная проверка и отзыв с отменой двух выпусков',async t=>{
 const db=new DatabaseSync(':memory:')
 t.after(()=>db.close())
 const store=articles(db,assert.ok)
 for(const batch of ['fourth','book']){
  const v=store.view({})
  store.change({op:'import',batch,ids:v.missing.filter(a=>v.batch(a.id)===batch).map(a=>a.id).join(',')},'Редактор',()=>true)
 }
 // Earlier databases kept the catalogue URL on the home prayerbook draft.
 db.prepare("UPDATE article_versions SET doc=json_set(doc,'$.path','/molitvy/') WHERE id='prayerbook'").run()
 const id='prayerbook',path='/molitvy/domashniy-molitvoslov/'
 const fields={...testChecks(),title:'Пример для проверки',seo:'Название для поиска',answer:'Ответ',body:'Текст'}
 const card=()=>store.view({id})
 const move=(op,rev,data={},owner=false)=>store.change({id,op,rev:String(rev),...data},owner?'Владелец':'Редактор',()=>true,owner)
 assert.equal(card().doc.path,path)
 assert.throws(()=>move('allow',1,{confirm:'yes'},true),/карточку/)
 move('save',1,{...fields,permit:'yes'})
 assert.throws(()=>move('allow',2,{confirm:'yes',primary:true}),/владелец/)
 assert.throws(()=>move('allow',2,{},true),/Подтвердите/)
 assert.throws(()=>move('submit',2),/черновиках/)
 move('allow',2,{confirm:'yes'},true)
 assert.throws(()=>move('allow',2,{confirm:'yes'},true),/изменён/)
 assert.equal(card().doc.permit.rev,2)
 assert.equal(card().current.stage,'draft')
 assert.throws(()=>move('submit',1,{id:'75'}),/черновиках/)
 assert.throws(()=>move('publish',3),/проверенную/)
 move('submit',3)
 move('approve',4,{reviewer:'Рецензент'})
 move('publish',5)
 const online=card().online.token
 assert.equal(store.live().length,1)
 for(const field of ['sourceBy','rightsBy','sourceNote','rightsNote','responsible','permit'])assert.ok(!(field in store.live()[0]))
 const app=express()
 portal({app,origin:'https://test.invalid',editorial:store,indexable:false,pageHTML:()=>'<html><head><title>Страница</title></head><body><main></main></body></html>'})
 const server=app.listen(0,'127.0.0.1')
 await once(server,'listening')
 t.after(()=>server.close())
 const read=path=>fetch('http://127.0.0.1:'+server.address().port+path)
 const list=load(await (await read('/molitvy/')).text())
 assert.equal(list('.pb-row a').first().attr('href'),'/molitvy/read/prayerbook/')
 for(const url of [path,'/molitvy/read/prayerbook/']){
  const page=await read(url)
  assert.equal(page.status,200)
  assert.equal(page.headers.get('x-robots-tag'),'noindex')
  const $=load(await page.text())
  assert.equal($('link[rel=canonical]').attr('href'),'https://test.invalid'+path)
  assert.equal($('h1').text(),fields.title)
 }
 move('restore',5,{version:'4'})
 assert.equal(card().doc.permit,null)
 assert.equal(card().doc.sourceBy,'')
 assert.equal(card().doc.rightsBy,'')
 assert.equal(card().doc.linksOK,false)
 assert.equal(card().doc.reviewer,'')
 assert.equal(card().online.rev,5)
 move('save',6,fields)
 move('allow',7,{confirm:'yes'},true)
 move('save',8,{...fields,body:'Обновление'})
 assert.throws(()=>move('submit',9),/черновиках/)
 move('allow',9,{confirm:'yes'},true)
 move('submit',10)
 move('approve',11,{reviewer:'Рецензент'})
 move('schedule',12,{when:step(moscow(),2)+'T12:00'})
 const scheduled=card().scheduled.token
 assert.throws(()=>move('revoke',12,{confirm:'yes',online},true),/Статус/)
 assert.throws(()=>move('revoke',12,{confirm:'yes',online,scheduled}),/владелец/)
 move('revoke',12,{confirm:'yes',online,scheduled},true)
 assert.equal(card().current.stage,'draft')
 assert.equal(card().doc.permit,null)
 assert.equal(card().scheduled,undefined)
 assert.deepEqual(store.live(),[])
 assert.deepEqual(store.live(Date.now()+4*86400000),[])
 for(const url of [path,'/molitvy/read/prayerbook/'])assert.equal((await read(url)).status,404)
 assert.throws(()=>move('publish',12),/черновиках/)
 move('save',1,{id:'66',...fields,title:'Другая карточка'})
 move('allow',2,{id:'66',confirm:'yes'},true)
 move('submit',3,{id:'66'})
 move('return',4,{id:'66',comment:'Сверить текст'})
 assert.throws(()=>move('submit',5,{id:'66'}),/черновиках/)
 assert.equal(store.view({id:'66'}).doc.permit,null)
})
