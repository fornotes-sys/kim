import test from 'node:test'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {spawn} from 'node:child_process'
import {randomBytes,randomUUID} from 'node:crypto'
import {once} from 'node:events'
import {copyFileSync,mkdtempSync,readFileSync,rmSync} from 'node:fs'
import {createServer} from 'node:net'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {load} from 'cheerio'

import {packets,privateItems} from './check-packets.mjs'
import {draftBatches} from './article-proposals.mjs'
async function local(t,maintenance=false,seed=true){
 const socket=createServer().listen(0,'127.0.0.1')
 await once(socket,'listening')
 const port=String(socket.address().port)
 await new Promise(done=>socket.close(done))
 const origin='http://127.0.0.1:'+port,dir=mkdtempSync(join(tmpdir(),'kim-articles-'))
 const password=randomUUID()
 if(seed)for(const {file,batch} of packets)copyFileSync(file,join(dir,batch.name))
 const child=spawn(process.execPath,['--import','./mock-mail.mjs','server.mjs'],{
  cwd:import.meta.dirname,stdio:['ignore','pipe','inherit'],
  env:{KIM_MAINTENANCE:maintenance?'1':'0',KIM_DATA:dir,KIM_KEY:randomBytes(32).toString('hex'),KIM_PASSWORD:password,KIM_ORIGIN:origin,PORT:port}
 })
 t.after(async()=>{
  if(child.exitCode===null&&child.signalCode===null){
   const exit=once(child,'exit')
   child.kill()
   await exit
  }
  rmSync(dir,{recursive:true,force:true})
 })
 await Promise.race([once(child.stdout,'data'),once(child,'exit').then(()=>{throw Error('Сервер не запустился')})])
 const call=(path,body,cookie)=>fetch(origin+path,{
  method:body?'POST':'GET',headers:cookie?{origin,cookie}:{origin},body:body instanceof FormData?body:body&&new URLSearchParams(body),
  redirect:'manual',signal:AbortSignal.timeout(15000)
 })
 async function login(email='',pw=password){
  const response=await call('/admin/login',{email,password:pw})
  assert.equal(response.status,303)
  const cookie=response.headers.get('set-cookie').split(';')[0]
  async function get(section='articles'){
   const page=await call('/admin/'+section,null,cookie)
   assert.equal(page.status,200,section)
   assert.equal(page.headers.get('cache-control'),'no-store')
   return load(await page.text())
  }
  const list=await get(),csrf=list('[name=csrf]').first().val()
  assert.ok(csrf)
  async function post(fields,expected=303,section='articles'){
   const res=await call('/admin/'+section,{csrf,...fields},cookie)
   assert.equal(res.status,expected,section+' '+(fields.op||fields.action||'')+' '+(await res.text()).slice(0,200))
  }
  async function upload(data,expected,token=csrf){
   const form=new FormData()
   form.set('csrf',token)
   form.set('packet',new Blob([data],{type:'application/json'}),'articles.json')
   const res=await call('/admin/articles/drafts',form,cookie)
   assert.equal(res.status,expected)
   await res.body?.cancel()
  }
  return {list,get,post,upload}
 }
 return {origin,call,login,dir,password}
}

test('Вход из материалов ведёт в разрешённый раздел и не принимает внешнюю ссылку',async t=>{
 const {call,login,password}=await local(t,false,false)
 const target='/admin/login?section=articles'
 const entry=await call('/admin/articles')
 assert.equal(entry.status,303)
 assert.equal(entry.headers.get('location'),target)
 const page=await call(target)
 assert.equal(page.headers.get('x-robots-tag'),'noindex')
 assert.equal(load(await page.text())('input[name=section]').val(),'articles')
 const invalid=await call('/admin/login',{section:'articles',password:'invalid'})
 assert.equal(invalid.status,401)
 assert.equal(load(await invalid.text())('input[name=section]').val(),'articles')
 const next=async fields=>(await call('/admin/login',fields)).headers.get('location')
 assert.equal(await next({section:'articles',password}),'/admin/articles')
 assert.equal(await next({section:'https://example.test/',password}),'/admin/today')
 const owner=await login(),email='events@example.test'
 const secret=randomUUID()
 await owner.post({email,role:'staff',password:secret,rights:'events'},303,'users')
 const restricted=await call('/admin/login',{section:'articles',email,password:secret})
 assert.equal(restricted.headers.get('location'),'/admin/events')
 const cookie=restricted.headers.get('set-cookie').split(';')[0]
 const events=await call('/admin/events',null,cookie)
 const csrf=load(await events.text())('[name=csrf]').first().val()
 assert.ok(csrf)
 const route='/admin/articles/series'
 for(const path of ['/admin/articles/desk',route,route+'?id=V01',route+'/preview/V01']){
  assert.equal((await call(path,null,cookie)).status,403)
 }
 const today=await call('/admin/today',null,cookie)
 assert.equal(today.status,200)
 assert.equal(load(await today.text())('.review-summary, a[href^="/admin/articles/desk"]').length,0)
 for(const action of ['read','restore']){
  assert.equal((await call(route,{id:'V01',action,rev:0,version:1,confirm:'yes',csrf},cookie)).status,403)
 }
})

