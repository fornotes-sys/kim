import {randomUUID} from 'node:crypto'
import {step,moscow,validDay} from './readings.mjs'
import {reportRows} from './visibility.mjs'
import {searchPageResolver} from './ai-match.mjs'
import {googleConfig,fetchGoogle} from './webmaster-google.mjs'
import {yandexConfig,fetchYandex} from './webmaster-yandex.mjs'

const sources={
 yandex:{label:'Яндекс Вебмастер',source:'Яндекс',configure:yandexConfig,download:fetchYandex,zone:'Europe/Moscow'},
 google:{label:'Google Search Console',source:'Google',configure:googleConfig,download:fetchGoogle,zone:'America/Los_Angeles'}
}
const failures={
 auth:'Проверьте доступ к отчёту и срок действия токена.',
 site:'Проверьте адрес ресурса и подтверждение домена.',
 pending:'Сервис пока не подготовил статистику.',
 quota:'Исчерпана квота сервиса.',
 limit:'Отчёт превысил лимит загрузки. Сохранены предыдущие данные.',
 network:'Не удалось получить ответ сервиса.',
 format:'Получен неполный или некорректный отчёт. Предыдущие данные сохранены.',
 config:'Проверьте параметры подключения на сервере.',
 empty:'В последнем отчёте нет данных по публичным страницам. Предыдущие даты сохранены.',
 internal:'Не удалось обновить отчёт. Проверьте работу сервера.'
}
const lifetime=240000
const setting=provider=>'webmaster:'+provider
const stamp=n=>n?new Date(n).toLocaleString('ru-RU',{dateStyle:'short',timeStyle:'short',timeZone:'Europe/Moscow'}):''
const noon=day=>Date.parse(day+'T12:00:00+03:00')

function interval(provider,now,cursor){
 const today=new Date(now).toLocaleDateString('sv-SE',{timeZone:sources[provider].zone})
 const end=step(today,-1)
 let start=step(end,-13)
 if(provider==='google'){
  // Re-read the tail for revised counts and fill gaps after downtime.
  const earliest=step(end,-179)
  if(!validDay(cursor))start=earliest
  else if(cursor<step(end,-1)){
   const overlap=step(cursor,-12)
   start=overlap<earliest?earliest:overlap
  }
 }
 return {start,end}
}

// Fold separate tagged URLs into one page. No raw URLs, terms or partial
// downloads reach SQLite. A missing day is not an explicit zero.
function aggregate(rows,origin,live,{start,end}){
 const resolve=searchPageResolver(origin,live),days=new Map()
 let skipped=0
 for(const {day,url,n,k} of rows){
  if(!validDay(day)||day<start||day>end||!Number.isSafeInteger(n)||!Number.isSafeInteger(k)||k<0||k>n)throw Error('format')
  const page=resolve(url)
  if(!page){skipped++;continue}
  if(!days.has(day))days.set(day,new Map())
  const pages=days.get(day),v=pages.get(page)??{n:0,k:0}
  v.n+=n
  v.k+=k
  if(v.n>999999999)throw Error('limit')
  pages.set(page,v)
 }
 return {days,skipped}
}

