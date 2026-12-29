import test from 'node:test'
import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {copyFileSync,mkdirSync,mkdtempSync,readdirSync,rmSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {DatabaseSync} from 'node:sqlite'
import {articles} from './articles.mjs'
import {draftBatches} from './article-proposals.mjs'
import {packets} from './check-packets.mjs'

function fixture(t){
 const root=mkdtempSync(join(tmpdir(),'kim-prepare-'))
 t.after(()=>rmSync(root,{recursive:true,force:true}))
 const data=join(root,'data'),input=join(root,'private')
 mkdirSync(data)
 mkdirSync(input)
 for(const {file,batch} of packets)copyFileSync(file,join(input,batch.name))
 function inspect(work,snapshot){
  const db=new DatabaseSync(join(data,snapshot||'kim.sqlite'),{readOnly:!!snapshot})
  try{return work(db)}finally{db.close()}
 }
 function run(status,options={}){
  const result=spawnSync(process.execPath,['prepare-editorial.mjs'],{
   cwd:import.meta.dirname,encoding:'utf8',timeout:30000,
   env:{KIM_DATA:data,KIM_DRAFTS_DIR:input,...options}
  })
  assert.ifError(result.error)
  assert.equal(result.status,status,result.stderr)
  return status?result.stderr:JSON.parse(result.stdout)
 }
 return {run,inspect,input,data}
}

function setting(db,k,value){
 db.exec('CREATE TABLE IF NOT EXISTS settings(k TEXT PRIMARY KEY,v TEXT NOT NULL)')
 db.prepare('INSERT INTO settings VALUES(?,?)').run(k,JSON.stringify(value))
}

test('Подготовка редакции · без полной пары файлов изменения не сохраняются',t=>{
 const {run,input,inspect}=fixture(t)
 const last=join(input,draftBatches[1].name)
 rmSync(last,{force:true})
 run(1)
 writeFileSync(last,'[]')
 run(1)
 inspect(db=>{
  for(const name of ['article_versions','article_briefs','article_releases','settings']){
   if(db.prepare('SELECT 1 FROM sqlite_schema WHERE name=?').get(name))
    assert.equal(db.prepare('SELECT count(*) n FROM '+name).get().n,0)
  }
 })
})

test('Подготовка редакции · остановка при обслуживании и разрешённой индексации',t=>{
 const {run,inspect}=fixture(t)
 assert.match(run(1,{KIM_MAINTENANCE:'1'}),/обслуживани/i)
 const seo={approvedOrigin:'https://example.test'}
 inspect(db=>setting(db,'seo',seo))
 assert.match(run(1,{KIM_ORIGIN:seo.approvedOrigin}),/индексаци/i)
 inspect(db=>{
  assert.deepEqual(JSON.parse(db.prepare("SELECT v FROM settings WHERE k='seo'").get().v),seo)
  assert.equal(articles(db,assert.ok).view({}).count,0)
 })
})

test('Подготовка редакции · отметка импорта без статей не подтверждает полноту',t=>{
 const {run,inspect}=fixture(t)
 inspect(db=>{
  articles(db,assert.ok)
  for(const batch of draftBatches)setting(db,batch.receipt,{done:true,added:batch.count,at:Date.now()})
 })
 assert.match(run(1),/неполная подборка/i)
 inspect(db=>assert.equal(articles(db,assert.ok).view({}).count,0))
})

if(packets.length===draftBatches.length){
 test('Подготовка редакции · все 200 в черновиках, повтор без файлов сохраняет правку и читателя',t=>{
  const {run,input,inspect}=fixture(t)
  const first=run(0)
  assert.equal(first.total,200)
  assert.equal(first.added,200)
  assert.equal(first.indexing,false)
  assert.equal(first.backup,false)
  const id='200',actor='Священник',body='Проверочная правка'
  const can=k=>['articles','priestArticles'].includes(k)
  inspect(db=>{
   const store=articles(db,assert.ok),{queue}=store.view({})
   assert.equal(queue.pages,8)
   assert.equal(queue.counts.pending,200)
   assert.deepEqual(queue.rows.map(r=>r.id).sort((a,b)=>a-b),Array.from({length:200},(_,i)=>String(i+1).padStart(2,'0')))
   assert.ok(queue.rows.every(r=>r.stage==='draft'&&r.rev===1&&!r.readers.length))
   assert.equal(db.prepare('SELECT count(*) n FROM article_briefs').get().n,76)
   assert.equal(db.prepare('SELECT count(*) n FROM article_releases').get().n,0)
   store.change({op:'save',rev:'1',id,body,title:'Учебный заголовок'},actor,can)
   store.change({op:'read',rev:'2',id},actor,can)
  })
  rmSync(input,{recursive:true})
  const repeat=run(0,{KIM_DRAFTS_DIR:undefined})
  assert.equal(repeat.added,0)
  assert.equal(repeat.total,200)
  assert.equal(repeat.indexing,false)
  assert.equal(repeat.backup,false)
  inspect(db=>{
   const v=articles(db,assert.ok).view({id},actor)
   assert.equal(v.current.rev,2)
   assert.equal(v.doc.body,body)
   assert.deepEqual(v.acknowledgements.map(r=>r.actor),[actor])
   assert.equal(db.prepare('SELECT count(*) n FROM article_versions').get().n,201)
   assert.equal(db.prepare('SELECT count(*) n FROM article_releases').get().n,0)
  })
 })

 test('Подготовка редакции · дополнение 124 записей из файлов в KIM_DATA с резервной копией',t=>{
  const {run,data,inspect}=fixture(t)
  for(const {file,batch} of packets)copyFileSync(file,join(data,batch.name))
  inspect(db=>{
   db.exec('PRAGMA journal_mode=WAL')
   setting(db,'seo',{approvedOrigin:null})
   const store=articles(db,assert.ok),{missing,additional}=store.view({})
   const ids=[...missing,...additional].filter(a=>Number(a.id)>0).map(a=>a.id)
   assert.equal(ids.length,124)
   store.change({op:'import',batch:'all',ids:ids.join(',')},'Редактор',k=>k==='editArticles')
  })
  const result=run(0,{KIM_DRAFTS_DIR:undefined})
  assert.equal(result.total,200)
  assert.equal(result.added,76)
  assert.equal(result.backup,true)
  assert.equal(result.indexing,false)
  const snapshots=readdirSync(data).filter(name=>/^before-editorial-.*\.sqlite$/.test(name))
  assert.equal(snapshots.length,1)
  inspect(db=>{
   assert.equal(db.prepare('PRAGMA integrity_check').get().integrity_check,'ok')
   assert.equal(db.prepare('SELECT count(*) n FROM article_versions').get().n,124)
   assert.equal(db.prepare("SELECT count(*) n FROM settings WHERE k LIKE 'drafts%'").get().n,0)
  },snapshots[0])
  inspect(db=>{
   assert.equal(db.prepare("SELECT count(*) n FROM article_versions WHERE actor='Редактор'").get().n,124)
   assert.equal(db.prepare('SELECT count(*) n FROM article_versions').get().n,200)
   assert.equal(db.prepare('SELECT count(*) n FROM article_releases').get().n,0)
  })
 })

 test('Подготовка редакции · ошибка при записи последней статьи отменяет всю загрузку',t=>{
  const {run,inspect}=fixture(t)
  inspect(db=>{
   setting(db,'seo',{approvedOrigin:null})
   articles(db,assert.ok)
   db.exec("CREATE TRIGGER stop_import BEFORE INSERT ON article_versions WHEN NEW.id='200' BEGIN SELECT RAISE(ABORT,'test_rollback'); END")
  })
  assert.match(run(1),/test_rollback/)
  inspect(db=>{
   assert.equal(db.prepare('SELECT count(*) n FROM article_versions').get().n,0)
   assert.equal(db.prepare('SELECT count(*) n FROM article_briefs').get().n,0)
   assert.deepEqual(db.prepare('SELECT k FROM settings').all().map(row=>row.k),['seo'])
  })
 })
}

if(packets.length===draftBatches.length&&process.env.KIM_TEST_SERIES){
 test('Календарь · импорт после обновления с 200 статьями, откат ошибки и запуск без файлов',t=>{
  const {run,input,inspect,data}=fixture(t)
  assert.equal(run(0).added,200)
  const file=join(input,'KiM-Series-158.json')
  writeFileSync(file,'{}')
  assert.match(run(1),/изменён/)
  copyFileSync(process.env.KIM_TEST_SERIES,file)
  inspect(db=>{
   db.exec(`CREATE TABLE series_work(id TEXT PRIMARY KEY,date TEXT,body TEXT,checked INTEGER DEFAULT 0,
    reviewer TEXT DEFAULT '',audio TEXT DEFAULT '',image INTEGER DEFAULT 0,rev INTEGER DEFAULT 0);
    INSERT INTO series_work(id,date,body,rev) VALUES('V05','2027-01-29','Правка',1);
    CREATE TRIGGER reject_update BEFORE UPDATE ON series_work WHEN NEW.id='W13' BEGIN SELECT RAISE(ABORT,'rollback_series'); END`)
  })
  assert.match(run(1),/rollback_series/)
  inspect(db=>{
   assert.equal(db.prepare('SELECT count(*) n FROM series_work').get().n,1)
   assert.equal(db.prepare('SELECT count(*) n FROM article_versions').get().n,200)
   db.exec('DROP TRIGGER reject_update')
  })
  const updated=run(0)
  assert.equal(updated.added,0)
  assert.equal(updated.backup,true)
  assert.equal(updated.series.added,32)
  assert.equal(updated.series.kept,1)
  const copies=readdirSync(data).filter(name=>name.startsWith('before-editorial-'))
  assert.equal(copies.length,2)
  inspect(db=>{
   assert.equal(db.prepare('SELECT count(*) n FROM series_work').get().n,1)
  },copies[0])
  rmSync(input,{recursive:true})
  const next=run(0)
  assert.equal(next.series,undefined)
  assert.equal(next.backup,false)
  inspect(db=>{
   assert.equal(db.prepare("SELECT count(*) n FROM series_work WHERE body<>'' AND reviewer='' AND checked=0").get().n,52)
   assert.equal(db.prepare("SELECT body FROM series_work WHERE id='V05'").get().body,'Правка')
   assert.equal(db.prepare('SELECT count(*) n FROM series_public').get().n,0)
   assert.equal(db.prepare('SELECT count(*) n FROM series_sources').get().n,32)
  })
 })
}