function checkBatch(dir,loaded=[]){
 const db=new DatabaseSync(join(dir,'kim.sqlite'),{readOnly:true})
 try{
  const rows=db.prepare('SELECT id,rev,stage FROM article_versions ORDER BY id').all()
  assert.deepEqual(rows.map(r=>r.id),loaded.flatMap(p=>p.items.map(a=>a.id)).sort())
  assert.ok(rows.every(r=>r.rev===1&&r.stage==='draft'))
  for(const batch of draftBatches){
   const marker=db.prepare('SELECT v FROM settings WHERE k=?').get(batch.receipt)
   if(loaded.some(p=>p.batch===batch))assert.equal(JSON.parse(marker.v).added,batch.count)
   else assert.equal(marker,undefined)
  }
  assert.equal(db.prepare('SELECT count(*) n FROM article_releases').get().n,0)
 }finally{db.close()}
}

async function checkCards(user,{filter,count,start,end}){
 const url='articles?filter='+filter
 const fresh=await user.get(url)
 assert.equal(fresh('.ar-summary strong').text(),String(count))
 assert.equal(fresh('.ar-row').length,25)
 assert.equal((await user.get(url+'&page=2'))('.ar-row').length,count-25)
 for(const id of [start,start+10,start+20,end]){
  const card=await user.get('articles?id='+id)
  assert.ok(card('.reading h2').text().trim())
  assert.equal(card('button[value=approvePublish]').length,1)
  assert.equal(card('.ar-options .ar-ok').length,0)
 }
}

