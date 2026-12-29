import test from 'node:test'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {seedPreviewNotes} from './preview-notes.mjs'
import {initWorship,worship} from './worship.mjs'

function fixture(t){
 const db=new DatabaseSync(':memory:')
 t.after(()=>db.close())
 db.exec(`CREATE TABLE notes(id TEXT PRIMARY KEY, created INTEGER, kind TEXT, body TEXT, state TEXT, attempts INTEGER, due INTEGER);
  CREATE TABLE note_routes(id TEXT PRIMARY KEY REFERENCES notes(id) ON DELETE CASCADE, dest TEXT, dedup TEXT UNIQUE)`)
 initWorship(db)
 const bodies=new Map()
 const encrypt=value=>{
  const token=String(bodies.size)
  bodies.set(token,value)
  return token
 }
 const inbox=()=>db.prepare('SELECT * FROM notes').all().map(row=>({...row,body:bodies.get(row.body)}))
 const seed=()=>seedPreviewNotes({db,encrypt,day:'2024-03-01'})
 return {db,seed,desk:worship(db,{inbox},assert.ok)}
}

test('Учебные записки · печать, поминовение и остаток сорокоуста независимы',t=>{
 const {db,seed,desk}=fixture(t)
 db.exec('BEGIN IMMEDIATE')
 seed()
 db.exec('COMMIT')
 const rows=db.prepare('SELECT * FROM notes').all()
 assert.equal(rows.length,10)
 assert.ok(rows.every(n=>n.state==='sent'&&!n.attempts&&!n.due&&/^\d+$/.test(n.body)))
 assert.equal(db.prepare('SELECT 1 FROM note_routes').get(),undefined)
 const {inbox,assigned,groups}=desk.view('2024-03-01')
 assert.equal(inbox.length,2)
 assert.equal(assigned.length,8)
 assert.equal(groups.length,6)
 const pending=groups.filter(g=>!g.done)
 assert.equal(pending.length,5)
 assert.deepEqual(['health','repose'].map(kind=>pending.filter(g=>g.kind===kind).flatMap(g=>g.names).length),[29,8])
 assert.equal(groups.find(g=>g.rite==='prayer').printed,true)
 assert.equal(groups.find(g=>g.rite==='prayer').done,false)
 assert.equal(groups.find(g=>g.rite==='memorial').done,true)
 assert.equal(groups.find(g=>g.rite==='memorial').printed,true)
 const forty=assigned.find(n=>n.rite==='forty'&&n.total)
 assert.equal(forty.start,'2024-02-27')
 assert.equal(forty.limit-forty.total,37)
 assert.equal(forty.lines.length,7)
 assert.deepEqual(forty.history.split(',').sort(),['2024-02-27','2024-02-28','2024-02-29'])
 assert.equal(desk.view('2024-03-02').groups.length,2)
})

test('Учебные записки · отказ без транзакции и при непустой базе',t=>{
 const {db,seed}=fixture(t)
 assert.throws(seed,/транзакц/)
 db.exec("BEGIN IMMEDIATE; INSERT INTO notes(id) VALUES('control')")
 assert.throws(seed,/пустая база/)
 assert.deepEqual(db.prepare('SELECT id FROM notes').all().map(n=>n.id),['control'])
 db.exec('ROLLBACK; BEGIN IMMEDIATE')
 seed()
 assert.throws(seed,/пустая база/)
 db.exec('ROLLBACK')
 assert.equal(db.prepare('SELECT 1 FROM notes').get(),undefined)
})
