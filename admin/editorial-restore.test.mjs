import test from 'node:test'
import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {randomBytes,randomUUID,createHash} from 'node:crypto'
import {copyFileSync,existsSync,mkdtempSync,mkdirSync,readdirSync,readFileSync,rmSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {DatabaseSync} from 'node:sqlite'
import {articles} from './articles.mjs'
import {worship} from './worship.mjs'
import {packets} from './check-packets.mjs'
import {decryptStored} from './backup-settings.mjs'
import {inspectStore,markReady} from './render-store.mjs'
import {createSet,restoreSet,verifySet} from './recovery-set.mjs'
import {portableBackup,portableRestore,readKey} from './workstation.mjs'

const full=packets.length===2
const child=(args,env)=>spawnSync(process.execPath,args,{cwd:import.meta.dirname,env,encoding:'utf8',timeout:30000})
const id='101',slip='DEMO-001',actor='Учебная запись',signature='Учебная подпись'
const publicEdit='Отредактированный выпуск для проверки восстановления.'
const draftEdit='Следующая закрытая правка.'

// A separate fixture keeps the original rehearsal's zero-publication guarantee.
function exercise(home,key,write){
 const db=new DatabaseSync(join(home,'kim.sqlite'))
 try{
  const editor=articles(db,assert.ok)
  if(write&&!full){
   const {missing,additional}=editor.view({})
   const ids=[...missing,...additional].filter(a=>Number(a.id)>0).map(a=>a.id).join(',')
   editor.change({op:'import',batch:'all',ids},actor,k=>k==='editArticles')
  }
  const day=JSON.parse(db.prepare("SELECT v FROM settings WHERE k='sample-notes-v1'").get().v).day
  const mail={inbox:()=>db.prepare('SELECT * FROM notes').all().map(row=>({...row,body:decryptStored(key,row.body)}))}
  const service=worship(db,mail,assert.ok)
  const group=()=>service.view(day).groups.find(g=>g.items.some(n=>n.id===slip))
  if(write){
   const {title,answer,seo,body}=editor.view({id}).doc
   const edit={id,title,answer,seo,author:'Учебный автор',reviewer:signature,body:body+'\n\n'+publicEdit,
    sourceNote:'Учебный источник',rightsNote:'Учебное основание',responsible:actor,
    verified:'yes',rightsOK:'yes',linksOK:'yes',reviewDate:'2099-12-30'}
   const update=fields=>editor.change({...edit,...fields},actor,k=>k==='priestArticles')
   update({op:'save',rev:'1'})
   update({op:'approvePublish',rev:'2'})
   update({op:'save',rev:'3',body:edit.body+'\n\n'+draftEdit})
   editor.change({op:'plan',id,rev:'4',planRev:'0',updateBy:'2099-12-30'},actor,k=>k==='articles'||k==='priestArticles')
   service.change({op:'print',day,key:group().key})
   service.change({op:'done',day,key:group().key,scope:'selected',selected:slip})
  }
  const card=editor.view({id})
  assert.equal(card.count,full?200:124)
  assert.equal(card.versions.length,4)
  assert.equal(card.task.updateBy,'2099-12-30')
  assert.ok(card.task.editedAt)
  assert.ok(card.doc.body.includes(draftEdit)&&!card.doc.reviewer)
  const releases=editor.live()
  assert.equal(releases.length,1)
  const [live]=releases
  assert.ok(live.id===id&&live.rev===3&&live.reviewer===signature&&live.checked&&live.path===card.doc.path)
  assert.ok(live.body.includes(publicEdit)&&!live.body.includes(draftEdit))
  assert.ok(editor.view({id,version:'3'}).acknowledgements.some(r=>r.actor===actor))
  assert.equal(mail.inbox().length,10)
  const entry=group().items.find(n=>n.id===slip)
  assert.ok(entry.printed&&entry.done&&entry.rite==='forty')
  assert.equal(entry.limit-entry.total,36)
  const hash=createHash('sha256')
  for(const name of ['article_versions','article_briefs','article_releases','article_reads','article_edits','article_plans','notes','intentions','readings']){
   for(const row of db.prepare('SELECT * FROM '+name+' ORDER BY rowid').iterate())hash.update(JSON.stringify(row))
  }
  hash.update(db.prepare("SELECT v FROM settings WHERE k='login'").get().v)
  return hash.digest('hex')
 }finally{db.close()}
}

async function checkPortable(root,home,key,password,snapshot){
 const parent=join(root,'copies'),destination=join(root,'new-workstation')
 const local=join(home,'local.key'),saved=join(root,'local.key'),wrong=join(root,'other.key')
 mkdirSync(parent)
 writeFileSync(local,key.toString('hex'),{flag:'wx',mode:0o600})
 copyFileSync(local,saved)
 writeFileSync(wrong,randomBytes(32).toString('hex'),{flag:'wx',mode:0o600})
 const dir=await portableBackup(home,parent,'f'.repeat(40))
 const manifest=await verifySet(dir)
 const files=readdirSync(dir).sort()
 assert.deepEqual(files,['kim.sqlite','manifest.json','subscriptions.sqlite'])
 for(const name of files){
  const bytes=readFileSync(join(dir,name))
  assert.ok(!bytes.includes(password)&&!bytes.includes(key)&&!bytes.includes(key.toString('hex')))
 }
 await assert.rejects(portableRestore(home,dir,saved),/уже существует/)
 assert.equal(exercise(home,key,false),snapshot)
 await assert.rejects(portableRestore(destination,dir,wrong),/Проверьте/)
 assert.ok(!existsSync(destination))
 await portableRestore(destination,dir,saved)
 const restored=Buffer.from(readKey(join(destination,'local.key')),'hex')
 assert.ok(restored.equals(key)&&inspectStore(destination,restored).initialized)
 assert.equal(exercise(destination,restored,false),snapshot)
 assert.deepEqual(await verifySet(dir),manifest)
}

test('Восстановление · подписанный выпуск, новая правка, печать и остаток сорокоуста без исходных файлов',async t=>{
 const root=mkdtempSync(join(tmpdir(),'kim-editorial-restore-'))
 t.after(()=>rmSync(root,{recursive:true,force:true}))
 const data=join(root,'source'),set=join(root,'archive'),target=join(root,'restored'),input=join(root,'inputs')
 const key=randomBytes(32),password=randomUUID()
 mkdirSync(input)
 const prepare=(home,count)=>{
  const result=child(['prepare-editorial.mjs'],{KIM_DATA:home,KIM_DRAFTS_DIR:input})
  assert.equal(result.status,0,'Проверка 200 материалов')
  const report=JSON.parse(result.stdout)
  assert.equal(report.added,count)
  assert.equal(report.indexing,false)
 }
 if(full){
  for(const {file,batch} of packets)copyFileSync(file,join(input,batch.name))
  prepare(data,200)
  rmSync(input,{recursive:true})
  mkdirSync(input)
 }
 // Use the application's own schema, encryption and one-time sample seeding.
 const init=child(['--input-type=module','-e',"const {server}=await import('./server.mjs?persistent');server.close()"],
  {PORT:'0',KIM_ORIGIN:'https://example.test',KIM_DATA:data,KIM_KEY:key.toString('hex'),KIM_PASSWORD:password,
   KIM_RENDER_MODE:'persistent',KIM_SAMPLE_NOTES:'1'})
 assert.equal(init.status,0,'Подготовка учебной базы')
 const snapshot=exercise(data,key,true)
 if(full){
  markReady(data)
  assert.ok(inspectStore(data,key).initialized)
 }
 const manifest=await createSet(data,set,'e'.repeat(40))
 rmSync(data,{recursive:true})
 assert.deepEqual(readdirSync(set).sort(),['kim.sqlite','manifest.json','subscriptions.sqlite'])
 const drill=k=>child(['recovery-set.mjs','drill',set,set,root],{KIM_KEY:k.toString('hex')})
 assert.equal(drill(randomBytes(32)).status,1)
 const verified=drill(key)
 assert.equal(verified.status,0)
 assert.equal(JSON.parse(verified.stdout).keyCheck,'verified')
 await restoreSet(set,set,target)
 assert.throws(()=>inspectStore(target,randomBytes(32)),/Проверьте/)
 const status=inspectStore(target,key)
 assert.ok(status.hasLogin)
 if(full){
  assert.ok(status.initialized)
  prepare(target,0)
 }
 assert.equal(exercise(target,key,false),snapshot)
 if(full){
  await checkPortable(root,target,key,password,snapshot)
  const db=new DatabaseSync(join(target,'kim.sqlite'))
  try{db.exec('DROP TABLE readings')}finally{db.close()}
  assert.throws(()=>inspectStore(target,key),/Проверьте/)
 }
 assert.deepEqual(await verifySet(set),manifest)
})