test('Статьи · священник правит и публикует за один шаг, снимает только администратор',async t=>{
 const {origin,call,login,dir}=await local(t)
 const source=JSON.parse(readFileSync(new URL('../project/next/family.json',import.meta.url),'utf8')).find(a=>a.id==='101')
 const {id,path,topic}=source,card='articles?id='+id
 const owner=await login()
 checkBatch(dir,packets)
 assert.equal(owner.list('.ar-ok').length,0)
 for(const {batch} of packets)await checkCards(owner,batch)
 if(!packets.length)assert.equal(owner.list('.ar-row').length,0)
 const ids=owner.list('form.ar-all [name=ids]').val()
 assert.deepEqual(ids.split(',').map(Number).sort((a,b)=>a-b),Array.from({length:124},(_,i)=>i+1))
 const batch={op:'import',batch:'all',ids}
 await owner.post(batch)
 await owner.post(batch,400)
 const email='priest@example.test'
 async function staff(email,rights){
  const password=randomUUID()
  await owner.post({email,role:'staff',password,rights},303,'users')
  return login(email,password)
 }
 const priest=await staff(email,'priestArticles'),publisher=await staff('release@example.test','publishArticles')
 assert.equal(priest.list('.ar-summary strong').text(),String(124+privateItems.length))
 assert.equal(priest.list('.ar-import').length,0)
 await priest.post(batch,403)
 const before=await priest.get(card)
 assert.equal(before('button[value=approvePublish]').length,1)
 assert.equal(before('form.ar-review [name=body]').val(),source.body)
 assert.ok(before('.ar-who').text().includes('нет отметок'))
 assert.ok(before('body').text().includes(source.question))
 const mark={op:'read',id,rev:1,actor:'wrong@example.test'}
 await priest.post(mark)
 await priest.post(mark)
 const read=await priest.get('articles?filter=read&sort=topic&topic='+topic)
 assert.equal(read('.ar-row').length,1)
 assert.equal(read('.ar-row').text().split(email).length,2)
 assert.equal((await publisher.get('articles?filter=read'))('.ar-row').length,0)
 const edit={op:'approvePublish',id,rev:1,title:source.title,answer:source.answer,seo:source.seo,
  body:source.body+'\n\n**Узор из васильков**',author:'Учебный автор',reviewer:'Учебная подпись',
  sourceNote:'Закрытый источник',rightsNote:'Закрытое основание',responsible:'Закрытый сотрудник',
  comment:'Закрытый комментарий',verified:'yes',rightsOK:'yes',linksOK:'yes',reviewDate:'2099-12-30'}
 await publisher.post(edit,403)
 await priest.post({...edit,csrf:'wrong'},403)
 for(const field of ['verified','rightsOK','linksOK','reviewer'])await priest.post({...edit,[field]:''},400)
 assert.equal((await call(path)).status,404)
 assert.ok(!(await (await call('/materials/')).text()).includes(path))
 await priest.post(edit)
 await priest.post(edit,400)
 const privateNotes=[source.question,source.basis,email,edit.sourceNote,edit.rightsNote,edit.comment,edit.responsible]
 const publicPage=async url=>{
  const response=await call(url)
  assert.equal(response.status,200,url)
  assert.equal(response.headers.get('x-robots-tag'),'noindex')
  const html=await response.text()
  for(const note of privateNotes)assert.ok(!html.includes(note),'В публичной странице есть данные редакции · '+url)
  return load(html)
 }
 const article=await publicPage(path)
 assert.equal(article('h1').text(),source.title)
 assert.equal(article('.km-text strong').last().text(),'Узор из васильков')
 assert.ok(article('.km-by').text().includes(edit.reviewer))
 assert.equal(article('[rel=canonical]').attr('href'),origin+path)
 const search='/materials/?q='+encodeURIComponent(source.title)
 for(const url of ['/materials/',search,'/materials/topic/'+topic+'/']){
  const page=await publicPage(url)
  assert.equal(page('.km-result[href="'+path+'"] h3').text(),source.title)
 }
 assert.equal((await call('/sitemap-articles.xml')).status,404)
 assert.equal((await call('/project/next/family.json')).status,404)
 const approved=await priest.get('articles?filter=approved')
 assert.equal(approved('.ar-row .ar-ok').text(),'Согласована')
 assert.ok(approved('.ar-row').text().includes(email))
 const token=(await owner.get(card))('form:has([value=withdraw]) [name=token]').val()
 assert.ok(token)
 const remove={id,op:'withdraw',token,role:'admin',primary:'true',withdrawArticles:'yes'}
 for(const user of [priest,publisher]){
  assert.equal((await user.get(card))('[value=withdraw]').length,0)
  await user.post(remove,403)
  await user.post({...remove,op:'revoke',online:token,rev:2,confirm:'yes'},403)
 }
 await priest.post({...edit,op:'save',rev:2,title:'Черновое название',body:'Новые правки пока закрыты'})
 await priest.post(mark,400)
 const draft=await priest.get(card)
 assert.equal(draft('.ar-review [name=rev]').val(),'3')
 assert.ok(!draft('.ar-who').text().includes(email))
 assert.ok((await priest.get(card+'&version=2'))('.ar-who').text().includes(email))
 assert.equal((await publicPage(path))('h1').text(),source.title)
 assert.equal((await publicPage('/materials/'))('.km-result[href="'+path+'"] h3').text(),source.title)
 await owner.post({id,op:'withdraw',token})
 assert.equal((await call(path)).status,404)
 for(const url of ['/materials/',search])assert.equal((await publicPage(url))('.km-result[href="'+path+'"]').length,0)

 // Exercise the parallel publication route with an existing live issue.
 const series='articles/series',issue='/materials/?edition=V01'
 for(const [rev,action] of ['save','check','approve','publish'].entries()){
  await owner.post({id:'V01',rev,action,date:'2020-01-01',body:'Учебный выпуск',confirm:'yes'},303,series)
 }
 const withdraw={action:'withdraw',id:'V01',rev:4,confirm:'yes'}
 await publisher.post(withdraw,403,series)
 assert.ok((await publicPage(issue))('body').text().includes('Учебный выпуск'))
 await priest.post(withdraw,403,series)
 const update={id:'V01',rev:4,date:'2020-02-01',action:'approvePublish',body:'Новый выпуск',confirm:'yes'}
 const cardIssue=series+'?id=V01'
 assert.equal((await priest.get(cardIssue))('[value=withdraw]').length,0)
 await publisher.post(update,403,series)
 await priest.post({...update,date:'2099-12-29'},400,series)
 await priest.post({...update,confirm:''},400,series)
 await priest.post({...update,action:'save'},303,series)
 await priest.post(update,409,series)
 assert.equal((await priest.get(series+'?f=правки'))('article').length,1)
 assert.equal((await priest.get(series+'?find=v01'))('article').length,1)
 const draftIssue=await priest.get(cardIssue)
 assert.equal(draftIssue('[value=approvePublish]').length,1)
 assert.equal(draftIssue('textarea').val(),'Новый выпуск')
 assert.ok((await publicPage(issue))('body').text().includes('Учебный выпуск'))
 assert.ok(!(await publicPage(issue))('body').text().includes('Новый выпуск'))
 await priest.post({...update,body:'Новый выпуск с правками',rev:5},303,series)
 assert.equal((await priest.get(series+'?f=правки'))('article').length,0)
 assert.ok((await publicPage(issue))('body').text().includes('Новый выпуск с правками'))
 await priest.post({...update,rev:6,action:'return'},303,series)
 assert.ok((await publicPage(issue))('body').text().includes('Новый выпуск с правками'))
 await priest.post({...withdraw,rev:7},403,series)
 await owner.post({...withdraw,rev:7},303,series)
 assert.equal((await call(issue)).status,404)
})

