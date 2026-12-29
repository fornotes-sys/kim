// Private workstation only. Data live outside both the application and its archives.
import {existsSync,lstatSync,mkdirSync,readFileSync,writeFileSync,mkdtempSync,renameSync,rmSync} from 'node:fs'
import {homedir} from 'node:os'
import {join,dirname,resolve} from 'node:path'
import {createServer} from 'node:net'
import {once} from 'node:events'
import {createInterface} from 'node:readline/promises'
import {randomUUID} from 'node:crypto'
import {createSet,restoreSet} from './recovery-set.mjs'
import {inspectStore,markReady} from './render-store.mjs'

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

// A real restore in a scratch directory checks keys and all 200 IDs as well as file digests.
export async function portableBackup(home,parent,release){
 const key=readKey(join(home,'local.key'))
 accepted(home,key)
 const name='KiM-'+new Date().toISOString().replaceAll(':','-').replace(/\.\d+Z$/,'Z')+'-'+randomUUID().slice(0,6)
 const target=join(parent,name)
 await createSet(home,target,release)
 const root=mkdtempSync(join(dirname(home),'.kim-check-'))
 try{
  const dir=join(root,'restore')
  await restoreSet(target,target,dir)
  accepted(dir,key)
 }finally{rmSync(root,{recursive:true,force:true})}
 return target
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
  await restoreSet(input,input,dir)
  accepted(dir,key)
  writeFileSync(join(dir,'local.key'),key,{flag:'wx',mode:0o600})
  markReady(dir)
  denyExisting()
  renameSync(dir,home)
 }finally{rmSync(root,{recursive:true,force:true})}
}

async function program(){
 process.umask(0o077)
 const [op,...paths]=process.argv.slice(2)
 const home=localHome()
 const releasePort=await reserve()
 try{
  if(op==='backup'){
   const release=readFileSync(new URL('../release.txt',import.meta.url),'utf8').trim()
   const parent=paths.length?resolve(paths[0]):join(homedir(),'KiM-Backups')
   mkdirSync(parent,{recursive:true,mode:0o700})
   const target=await portableBackup(home,parent,release)
   console.log('Копия создана и проверена пробным восстановлением. Папка с копией\n'+target)
   console.log('Для переноса сохраните файл ключа отдельно от копии\n'+join(home,'local.key'))
   console.log('В копии есть закрытые материалы. Храните её в защищённом месте.')
  }else if(op==='restore'){
   const input=createInterface({input:process.stdin,output:process.stdout})
   try{
    const ask=async label=>resolve((paths.shift()||await input.question(label+' > ')).trim().replace(/^"(.*)"$/,'$1'))
    console.log('Укажите самую свежую проверенную копию. Действующая редакция не заменяется.')
    await portableRestore(home,await ask('Путь к папке с manifest.json'),await ask('Путь к файлу local.key'))
    console.log('Редакция восстановлена. Откройте Start-KiM.cmd и войдите по прежнему паролю.')
   }finally{input.close()}
  }else throw Error('Выберите backup или restore.')
 }finally{await releasePort()}
}

if(import.meta.main)program().catch(error=>{
 const text=/^[А-ЯЁ]/.test(error.message)?error.message:'Операция не завершена. Проверьте копию, права на папку и свободное место.'
 console.error(text)
 process.exitCode=1
})
