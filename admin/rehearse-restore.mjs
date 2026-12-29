// Run from the checkout root: node admin/rehearse-restore.mjs
// Optional private files are supplied only to the initial test database.
import fs from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {load} from 'cheerio'
import {createSet,verifySet,restoreSet} from './recovery-set.mjs'
import {checkOrigin} from './check-origin.mjs'
import {revision} from './privacy.mjs'
import {sourceReview} from './source-review.mjs'
import {draftBatches} from './article-proposals.mjs'
import {packets,privateItems,privateBriefs} from './check-packets.mjs'
import {once} from 'node:events'
import {spawn,execFileSync} from 'node:child_process'
import {createHash,randomBytes} from 'node:crypto'
import {DatabaseSync,backup} from 'node:sqlite'
import {createServer} from 'node:net'
import assert from 'node:assert/strict'
const admin=import.meta.dirname
const originals=new Map(privateItems.map(doc=>[doc.id,doc]))
const planCount=124,expectedCount=planCount+originals.size
const key=randomBytes(32).toString('hex'),password=randomBytes(20).toString('hex')
const contact='sample@example.test',draft={topic:'family',subject:'Пробный выпуск',body:'Только для проверки'}
const root=fs.mkdtempSync(join(tmpdir(),'kim-rehearsal-'))
const mkdir=path=>{fs.mkdirSync(path,{recursive:true});return path}
const source=mkdir(join(root,'original')),archive=join(root,'archive'),latest=join(root,'latest'),target=join(root,'empty')
const guard=join(root,'local.mjs')
fs.writeFileSync(guard,`import net from 'node:net'
function deny(){throw Error('No external network in the rehearsal')}
net.Socket.prototype.connect=deny
globalThis.fetch=deny
`)
let children=[]
const sha=path=>createHash('sha256').update(fs.readFileSync(path)).digest('hex')
const snapshotNames=path=>fs.readdirSync(join(path,'backups')).filter(n=>n.endsWith('.sqlite')).sort()
const letters=path=>fs.existsSync(join(path,'outbox'))?fs.readFileSync(join(path,'outbox'),'utf8').trim().split('\n').map(l=>JSON.parse(l)):[]
function verify(path,digest){
 assert.equal(sha(path),digest,'Bad file digest')
 if(!path.endsWith('.sqlite'))return
 const db=new DatabaseSync(path,{readOnly:true})
 try{assert.equal(db.prepare('pragma integrity_check').get().integrity_check,'ok')}
 finally{db.close()}
}
function state(path){
 const db=new DatabaseSync(path,{readOnly:true})
 try{
  return ['select count(*) n from optins where topic=\'news\'','select count(*) n from optins where topic=\'family\'','select count(*) n from receipt where topic=\'news\'','select count(*) n from delivery where status=\'accepted\''].map(q=>db.prepare(q).get().n)
 }finally{db.close()}
}
const exerciseText='Проверка восстановления черновика'
function verifyDrafts(dir){
 const db=new DatabaseSync(join(dir,'kim.sqlite'),{readOnly:true})
 try{
  const rows=db.prepare('SELECT id,rev,stage,doc FROM article_versions ORDER BY id,rev').all()
  const plan=rows.filter(row=>row.rev===1&&!originals.has(row.id)).sort((a,b)=>Number(a.id)-Number(b.id))
  for(const batch of draftBatches){
   const marker=db.prepare('SELECT v FROM settings WHERE k=?').get(batch.receipt)
   if(packets.some(packet=>packet.batch===batch)){
    const mark=JSON.parse(marker.v)
    assert.ok(mark.done&&mark.added===batch.count)
   }else assert.equal(marker,undefined)
  }
  if(originals.size){
   const extra=rows.filter(row=>originals.has(row.id))
   assert.equal(extra.length,originals.size)
   const briefs=new Map(db.prepare('SELECT id,doc FROM article_briefs').all().map(row=>[row.id,row.doc]))
   for(const {id,rev,doc} of extra){
    assert.equal(rev,1)
    // Keep private drafts and editorial notes out of assertion diagnostics.
    assert.ok(doc===JSON.stringify(originals.get(id)),'Проверьте текст материала '+id)
    assert.ok(briefs.has(id)&&briefs.get(id)===JSON.stringify(privateBriefs.get(id)),'Проверьте пометки к материалу '+id)
   }
  }
  assert.equal(plan.length,planCount)
  for(const [i,row] of plan.entries()){
   assert.equal(row.id,String(i+1).padStart(2,'0'))
   const doc=JSON.parse(row.doc)
   assert.ok(doc.id===row.id&&doc.title&&doc.body)
   if(Number(row.id)<=100)assert.ok(sourceReview(doc)?.matches,'Повторите сверку материала '+row.id)
  }
  assert.equal(rows.length,expectedCount+1)
  assert.ok(rows.every(row=>row.stage==='draft'))
  const update=JSON.parse(rows.find(row=>row.id==='11'&&row.rev===2).doc)
  assert.equal(update.body,exerciseText)
  assert.equal(sourceReview(update).matches,false)
  assert.ok(!update.sourceBy&&!update.rightsBy&&!update.reviewer&&!update.permit)
  assert.equal(db.prepare('SELECT count(*) n FROM article_releases').get().n,0)
  return createHash('sha256').update(JSON.stringify(rows)).digest('hex')
 }finally{db.close()}
}
async function registry(dir,dest){
 const db=new DatabaseSync(join(dir,'subscriptions.sqlite'),{readOnly:true})
 try{await backup(db,dest)}finally{db.close()}
 verify(dest,sha(dest))
}
const albumTitle='Учебный закрытый альбом'
const captions=['Второй снимок','Обложка','Первый снимок']
async function addAlbum(app){
 const form=new FormData()
 form.set('csrf',app.csrf)
 form.set('title',albumTitle)
 form.set('kind','album')
 form.set('cover','1')
 form.set('pictures',JSON.stringify([1,2,0].map((file,i)=>({file,alt:captions[i]}))))
 for(const name of ['seal-red.webp','seal-gold.webp','event-choir.webp']){
  form.append('photo',new Blob([fs.readFileSync(join(admin,'../docs/assets/img',name))]),name)
 }
 assert.equal((await app.call('/admin/events',form)).status,303)
}

