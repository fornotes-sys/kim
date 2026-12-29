// Run separately from the web server. The DB backups include committed WAL pages.
// Do not collect env files, keys, mail spools, logs or historical local snapshots.
import fs from 'node:fs'
import {join,dirname,basename,resolve,sep} from 'node:path'
import {createHash,randomUUID} from 'node:crypto'
import {checkRestoredKeys} from './backup-settings.mjs'
import {verifyMedia} from './backup-media.mjs'
import {backup,DatabaseSync} from 'node:sqlite'

const main='kim.sqlite',ledger='subscriptions.sqlite',manifest='manifest.json'
const roles={
 [main]:['settings','items','media'],
 [ledger]:['optins','receipt','delivery']
}
const audio=/^(?:\d{2}|day-\d{4}-\d{2}-\d{2})-(?:text|\d+)-[a-f0-9]{64}\.mp3$/
const project=fs.realpathSync(join(import.meta.dirname,'..'))
const inside=(dir,base)=>dir===base||dir.startsWith(base+sep)
function check(ok,message){if(!ok)throw Error(message)}
function directory(dir){
 check(fs.lstatSync(dir).isDirectory(),'Expected a real directory')
 return fs.realpathSync(dir)
}
function regular(path){
 const stat=fs.lstatSync(path)
 check(stat.isFile()&&stat.nlink===1&&stat.size>0,'Expected a non-empty regular file')
 return stat
}
function media(dir){
 const path=join(dir,'narration')
 if(!fs.readdirSync(dir).includes('narration'))return []
 directory(path)
 return fs.readdirSync(path).sort().map(name=>{
  check(audio.test(name),'Unexpected narration filename')
  regular(join(path,name))
  return 'narration/'+name
 })
}
async function describe(file){
 const bytes=regular(file).size
 const hash=createHash('sha256')
 for await(const chunk of fs.createReadStream(file))hash.update(chunk)
 return {bytes,sha256:hash.digest('hex')}
}
function inspect(file,role){
 const db=new DatabaseSync(file,{readOnly:true})
 try{
  check(db.prepare('PRAGMA integrity_check').get().integrity_check==='ok','SQLite integrity check failed')
  check(!db.prepare('PRAGMA foreign_key_check').get(),'SQLite references failed')
  for(const name of roles[role])check(db.prepare("SELECT 1 FROM sqlite_schema WHERE name=? AND type='table'").get(name),'Unexpected database role')
  if(role===main){
   check(db.prepare("SELECT count(*) n FROM pragma_table_info('settings') WHERE name IN ('k','v')").get().n===2,'Invalid settings schema')
   verifyMedia(db)
  }
 }finally{db.close()}
}
async function snapshot(src,out){
 regular(src)
 const db=new DatabaseSync(src,{readOnly:true})
 try{await backup(db,out)}finally{db.close()}
 fs.chmodSync(out,0o600)
 // The archive must be readable without creating auxiliary WAL / SHM files.
 const copy=new DatabaseSync(out)
 try{copy.exec('PRAGMA journal_mode=DELETE')}finally{copy.close()}
}
function copy(src,out){
 fs.copyFileSync(src,out,fs.constants.COPYFILE_EXCL)
 fs.chmodSync(out,0o600)
}
async function intoNew(target,sources,work){
 const path=join(directory(dirname(resolve(target))),basename(resolve(target)))
 check(!inside(path,project)&&!sources.some(dir=>inside(path,dir)),'Use a new directory outside the checkout and input data')
 // Exclusive creation also rejects an existing empty directory or a dangling link.
 fs.mkdirSync(path,{mode:0o700})
 try{return await work(path)}catch(error){
  fs.rmSync(path,{force:true,recursive:true})
  throw error
 }
}
export async function verifySet(input){
 const dir=directory(input),file=join(dir,manifest)
 check(regular(file).size<8*1024*1024,'Manifest too large')
 const data=JSON.parse(fs.readFileSync(file,'utf8'))
 check(data?.format===1&&typeof data.release==='string'&&/^[a-f0-9]{40}$/.test(data.release)&&
  Number.isSafeInteger(data.started)&&Number.isSafeInteger(data.ledgerAt)&&data.started>0&&data.ledgerAt>=data.started,'Invalid manifest')
 const names=[main,ledger,...media(dir)]
 check(fs.readdirSync(dir).every(n=>[manifest,main,ledger,'narration'].includes(n)),'Unexpected archive entry')
 check(Object.keys(data.files).length===names.length,'Changed file list')
 for(const name of names){
  const found=await describe(join(dir,name)),expected=data.files[name]
  check(expected?.bytes===found.bytes&&expected.sha256===found.sha256,'Bad file digest')
  if(roles[name])inspect(join(dir,name),name)
 }
 return data
}
export async function createSet(input,target,release){
 check(typeof release==='string'&&/^[a-f0-9]{40}$/.test(release),'Supply the full release commit SHA')
 const source=directory(input)
 return intoNew(target,[source],async dir=>{
  const data={format:1,release,started:Date.now(),files:{}}
  await snapshot(join(source,main),join(dir,main))
  const tracks=media(source)
  if(tracks.length)fs.mkdirSync(join(dir,'narration'),{mode:0o700})
  for(const name of tracks)copy(join(source,name),join(dir,name))
  data.ledgerAt=Date.now()
  await snapshot(join(source,ledger),join(dir,ledger))
  for(const name of [main,ledger,...tracks])data.files[name]=await describe(join(dir,name))
  fs.writeFileSync(join(dir,manifest),JSON.stringify(data,null,2)+'\n',{flag:'wx',mode:0o600})
  return verifySet(dir)
 })
}
// A saved permission belongs to the old deployment. Remove it only from the verified
// destination, never from an archive or from the running site.
function closeIndexing(file){
 const db=new DatabaseSync(file)
 try{
  const row=db.prepare("SELECT v FROM settings WHERE k='seo'").get()
  if(!row)return false
  let seo
  try{seo=JSON.parse(row.v)}catch{throw Error('Invalid search settings')}
  check(seo&&typeof seo==='object'&&!Array.isArray(seo),'Invalid search settings')
  if(seo.approvedOrigin==null)return false
  db.prepare("UPDATE settings SET v=? WHERE k='seo'").run(JSON.stringify({...seo,approvedOrigin:null}))
  return true
 }finally{db.close()}
}
export async function restoreSet(input,currentLedgerSet,target){
 const source=directory(input),latest=directory(currentLedgerSet)
 const data=await verifySet(source)
 const current=source===latest?data:await verifySet(latest)
 check(current.ledgerAt>=data.ledgerAt,'Cannot replace the subscription ledger with an older one')
 check(current.ledgerAt!==data.ledgerAt||current.files[ledger].sha256===data.files[ledger].sha256,
  'Ambiguous subscription ledgers with the same timestamp')
 return intoNew(target,[source,latest],async dir=>{
  if(Object.keys(data.files).length>2)fs.mkdirSync(join(dir,'narration'),{mode:0o700})
  for(const name of Object.keys(data.files)){
   const useCurrent=name===ledger
   const dest=join(dir,name)
   copy(join(useCurrent?latest:source,name),dest)
   const result=await describe(dest)
   check(result.sha256===(useCurrent?current:data).files[name].sha256,'Bad restored file digest')
   if(roles[name])inspect(dest,name)
  }
  const files={...data.files,[ledger]:current.files[ledger]}
  const indexPermissionCleared=closeIndexing(join(dir,main))
  if(indexPermissionCleared){
   inspect(join(dir,main),main)
   files[main]=await describe(join(dir,main))
  }
  return {...data,ledgerAt:current.ledgerAt,files,indexPermissionCleared}
 })
}
// For a scheduled offline exercise on a separate host. Never boot the app, contact a
// provider, touch source files, or delete an operator-supplied path.
export async function drillSet(input,currentLedgerSet,parent){
 const started=performance.now()
 const target=join(directory(parent),'kim-drill-'+randomUUID())
 const data=await restoreSet(input,currentLedgerSet,target)
 try{
  const mainDb=new DatabaseSync(join(target,main),{readOnly:true})
  let keyCheck='not-provided'
  try{
   const seo=mainDb.prepare("SELECT v FROM settings WHERE k='seo'").get()
   check(!seo||JSON.parse(seo.v).approvedOrigin==null,'Unexpected search permission')
   const key=process.env.KIM_KEY
   if(key!==undefined){
    check(/^[a-f0-9]{64}$/i.test(key),'Invalid key format')
    const ledgerDb=new DatabaseSync(join(target,ledger),{readOnly:true})
    try{
     keyCheck=checkRestoredKeys(mainDb,ledgerDb,Buffer.from(key,'hex'))?'verified':'no-encrypted-records'
    }finally{ledgerDb.close()}
   }
  }finally{mainDb.close()}
  return {...data,keyCheck,elapsedMs:Math.round(performance.now()-started)}
 }finally{fs.rmSync(target,{recursive:true,force:true})}
}
if(import.meta.main){
 const [op,...args]=process.argv.slice(2)
 try{
  const action=new Map([['create',createSet],['verify',verifySet],['restore',restoreSet],['drill',drillSet]]).get(op)
  if(!action||args.length!==action.length||args.some(x=>!x.trim())){
   console.error('Usage: create DATA NEW_SET COMMIT_SHA | verify SET | restore SET LATEST_SET NEW_DATA | drill SET LATEST_SET SCRATCH_PARENT')
   process.exit(2)
  }
  const {release,started,ledgerAt,files,indexPermissionCleared,keyCheck,elapsedMs}=await action(...args)
  console.log(JSON.stringify({ok:true,op,release,started,ledgerAt,files:Object.keys(files).length,indexPermissionCleared,keyCheck,elapsedMs}))
 }catch(e){console.error('Recovery failed:',e.code||'Archive, settings or input verification failed');process.exitCode=1}
}
