import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {DatabaseSync} from 'node:sqlite'
import {hour} from './backup-status.mjs'
import {localBackups} from './local-backups.mjs'

function fixture(t){
 const copies=fs.mkdtempSync(join(tmpdir(),'kim-retention-'))
 const db=new DatabaseSync(':memory:')
 t.after(()=>{db.close();fs.rmSync(copies,{recursive:true,force:true})})
 db.exec('CREATE TABLE settings(k,v); CREATE TABLE items(doc); CREATE TABLE media(id,data)')
 let now=1800000000000
 const start=(keepHourly,key=Buffer.alloc(32))=>localBackups({
  db,copies,key,keepHourly,clock:()=>now,record:()=>{}
 })
 const next=(service,manual=false)=>{
  const path=join(copies,(now+=hour)+'.sqlite')
  if(manual)service.create('Сервер')
  else service.tick()
  return path
 }
 const files=()=>fs.readdirSync(copies).sort().map(name=>join(copies,name))
 return {db,start,next,files}
}

test('Render · после перезапуска остаются 24 почасовые копии, ручные и прежняя история',t=>{
 const {start,next,files}=fixture(t)
 const legacy=next(start())
 const first=start(24)
 const expired=next(first)
 const manual=next(first,true)
 const expected=[legacy,manual]
 const restarted=start(24)
 for(let i=0;i<24;i++)expected.push(next(restarted))
 assert.equal(fs.existsSync(expired),false)
 assert.deepEqual(files(),expected.flatMap((f,i)=>i<2?[f,f+'.sha256']:[f,f+'.hourly',f+'.sha256']).sort())
 const before=files()
 for(const option of [undefined,0,-1,1.5,'1',true])next(start(option))
 assert.ok(before.every(path=>fs.existsSync(path)))
 assert.equal(files().length,before.length+12)
})

test('Render · ротация не удаляет чужие, повреждённые или непроверенные копии и не засчитывает их в запас',t=>{
 const {start,next,files}=fixture(t)
 const other=next(start(2,Buffer.alloc(32,1)))
 const service=start(10)
 const missing=next(service)
 fs.unlinkSync(missing+'.sha256')
 const damaged=next(service)
 fs.appendFileSync(damaged,'!')
 const forged=next(service,true)
 fs.copyFileSync(other+'.hourly',forged+'.hourly')
 const saved=files()
 const restarted=start(2)
 const oldest=next(restarted)
 const intact=next(restarted)
 const middle=next(restarted)
 assert.equal(fs.existsSync(oldest),false)
 fs.appendFileSync(middle,'!')
 next(restarted)
 assert.ok(fs.existsSync(intact))
 assert.ok(saved.every(path=>fs.existsSync(path)))
 assert.ok(fs.existsSync(middle))
})

test('Render · сбой новой копии не запускает удаление. Ошибка ротации не учащает снимки',t=>{
 const {start,next,files,db}=fixture(t)
 t.mock.method(console,'error',()=>{})
 const service=start(1)
 const first=next(service)
 const saved=files()
 db.exec('DROP TABLE media')
 next(service)
 assert.deepEqual(files(),saved)
 db.exec('CREATE TABLE media(id,data)')
 const unlink=fs.unlinkSync
 const blocked=t.mock.method(fs,'unlinkSync',path=>{
  if(path===first+'.hourly')throw Error('read only')
  unlink(path)
 })
 const second=next(service)
 assert.match(service.warning(),/ротаци/)
 const failedRotation=files()
 service.tick()
 assert.deepEqual(files(),failedRotation)
 blocked.mock.restore()
 next(service)
 assert.equal(service.warning(),'')
 assert.equal(fs.existsSync(first),false)
 assert.equal(fs.existsSync(second),false)
})
