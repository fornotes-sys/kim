// Private workstation only. Keep the schedule and check results on this device,
// outside the recovery set. A restored profile never enables a new schedule.
import fs from 'node:fs'
import {basename,join} from 'node:path'
import {homedir} from 'node:os'
import {randomUUID} from 'node:crypto'
import {createPortable,verifyPortable} from './workstation.mjs'
import {bytesLabel,hour} from './backup-status.mjs'

const day=24*hour, retry=15*60000
const folder=/^KiM-\d{4}-\d\d-\d\dT\d\d-\d\d-\d\dZ-[a-f0-9]{6}$/
const valid=name=>typeof name==='string'&&folder.test(name)
const stamp=n=>Number.isSafeInteger(n)&&n>0
const checkFailed='Проверка не пройдена. Сохраните папку для разбора и проверьте другую копию.'
const copyFailed='Полную копию создать не удалось. Проверьте место на диске, доступ к папке и ключ.'
const statusFailed='Проверьте доступ к настройкам полных копий. Расписание приостановлено.'
const counts=['articles','articleVersions','series','seriesVersions','feedback','decisions','notes','commemorations']
const receiptOk=r=>r&&valid(r.name)&&stamp(r.started)&&stamp(r.checked)&&/^[a-f0-9]{40}$/.test(r.release)&&
 counts.every(k=>Number.isSafeInteger(r.counts?.[k])&&r.counts[k]>=0)
