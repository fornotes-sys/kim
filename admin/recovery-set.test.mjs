import test from 'node:test'
import assert from 'node:assert/strict'
import {createHash,randomBytes,createCipheriv} from 'node:crypto'
import {spawnSync} from 'node:child_process'
import {DatabaseSync} from 'node:sqlite'
import {join} from 'node:path'
import fs from 'node:fs'
import {tmpdir} from 'node:os'
import {createSet,verifySet,restoreSet,drillSet} from './recovery-set.mjs'

const release='c'.repeat(40)
function setup(t){
 const root=fs.mkdtempSync(join(tmpdir(),'kim-recovery-'))
 const data=join(root,'source'),set=join(root,'archive'),out=join(root,'restored')
 fs.mkdirSync(data)
 const db=new DatabaseSync(join(data,'kim.sqlite')),subs=new DatabaseSync(join(data,'subscriptions.sqlite'))
 t.after(()=>{db.close();subs.close();fs.rmSync(root,{recursive:true,force:true})})
 db.exec("PRAGMA journal_mode=WAL;CREATE TABLE settings(k TEXT PRIMARY KEY,v);CREATE TABLE items(id TEXT PRIMARY KEY,doc TEXT NOT NULL);CREATE TABLE media(id TEXT PRIMARY KEY,data BLOB NOT NULL);INSERT INTO settings VALUES ('test',7)")
 subs.exec('CREATE TABLE optins(v);CREATE TABLE receipt(v);CREATE TABLE delivery(v)')
 fs.writeFileSync(join(data,'.env'),'exclude')
 fs.writeFileSync(join(data,'outbox'),'exclude')
 return {data,set,out,db,subs}
}
test('Копия включает подтверждённые записи WAL, исключает почту и конфигурацию, восстанавливает только в новый каталог',async t=>{
 const {data,set,out,db}=setup(t)
 assert.ok(fs.statSync(join(data,'kim.sqlite-wal')).size>0)
 await createSet(data,set,release)
 db.exec('UPDATE settings SET v=8')
 assert.deepEqual(fs.readdirSync(set).sort(),['kim.sqlite','manifest.json','subscriptions.sqlite'])
 if(process.platform!=='win32'){
  assert.equal(fs.statSync(set).mode&0o077,0)
  for(const name of fs.readdirSync(set))assert.equal(fs.statSync(join(set,name)).mode&0o077,0)
 }
 await assert.rejects(restoreSet(set,set,data),{code:'EEXIST'})
 await assert.rejects(restoreSet(set,set,join(set,'target')),/outside/)
 await restoreSet(set,set,out)
 const copy=new DatabaseSync(join(out,'kim.sqlite'),{readOnly:true})
 try{assert.equal(copy.prepare('SELECT v FROM settings').get().v,7)}finally{copy.close()}
 assert.equal(db.prepare('SELECT v FROM settings').get().v,8)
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

test('Данные альбома · проверяются все снимки и обложка, включая частные черновики',async t=>{
 const {data,set,db,out}=setup(t)
 const bytes=Buffer.from('sample non-cover image')
 const id=createHash('sha256').update(bytes).digest('hex')
 const photos=[
  {image:'/media/'+id,alt:'Первый кадр'},
  {image:'assets/img/event-parish.webp',alt:'Обложка'}
 ]
 const album={kind:'album',section:'events',published:false,cover:1,photos,...photos[1]}
 const put=entry=>db.prepare("INSERT OR REPLACE INTO items VALUES ('example',?)").run(JSON.stringify(entry))
 put(album)
 // These ordinary integrity checks still pass when JSON refers to a missing image.
 assert.equal(db.prepare('PRAGMA integrity_check').get().integrity_check,'ok')
 await assert.rejects(createSet(data,set,release),/Нет фотографии/)
 assert.ok(!fs.existsSync(set))
 const media=db.prepare('INSERT OR REPLACE INTO media VALUES (?,?)')
 media.run(id,Buffer.from('modified'))
 await assert.rejects(createSet(data,set,release),/Повреждена фотография/)
 media.run(id,bytes)
 for(const change of [{cover:0},{cover:'1'},{cover:2},{photos:[]},{photos:Array(13).fill(photos[1])},
  {kind:'photo'},{section:'merch'},{alt:'Другая подпись'},{photos:[null,photos[1]]}]){
  put({...album,...change})
  await assert.rejects(createSet(data,set,release),/структура альбома/)
  assert.ok(!fs.existsSync(set))
 }
 put({...album,photos:[{image:'/media/other',alt:''},photos[1]]})
 await assert.rejects(createSet(data,set,release),/адрес фотографии/)
 put(album)
 await createSet(data,set,release)
 await restoreSet(set,set,out)
 const restored=new DatabaseSync(join(out,'kim.sqlite'),{readOnly:true})
 try{
  assert.deepEqual(JSON.parse(restored.prepare('SELECT doc FROM items').get().doc),album)
  assert.ok(bytes.equals(restored.prepare('SELECT data FROM media WHERE id=?').get(id).data))
 }finally{restored.close()}
})

test('Восстановление сбрасывает старое разрешение поиска только в новой копии и сверяет итоговый файл',async t=>{
 const {db,data,set,out}=setup(t)
 const old={approvedOrigin:'https://example.invalid',unrelated:42}
 db.prepare("INSERT INTO settings VALUES ('seo',?)").run(JSON.stringify(old))
 const source=await createSet(data,set,release)
 const restored=await restoreSet(set,set,out)
 const seo=conn=>JSON.parse(conn.prepare("SELECT v FROM settings WHERE k='seo'").get().v)
 assert.equal(restored.indexPermissionCleared,true)
 assert.deepEqual(seo(db),old)
 const dest=new DatabaseSync(join(out,'kim.sqlite'),{readOnly:true})
 try{assert.deepEqual(seo(dest),{...old,approvedOrigin:null})}finally{dest.close()}
 assert.deepEqual(await verifySet(set),source)
 const digest=createHash('sha256').update(fs.readFileSync(join(out,'kim.sqlite'))).digest('hex')
 assert.equal(digest,restored.files['kim.sqlite'].sha256)
 assert.notEqual(digest,source.files['kim.sqlite'].sha256)
})

test('У разных реестров с одинаковой отметкой времени нельзя выбрать более свежий',async t=>{
 const {db,data,set,subs,out}=setup(t)
 const first=await createSet(data,set,release)
 subs.exec('INSERT INTO delivery VALUES(1)')
 const next=set+'-2'
 await createSet(data,next,release)
 const path=join(next,'manifest.json')
 const updated=JSON.parse(fs.readFileSync(path,'utf8'))
 updated.started=updated.ledgerAt=first.ledgerAt
 fs.writeFileSync(path,JSON.stringify(updated))
 await assert.rejects(restoreSet(set,next,out),/Ambiguous/)
 assert.ok(!fs.existsSync(out))
 assert.ok(db.isOpen)
})

test('Учебное восстановление проверяет настройки без сети, скрывает данные и убирает только свою копию',async t=>{
 const {db,data,set,out}=setup(t)
 const key=randomBytes(32)
 const wrap=value=>{
  const iv=randomBytes(12),cipher=createCipheriv('aes-256-gcm',key,iv)
  return Buffer.concat([iv,cipher.update(value),cipher.final(),cipher.getAuthTag()]).toString('base64')
 }
 const marker='private-marker'
 const insert=db.prepare('INSERT INTO settings VALUES (?,?)')
 insert.run('bank',JSON.stringify({secret:wrap(marker)}))
 insert.run('delivery',JSON.stringify({build:wrap(JSON.stringify({name:marker}))}))
 for(const k of ['mail-smtp','mail-imap','priestMax'])insert.run(k,JSON.stringify({data:wrap(JSON.stringify({name:marker}))}))
 const original=await createSet(data,set,release)
 fs.mkdirSync(out)
 fs.writeFileSync(join(out,'keep'),'keep')
 const run=env=>spawnSync(process.execPath,['recovery-set.mjs','drill',set,set,out],{cwd:import.meta.dirname,env,encoding:'utf8'})
 const pass=run({KIM_KEY:key.toString('hex')})
 assert.equal(pass.status,0,pass.stderr)
 assert.equal(JSON.parse(pass.stdout).keyCheck,'verified')
 assert.ok(!pass.stdout.includes(marker))
 assert.deepEqual(fs.readdirSync(out),['keep'])
 const missing=run({})
 assert.equal(JSON.parse(missing.stdout).keyCheck,'not-provided')
 const wrong=run({KIM_KEY:randomBytes(32).toString('hex')})
 assert.equal(wrong.status,1)
 assert.equal(wrong.stdout,'')
 assert.ok(!wrong.stderr.includes(marker))
 assert.deepEqual(fs.readdirSync(out),['keep'])
 assert.deepEqual(await verifySet(set),original)
 await assert.rejects(drillSet(set,set,set),/outside/)
})
