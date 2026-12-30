// Private workstation only. Data live outside both the application and its archives.
import {existsSync,lstatSync,mkdirSync,readFileSync,realpathSync,writeFileSync,mkdtempSync,renameSync,rmSync} from 'node:fs'
import {homedir,tmpdir} from 'node:os'
import {join,dirname,resolve,relative,isAbsolute,sep} from 'node:path'
import {DatabaseSync} from 'node:sqlite'
import {createServer} from 'node:net'
import {once} from 'node:events'
import {createInterface} from 'node:readline/promises'
import {randomUUID} from 'node:crypto'
import {createSet,restoreSet} from './recovery-set.mjs'
import {inspectStore,markReady} from './render-store.mjs'
import {inspectEditorial} from './editorial-integrity.mjs'

export function localHome(){
 return process.platform==='win32'?join(process.env.LOCALAPPDATA,'KiM-Editor-200'):join(homedir(),'.kim-editor-200')
}

export function readKey(path){
 if(!existsSync(path)||!lstatSync(path).isFile())throw Error('Нужен файл local.key от этой редакции.')
 const key=readFileSync(path,'utf8').trim()
 if(!/^[a-f0-9]{64}$/.test(key))throw Error('Проверьте файл local.key.')
 return key
}

// Check the same address as the previous desktop edition before touching its data.
export async function reserve(port=3010){
 const socket=createServer(client=>client.destroy())
 socket.listen({host:'127.0.0.1',port,exclusive:true})
 try{await once(socket,'listening')}
 catch{throw Error('Закройте запущенную редакцию. Если она закрыта, проверьте, свободен ли порт '+port+'.')}
 return ()=>new Promise(done=>socket.close(done))
}

function accepted(home,key){
 const store=inspectStore(home,Buffer.from(key,'hex'))
 if(!store.initialized||!store.hasLogin)throw Error('Сначала запустите полную редакцию и завершите первую настройку.')
}

// Backup, standalone verification and transfer all check the restored files.
// Never prepare an incomplete database by booting the app during this check.
async function restoreChecked(input,dir,key){
 const {release,started}=await restoreSet(input,input,dir)
 accepted(dir,key)
 const db=new DatabaseSync(join(dir,'kim.sqlite'),{readOnly:true})
 try{
  const marker=db.prepare("SELECT v FROM settings WHERE k='editorial-integrity-v1'").get()
  if(marker&&JSON.parse(marker.v)?.done!==true)throw Error('Проверьте отметку версии редакции.')
  const counts=inspectEditorial(db,{strict:!!marker})
  return {release,started,counts}
 }finally{db.close()}
}

export async function verifyPortable(input,keyPath){
 const key=readKey(keyPath)
 const temp=realpathSync(tmpdir())
 const rel=relative(realpathSync(input),temp)
 if(!(isAbsolute(rel)||rel==='..'||rel.startsWith('..'+sep)))throw Error('Выберите папку копии отдельно от временной папки.')
 const root=mkdtempSync(join(temp,'.kim-check-'))
 try{
  return await restoreChecked(input,join(root,'restore'),key)
 }finally{rmSync(root,{recursive:true,force:true})}
}

// Keep incomplete copies out of the list and publish by rename on the same volume.
export async function createPortable(home,parent,release){
 const key=readKey(join(home,'local.key'))
 accepted(home,key)
 if(!lstatSync(parent).isDirectory())throw Error('Проверьте папку для копий.')
 const name='KiM-'+new Date().toISOString().replaceAll(':','-').replace(/\.\d+Z$/,'Z')+'-'+randomUUID().slice(0,6)
 const target=join(parent,name)
 const root=mkdtempSync(join(parent,'.kim-pending-'))
 try{
  const set=join(root,'archive')
  await createSet(home,set,release)
  const result=await verifyPortable(set,join(home,'local.key'))
  if(lstatSync(target,{throwIfNoEntry:false}))throw Error('Папка для этой копии уже существует. Повторите создание копии.')
  renameSync(set,target)
  return {target,...result}
 }finally{rmSync(root,{recursive:true,force:true})}
}

export async function portableBackup(home,parent,release){
 return (await createPortable(home,parent,release)).target
}

export async function portableRestore(home,input,keyPath){
 const denyExisting=()=>{
  if(lstatSync(home,{throwIfNoEntry:false}))throw Error('Каталог редакции уже существует. Восстановление возможно только на новом месте. Ваши данные сохранены.')
 }
 denyExisting()
 const key=readKey(keyPath)
 const root=mkdtempSync(join(dirname(home),'.kim-restore-'))
 try{
  const dir=join(root,'restore')
  await restoreChecked(input,dir,key)
  writeFileSync(join(dir,'local.key'),key,{flag:'wx',mode:0o600})
  markReady(dir)
  denyExisting()
  renameSync(dir,home)
 }finally{rmSync(root,{recursive:true,force:true})}
}

async function program(){
 process.umask(0o077)
 const [op,...paths]=process.argv.slice(2)
 const releasePort=op==='verify'?null:await reserve()
 try{
  if(op==='backup'){
   const home=localHome()
   const release=readFileSync(new URL('../release.txt',import.meta.url),'utf8').trim()
   const parent=paths.length?resolve(paths[0]):join(homedir(),'KiM-Backups')
   mkdirSync(parent,{recursive:true,mode:0o700})
   const target=await portableBackup(home,parent,release)
   console.log('Копия создана и проверена пробным восстановлением. Папка с копией\n'+target)
   console.log('Для переноса сохраните файл ключа отдельно от копии\n'+join(home,'local.key'))
   console.log('В копии есть закрытые материалы. Храните её в защищённом месте.')
  }else if(op==='restore'||op==='verify'){
   const input=createInterface({input:process.stdin,output:process.stdout})
   try{
    const ask=async label=>resolve((paths.shift()||await input.question(label+' > ')).trim().replace(/^"(.*)"$/,'$1'))
    if(op==='verify')console.log('Проверка пройдёт во временной папке. Рабочая редакция останется без изменений.')
    else console.log('Укажите самую свежую проверенную копию. Действующая редакция не заменяется.')
    const dir=await ask('Путь к папке с manifest.json'),key=await ask('Путь к файлу local.key')
    if(op==='verify'){
     const {started,counts:c}=await verifyPortable(dir,key)
     const date=new Date(started).toLocaleString('ru-RU',{timeZone:'Europe/Moscow'})
     console.log('Пробное восстановление прошло успешно. Копия от '+date+' МСК.')
     console.log('Статей — '+c.articles+', версий — '+c.articleVersions+'. Выпусков — '+c.series+', версий — '+c.seriesVersions+'.')
     console.log('Замечаний — '+c.feedback+', из них с решением — '+c.decisions+'.')
     console.log('Записок — '+c.notes+', отметок о поминовении — '+c.commemorations+'.')
     return
    }
    await portableRestore(localHome(),dir,key)
    console.log('Редакция восстановлена. Откройте Start-KiM.cmd и войдите по прежнему паролю.')
   }finally{input.close()}
  }else throw Error('Выберите backup, verify или restore.')
 }finally{await releasePort?.()}
}

if(import.meta.main)program().catch(error=>{
 const text=/^[А-ЯЁ]/.test(error.message)?error.message:'Операция не завершена. Проверьте копию, права на папку и свободное место.'
 console.error(text)
 process.exitCode=1
})
