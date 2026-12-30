// Private workstation edition. Never use a hosted instance's database or credentials.
import {spawn,spawnSync} from 'node:child_process'
import {randomBytes} from 'node:crypto'
import {existsSync,lstatSync,mkdtempSync,renameSync,rmSync,writeFileSync} from 'node:fs'
import {once} from 'node:events'
import {DatabaseSync} from 'node:sqlite'
import {inspectEditorial} from './editorial-integrity.mjs'
import {inspectStore,markReady} from './render-store.mjs'
import {localHome,readKey,reserve} from './workstation.mjs'
import {dirname,join,resolve} from 'node:path'
import {createInterface} from 'node:readline/promises'
import {Writable} from 'node:stream'

async function newPassword(){
 if(!process.stdin.isTTY)throw Error('Для первого запуска откройте программу в терминале.')
 console.log('Задайте пароль основного администратора. Используйте от 16 до 256 символов. Сохраните его в менеджере паролей.')
 const rl=createInterface({input:process.stdin,output:new Writable({write(_chunk,_encoding,done){done()}}),terminal:true,historySize:0})
 rl.once('SIGINT',()=>process.exit(1))
 try{
  for(;;){
   process.stdout.write('Новый пароль (ввод скрыт) > ')
   const first=await rl.question('')
   process.stdout.write('\nПовторите пароль > ')
   const second=await rl.question('')
   process.stdout.write('\n')
   if(first===second&&first.trim().length>=16&&first.length<=256)return first
   console.log('Пароли не совпали или длина не подходит. Попробуйте ещё раз.')
  }
 }finally{rl.close()}
}

// Read before any importer can recreate a lost table or fill a missing record.
function validateEdition(home,seal=false){
 const db=new DatabaseSync(join(home,'kim.sqlite'),{readOnly:!seal})
 try{
  const marker=db.prepare("SELECT v FROM settings WHERE k='editorial-integrity-v1'").get()
  if(marker&&JSON.parse(marker.v)?.done!==true)throw Error('Проверьте отметку версии редакции.')
  inspectEditorial(db,{strict:!!marker||seal})
  if(seal&&!marker)db.prepare("INSERT INTO settings(k,v) VALUES('editorial-integrity-v1',?)").run(JSON.stringify({done:true}))
 }finally{db.close()}
}

async function start(){
 process.umask(0o077)
 const win=process.platform==='win32'
 const home=localHome(),keyFile=join(home,'local.key')
 const source=resolve(process.env.KIM_DRAFTS_DIR||join(import.meta.dirname,'../private'))
 if(process.env.KIM_MAINTENANCE==='1')throw Error('Запуск во время обслуживания отключён.')
 const releasePort=await reserve()
 let key,password
 try{
  const fresh=!lstatSync(home,{throwIfNoEntry:false})
  if(!fresh&&(!lstatSync(home).isDirectory()||!existsSync(join(home,'kim.sqlite'))))throw Error('В папке редакции нет основной базы. Проверьте копию перед запуском.')
  key=fresh?randomBytes(32).toString('hex'):readKey(keyFile)
  const before=fresh?{}:inspectStore(home,Buffer.from(key,'hex'))
  if(before.initialized)validateEdition(home)
  const stage=fresh?mkdtempSync(join(dirname(home),'.kim-new-')):home
  try{
   const result=spawnSync(process.execPath,[join(import.meta.dirname,'prepare-editorial.mjs')],{
    env:{KIM_DATA:stage,KIM_DRAFTS_DIR:source},encoding:'utf8'
   })
   if(result.status!==0)throw Error('Не удалось подготовить базу. Проверьте подборки, каталог данных и резервную копию.')
   const {total,added,series}=JSON.parse(result.stdout)
   if(total!==200||before.initialized&&added!==0)throw Error('Не удалось проверить все 200 статей.')
   console.log('Статей в редакции — '+total+'. Добавлено — '+added+'.')
   if(series)console.log('Выпусков добавлено — '+series.added+'. Сохранено своих версий — '+series.kept+'.')
   password=before.hasLogin?randomBytes(32).toString('hex'):await newPassword()
   if(fresh){
    writeFileSync(join(stage,'local.key'),key,{flag:'wx',mode:0o600})
    renameSync(stage,home)
   }
  }finally{if(fresh&&existsSync(stage))rmSync(stage,{recursive:true,force:true})}
 }finally{await releasePort()}
 const origin='http://127.0.0.1:3010',url=origin+'/admin/today'
 for(const k of Object.keys(process.env))if(/^(KIM_|SMTP_|IMAP_|MAX_)/.test(k))delete process.env[k]
 Object.assign(process.env,{PORT:'3010',KIM_ORIGIN:origin,KIM_DATA:home,KIM_KEY:key,KIM_PASSWORD:password,KIM_SAMPLE_NOTES:'1'})
 const {server,editorialReady}=await import('./server.mjs?local')
 delete process.env.KIM_PASSWORD
 delete process.env.KIM_KEY
 try{
  if(!server.listening)await once(server,'listening')
  const store=inspectStore(home,Buffer.from(key,'hex'))
  if(!store.initialized)markReady(home)
  if(!inspectStore(home,Buffer.from(key,'hex')).initialized)throw Error('Редакция не готова.')
  validateEdition(home,true)
  editorialReady()
 }catch(error){server.close();throw error}
 console.log('Откройте '+url+'\nОсновной администратор оставляет почту пустой. Для священника создайте запись в разделе «Пользователи».')
 console.log('Статьи и отметки сохраняются на этом компьютере. Синхронизации с Render нет. Для остановки нажмите Ctrl+C.')
 console.log('Каталог данных — '+home)
 if(win){
  const browser=spawn(join(process.env.SystemRoot,'System32','rundll32.exe'),['url.dll,FileProtocolHandler',url],{stdio:'ignore',detached:true})
  browser.on('error',()=>console.log('Откройте адрес в браузере вручную.'))
  browser.unref()
 }
}
start().catch(e=>{console.error(/^[А-ЯЁ]/.test(e.message)?e.message:'Запуск не удался. Проверьте каталог данных и версию Node.js.');process.exitCode=1})