async function verifyAlbum(dir,app){
 const db=new DatabaseSync(join(dir,'kim.sqlite'),{readOnly:true})
 let album
 try{
  const rows=db.prepare("SELECT doc FROM items WHERE json_extract(doc,'$.kind')='album'").all()
  assert.equal(rows.length,1)
  album=JSON.parse(rows[0].doc)
 }finally{db.close()}
 assert.equal(album.published,false)
 assert.equal(album.title,albumTitle)
 assert.deepEqual(album.photos.map(p=>p.alt),captions)
 assert.equal(album.cover,1)
 assert.equal(album.image,album.photos[1].image)
 assert.equal(album.alt,captions[1])
 assert.equal(new Set(album.photos.map(p=>p.image)).size,3)
 for(const {image} of album.photos){
  assert.match(image,/^\/media\/[a-f0-9]{64}$/)
  const privatePath=image.replace('/media/','/admin/image/')
  const saved=await app.call(privatePath)
  assert.equal(saved.status,200)
  assert.equal(createHash('sha256').update(Buffer.from(await saved.arrayBuffer())).digest('hex'),image.slice(7))
  for(const [path,status] of [[image,404],[privatePath,303]]){
   const response=await fetch(app.base+path,{redirect:'manual',signal:AbortSignal.timeout(10000)})
   assert.equal(response.status,status)
   await response.body?.cancel()
  }
 }
 for(const path of ['/','/events.html'])assert.ok(!(await app.get(path)).includes(albumTitle))
 return album
}

