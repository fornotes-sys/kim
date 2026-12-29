// Private workstation edition. Never use a hosted instance's database or credentials.
import {spawn,spawnSync} from 'node:child_process'
import {randomBytes} from 'node:crypto'
import {existsSync,mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {homedir} from 'node:os'
import {join,resolve} from 'node:path'
import {createInterface} from 'node:readline/promises'
import {DatabaseSync} from 'node:sqlite'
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

async function start(){
 process.umask(0o077)
 const win=process.platform==='win32'
 const home=win?join(process.env.LOCALAPPDATA,'KiM-Editor-200'):join(homedir(),'.kim-editor-200')
 const keyFile=join(home,'local.key'),file=join(home,'kim.sqlite')
 const source=resolve(process.env.KIM_DRAFTS_DIR||join(import.meta.dirname,'../private'))
 if(process.env.KIM_MAINTENANCE==='1')throw Error('Запуск во время обслуживания отключён.')
 if(existsSync(file)&&!existsSync(keyFile))throw Error('Восстановите файл local.key от этой базы из резервной копии.')
 mkdirSync(home,{recursive:true,mode:0o700})
 if(!existsSync(keyFile))writeFileSync(keyFile,randomBytes(32).toString('hex'),{flag:'wx',mode:0o600})
 const key=readFileSync(keyFile,'utf8').trim()
 if(!/^[a-f0-9]{64}$/.test(key))throw Error('Проверьте файл local.key.')
 const result=spawnSync(process.execPath,[join(import.meta.dirname,'prepare-editorial.mjs')],{
  env:{KIM_DATA:home,KIM_DRAFTS_DIR:source},encoding:'utf8'
 })
 if(result.status!==0)throw Error(result.stderr||'Не удалось подготовить базу.')
 const {total,added}=JSON.parse(result.stdout)
 console.log('Статей в редакции — '+total+'. Добавлено — '+added+'.')
 const db=new DatabaseSync(file,{readOnly:true})
 let known
 try{known=JSON.parse(db.prepare("SELECT v FROM settings WHERE k='login'").get()?.v||'{}').salt}
 finally{db.close()}
 // setup() only needs the original password to initialise the salted verifier.
 const password=known?randomBytes(32).toString('hex'):await newPassword()
 const origin='http://127.0.0.1:3010',url=origin+'/admin/articles'
 for(const k of Object.keys(process.env))if(/^(KIM_|SMTP_|IMAP_|MAX_)/.test(k))delete process.env[k]
 Object.assign(process.env,{PORT:'3010',KIM_ORIGIN:origin,KIM_DATA:home,KIM_KEY:key,KIM_PASSWORD:password})
 const {server}=await import('./server.mjs')
 delete process.env.KIM_PASSWORD
 delete process.env.KIM_KEY
 server.on('error',error=>{
  console.error(error.code==='EADDRINUSE'?'Порт 3010 занят. Проверьте, не открыта ли уже редакция.':error.message)
  process.exit(1)
 })
 server.once('listening',()=>{
  console.log('Откройте '+url+'\nОсновной администратор оставляет почту пустой. Для священника создайте запись в разделе «Пользователи».')
  console.log('Публикации видны только на этом компьютере. Для остановки нажмите Ctrl+C.')
  console.log('Каталог данных — '+home)
  if(win){
   const browser=spawn(join(process.env.SystemRoot,'System32','rundll32.exe'),['url.dll,FileProtocolHandler',url],{stdio:'ignore',detached:true})
   browser.on('error',()=>console.log('Откройте адрес в браузере вручную.'))
   browser.unref()
  }
 })
}
start().catch(e=>{console.error(e.message);process.exitCode=1})