function load(file){
 const stat=fs.lstatSync(file,{throwIfNoEntry:false})
 if(!stat)return {enabled:false,receipts:[]}
 if(stat.isFile()&&stat.size<65536){
  const data=JSON.parse(fs.readFileSync(file,'utf8'))
  if(typeof data.enabled==='boolean'&&Array.isArray(data.receipts)&&data.receipts.every(receiptOk)&&
   (!data.failed||stamp(data.failed))&&(!data.bad||valid(data.bad)))return data
 }
 throw Error(statusFailed)
}
function store(file,value){
 const temp=file+'.'+randomUUID()
 try{
  fs.writeFileSync(temp,JSON.stringify(value),{mode:0o600,flag:'wx',flush:true})
  fs.renameSync(temp,file)
 }finally{fs.rmSync(temp,{force:true})}
}
function spaceForCopy(home,parent){
 const size=name=>fs.statSync(join(home,name),{throwIfNoEntry:false})?.size||0
 let bytes=['kim.sqlite','subscriptions.sqlite','kim.sqlite-wal','subscriptions.sqlite-wal'].reduce((n,f)=>n+size(f),0)
 if(fs.existsSync(join(home,'narration'))){
  for(const name of fs.readdirSync(join(home,'narration')))bytes+=size(join('narration',name))
 }
 const {bavail,bsize}=fs.statfsSync(parent)
 // Allow room for the archive and a temporary restore on the same volume.
 return {size:bytesLabel(bytes),available:bytesLabel(bavail*bsize),enough:bavail*bsize>bytes*2+256*1024**2}
}
export function portableCopies({home,parent=join(homedir(),'KiM-Backups'),clock=Date.now,create=createPortable,
 verify=verifyPortable,space=spaceForCopy,release=()=>fs.readFileSync(new URL('../release.txt',import.meta.url),'utf8').trim()}){
 const file=join(home,'.portable-status.json')
 let state,broken=false,busy=false
 try{state=load(file)}catch{state={enabled:false,receipts:[]};broken=true}
 function persist(next){
  try{store(file,next);state=next;broken=false}
  catch{broken=true;throw Error(statusFailed)}
 }
 function directory(make=false){
  if(make)fs.mkdirSync(parent,{recursive:true,mode:0o700})
  const stat=fs.lstatSync(parent,{throwIfNoEntry:false})
  if(stat&&!stat.isDirectory())throw Error(copyFailed)
  return !!stat
 }
 function names(){
  if(!directory())return []
  return fs.readdirSync(parent,{withFileTypes:true}).filter(e=>valid(e.name)&&e.isDirectory()).map(e=>e.name).sort().reverse()
 }
 function due(now){
  const latest=state.receipts.find(r=>r.started<=now)
  return !latest||now-latest.started>=day
 }
 function warning(){
  if(broken)return statusFailed
  if(state.bad)return checkFailed
  if(state.failed)return copyFailed
  if(state.enabled&&!busy&&due(clock()))return 'Пора создать полную копию. Проверьте расписание.'
  return ''
 }
 function view(){
  const result={enabled:state.enabled,busy,warning:warning(),list:[],total:0,broken}
  try{
   const found=names()
   result.total=found.length
   if(directory()){
    result.space=space(home,parent)
    if(!result.space.enough)result.warning||='Мало места для полной копии и пробного восстановления.'
   }
   result.list=found.slice(0,6).map(name=>({
    name,failed:state.bad===name,receipt:state.receipts.find(r=>r.name===name)
   }))
   const latest=state.receipts[0]
   if(latest&&!found.includes(latest.name))result.warning||='Последнюю проверенную копию переместили или удалили. Убедитесь, что она доступна на другом носителе.'
  }catch{result.warning||='Не удалось прочитать папку полных копий.'}
  return result
 }
 async function run(action,name){
  if(busy)throw Error('Дождитесь окончания проверки и обновите страницу.')
  if(broken)throw Error(statusFailed)
  if(action==='enable'||action==='disable'){
   persist({...state,enabled:action==='enable'})
   return action==='disable'?'Ежедневные копии выключены. Все сохранённые папки остались на месте.':'Ежедневные копии включены.'
  }
  if(!['create','verify'].includes(action))throw Error('Выберите действие.')
  const checking=action==='verify'
  if(checking&&(!valid(name)||!names().slice(0,6).includes(name)))throw Error('Обновите список и выберите папку заново.')
  busy=true
  try{
   let result
   try{
    if(checking)result=await verify(join(parent,name),join(home,'local.key'))
    else{
     directory(true)
     if(!space(home,parent).enough)throw Error()
     result=await create(home,parent,release())
     name=basename(result.target)
    }
    const receipt={name,release:result.release,started:result.started,counts:result.counts,checked:clock()}
    if(!receiptOk(receipt)||receipt.started>receipt.checked)throw Error()
    const receipts=[receipt,...state.receipts.filter(r=>r.name!==name)].sort((a,b)=>b.started-a.started).slice(0,12)
    persist({...state,receipts,failed:checking?state.failed:0,bad:state.bad===name?'':state.bad})
   }catch{
    if(broken)throw Error(statusFailed)
    persist(checking?{...state,bad:name}:{...state,failed:clock()})
    throw Error(checking?checkFailed:copyFailed)
   }
   return checking?'Проверка пройдена. Рабочие данные не менялись.':'Полная копия создана. Пробное восстановление прошло успешно.'
  }finally{busy=false}
 }
 async function tick(){
  const now=clock()
  if(broken||busy||!state.enabled||!due(now))return
  if(state.failed&&state.failed<=now&&now-state.failed<retry)return
  try{await run('create')}catch{/* The owner sees the failure on both screens. */}
 }
 return {run,tick,view,warning}
}

export function mountPortable(admin,copies){
 admin.post('/backups/portable',async(req,res)=>{
  if(!req.user.primary||req.body?.csrf!==req.user.csrf)return res.sendStatus(403)
  try{
   const text=await copies.run(req.body.action,req.body.name)
   req.user.portableResult={text,ok:true}
   if(req.body.action==='enable')await copies.tick()
  }catch(error){
   req.user.portableResult={text:/^[А-ЯЁ]/.test(error.message)?error.message:'Не удалось выполнить операцию. Проверьте папку копий.',ok:false}
  }
  res.redirect(303,'/admin/backups#portable')
 })
}