async function boot(path){
 const s=createServer()
 s.listen(0,'127.0.0.1')
 await once(s,'listening')
 const port=String(s.address().port)
 await new Promise(resolve=>s.close(resolve))
 const base='http://127.0.0.1:'+port
 const child=spawn(process.execPath,['--import',guard,'--import','./mock-mail.mjs','server.mjs'],{
  cwd:admin,stdio:['ignore','pipe','inherit'],
  env:{KIM_FORMS_REVISION:revision,KIM_DATA:path,KIM_ORIGIN:base,PORT:port,KIM_PASSWORD:password,KIM_KEY:key,
   SMTP_HOST:'localhost',SMTP_USER:'test',SMTP_PASS:'test',SMTP_FROM:'site@example.test'}
 })
 children.push(child)
 const msg=await Promise.race([once(child.stdout,'data'),once(child,'exit').then(()=>{throw Error('Startup failed')})])
 assert.equal(msg[0].toString().trim(),base+'/admin/')
 let cookie='',csrf=''
 const call=async(route,body)=>{
  assert.equal(new URL(route,base).origin,base)
  return fetch(base+route,{redirect:'manual',signal:AbortSignal.timeout(10000),headers:{cookie,origin:base},method:body?'POST':'GET',body})
 }
 const get=async route=>{const r=await call(route);assert.equal(r.status,200);return r.text()}
 const form=async (route,fields,expected=303)=>{const r=await call('/admin/'+route,new URLSearchParams({csrf,...fields}));assert.equal(r.status,expected,route);return r}
 cookie=(await form('login',{password})).headers.get('set-cookie').split(';')[0]
 csrf=load(await get('/admin/contacts'))('[name=csrf]').val()
 assert.ok(csrf)
 async function issue(expected){
  await form('contacts/issue',{action:'preview',...draft})
  const html=await get('/admin/contacts')
  if(expected===403)assert.ok(html.includes('Новых получателей для этого выпуска нет.'))
  const nonce=load(html)('[name=nonce]').val()
  assert.ok(nonce)
  await form('contacts/issue',{action:'send',nonce,confirm:'yes'},expected)
 }
 return {get,call,form,issue,csrf,child,base}
}
async function stop(c){
 if(c.exitCode===null&&c.signalCode===null){
  const done=once(c,'exit');c.kill();await done
 }
}
try{
 for(const {file,batch} of packets)fs.copyFileSync(file,join(source,batch.name))
 const original=await boot(source)
 const sub=new URLSearchParams({email:contact,source:'merch',adult:'yes',consent:revision,topic:'news'})
 sub.append('topic','family')
 assert.equal((await original.call('/subscribe',sub)).status,200)
 const confirm=new URL(letters(source).at(-1).text.split('\n').at(-1)).pathname
 assert.equal((await original.call(confirm,new URLSearchParams())).status,200)
 const csv=await original.get('/admin/contacts.csv')
 assert.ok(csv.includes(contact))
 const stale=join(root,'stale.sqlite')
 await registry(source,stale)
 assert.deepEqual(state(stale),[1,1,0,0])
 await original.form('build',{action:'fund',goal:200,raised:100})
 const form=new FormData()
 form.set('csrf',original.csrf);form.set('title','Тестовое изображение')
 form.set('photo',new Blob([fs.readFileSync(join(admin,'../docs/assets/img/emblem-small.webp'))]),'test.webp')
 assert.equal((await original.call('/admin/events',form)).status,303)
 const item=load(await original.get('/admin/events'))('a.row').first()
 const image=item.find('img').attr('src')
 assert.ok(image.startsWith('/admin/image/'))
 const img=await original.call(image)
 assert.equal(img.status,200)
 const bytes=Buffer.from(await img.arrayBuffer())
 assert.ok(bytes.length>100)
 await addAlbum(original)
 const album=await verifyAlbum(source,original)
 const narration='narration/01-text-'+'a'.repeat(64)+'.mp3'
 mkdir(join(source,'narration'));fs.writeFileSync(join(source,narration),randomBytes(1024))
 // The temporary database contains one extra, unapproved revision. Check it
 // separately from the verified source texts so restoration cannot mask edits.
 const cards=load(await original.get('/admin/articles'))
 const ids=cards('form.ar-all [name=ids]').val()
 await original.form('articles',{op:'import',batch:'all',ids})
 await original.form('articles',{op:'save',id:'11',rev:'1',title:'Тестовая редакция',body:exerciseText})
 const draftDigest=verifyDrafts(source)
 await original.form('backups',{})
 const file=join(source,'backups',snapshotNames(source).at(-1))
 const expected=fs.readFileSync(file+'.sha256','utf8').trim()
 verify(file,expected)
 assert.match(await original.get('/admin/backups'),/Исправна/)
 const first=await createSet(source,archive,'a'.repeat(40))
 assert.deepEqual(state(join(archive,'subscriptions.sqlite')),[1,1,0,0])
 // The unsubscribe and accepted delivery occur AFTER the main recovery point.
 assert.equal((await original.call(csv.match(/\/unsubscribe\/[a-f0-9]+/)[0],new URLSearchParams())).status,200)
 await original.issue(303)
 assert.equal(letters(source).length,2)
 await createSet(source,latest,'b'.repeat(40))
 const ledger=join(latest,'subscriptions.sqlite')
 assert.deepEqual(state(ledger),[0,1,1,1])
 const current=await verifySet(latest)
 assert.ok(current.ledgerAt>first.ledgerAt)
 await assert.rejects(restoreSet(latest,archive,target),/older/)
 const ageMs=Date.now()-Number(snapshotNames(source).at(-1).split('.')[0])
 // Corrupt only disposable source snapshots, never the recovery set.
 fs.appendFileSync(file,'!')
 assert.throws(()=>verify(file,expected),/Bad file digest/)
 assert.match(await original.get('/admin/backups'),/Контрольная сумма не совпала/)
 const damaged=join(root,'broken.sqlite')
 fs.copyFileSync(ledger,damaged)
 fs.truncateSync(damaged,128)
 assert.throws(()=>verify(damaged,current.files['subscriptions.sqlite'].sha256),/Bad file digest/)
 assert.throws(()=>verify(damaged,sha(damaged)))
 await stop(original.child)
 const drill=JSON.parse(execFileSync(process.execPath,['recovery-set.mjs','drill',archive,latest,root],{cwd:admin,env:{KIM_KEY:key},encoding:'utf8'}))
 assert.equal(drill.ok,true)
 assert.equal(drill.keyCheck,'verified')
 assert.ok(!fs.readdirSync(root).some(n=>n.startsWith('kim-drill-')))
 const start=performance.now()
 const restored=await restoreSet(archive,latest,target)
 assert.equal(restored.release,first.release)
 assert.equal(restored.ledgerAt,current.ledgerAt)
 for(const batch of draftBatches)assert.equal(fs.existsSync(join(target,batch.name)),false)
 const mirror=await boot(target)
 assert.equal(verifyDrafts(target),draftDigest)
 const restoredDesk=load(await mirror.get('/admin/articles'))
 assert.equal(restoredDesk('.ar-summary strong').text(),String(expectedCount))
 assert.equal(restoredDesk('.ar-pages a').length,Math.ceil(expectedCount/25))
 const article=load(await mirror.get('/admin/articles?id=11'))
 assert.equal(article('textarea[name=body]').val(),exerciseText)
 assert.equal(article('[data-source-review] [role=alert]').length,1)
 assert.equal(article('[value=publish],[value=schedule]').length,0)
 assert.ok(!(await mirror.get('/materials/')).includes(exerciseText))
 assert.match(await mirror.get('/'),/50%/)
 const photo=await mirror.call(image)
 assert.equal(photo.status,200)
 assert.ok(bytes.equals(Buffer.from(await photo.arrayBuffer())))
 assert.deepEqual(await verifyAlbum(target,mirror),album)
 assert.equal(sha(join(target,narration)),first.files[narration].sha256)
 assert.ok(!(await mirror.get('/admin/contacts.csv')).includes(contact))
 assert.ok((await mirror.get('/admin/contacts.csv?topic=family')).includes(contact))
 assert.equal(letters(target).length,0)
 await mirror.issue(403)
 assert.equal(letters(target).length,0)
 assert.deepEqual(state(join(target,'subscriptions.sqlite')),[0,1,1,1])
 const probe=await checkOrigin(mirror.base)
 assert.ok(probe.ok,JSON.stringify(probe.results.filter(r=>r.errors.length)))
 const front=await mirror.call('/')
 assert.equal(front.headers.get('x-robots-tag'),'noindex')
 assert.equal((await mirror.call('/sitemap.xml')).status,404)
 console.log(JSON.stringify({ok:true,originChecks:probe.results.length,snapshotAgeMs:ageMs,restoreAndCheckMs:Math.round(performance.now()-start),
  sqliteFiles:2,offlineDrill:drill.keyCheck,olderLedgerRejected:true,verifiedDrafts:expectedCount,newDrafts:originals.size,draftUpdates:1,articleReleases:0,photoBytes:bytes.length,privateAlbumPhotos:album.photos.length,narrationSampleBytes:1024,unsubscribed:1,active:1,priorDelivery:1,
  restoredOutbox:0,repeatStatus:403,damagedFilesRejected:2,indexing:false}))
}finally{
 for(const child of children)await stop(child)
 fs.rmSync(root,{recursive:true,force:true})
}
