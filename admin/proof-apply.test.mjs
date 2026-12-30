import test from 'node:test'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import express from 'express'
import {articles} from './articles.mjs'
import {series} from './series.mjs'

const actor='editor@example.test'
function fixture(t){
 const db=new DatabaseSync(':memory:')
 t.after(()=>db.close())
 const editorial=articles(db,assert.ok)
 const editions=series({db,app:express(),admin:express.Router(),transaction:fn=>fn()})
 const doc={id:'51',title:'Пример',author:'Автор',path:'/example/',body:'Прежний текст',seo:'Пример',
  reviewer:'Проверяющий',checked:1,sourceBy:actor,rightsBy:actor,linksOK:true,permit:{by:actor,rev:1}}
 db.prepare("INSERT INTO article_versions VALUES('51',2,'approved',?,1,?,'')").run(actor,JSON.stringify(doc))
 db.exec("INSERT INTO article_releases VALUES('live','51',2,1,'test',NULL)")
 db.prepare("INSERT INTO article_reads VALUES('51',2,?,1)").run(actor)
 db.exec("UPDATE series_work SET rev=7,checked=1,checkedBy='test',checkedAt='2020-01-01',reviewer='test',audio='test',image=1 WHERE id='V01'")
 db.prepare("INSERT INTO series_reads VALUES('V01',1,?,1)").run(actor)
 db.exec("INSERT INTO series_public SELECT id,rev,1,body,date,'Пример',1 FROM series_work WHERE id='V01'")
 return {db,editorial,editions}
}

test('Вычитка статьи · новая версия требует нового допуска, прежняя остаётся доступной',t=>{
 const {db,editorial}=fixture(t),live=editorial.live()
 assert.equal(live[0].body,'Прежний текст')
 db.exec('BEGIN IMMEDIATE')
 editorial.applyProof('51',2,'Новый\r\nтекст',actor)
 db.exec('COMMIT')
 const [r]=editorial.progress(actor)
 assert.deepEqual([r.rev,r.stage,r.body,r.title,r.author,r.online.rev],[3,'draft','Новый\nтекст','Пример','Автор',2])
 assert.deepEqual([r.reviewer,r.checked,r.sourceBy,r.rightsBy,r.linksOK,r.permit,r.readers],['',null,'','',false,null,[]])
 assert.ok(r.editedAt)
 assert.deepEqual(editorial.live(),live)
 assert.equal(db.prepare("SELECT rev FROM article_reads WHERE id='51'").get().rev,2)
})

test('Вычитка выпуска · дата и публикация сохраняются, согласование и приложения не переходят',t=>{
 const {db,editions}=fixture(t)
 const card=()=>editions.queue(actor).find(r=>r.id==='V01')
 const before=card(),live=db.prepare('SELECT * FROM series_public').get()
 assert.equal(before.read,true)
 db.exec('BEGIN IMMEDIATE')
 editions.applyProof('V01',before.version,'Новый текст выпуска',actor)
 db.exec('COMMIT')
 const r=card()
 assert.deepEqual([r.version,r.rev,r.title,r.date,r.body,r.editor],[2,8,before.title,before.date,'Новый текст выпуска',actor])
 assert.deepEqual([r.readers,r.checked,r.checkedBy,r.checkedAt,r.reviewer,r.image,r.audio],[[],0,'','','',0,''])
 assert.deepEqual(db.prepare('SELECT * FROM series_public').get(),live)
 assert.equal(db.prepare("SELECT version FROM series_reads WHERE id='V01'").get().version,1)
})

test('Вычитка · нельзя повторить правку, обойти архив, назначенный выпуск или транзакцию',t=>{
 const {db,editorial,editions}=fixture(t)
 for(const [store,id,version,body] of [[editorial,'51',2,'Прежний текст'],[editions,'V01',1,editions.queue(actor).find(r=>r.id==='V01').body]]){
  const apply=(text,rev=version)=>store.applyProof(id,rev,text,actor)
  assert.throws(()=>apply('Правка'))
  db.exec('BEGIN IMMEDIATE')
  for(const invalid of [' ',body+'\r\n','x'.repeat(30001),'a\0b',null])assert.throws(()=>apply(invalid))
  assert.throws(()=>store.applyProof('missing',version,'Правка',actor))
  assert.throws(()=>apply('Правка',version+1))
  apply('Правка')
  assert.throws(()=>apply('Другая правка'))
  db.exec('ROLLBACK')
 }
 db.exec("BEGIN IMMEDIATE; INSERT INTO article_releases VALUES('future','51',2,9999999999999,'test',NULL)")
 const apply=()=>editorial.applyProof('51',2,'Правка',actor)
 assert.throws(apply)
 db.exec("DELETE FROM article_releases; UPDATE article_versions SET stage='archive'")
 assert.throws(apply)
 db.exec('ROLLBACK')
 assert.equal(editorial.progress(actor)[0].rev,2)
 assert.equal(editions.queue(actor).find(r=>r.id==='V01').version,1)
})