export function webmasters({db,env,origin,get,save,check,transaction,maintenance=false,live=()=>[],clock=Date.now,fetchImpl=fetch}){
 const controllers=new Map()
 const writers=db.prepare(`INSERT INTO webmaster_pages(origin,source,day,page,n,k) VALUES(?,?,?,?,?,?)
  ON CONFLICT(origin,source,day,page) DO UPDATE SET n=excluded.n,k=excluded.k`)
 const latest=db.prepare('SELECT max(day) AS day FROM webmaster_pages WHERE origin=? AND source=?')
 const totals=db.prepare(`SELECT source,day>=? AS recent,sum(n) AS n,sum(k) AS k,count(DISTINCT day) AS days,sum(manual) AS manual
  FROM ${reportRows} WHERE kind='search' AND day BETWEEN ? AND ? GROUP BY source,recent`)
 function details(provider){
  const state=get(setting(provider))
  let config,issue=''
  if(!origin.startsWith('https://'))issue='Нужен основной HTTPS-адрес сайта.'
  else try{
   config=sources[provider].configure(env,origin)
   if(!config)issue='Параметры подключения на сервере не заданы.'
  }catch(e){issue=e.message==='site'?failures.site:failures.config}
  const same=state.origin===origin&&(!config||state.key===config.key)
  if(maintenance)issue='Загрузка приостановлена на время обслуживания.'
  const ready=!!config&&!issue
  if(state.enabled&&!same&&ready)issue='Адрес сайта или ресурс изменился. Подтвердите подключение заново.'
  const active=!!state.enabled&&same
  const busy=active&&!!state.job&&state.started+lifetime>clock()
  return {state,config,same,active,busy,ready,issue}
 }
 function configure({provider,mode,accept}){
  check(typeof provider==='string'&&Object.hasOwn(sources,provider)&&['on','off','sync'].includes(mode),'Выберите источник и действие')
  transaction(()=>{
   const {state,active,ready,busy,config,same}=details(provider)
   if(mode==='off'){
    save(setting(provider),{...state,enabled:false,queued:false,job:null,retry:0})
    return
   }
   check(ready&&(!active||!busy&&!state.queued),'Проверьте подключение и дождитесь завершения загрузки')
   if(mode==='on')check(!active&&accept==='yes','Подтвердите домен и разрешите загрузку')
   else check(active,'Сначала включите источник')
   save(setting(provider),{...(same?state:{}),origin,key:config.key,enabled:true,queued:true,job:null,retry:0})
  })
  if(mode==='off')controllers.get(provider)?.abort()
 }
 function due({state,active,busy,ready},now){
  if(!active||!ready||busy)return false
  if(state.queued||state.job)return true
  const day=moscow(new Date(now))
  return now>=noon(day)&&state.slot!==day||!!state.retry&&now>=state.retry
 }
 function claim(provider){
  if(!due(details(provider),clock()))return
  let job
  transaction(()=>{
   const data=details(provider),now=clock()
   if(!due(data,now))return
   const {state,config}=data
   const day=moscow(new Date(now)),id=randomUUID()
   const scheduled=now>=noon(day)&&state.slot!==day
   const retrying=!scheduled&&(state.job?state.retrying:!!state.retry)
   save(setting(provider),{...state,queued:false,job:id,started:now,slot:scheduled?day:state.slot,retry:0,retrying})
   job={id,config,retrying,...interval(provider,now,state.cursor)}
  })
  return job
 }
 function finish(provider,job,result,problem){
  transaction(()=>{
   const {active,ready,state}=details(provider)
   if(!active||!ready||state.job!==job.id)return
   const now=clock()
   state.job=null
   state.problem=problem
   if(result){
    const {source}=sources[provider]
    for(const [day,pages] of result.days){
     for(const [page,v] of pages)writers.run(origin,source,day,page,v.n,v.k)
    }
    state.last=now
    if(result.days.size)state.cursor=job.end
    state.skipped=result.skipped
    if(!result.days.size)state.problem='empty'
   }else if(!job.retrying&&['network','quota'].includes(problem)){
    state.retry=now+3600000
   }
   save(setting(provider),state)
  })
 }
 async function run(provider){
  const job=claim(provider)
  if(!job)return false
  const controller=new AbortController()
  controllers.set(provider,controller)
  const signal=AbortSignal.any([controller.signal,AbortSignal.timeout(lifetime-30000)])
  try{
   const {rows}=await sources[provider].download({...job,signal,fetchImpl:(...args)=>{
    const {active,ready,state}=details(provider)
    if(!active||!ready||state.job!==job.id)throw Error('stopped')
    return fetchImpl(...args)
   }})
   const result=aggregate(rows,origin,live(),job)
   finish(provider,job,result,'')
  }catch(e){
   const code=Object.hasOwn(failures,e?.message)?e.message:'internal'
   finish(provider,job,null,code)
  }finally{
   if(controllers.get(provider)===controller)controllers.delete(provider)
  }
  return true
 }
 async function tick(){
  const done=await Promise.all(Object.keys(sources).map(run))
  return done.some(Boolean)
 }
 function view({start,previous,end}){
  const counts=totals.all(start,origin,origin,previous,end)
  return Object.entries(sources).map(([provider,{source,label}])=>{
   const {state,ready,active,busy,same,issue}=details(provider)
   const sum=flag=>counts.find(r=>r.source===source&&r.recent===flag)||null
   const retry=active&&state.retry?' Повтор после '+stamp(state.retry)+' мск.':''
   return {provider,label,active,busy,ready,queued:active&&!!state.queued,
    issue:issue||(same&&state.problem?failures[state.problem]+retry:''),
    last:same?stamp(state.last):'',latest:latest.get(origin,source).day,skipped:same?state.skipped||0:0,
    current:sum(1),before:sum(0)}
  })
 }
 return {configure,tick,view}
}

export function registerWebmasters({admin,staff,...options}){
 const sync=webmasters(options)
 const advance=()=>sync.tick().catch(()=>console.error('Не удалось обновить статистику поиска'))
 admin.post('/visibility/webmasters',(req,res)=>{
  const b=req.body
  if(!req.user.primary||!staff.view('visibility',req.user).can('visibility')||b?.csrf!==req.user.csrf)return res.sendStatus(403)
  sync.configure(b)
  const message={on:'Загрузка включена. Первый отчёт поставлен в очередь.',off:'Загрузка остановлена. История сохранена.',sync:'Отчёт поставлен в очередь.'}[b.mode]
  req.user.notice=message
  staff.record('settings',sources[b.provider].label+' · '+message)
  const query=new URLSearchParams({web:'1'})
  if(['7','28','90'].includes(b.period)&&validDay(b.end)&&b.end<=moscow()){
   query.set('period',b.period)
   query.set('end',b.end)
  }
  res.redirect(303,'/admin/visibility?'+query+'#web')
  if(b.mode!=='off')setImmediate(advance)
 })
 setTimeout(advance,10000).unref()
 setInterval(advance,60000).unref()
 return sync
}
