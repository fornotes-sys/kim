import test from 'node:test'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {addIssues,prepareSeries,plan,receipt,readIssues} from './series-data.mjs'
import {mkdtempSync,writeFileSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'

function fixture(t){
 const db=new DatabaseSync(':memory:')
 t.after(()=>db.close())
 db.exec('CREATE TABLE settings(k TEXT PRIMARY KEY,v TEXT NOT NULL);BEGIN IMMEDIATE')
 prepareSeries(db)
 return db
}

test('Выпуски · при обновлении сохраняем текст, правки даты, пустую редакторскую версию и публикацию',t=>{
 const db=fixture(t)
 const ids=['W06','W07','W08','W09','W10']
 const issues=ids.map(id=>({id,date:plan.find(p=>p.id===id).date,body:'Учебный текст',links:[]}))
 db.exec(`UPDATE series_work SET body='Свой текст' WHERE id='W06';
 UPDATE series_work SET date='2099-01-01' WHERE id='W07';
 UPDATE series_work SET rev=2 WHERE id='W08';
 INSERT INTO series_public(id,rev,stamp) VALUES('W09',3,1)`)
 const before=db.prepare('SELECT * FROM series_work WHERE id<>? ORDER BY id')
 const untouched=before.all('W10')
 const {added,kept}=addIssues(db,issues)
 assert.deepEqual([added,kept],[1,4])
 assert.deepEqual(untouched,before.all('W10'))
 assert.equal(db.prepare("SELECT rev FROM series_work WHERE id='W10'").get().rev,1)
 assert.equal(db.prepare('SELECT count(*) n FROM series_sources').get().n,1)
 assert.equal(JSON.parse(db.prepare('SELECT v FROM settings WHERE k=?').get(receipt).v).added,1)
 db.exec('COMMIT')
 assert.throws(()=>addIssues(db,issues))
})

test('Выпуски · переносим только совпавшую версию старой публикации',t=>{
 const db=fixture(t)
 db.exec(`DROP TABLE series_public;
 CREATE TABLE series_public(id TEXT PRIMARY KEY,rev INTEGER,stamp INTEGER);
 UPDATE series_work SET rev=4,checked=1,reviewer='Редактор' WHERE id IN ('V01','V02','L02');
 INSERT INTO series_public VALUES ('V01',4,1),('V02',3,2),('L02',4,3),('V03',0,4)`)
 prepareSeries(db)
 const get=db.prepare('SELECT * FROM series_public WHERE body IS NOT NULL')
 assert.equal(get.all().length,1)
 const page=get.get()
 assert.equal(page.id,'V01')
 assert.equal(page.stamp,1)
 assert.ok(page.body&&page.title&&page.date)
 db.exec("UPDATE series_work SET body='Другой текст',rev=5 WHERE id='V01'")
 prepareSeries(db)
 assert.deepEqual(get.get(),page)
})

test('Выпуски · при переходе с 1.58 старая публикация и правка остаются разными версиями',t=>{
 const db=fixture(t)
 db.exec(`DROP TABLE series_reads;
 DROP TABLE series_versions;
 ALTER TABLE series_public DROP COLUMN version;
 UPDATE series_work SET rev=7,date='2020-06-02',body='Правка' WHERE id='V01';
 INSERT INTO series_public VALUES ('V01',6,100,'Текст для читателя','2020-06-01','Выпуск')`)
 prepareSeries(db)
 prepareSeries(db)
 const rows=db.prepare("SELECT version,date,body,editor,editedAt FROM series_versions WHERE id='V01' ORDER BY version").all()
 assert.deepEqual(rows.map(r=>({...r})),[
  {version:1,date:'2020-06-01',body:'Текст для читателя',editor:'',editedAt:null},
  {version:2,date:'2020-06-02',body:'Правка',editor:'',editedAt:null}
 ])
 assert.equal(db.prepare("SELECT version FROM series_public WHERE id='V01'").get().version,1)
 assert.equal(db.prepare('SELECT count(*) n FROM series_reads').get().n,0)
})

test('Выпуски · при первом заполнении календаря ровно одна версия на каждый текст',t=>{
 const db=fixture(t)
 const empty=db.prepare("SELECT id,date FROM series_work WHERE body=''").all()
 assert.equal(empty.length,33)
 addIssues(db,empty.map(r=>({...r,body:'Учебный выпуск '+r.id,links:[]})))
 prepareSeries(db)
 const rows=db.prepare('SELECT id,version,body FROM series_versions').all()
 assert.equal(rows.length,52)
 assert.equal(new Set(rows.map(r=>r.id)).size,52)
 assert.ok(rows.every(r=>r.version===1&&r.body.trim()))
 assert.equal(db.prepare('SELECT count(*) n FROM series_reads').get().n,0)
})

test('Выпуски · подмена файла отклоняется',t=>{
 const dir=mkdtempSync(join(tmpdir(),'kim-series-'))
 t.after(()=>rmSync(dir,{recursive:true,force:true}))
 const file=join(dir,'issues.json')
 writeFileSync(file,'{"version":1,"drafts":{}}')
 assert.throws(()=>readIssues(file),/изменён/)
})
