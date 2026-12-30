import test from 'node:test'
import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {randomBytes,randomUUID} from 'node:crypto'
import {copyFileSync,cpSync,existsSync,mkdtempSync,mkdirSync,readdirSync,readFileSync,rmSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join,basename} from 'node:path'
import {DatabaseSync} from 'node:sqlite'
import {draftBatches} from './article-proposals.mjs'
import {proofStore} from './proof-store.mjs'
import {addIssues,plan} from './series-data.mjs'
import {markReady} from './render-store.mjs'
import {createSet} from './recovery-set.mjs'
import {createPortable,portableRestore,verifyPortable} from './workstation.mjs'

const release='a'.repeat(40)
const secret='Учебная закрытая правка'
const child=(args,env)=>spawnSync(process.execPath,args,{cwd:import.meta.dirname,env,encoding:'utf8',timeout:20000})

// Use the actual database schema and synthetic content, without the private packets.
function fixture(t){
 const root=mkdtempSync(join(tmpdir(),'kim-portable-'))
 t.after(()=>rmSync(root,{recursive:true,force:true}))
 const home=join(root,'Редакция'),parent=join(root,'Резервные копии')
 mkdirSync(parent)
 const key=randomBytes(32).toString('hex')
 const init=child(['--input-type=module','-e',"const {server}=await import('./server.mjs?persistent');server.close()"],
  {PORT:'0',KIM_ORIGIN:'https://example.test',KIM_DATA:home,KIM_KEY:key,KIM_PASSWORD:randomUUID(),
   KIM_RENDER_MODE:'persistent',KIM_SAMPLE_NOTES:'1'})
 assert.equal(init.status,0,'Подготовка учебной базы')
 const keyPath=join(home,'local.key')
 writeFileSync(keyPath,key,{flag:'wx',mode:0o600})
 const db=new DatabaseSync(join(home,'kim.sqlite'))
 t.after(()=>db.close())
 db.exec('BEGIN IMMEDIATE')
 const insert=db.prepare("INSERT INTO article_versions(id,rev,stage,actor,created,doc,comment) VALUES(?,1,'draft','Редактор',?,?, '')")
 for(let i=1;i<=200;i++){
  const id=String(i).padStart(2,'0')
  insert.run(id,Date.now(),JSON.stringify({id,body:secret,title:'Проверка '+id,path:'/materials/'+id+'/'}))
 }
 const seal=db.prepare('INSERT INTO settings(k,v) VALUES(?,?)')
 for(const b of draftBatches)seal.run(b.receipt,JSON.stringify({done:true}))
 const empty=db.prepare("SELECT id FROM series_work WHERE body='' AND id=?")
 addIssues(db,plan.filter(r=>empty.get(r.id)).map(({id,date})=>({id,date,body:'Учебный выпуск',links:[]})))
 const store=proofStore(db)
 seal.run('editorial-integrity-v1',JSON.stringify({done:true}))
 db.exec('COMMIT')
 const item={kind:'article',id:'01',version:1,token:'a'.repeat(64),note:secret,body:''}
 store.receive({format:'kim-feedback-1',items:[item]},[item],'Редактор')
 store.decide(store.list([item])[0].key,'review',[item],'Редактор')
 markReady(home)
 return {root,home,parent,keyPath,db,key}
}

test('Полная копия · автономная проверка с отдельным ключом не затрагивает рабочую редакцию',async t=>{
 const {root,home,parent,keyPath,db,key}=fixture(t)
 const {target,...report}=await createPortable(home,parent,release)
 assert.deepEqual(readdirSync(parent),[basename(target)])
 assert.deepEqual(readdirSync(target).sort(),['kim.sqlite','manifest.json','subscriptions.sqlite'])
 assert.equal(report.release,release)
 assert.equal(report.started,JSON.parse(readFileSync(join(target,'manifest.json'))).started)
 const c=report.counts
 assert.deepEqual([c.articles,c.articleVersions,c.series,c.seriesVersions,c.feedback,c.decisions,c.notes],[200,200,52,52,1,1,10])
 assert.ok(Number.isInteger(c.commemorations))
 const moved=join(root,'Копия после переноса'),saved=join(root,'Ключ'),wrong=join(root,'Другой ключ')
 cpSync(target,moved,{recursive:true})
 copyFileSync(keyPath,saved)
 writeFileSync(wrong,randomBytes(32).toString('hex'))
 const before=readdirSync(moved).map(name=>readFileSync(join(moved,name)))
 const version=()=>db.prepare('PRAGMA data_version').get().data_version
 const atStart=version()
 assert.deepEqual(await verifyPortable(moved,saved),report)
 await assert.rejects(verifyPortable(moved,wrong))
 const scratch=join(root,'Временная папка')
 mkdirSync(scratch)
 for(const path of [saved,wrong]){
  const result=child(['workstation.mjs','verify',moved,path],{TMPDIR:scratch,TEMP:scratch,TMP:scratch,HOME:home})
  const output=result.stdout+result.stderr
  assert.equal(result.status,path===saved?0:1)
  for(const value of [secret,root,key,release])assert.ok(!output.includes(value))
  if(path===saved)assert.match(output,/МСК[\s\S]*Статей — 200[\s\S]*Замечаний — 1[\s\S]*Записок — 10/)
  assert.deepEqual(readdirSync(scratch),[])
 }
 assert.equal(version(),atStart)
 assert.deepEqual(readdirSync(moved).map(name=>readFileSync(join(moved,name))),before)
 writeFileSync(join(moved,'kim.sqlite'),'Неисправная копия')
 await assert.rejects(verifyPortable(moved,saved))
 assert.deepEqual(await verifyPortable(target,saved),report)
})

test('Полная копия · отказ при утрате замечаний до переименования, проверки и переноса',async t=>{
 const {root,home,parent,keyPath,db}=fixture(t)
 const existing=await createPortable(home,parent,release)
 db.exec('DROP TABLE proof_feedback')
 await assert.rejects(createPortable(home,parent,release))
 assert.deepEqual(readdirSync(parent),[basename(existing.target)])
 const incomplete=join(root,'Неполная копия'),destination=join(root,'Новая редакция')
 // A valid file manifest alone does not prove that the edition is complete.
 await createSet(home,incomplete,release)
 await assert.rejects(verifyPortable(incomplete,keyPath))
 await assert.rejects(portableRestore(destination,incomplete,keyPath))
 assert.equal(existsSync(destination),false)
 assert.equal((await verifyPortable(existing.target,keyPath)).counts.feedback,1)
})
