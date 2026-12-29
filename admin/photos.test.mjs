import test from 'node:test'
import assert from 'node:assert/strict'
import {once} from 'node:events'
import {spawn} from 'node:child_process'
import {createHash,randomBytes} from 'node:crypto'
import {createServer} from 'node:net'
import {mkdtempSync,readFileSync,readdirSync,rmSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {DatabaseSync} from 'node:sqlite'
import sharp from 'sharp'
import {load} from 'cheerio'

async function local(t){
 const socket=createServer().listen(0,'127.0.0.1')
 await once(socket,'listening')
 const port=String(socket.address().port)
 await new Promise(done=>socket.close(done))
 const base='http://127.0.0.1:'+port,dir=mkdtempSync(join(tmpdir(),'kim-gallery-'))
 const password=randomBytes(20).toString('hex')
 const child=spawn(process.execPath,['--import','./mock-mail.mjs','server.mjs'],{
  cwd:import.meta.dirname,stdio:['ignore','pipe','inherit'],
  env:{KIM_DATA:dir,KIM_KEY:randomBytes(32).toString('hex'),KIM_PASSWORD:password,KIM_ORIGIN:base,PORT:port}
 })
 let db
 t.after(async()=>{
  db?.close()
  if(child.exitCode===null&&child.signalCode===null){
   const exit=once(child,'exit')
   child.kill()
   await exit
  }
  rmSync(dir,{recursive:true,force:true})
 })
 await Promise.race([once(child.stdout,'data'),once(child,'exit').then(()=>{throw Error('Сервер не запустился')})])
 db=new DatabaseSync(join(dir,'kim.sqlite'),{readOnly:true})
 const item=id=>JSON.parse(db.prepare('SELECT doc FROM items WHERE id=?').get(id).doc)
 const media=()=>db.prepare('SELECT count(*) n FROM media').get().n
 const call=(path,body,cookie='')=>fetch(base+path,{
  method:body?'POST':'GET',headers:{cookie,origin:base},body,redirect:'manual',signal:AbortSignal.timeout(15000)
 })
 async function login(email='',section='events',pw=password){
  const result=await call('/admin/login',new URLSearchParams({email,password:pw}))
  assert.equal(result.status,303)
  const cookie=result.headers.get('set-cookie').split(';')[0]
  const get=path=>call(path,undefined,cookie)
  const csrf=load(await (await get('/admin/'+section)).text())('[name=csrf]').val()
  assert.ok(csrf)
  const post=async(path,fields={},files=[],expected=303)=>{
   const form=new FormData()
   for(const [k,v] of Object.entries({csrf,...fields}))form.set(k,v)
   for(const file of files)form.append('photo',new Blob([file]),'shot.png')
   const res=await call('/admin/'+path,form,cookie)
   const response=await res.text()
   assert.equal(res.status,expected,response)
   return response
  }
  return {get,post}
 }
 return {dir,db,item,media,call,login}
}

const picture=background=>sharp({create:{width:24,height:18,channels:3,background}}).png().toBuffer()
const view=path=>path.replace('/media/','/admin/image/')
const release={title:'Встреча у креста',kind:'album',position:'1'}
const ref=row=>({id:row.id,rev:row.rev})

test('Альбом · порядок, обложка, доступ, копия и снятие с публикации',async t=>{
 const {dir,db,item,media,call,login}=await local(t)
 const {post,get}=await login()
 const album=load(await (await get('/admin/events?edit=new&kind=album')).text())
 assert.equal(album('input[name=kind]').val(),'album')
 assert.equal(album('input[name=photo][multiple]').length,1)
 const files=await Promise.all(['red','blue','green'].map(picture))
 const pictures=JSON.stringify([{file:1,alt:'Гости'},{file:0,alt:' Общий вид '}])
 await post('events',{...release,cover:1,pictures},files.slice(0,2))
 const first=item(db.prepare("SELECT id FROM items WHERE json_extract(doc,'$.kind')='album'").get().id)
 assert.equal(first.published,false)
 assert.equal(first.photos.length,2)
 assert.equal(first.cover,1)
 assert.equal(first.alt,'Общий вид')
 const editAlbum=load(await (await get('/admin/events?edit='+first.id)).text())
 assert.equal(editAlbum('input[name=kind]').val(),'album')
 assert.equal(editAlbum('input[name=cover]').val(),'1')
 const [guests,overall]=first.photos.map(photo=>photo.image)
 assert.equal(first.image,overall)
 assert.notEqual(guests,overall)
 assert.equal(media(),2)
 for(const path of [guests,overall]){
  assert.equal((await call(path)).status,404)
  assert.equal((await call(view(path))).status,303)
  const r=await get(view(path))
  assert.equal(r.status,200)
  assert.equal(r.headers.get('content-type'),'image/webp')
  assert.equal(r.headers.get('cache-control'),'no-store')
 }

 await post('events',{...release,...ref(first),pictures:''},files.slice(2))
 const appended=item(first.id)
 assert.equal(appended.photos.length,3)
 assert.deepEqual(appended.photos.slice(0,2),first.photos)
 assert.equal(appended.cover,1)
 assert.equal(appended.image,overall)
 const last=appended.photos[2].image
 const publish={...release,...ref(appended),action:'publish',pictures:JSON.stringify([{original:2,alt:'Служба'},{original:0}]),cover:0}
 await post('events',publish)
 await post('events',publish,[],400)
 const shown=item(first.id)
 assert.equal(shown.published,true)
 assert.equal(shown.image,last)
 assert.equal(shown.alt,'Служба')
 assert.deepEqual(shown.photos,[{image:last,alt:'Служба'},first.photos[0]])
 for(const path of [last,guests])assert.equal((await call(path)).status,200)
 assert.equal((await call(overall)).status,404)
 assert.equal((await get(view(overall))).status,403)

 // Remove only a non-cover image from the disposable copy and update the
 // outer checksum. Integrity checks must cover all the album's references.
 await post('backups')
 assert.match(await (await get('/admin/backups')).text(),/Исправна/)
 const folder=join(dir,'backups')
 const file=join(folder,readdirSync(folder).filter(n=>n.endsWith('.sqlite')).sort().at(-1))
 const copy=new DatabaseSync(file)
 copy.prepare('DELETE FROM media WHERE id=?').run(guests.slice(7))
 copy.close()
 writeFileSync(file+'.sha256',createHash('sha256').update(readFileSync(file)).digest('hex'))
 assert.match(await (await get('/admin/backups')).text(),/Нет фотографии/)

 const edit={...release,...ref(shown)}
 for(const changes of [
  {kind:'photo'},{pictures:'['},{pictures:'[]'},{pictures:'[null]'},{cover:2},{cover:-1},{cover:0.5},
  {pictures:JSON.stringify([{original:0,file:0}])},{pictures:JSON.stringify([{original:0,image:overall}])},
  {pictures:JSON.stringify([{original:0},{original:0}])},{pictures:JSON.stringify([{original:2}])},
  {pictures:JSON.stringify([{original:1,alt:'я'.repeat(251)}])},{pictures:JSON.stringify([{original:'1'}])}
 ])await post('events',{...edit,...changes},[],400)
 await post('events',{...edit,pictures:JSON.stringify([{original:0}])},[files[0]],400)
 assert.deepEqual(item(first.id),shown)
 await post('events',{...ref(shown),title:'Снято',action:'draft'})
 assert.deepEqual(item(first.id).photos,shown.photos)
 for(const path of [last,guests])assert.equal((await call(path)).status,404)

 for(const [email,rights,section,status] of [['one@example.test','events','events',200],['two@example.test','build','build',403]]){
  await post('users',{email,password:'example-password-123',role:'staff',rights})
  const reader=await login(email,section,'example-password-123')
  assert.equal((await reader.get(view(guests))).status,status)
  await reader.post('events',{...release,...ref(item(first.id))},[],403)
 }
})

test('Одиночное фото · прежние формы, переход к альбому, удаление фото этапа',async t=>{
 const {db,item,call,login}=await local(t)
 const {post,get}=await login()
 const shot=await picture('green')
 await post('events',{title:'Снимок',alt:'Вечер'},[shot])
 const first=item(db.prepare("SELECT id FROM items WHERE json_extract(doc,'$.title')='Снимок'").get().id)
 assert.equal(first.kind,'photo')
 assert.equal(first.photos,undefined)
 const editor=load(await (await get('/admin/events?edit='+first.id+'&kind=album')).text())
 assert.equal(editor('input[name=kind]').val(),'album')
 assert.equal(editor('input[name=photo][multiple]').length,1)
 await post('events',{...ref(first),...release,pictures:JSON.stringify([{original:0}])})
 const converted=item(first.id)
 assert.deepEqual(converted.photos,[{image:first.image,alt:'Вечер'}])
 assert.equal(converted.image,first.image)
 assert.equal(converted.cover,0)
 await post('build',{title:'Первый этап',action:'publish',alt:'Площадка'},[shot])
 const stage=item(db.prepare("SELECT id FROM items WHERE json_extract(doc,'$.title')='Первый этап'").get().id)
 assert.equal((await call(stage.image)).status,200)
 const clear={title:stage.title,...ref(stage),clearPhoto:'yes',action:'publish'}
 await post('build',clear,[shot],400)
 await post('build',clear)
 assert.equal(item(stage.id).image,'')
 assert.equal(item(stage.id).alt,'')
 assert.equal((await call(stage.image)).status,404)
 for(const section of ['merch','build'])await post(section,release,[shot],400)
 for(const section of ['merch','events']){
  await post(section,{title:'Нужен снимок'},[],400)
  await post(section,{title:'Одна фотография'},[shot,shot],400)
 }
})

test('Альбом · некорректная серия отклоняется целиком, проверяются лимиты файлов и размера',async t=>{
 const {media,login}=await local(t)
 const {post}=await login()
 const shot=await picture('red')
 await post('events',release,[shot,Buffer.from('not an image')],400)
 await post('events',release,[],400)
 await post('events',release,Array(13).fill(shot),400)
 const large=Buffer.alloc(8*1024*1024)
 assert.match(await post('events',release,[Buffer.concat([large,shot])],400),/8 МБ/)
 assert.match(await post('events',release,[large,large,large,large,shot],400),/32 МБ/)
 assert.equal(media(),0)
 await post('events',release,Array(12).fill(shot))
 assert.equal(media(),1)
})