test('Выпуски · личное чтение версии, отдельное согласование и перенос даты',async t=>{
 const {login,call,dir}=await local(t,false,false)
 const owner=await login(),email='reader@example.test',password=randomUUID()
 await owner.post({email,password,rights:'articles',role:'staff'},303,'users')
 const reader=await login(email,password)
 const db=new DatabaseSync(join(dir,'kim.sqlite'),{readOnly:true})
 t.after(()=>db.close())
 const id='V01',route='articles/series',card=route+'?id='+id
 const mark={id,action:'read',rev:0,actor:'wrong@example.test'}
 const reads=()=>db.prepare('SELECT version,actor,stamp FROM series_reads WHERE id=? ORDER BY version,stamp,actor').all(id)
 const count=async(user,filter)=>(await user.get(route+'?f='+filter+'&find='+id))('article').length
 const unread='articles/desk?type=series&filter=unread'
 const fragment=db.prepare('SELECT body FROM series_work WHERE id=?').get(id).body.slice(0,75)
 async function checkDesk(user,total,show){
  const today=await user.get('today')
  const link='.review-summary .review-group[data-kind=series] a[href="/admin/'+unread+'"] b'
  assert.equal(today(link).text(),String(total))
  const desk=await user.get(unread)
  assert.equal(desk('article.review-item').length,total)
  assert.equal(desk('article.review-item a[href="/admin/'+card+'"]').length,Number(show))
  assert.ok(!desk('body').text().includes(fragment)&&!today('body').text().includes(fragment))
 }
 assert.equal((await reader.get(route))('article').length,52)
 assert.equal((await reader.get(card))('button[value=read]').length,1)
 assert.equal(await count(reader,'unread'),1)
 assert.equal(await count(reader,'read'),0)
 await checkDesk(reader,19,true)
 assert.deepEqual(reads(),[])
 await reader.post({...mark,csrf:''},403,route)
 await reader.post({...mark,id:'W06'},400,route)
 await reader.post(mark,303,route)
 const first=reads()
 assert.equal(first.length,1)
 assert.equal(first[0].actor,email)
 assert.equal(first[0].version,1)
 assert.ok(first[0].stamp>0)
 assert.equal(await count(reader,'read'),1)
 assert.equal(await count(reader,'unread'),0)
 assert.equal(await count(owner,'unread'),1)
 await checkDesk(reader,18,false)
 await checkDesk(owner,19,true)
 assert.ok((await owner.get(card))('.series-readers').text().includes(email))
 const byReader=route+'?find='+encodeURIComponent(email)
 assert.equal((await owner.get(byReader))('article').length,1)
 const queue=await reader.get(card+'&f=unread&s=V&sort=title')
 const nextIssue=queue('.series-tools a[href^="?id="]').attr('href')
 assert.ok(nextIssue)
 const params=new URLSearchParams(nextIssue)
 assert.match(params.get('id'),/^V\d\d$/)
 assert.notEqual(params.get('id'),id)
 assert.ok((await reader.get(route+nextIssue))('.series-editor textarea').val().trim())
 assert.equal(params.get('f'),'unread')
 assert.equal(params.get('s'),'V')
 assert.equal(params.get('sort'),'title')
 await reader.post(mark,303,route)
 assert.deepEqual(reads(),first)
 assert.equal(await count(owner,'согласовано'),0)
 assert.equal((await call('/materials/?edition='+id)).status,404)
 await owner.post({id,action:'check',rev:0},303,route)
 assert.deepEqual(reads(),first)
 await owner.post({id,action:'approve',rev:1},303,route)
 assert.equal(await count(owner,'read'),1)
 assert.equal(await count(reader,'согласовано'),1)
 assert.equal(reads().length,2)
 const approved=await owner.get(card)
 const body=approved('.series-editor textarea').val()
 await owner.post({id,action:'save',rev:2,body,date:'2099-12-01'},303,route)
 await reader.post({...mark,rev:2},409,route)
 assert.equal(await count(reader,'unread'),1)
 await checkDesk(reader,19,true)
 assert.equal(await count(owner,'согласовано'),0)
 assert.equal((await owner.get(byReader))('article').length,0)
 const next=await owner.get(card)
 assert.ok(!next('.series-readers').text().includes(email))
 assert.ok(next('.series-history').text().includes(email))
 assert.equal(reads().length,2)
})

