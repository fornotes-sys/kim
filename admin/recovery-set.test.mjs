import test from 'node:test'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {join} from 'node:path'
import fs from 'node:fs'
import {tmpdir} from 'node:os'
import {createSet,verifySet,restoreSet} from './recovery-set.mjs'

const release='c'.repeat(40)
function setup(t){
 const root=fs.mkdtempSync(join(tmpdir(),'kim-recovery-'))
 const data=join(root,'source'),set=join(root,'archive'),out=join(root,'restored')
 fs.mkdirSync(data)
 const db=new DatabaseSync(join(data,'kim.sqlite')),subs=new DatabaseSync(join(data,'subscriptions.sqlite'))
 t.after(()=>{db.close();subs.close();fs.rmSync(root,{recursive:true,force:true})})
 db.exec('PRAGMA journal_mode=WAL;CREATE TABLE settings(v);CREATE TABLE items(v);CREATE TABLE media(v);INSERT INTO items VALUES (7)')
 subs.exec('CREATE TABLE optins(v);CREATE TABLE receipt(v);CREATE TABLE delivery(v)')
 fs.writeFileSync(join(data,'.env'),'exclude')
 fs.writeFileSync(join(data,'outbox'),'exclude')
 return {data,set,out,db,subs}
}
test('Копия включает подтверждённые записи WAL, исключает почту и конфигурацию, восстанавливает только в новый каталог',async t=>{
 const {data,set,out,db}=setup(t)
 assert.ok(fs.statSync(join(data,'kim.sqlite-wal')).size>0)
 await createSet(data,set,release)
 db.exec('UPDATE items SET v=8')
 assert.deepEqual(fs.readdirSync(set).sort(),['kim.sqlite','manifest.json','subscriptions.sqlite'])
 if(process.platform!=='win32'){
  assert.equal(fs.statSync(set).mode&0o077,0)
  for(const name of fs.readdirSync(set))assert.equal(fs.statSync(join(set,name)).mode&0o077,0)
 }
 await assert.rejects(restoreSet(set,set,data),{code:'EEXIST'})
 await assert.rejects(restoreSet(set,set,join(set,'target')),/outside/)
 await restoreSet(set,set,out)
 const copy=new DatabaseSync(join(out,'kim.sqlite'),{readOnly:true})
 try{assert.equal(copy.prepare('SELECT v FROM items').get().v,7)}finally{copy.close()}
 assert.equal(db.prepare('SELECT v FROM items').get().v,8)
 await assert.rejects(restoreSet(set,set,out),{code:'EEXIST'})
 await assert.rejects(createSet(data,set,release),{code:'EEXIST'})
})
test('Нельзя заменить реестр пустой базой или включить посторонние файлы',async t=>{
 const {data,set,subs}=setup(t)
 await assert.rejects(createSet(data,set,'HEAD'),/commit/)
 await assert.rejects(createSet(data,join(data,'archive'),release),/outside/)
 const dir=join(data,'narration')
 fs.mkdirSync(dir)
 fs.writeFileSync(join(dir,'unknown.txt'),'unrelated')
 await assert.rejects(createSet(data,set,release),/filename/)
 assert.ok(!fs.existsSync(set))
 fs.rmSync(dir,{recursive:true})
 subs.exec('DROP TABLE receipt')
 await assert.rejects(createSet(data,set,release),/role/)
 assert.ok(!fs.existsSync(set))
})
test('Проверка отклоняет подмену пути, изменённые или отсутствующие аудиофайлы и ссылки',async t=>{
 const {data,set,out}=setup(t)
 const name='day-2026-12-29-text-'+'1'.repeat(64)+'.mp3'
 const dir=join(data,'narration'),file=join(dir,name)
 fs.mkdirSync(dir)
 if(process.platform!=='win32'){
  fs.symlinkSync(join(data,'.env'),file)
  await assert.rejects(createSet(data,set,release),/regular/)
  fs.unlinkSync(file)
 }
 fs.writeFileSync(file,'test sample')
 await createSet(data,set,release)
 const index=join(set,'manifest.json')
 const raw=fs.readFileSync(index,'utf8')
 fs.writeFileSync(index,raw.replace('narration/','../'))
 await assert.rejects(restoreSet(set,set,out),/digest/)
 assert.ok(!fs.existsSync(out))
 fs.writeFileSync(index,raw)
 const track=join(set,'narration',name)
 fs.writeFileSync(track,'TEST SAMPLE')
 await assert.rejects(verifySet(set),/digest/)
 fs.unlinkSync(track)
 await assert.rejects(verifySet(set),/file list/)
})
