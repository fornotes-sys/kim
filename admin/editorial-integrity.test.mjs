import test from 'node:test'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {articles} from './articles.mjs'
import {initWorship} from './worship.mjs'
import {addIssues,prepareSeries,receipt} from './series-data.mjs'
import {proofStore} from './proof-store.mjs'
import {inspectEditorial} from './editorial-integrity.mjs'

const actor='Учебная запись'
const options={strict:true}
const article={id:'101',kind:'article',version:1,body:'Правка',note:'',token:'a'.repeat(64)}
const issue={id:'V01',kind:'series',version:99,body:'',note:'К иной версии',token:'b'.repeat(64)}
function fixture(t){
 const db=new DatabaseSync(':memory:')
 t.after(()=>db.close())
 db.exec('BEGIN; CREATE TABLE settings(k TEXT PRIMARY KEY,v TEXT); CREATE TABLE notes(id TEXT PRIMARY KEY,kind TEXT); CREATE TABLE note_routes(id TEXT)')
 initWorship(db)
 const editor=articles(db,assert.ok)
 const insert=db.prepare('INSERT INTO article_versions VALUES(?,?,?,?,?,?,?)')
 for(let n=1;n<=200;n++){
  const id=String(n).padStart(2,'0')
  const doc={id,body:'Проверка',title:'Материал '+id}
  if(n===101)Object.assign(doc,{checked:1,reviewer:actor})
  insert.run(id,1,n===101?'approved':'draft',actor,1,JSON.stringify(doc),'')
 }
 db.exec("INSERT INTO article_releases VALUES('test','101',1,1,'test',NULL); INSERT INTO article_reads VALUES('101',1,'test',1)")
 prepareSeries(db)
 const empty=db.prepare("SELECT id,date FROM series_work WHERE body=''").all()
 addIssues(db,empty.map(r=>({...r,body:'Проверка',links:[]})))
 db.exec("INSERT INTO series_public SELECT id,rev+1,1,body,date,'Первый выпуск',1 FROM series_work WHERE id='V01'")
 db.exec("INSERT INTO series_reads VALUES('V01',1,'test',1); UPDATE series_work SET body='',rev=2 WHERE id='V01'")
 prepareSeries(db)
 db.exec("INSERT INTO notes VALUES('a','health'),('b','repose'),('c','health');"+
  "INSERT INTO intentions VALUES('a','forty','2026-03-01',NULL),('b','memorial','2026-03-02',5);"+
  "INSERT INTO readings VALUES('a','2026-03-01',2,NULL),('a','2026-03-02',NULL,3),('b','2026-03-02',4,5); COMMIT")
 const store=proofStore(db)
 const current=[{...article,body:'Проверка'},{...issue,version:2}]
 store.receive({format:'kim-feedback-1',items:[article,issue]},current,actor)
 const row=store.list(current).find(r=>r.id===article.id)
 store.decide(row.key,'accept',current,actor,r=>editor.applyProof(r.id,r.version,r.body,actor))
 return db
}

function broken(db,sql){
 db.exec('SAVEPOINT damage')
 try{
  db.exec(sql)
  assert.throws(()=>inspectEditorial(db,options),{message:'Проверьте целостность материалов, замечаний и записок в резервной копии.'})
 }finally{db.exec('ROLLBACK TO damage; RELEASE damage')}
}

test('Перенос · только счётчики, без записи в базу и подмены старой публикации пустой редакцией',t=>{
 const db=fixture(t)
 db.exec('PRAGMA query_only=ON')
 const expected={articles:200,articleVersions:201,series:52,seriesVersions:53,feedback:2,decisions:1,notes:3,commemorations:2}
 assert.deepEqual(inspectEditorial(db,options),expected)
 assert.deepEqual(inspectEditorial(db),expected)
})

test('Перенос · пропуск версии, посторонняя отметка и потеря одобренной правки',t=>{
 const db=fixture(t)
 db.exec('PRAGMA foreign_keys=OFF')
 for(const sql of [
  "UPDATE article_versions SET doc='PRIVATE_TEST_MARKER' WHERE id='03'",
  "DELETE FROM article_versions WHERE id='190'",
  "INSERT INTO article_briefs VALUES('190','{}')",
  "UPDATE article_versions SET rev=4 WHERE rev=2",
  "UPDATE article_reads SET rev=3",
  "UPDATE article_releases SET rev=2",
  "UPDATE series_work SET body='Подмена' WHERE id='V01'",
  "DELETE FROM series_work WHERE id='V02'",
  "UPDATE series_public SET date='2026-02-29'",
  "UPDATE series_public SET body='Подмена'",
  "UPDATE series_reads SET version=2",
  "DELETE FROM series_versions WHERE id='V01' AND version=1",
  'DELETE FROM series_sources',
  "UPDATE proof_feedback SET body='Подмена' WHERE state='accepted'",
  "UPDATE proof_feedback SET decidedAt=NULL WHERE state='accepted'",
  'DROP TABLE proof_feedback'
 ])broken(db,sql)
})

test('Перенос · печать и поминовение независимы, у сорокоуста не больше 40 подтверждений',t=>{
 const db=fixture(t)
 for(const sql of [
  "UPDATE readings SET day='2026-02-28' WHERE id='a' AND done IS NOT NULL",
  "UPDATE readings SET printed=NULL WHERE done IS NULL",
  "INSERT INTO note_routes VALUES('missing')",
  "UPDATE intentions SET rite='prayer' WHERE id='b'",
  "UPDATE intentions SET closed=NULL WHERE id='b'",
  "UPDATE intentions SET closed=1 WHERE id='a'",
  "UPDATE readings SET day='2026-03-03' WHERE id='b'"
 ])broken(db,sql)
 const mark=db.prepare("INSERT INTO readings VALUES('a',?,NULL,1)")
 for(let n=0;n<39;n++)mark.run(new Date(Date.UTC(2026,2,3+n)).toISOString().slice(0,10))
 db.exec("UPDATE intentions SET closed=1 WHERE id='a'")
 assert.equal(inspectEditorial(db,options).commemorations,41)
 broken(db,"INSERT INTO readings VALUES('a','2026-06-01',NULL,1)")
})

test('Перенос · версии 1.57–1.59 без вычитки и постепенное появление истории',t=>{
 const db=fixture(t)
 db.exec('DROP TABLE proof_feedback')
 assert.equal(inspectEditorial(db).feedback,0)
 db.exec('DROP TABLE series_reads; DROP TABLE series_versions; ALTER TABLE series_public DROP COLUMN version')
 assert.equal(inspectEditorial(db).seriesVersions,0)
 db.prepare('DELETE FROM settings WHERE k=?').run(receipt)
 db.exec('DROP TABLE series_sources; ALTER TABLE series_public DROP COLUMN body; ALTER TABLE series_public DROP COLUMN date; ALTER TABLE series_public DROP COLUMN title')
 assert.equal(inspectEditorial(db).series,52)
 assert.throws(()=>inspectEditorial(db,options))
})
