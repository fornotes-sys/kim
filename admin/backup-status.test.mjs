import test from 'node:test'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {hour,remaining,bytesLabel,diskReport,backupProblem} from './backup-status.mjs'

import {localBackups} from './local-backups.mjs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import fs from 'node:fs'

test('Копии · после перезапуска отсчёт продолжается от времени последнего снимка',()=>{
 const now=1800000000000
 assert.equal(remaining(now-59*60000,now),60000)
 assert.equal(remaining(now,now),hour)
 for(const stamp of [undefined,0,now-hour,now+1,NaN])assert.equal(remaining(stamp,now),0)
 const fresh={stamp:now,health:'Исправна · записей 3'},storage={warning:''}
 assert.equal(backupProblem(fresh,storage,now),'')
 assert.match(backupProblem(null,storage,now),/Пока нет/)
 assert.match(backupProblem(fresh,storage,now-1),/будущем/)
 assert.match(backupProblem(fresh,storage,now+66*60000),/65 минут/)
 assert.match(backupProblem({...fresh,health:'Контрольная сумма не совпала'},storage,now),/не прошла/)
})

test('Копии · учитываются занятые страницы, диск, предыдущий размер и недоступность сведений',()=>{
 const db=new DatabaseSync(':memory:')
 try{
  db.exec('CREATE TABLE photos(data); INSERT INTO photos VALUES(zeroblob(1048576))')
  const space=n=>()=>({bavail:n,bsize:1024**2})
  assert.equal(bytesLabel(1024**3),'1 ГиБ')
  assert.equal(diskReport('unused',db,1,space(1)).count,0)
  assert.equal(diskReport('unused',db,2**21,space(48)).warning,'')
  const low=diskReport('unused',db,2**21,space(47))
  assert.equal(low.count,23)
  assert.match(low.warning,/сутки/)
  assert.match(diskReport('unused',db,2**21,space(0)).warning,/следующей/)
  const unknown=diskReport('unused',db,1,()=>{throw Error('internal path')})
  assert.equal(unknown.count,null)
  assert.doesNotMatch(unknown.warning,/internal path/)
  assert.match(backupProblem({stamp:Date.now(),health:'Исправна'},unknown),/Проверьте диск/)
 }finally{db.close()}
})

function fixture(t){
 const copies=fs.mkdtempSync(join(tmpdir(),'kim-snapshots-'))
 const db=new DatabaseSync(':memory:')
 t.after(()=>{db.close();fs.rmSync(copies,{recursive:true,force:true})})
 db.exec('CREATE TABLE settings(k,v); CREATE TABLE items(doc); CREATE TABLE media(id,data)')
 let now=1800000000000
 const log=[]
 const options={db,copies,key:Buffer.alloc(32),clock:()=>now,record:kind=>log.push(kind)}
 const files=()=>fs.readdirSync(copies).filter(name=>name.endsWith('.sqlite')).sort()
 return {copies,db,options,log,files,advance:ms=>{now+=ms}}
}

test('Снимки · восстановление таймера после перезапуска, утрата контрольной суммы и порча базы',t=>{
 const {copies,options,files,log,advance}=fixture(t)
 const initial=localBackups(options)
 assert.equal(initial.tick(),300000)
 assert.equal(files().length,1)
 advance(59*60000)
 const restarted=localBackups(options)
 assert.equal(restarted.tick(),60000)
 assert.equal(files().length,1)
 advance(60000)
 restarted.tick()
 assert.equal(files().length,2)
 const path=join(copies,files().at(-1))
 fs.unlinkSync(path+'.sha256')
 assert.match(restarted.warning(),/изменился/)
 advance(300000)
 restarted.tick()
 assert.equal(files().length,3)
 assert.equal(restarted.warning(),'')
 fs.appendFileSync(join(copies,files().at(-1)),'!')
 advance(1000)
 const afterFailure=localBackups(options)
 afterFailure.tick()
 assert.equal(files().length,4)
 assert.equal(afterFailure.warning(),'')
 assert.deepEqual(log,['backup','backup','alarm','backup','alarm','backup'])
})

test('Снимки · при потере медиа повтор через пять минут, нет накопления негодных файлов',t=>{
 const {db,copies,options,log,files,advance}=fixture(t)
 const local=localBackups(options)
 local.tick()
 const keep=fs.readdirSync(copies)
 db.prepare('INSERT INTO items VALUES(?)').run(JSON.stringify({kind:'photo',section:'events',image:'/media/'+'1'.repeat(64)}))
 advance(hour)
 t.mock.method(console,'error',()=>{})
 for(let i=0;i<2;i++){
  assert.equal(local.tick(),300000)
  assert.match(local.warning(),/Не удалось/)
  assert.deepEqual(fs.readdirSync(copies),keep)
  advance(300000)
 }
 db.exec('DELETE FROM items')
 local.tick()
 assert.equal(local.warning(),'')
 assert.equal(files().length,2)
 assert.deepEqual(log,['backup','alarm','backup'])
})

test('Снимки · неудавшаяся запись тревоги в журнал не блокирует следующую попытку',t=>{
 const {db,options,advance}=fixture(t)
 let attempts=0
 const local=localBackups({...options,record:kind=>{
  if(kind==='alarm'&&++attempts===1)throw Error('disk full')
 }})
 t.mock.method(console,'error',()=>{})
 db.exec('DROP TABLE media')
 local.tick()
 advance(300000)
 local.tick()
 assert.equal(attempts,2)
})

test('Снимки · отказ журнала не приводит к созданию копий каждые пять минут',t=>{
 const {options,files,advance}=fixture(t)
 t.mock.method(console,'error',()=>{})
 const local=localBackups({...options,record:()=>{throw Error('journal unavailable')}})
 local.tick()
 for(let n=0;n<11;n++){
  advance(300000)
  local.tick()
  assert.match(local.warning(),/журнал/)
  assert.equal(files().length,1)
 }
 advance(300000)
 local.tick()
 assert.equal(files().length,2)
})