test('Выпуски · восстановление в новый черновик сохраняет адрес, публичный текст и прежние отметки',async t=>{
 const {login,call,dir}=await local(t,false,false)
 const owner=await login()
 async function employee(email,rights){
  const password=randomUUID()
  await owner.post({email,password,rights,role:'staff'},303,'users')
  return login(email,password)
 }
 const author='editor@example.test',witness='reader@example.test'
 const priest=await employee(author,'priestArticles'),reader=await employee(witness,'articles')
 const db=new DatabaseSync(join(dir,'kim.sqlite'),{readOnly:true})
 t.after(()=>db.close())
 const id='V02',route='articles/series',card=route+'?id='+id,url='/materials/?edition='+id
 const draft={id,action:'save',rev:0,body:'Учебный текст до согласования',date:'2020-03-01'}
 const release={id,action:'approvePublish',rev:1,body:'Учебный выпуск для просмотра',date:'2020-03-02',confirm:'yes'}
 const restore={id,action:'restore',rev:2,version:2,confirm:'yes'}
 const versions=()=>db.prepare('SELECT version FROM series_versions WHERE id=? ORDER BY version').all(id).map(v=>v.version)
 await priest.post(draft,303,route)
 await reader.post({id,action:'read',rev:1},303,route)
 await priest.post({...release,confirm:''},400,route)
 assert.deepEqual(versions(),[1,2])
 assert.equal(db.prepare('SELECT count(*) n FROM series_reads WHERE id=? AND actor=?').get(id,author).n,0)
 await priest.post(release,303,route)
 const published=await owner.get(card)
 assert.ok(published('.series-readers').text().includes(author))
 assert.ok(!published('.series-readers').text().includes(witness))
 assert.ok(published('.series-history').text().includes(witness))
 assert.ok(published('.series-history button[value=restore]').length)
 assert.equal((await reader.get(card))('button[value=restore]').length,0)
 await reader.post(restore,403,route)
 await priest.post({...restore,csrf:'wrong'},403,route)
 await priest.post({...restore,rev:1},409,route)
 await priest.post({...restore,version:99},400,route)
 await priest.post({...restore,confirm:''},400,route)
 assert.deepEqual(versions(),[1,2,3])
 await priest.post({...restore,body:'Посторонняя правка',date:'2099-12-31'},303,route)
 await priest.post(restore,409,route)
 await priest.post({...restore,rev:3},400,route)
 assert.deepEqual(versions(),[1,2,3,4])
 const restored=await owner.get(card)
 assert.equal(restored('.series-editor textarea').val(),draft.body)
 assert.equal(restored('.series-editor input[name=date]').val(),draft.date)
 assert.equal(db.prepare('SELECT count(*) n FROM series_reads WHERE id=? AND version=4').get(id).n,0)
 assert.equal(db.prepare('SELECT reviewer FROM series_work WHERE id=?').get(id).reviewer,'')
 assert.equal(db.prepare('SELECT version FROM series_public WHERE id=?').get(id).version,3)
 const edits=db.prepare('SELECT version,editor,editedAt FROM series_versions WHERE id=? AND version>1 ORDER BY version').all(id)
 assert.ok(edits.every(row=>row.editor===author&&row.editedAt>0))
 const past=db.prepare('SELECT version,actor FROM series_reads WHERE id=? ORDER BY version').all(id)
 assert.deepEqual(past.map(r=>[r.version,r.actor]),[[2,witness],[3,author]])
 for(const path of [url,'/materials/']){
  const response=await call(path)
  assert.equal(response.status,200)
  assert.match(response.headers.get('x-robots-tag'),/noindex/)
  const html=await response.text()
  if(path===url)assert.ok(html.includes(release.body))
  assert.ok(!html.includes(draft.body))
  assert.ok(!html.includes(author)&&!html.includes(witness))
 }
})

