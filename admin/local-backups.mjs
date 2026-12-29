import fs from 'node:fs'
import {createHmac,randomUUID} from 'node:crypto'
import {join} from 'node:path'
import {DatabaseSync} from 'node:sqlite'
import {snapshotDigest,verifyMedia,BackupMediaError} from './backup-media.mjs'
import {checkSettings} from './backup-settings.mjs'
import {hour,remaining,backupProblem,diskReport} from './backup-status.mjs'

const interval=5*60000
const logError='Копия создана. Не удалось записать событие в журнал сервера.'
const failureText='Не удалось создать или проверить копию. Проверьте диск, настройки и журнал сервера.'
const healthy=health=>health.startsWith('Исправна')

function digest(path){
 const side=path+'.sha256'
 if(!fs.existsSync(side)||fs.lstatSync(side).size!==64||!fs.lstatSync(side).isFile())return ''
 return fs.readFileSync(side,'utf8')
}

function verify(path,key,expected){
 let copy
 try{
  if(!expected||snapshotDigest(path)!==expected)return 'Контрольная сумма не совпала'
  copy=new DatabaseSync(path,{readOnly:true})
  if(copy.prepare('PRAGMA integrity_check').get().integrity_check!=='ok')return 'Ошибка SQLite'
  checkSettings(copy,key)
  return 'Исправна · записей '+verifyMedia(copy)
 }catch(error){
  return error instanceof BackupMediaError?error.message:'Ошибка проверки файла или ключа'
 }finally{copy?.close()}
}

export function localBackups({db,copies,key,record,clock=Date.now,keepHourly=0}){
 const names=()=>fs.readdirSync(copies).filter(n=>/^\d{13}\.sqlite$/.test(n)).sort().reverse()
 const alarms=new Map()
 let last,failure='',logWarning='',rotationWarning=''
 function alarm(kind='copy'){
  const previous=alarms.get(kind)
  if(previous&&clock()>=previous&&clock()-previous<hour)return
  try{
   record('alarm',kind==='space'?'Сервер · место на диске':'Сервер')
   alarms.set(kind,clock())
  }catch{console.error('Не удалось записать предупреждение о копии')}
 }
 function read(name,check,known){
  const path=join(copies,name),stamp=Number(name.slice(0,13))
  const {size,mtimeMs}=fs.statSync(path)
  const sum=known??(check?digest(path):null)
  const health=check?verify(path,key,sum):''
  if(check&&!healthy(health))alarm()
  return {name,size,mtimeMs,sum,stamp,health,time:new Date(stamp).toLocaleString('ru-RU',{timeZone:'Europe/Moscow'})}
 }
 function changed(row){
  const path=join(copies,row.name)
  const f=fs.statSync(path)
  return row.size!==f.size||row.mtimeMs!==f.mtimeMs||row.sum!==digest(path)
 }
 function storage(){
  const space=diskReport(copies,db,last?.size)
  if(space.warning)alarm('space')
  return space
 }
 function warning(){
  if(failure)return failure
  try{
   if(last&&changed(last))return 'Файл последней копии изменился. Проверьте его.'
   return backupProblem(last,diskReport(copies,db,last?.size),clock())||rotationWarning||logWarning
  }catch{return 'Не удалось прочитать последнюю копию.'}
 }
 function view(selected){
  const backups=names().map((name,i)=>read(name,!i||selected===name))
  last=backups[0]
  const space=storage()
  return {backups,storage:space,backupWarning:failure||backupProblem(last,space,clock())||rotationWarning||logWarning}
 }
 function create(actor='Сервер'){
  const name=clock()+'.sqlite',file=join(copies,name),temp=file+'.'+randomUUID()+'.tmp'
  let wroteDigest=false
  try{
   if(fs.existsSync(file))throw Error('Snapshot already exists')
   db.prepare('VACUUM INTO ?').run(temp)
   const sum=snapshotDigest(temp)
   const health=verify(temp,key,sum)
   if(!healthy(health))throw Error('Snapshot verification failed')
   fs.writeFileSync(file+'.sha256',sum,{flag:'wx'})
   wroteDigest=true
   fs.renameSync(temp,file)
   last={...read(name,false,sum),health}
   failure=''
   storage()
   try{
    record('backup',actor)
    logWarning=''
   }catch{
    logWarning=logError
    console.error(logWarning)
   }
   return health
  }catch(error){
   failure=failureText
   alarm()
   if(wroteDigest&&!fs.existsSync(file))fs.rmSync(file+'.sha256',{force:true})
   throw error
  }finally{fs.rmSync(temp,{force:true})}
 }
 // Only tick marks its own verified snapshots. The name and checksum are bound
 // to this installation, so manual copies and pre-existing history stay outside.
 function rotate(){
  if(!Number.isSafeInteger(keepHourly)||keepHourly<1)return
  const tag=(name,sum)=>createHmac('sha256',key).update('kim-hourly-v1:'+name+':'+sum).digest('hex')
  const regular=path=>{
   const stat=fs.lstatSync(path,{throwIfNoEntry:false})
   return stat?.isFile()&&stat.nlink===1&&stat
  }
  try{
   const current=join(copies,last.name)
   if(changed(last)||!healthy(last.health)||snapshotDigest(current)!==last.sum)throw Error('Snapshot changed')
   fs.writeFileSync(current+'.hourly',tag(last.name,last.sum),{flag:'wx',mode:0o600})
   let kept=1
   for(const name of names()){
    if(name>=last.name)continue
    const path=join(copies,name),marker=path+'.hourly'
    if(regular(marker)?.size!==64||!regular(path)||!regular(path+'.sha256'))continue
    const sum=digest(path)
    if(!sum||fs.readFileSync(marker,'utf8')!==tag(name,sum))continue
    if(kept<keepHourly){
     if(snapshotDigest(path)===sum)kept++
     continue
    }
    if(!healthy(verify(path,key,sum)))continue
    fs.unlinkSync(marker)
    fs.unlinkSync(path)
    fs.unlinkSync(path+'.sha256')
   }
   rotationWarning=''
  }catch{
   // A cleanup error must not trigger more snapshots on every five-minute tick.
   rotationWarning='Не удалось завершить ротацию почасовых копий. Проверьте диск.'
   alarm()
  }
 }
 function tick(){
  try{
   const now=clock(),files=names()
   const latest=files.find(name=>Number(name.slice(0,13))<=now)
   if(files[0]&&files[0]!==latest)alarm()
   if(latest&&(last?.name!==latest||changed(last)))last=read(latest,true)
   if(!latest||!healthy(last.health)||!remaining(last.stamp,now)||failure){
    create()
    rotate()
   }else storage()
   return Math.min(interval,Math.max(1000,remaining(last.stamp,clock())))
  }catch{
   failure=failureText
   alarm()
   console.error(failure)
   return interval
  }
 }
 return {tick,view,create,warning}
}
