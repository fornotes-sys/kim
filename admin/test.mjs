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
 SMTP_HOST:'localhost',SMTP_USER:'test',SMTP_PASS:'test',SMTP_FROM:'site@example.test',KIM_NOTES_TO:'parish@example.test',KIM_RECOVERY_TO:'admin@example.test',PORT:'32178',KIM_ORIGIN:base,KIM_DATA:dir,KIM_PASSWORD:password,KIM_KEY:key},stdio:['ignore','pipe','inherit']})
 t.after(async()=>{if(child.kill())await once(child,'exit');fs.rmSync(dir,{recursive:true,force:true})})
 await Promise.race([once(child.stdout,'data'),once(child,'exit').then(()=>{throw Error('startup')})])
 let cookie='',csrf=''
 const call=(path,body,origin=base)=>fetch(base+path,{headers:{cookie,origin},redirect:'manual',method:body?'POST':'GET',body})
 const post=(s,fields,origin)=>call('/admin/'+s,new URLSearchParams({csrf,...fields}),origin)
 const read=async path=>{const r=await call(path);assert.equal(r.status,200,path);return r.text()}
 assert.equal((await call('/admin/events')).status,303)
 assert.equal((await call('/admin/articles?id=01')).status,303)
 assert.equal((await post('login',{password},'https://example.org')).status,403)
 cookie=(await post('login',{password})).headers.get('set-cookie').split(';')[0]
 assert.equal((await post('metrics',{})).status,403)
 csrf=load(await read('/admin/merch'))('[name=csrf]').val()
 for(const s of ['merch','events','build','bank','metrics','backups'])await read('/admin/'+s)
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
 assert.match(await read('/'),/ym\(123456789/)
 const secret=randomBytes(24).toString('hex')
 assert.equal((await post('bank',{terminal:'example',mode:'test',secret})).status,303)
 assert.ok(!(await read('/admin/bank')).includes(secret))
 await post('backups',{})
 assert.match(await read('/admin/backups'),/Исправна/)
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
 assert.match(await read('/admin/backups'),/Контрольная сумма не совпала/)
 assert.match(await read('/'),/Подать записку/)
 assert.match(await read('/prayer.html'),/Отправить в приход/)
 const note=(kind,text)=>fetch(base+'/notes',{method:'POST',headers:{origin:base,'Content-Type':'application/json'},body:JSON.stringify({kind,text})})
 assert.equal((await note('health','Марии\n'.repeat(26))).status,400)
 assert.equal((await note('health','Марии')).status,202)
 assert.equal((await note('request','Сбой <script>')).status,202)
 const inbox=await read('/admin/notes')
 assert.match(inbox,/Принято почтовым сервером/)
 assert.match(inbox,/В очереди/)
 const pathW='/admin/notes/worship'
 const pageW=load(await read(pathW))
 const day=pageW('[name=day]').val(),noteId=pageW('[name=id]').val()
 assert.equal(pageW('[name=id]').length,1)
 const assign={day,op:'assign',id:noteId,rite:'forty'}
 assert.equal((await post('notes/worship',{...assign,csrf:'wrong'})).status,403)
 assert.equal((await post('notes/worship',assign)).status,303)
 assert.equal((await post('notes/worship',assign)).status,400)
 const sheet=load(await read(pathW))
 assert.equal(sheet('.roll').text(),'Марии')
 assert.equal(sheet('.sheet').length,1)
 const done={day,op:'done',key:sheet('[name=key]').val()}
 assert.equal((await post('notes/worship',done)).status,303)
 assert.equal((await post('notes/worship',done)).status,400)
 assert.match(await read(pathW),/Осталось 39/)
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
 const ownerCookie=cookie,ownerCsrf=csrf
 const email='observer@example.test',pw=randomBytes(18).toString('hex')
 assert.equal((await post('users',{email,password:pw,role:'staff',rights:'log'})).status,303)
 assert.equal((await post('routes',{note:email+', manager@example.test'})).status,303)
 assert.equal((await note('repose','Иоанна')).status,202)
 const letters=()=>fs.readFileSync(dir+'/outbox','utf8').trim().split('\n').map(l=>JSON.parse(l))
 const alerts=letters().filter(m=>[email,'manager@example.test'].includes(m.to))
 assert.equal(alerts.length,2)
 assert.ok(alerts.every(m=>!m.text.includes('Иоанна')))
 const signin=await fetch(base+'/admin/login',{method:'POST',headers:{origin:base},body:new URLSearchParams({email,password:pw}),redirect:'manual'})
 const observer=signin.headers.get('set-cookie').split(';')[0]
 cookie=observer
 const activity=await read('/admin/log')
 assert.match(activity,/Новая записка/)
 csrf=load(activity)('[name=csrf]').val()
 for(const page of ['bank','visibility','articles','notes','notes/worship','contacts','users','routes','backups','contacts.csv','image/aaa'])assert.ok([403,404].includes((await call('/admin/'+page)).status))
 assert.equal((await post('users',{email,role:'admin'})).status,403)
 assert.equal((await post('notes/worship',done)).status,403)
 cookie=ownerCookie;csrf=ownerCsrf
 const loginStaff=async()=>{
  const result=await fetch(base+'/admin/login',{method:'POST',headers:{origin:base},body:new URLSearchParams({email,password:pw}),redirect:'manual'})
  cookie=result.headers.get('set-cookie').split(';')[0]
  return result.headers.get('location')
 }
 const rights=new URLSearchParams({csrf,email,role:'staff'})
 for(const k of ['merch','editArticles','editEvents','fund','contacts','checkBank','users'])rights.append('rights',k)
 assert.equal((await call('/admin/users',rights)).status,303)
 cookie=observer
 assert.equal((await call('/admin/log')).status,303)
 assert.equal(await loginStaff(),'/admin/merch')
 const page=await read('/admin/merch')
 csrf=load(page)('[name=csrf]').val()
 const draft={id:'01',op:'save',rev:1,title:'Пробная редакция',answer:'О здравии',seo:'Проверенный ответ',author:'Редактор',body:'Текст <script>тест</script>'}
 assert.equal((await post('articles',draft)).status,303)
 assert.equal((await post('articles',draft)).status,400)
 const preview=await read('/admin/articles?id=01')
 assert.match(preview,/&lt;script&gt;/)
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
 assert.equal((await call('/materials/')).status,404)
 assert.equal((await post('articles',{id:'01',rev:3,op:'publish'})).status,400)
 assert.equal((await post('articles',{id:'01',rev:3,op:'approve',reviewer:'Рецензент'})).status,303)
 assert.equal((await post('articles',{id:'01',rev:4,op:'publish'})).status,303)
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
 const token=load(await read('/admin/articles?id=01'))('[name=token]').val()
 assert.equal((await post('articles',{id:'01',op:'withdraw',token})).status,303)
 assert.equal((await call(urlArticle)).status,404)
 assert.equal((await post('users',{email,role:'admin'})).status,303)
 await loginStaff()
 await read('/admin/users')
 await read('/admin/contacts.csv')
 const extraAdmin=cookie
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
 sub.set('consent','yes')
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
test('Редакция — замечания, согласование, поиск и восстановление без переноса согласования',t=>{
 const db=new DatabaseSync(':memory:')
 t.after(()=>db.close())
 const store=articles(db,assert.ok)
 const send=(op,rev,data={})=>store.change({id:'03',op,rev:String(rev),...data},'Тест',()=>true)
 send('import',0,{ids:store.view({}).missing.filter(x=>Number(x.id)<=12).map(x=>x.id).join(',')})
 send('save',1,{title:'Ребёнок',author:'Автор',body:'Текст'})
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
 const fields={title:'Публикация',author:'Автор',seo:'Поиск',answer:'Ответ',body:'Текст'}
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
import {portal} from './portal.mjs'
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
 assert.deepEqual(xml('loc').map((i,n)=>xml(n).text()).get(),['/materials/','/prayer.html','/treby/'].map(path=>origin+path))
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
test('Календарь • московская полночь, запас, 90 чтений без пропусков и приватность бесед',()=>{
 const before=new Date('2026-12-31T20:59:59Z'),after=new Date('2026-12-31T21:00:00Z')
 assert.equal(moscow(before),'2026-12-31')
 assert.equal(moscow(after),'2027-01-01')
 assert.equal(step('2028-02-28',1),'2028-02-29')
 assert.equal(supply([],'2026-12-28').days,90)
 assert.equal(supply([],'2027-03-22').days,6)
 assert.equal(supply([{id:'day-2027-01-22'}],'2027-01-21').notes,0)
 const source=fs.readFileSync('../docs/calendar.html','utf8')
 const day=(date,live=[])=>load(renderDay(source,date,{live:()=>live,render:x=>x},'https://example.test',after))
 for(let i=0;i<90;i++){
  const date=step('2026-12-28',i),r=readings.get(date),$=day(date)
  assert.equal($('#gospel').length,1)
  assert.equal($('#gospel time').attr('datetime'),date)
  assert.ok($('#gospel').text().includes(r.ref))
  assert.ok(!$.html().includes(r.note||"NO_DRAFT_TEXT"))
  assert.equal($('#gospel a').first().attr('href'),r.bible)
  assert.ok($('.kc-services').text().includes('не объявили'))
 }
 assert.equal(day('2027-02-29')('#gospel time').attr('datetime'),'2027-01-01')
 assert.equal(day('2027-03-28')('.rg-label').length,0)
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
 const library=audioLibrary(dir,()=>[])
 fs.writeFileSync(dir+'/'+track.name,'fixture')
 assert.match(library.player(a),/preload="none"/)
 assert.equal(library.player({...a,body:'Обновление'}),'')
 assert.equal(library.serve({params:{name:track.name}},{sendStatus:n=>n}),404)
})
test('50 тем имеют подборки, уникальные ссылки и данные редакционного плана',t=>{
 const db=new DatabaseSync(':memory:')
 t.after(()=>db.close())
 const plan=articles(db,assert.ok).view({}).missing
 const pages=plan.filter(x=>!x.id.startsWith('day-'))
 assert.equal(pages.length,50)
 assert.ok(pages.every(a=>topicsFor(a.id).length>0))
 assert.equal(new Set(pages.map(publicPath)).size,50)
 assert.equal(manifest(plan).length,52)
 assert.equal(pages.filter(a=>+a.id>=25)[0].id,'50')
 assert.equal(readings.size,90)
 assert.equal(readings.get('2027-03-15').commentary,null)
})

test('Навигация по живым публикациям, темам и вопросам прихода',async t=>{
 const app=express(),origin='https://parish.example.test'
 const rows=[]
 const source='<html><head><title>Тест</title></head><body><ul class="mobile-menu__list"></ul><main><details id="baptism"><summary>Подготовка к крещению</summary><p>Беседа</p></details></main></body></html>'
 const decorate=portal({app,origin,indexable:false,editorial:{live:()=>rows,render:x=>x},pageHTML:()=>source})
 assert.equal(decorate('index',source),source)
 const add=(id,path,title)=>rows.push({id,path,title,body:title,answer:'Ответ',author:'Автор',reviewer:'Редактор',checked:1,due:2})
 add('04','/molitvy/pered-ekzamenom/','Перед экзаменом')
 add('43','/molitvy/pered-ekzamenom/','Защита диплома')
 add('40','/prosveshchenie/azbuki/','Кириллица')
 const home=load(decorate('index',source))
 assert.equal(home('.mobile-menu__list a').attr('href'),'/materials/')
 assert.equal(home('main').html(),load(source)('main').html())
 const server=app.listen(0,'127.0.0.1')
 await once(server,'listening')
 t.after(()=>server.close())
 const read=async path=>load(await (await fetch('http://127.0.0.1:'+server.address().port+path)).text())
 const all=await read('/materials/')
 assert.equal(all('.km-entry').length,3)
 assert.equal(all('[data-save]').length,3)
 assert.equal(all('.km-topics a[href*="loss"]').length,0)
 const filtered=await read('/materials/?topic=family&q=диплома')
 assert.equal(filtered('.km-result').attr('href'),'/molitvy/pered-ekzamenom/#material-43')
 assert.equal(filtered('[data-count] a').first().attr('href'),'/materials/?topic=family')
 const faq=await read('/materials/?q=крещение')
 assert.equal(faq('.km-result').attr('href'),'/questions.html#baptism')
 const story=await read('/prosveshchenie/azbuki/')
 assert.equal(story('.km-action').attr('href'),'/materials/?topic=letters')
 assert.equal(story('.km-next a').length,0)
})

import {suggestions} from './search.mjs'
test('50 ответов · общие адреса стабильны, ссылки и источники видны в HTML',async t=>{
 const db=new DatabaseSync(':memory:')
 t.after(()=>db.close())
 const editor=articles(db,assert.ok)
 const rows=editor.view({}).missing.filter(a=>!a.id.startsWith('day-')).map(a=>({...a,author:'Автор',reviewer:'Редактор',due:1,checked:1}))
 const urls=new Set(rows.map(a=>publicPath(a).split('#')[0]))
 assert.equal(urls.size,35)
 assert.equal(suggestions.size,50)
 for(const field of ['seo','answer','query'])assert.equal(new Set(rows.map(a=>a[field])).size,50)
 for(const a of rows){
  assert.ok(a.answer.length>40&&a.answer.length<=800&&a.seo.length<=200)
  const links=suggestions.get(a.id).links
  assert.ok(links.length>=2&&links.every(id=>id!==a.id&&rows.some(b=>b.id===id)))
 }
 const app=express(),origin='https://parish.example.test'
 const pageHTML=page=>fs.readFileSync(new URL('../docs/'+page+'.html',import.meta.url),'utf8')
 const decorate=portal({app,origin,indexable:true,editorial:{live:()=>rows,render:editor.render},pageHTML})
 app.get(/^\/([a-z]+)\.html$/,(req,res)=>res.send(decorate(req.params[0],pageHTML(req.params[0]),req,res)))
 const server=app.listen(0,'127.0.0.1')
 await once(server,'listening')
 t.after(()=>server.close())
 const read=async path=>{
  const r=await fetch('http://127.0.0.1:'+server.address().port+path)
  assert.equal(r.status,200,path)
  return load(await r.text())
 }
 const titles=new Set(),descriptions=new Set()
 const links=new Set(rows.map(publicPath))
 for(const path of urls){
  const $=await read(path)
  assert.equal($('link[rel=canonical]').length,1,path)
  assert.equal($('h1').length,1,path)
  if(path!='/calendar.html')assert.equal($('link[rel=canonical]').attr('href'),origin+path)
  titles.add($('title').text())
  descriptions.add($('meta[name=description]').attr('content'))
  const graph=JSON.parse($('script[type="application/ld+json"]').last().text())['@graph']
  const items=rows.filter(a=>publicPath(a).split('#')[0]===path)
  assert.equal(graph.filter(x=>x['@type']==='Article').length,items.length)
  for(const a of items){
   const el=$('#material-'+a.id)
   const node=graph.find(x=>x.url===origin+publicPath(a))
   assert.equal(el.find('#answer-'+a.id+' p').text(),node.description)
   assert.equal(node.description,a.answer)
   assert.equal(node.headline,a.title)
   for(const src of node.citation||[])assert.ok(el.find('a').toArray().some(x=>x.attribs.href===src))
   const next=el.find('.km-next a').toArray().map(x=>x.attribs.href)
   assert.ok(next.length>=2&&next.every(u=>links.has(u)&&u!==publicPath(a)),a.id)
  }
 }
 assert.equal(titles.size,35)
 assert.equal(descriptions.size,35)
 const path='/molitvy/pered-ekzamenom/'
 const before=(await read(path))('title').text()
 rows.reverse()
 assert.equal((await read(path))('title').text(),before)
})