test('Статьи · загрузка подборки через форму проверяет доступ, CSRF, состав и повтор',async t=>{
 const {login,dir,call}=await local(t,false,false)
 const owner=await login()
 const employee=async rights=>{
  const email=rights+'@example.test',password=randomUUID()
  await owner.post({email,role:'staff',password,rights},303,'users')
  return login(email,password)
 }
 const editor=await employee('editArticles'),priest=await employee('priestArticles')
 const form='form[action="/admin/articles/drafts"]'
 assert.equal(editor.list(form+' [name=packet][type=file]').length,1)
 assert.equal(priest.list(form).length,0)
 const packet=packets.length?readFileSync(packets[0].file):'[]'
 await priest.upload(packet,403)
 await editor.upload(packet,403,'wrong')
 await editor.upload('{',400)
 await editor.upload('[]',400)
 checkBatch(dir)
 const loaded=[]
 for(const item of [...packets].reverse()){
  const data=readFileSync(item.file)
  await editor.upload(Buffer.concat([data,Buffer.from(' ')]),400)
  checkBatch(dir,loaded)
  await editor.upload(data,303)
  loaded.push(item)
  checkBatch(dir,loaded)
  await checkCards(priest,item.batch)
  await editor.upload(data,400)
  checkBatch(dir,loaded)
  const refreshed=await editor.get()
  assert.equal(refreshed(form).length,Number(loaded.length<draftBatches.length))
  assert.equal((await call('/'+item.batch.name)).status,404)
 }
})

test('Статьи · запуск для обслуживания не пополняет восстановленную базу',async t=>{
 const {dir}=await local(t,true)
 checkBatch(dir)
})

test('Статьи · рабочие тексты, вопросы и загрузка подборки отсутствуют в статическом демо',()=>{
 const demo=['views.js','index.html','demo.js'].map(file=>readFileSync(new URL('../docs/admin/'+file,import.meta.url),'utf8')).join('\n')
 assert.ok(!demo.includes('/admin/articles/drafts'))
 const cards=['family','care','parish'].flatMap(name=>JSON.parse(readFileSync(new URL('../project/next/'+name+'.json',import.meta.url),'utf8')))
 for(const {file,batch} of packets){
  const extra=JSON.parse(readFileSync(file,'utf8'))
  assert.deepEqual(extra.map(a=>a.id).sort(),Array.from({length:batch.count},(_,i)=>String(i+batch.start)))
  cards.push(...extra)
 }
 for(const a of cards){
  for(const text of [a.title,a.path,a.answer,a.body.slice(0,60),a.basis,a.question])assert.ok(!demo.includes(text),a.id)
 }
})
