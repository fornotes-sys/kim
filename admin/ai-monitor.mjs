import {createHash} from 'node:crypto'
import {existsSync,readFileSync} from 'node:fs'
import {moscow,step,validDay} from './readings.mjs'
import {classify} from './ai-match.mjs'
import {chatAnswer} from './ai-chat.mjs'
import {searchAnswer} from './ai-search.mjs'

const mapFile=new URL('../project/search-map.tsv',import.meta.url)
export const groups={S:'Жизненные ситуации',A:'Действия',L:'Приход'}
export const systems={
 yandex:{label:'Яндекс · GenSearch',keys:['KIM_AI_YANDEX_KEY','KIM_AI_YANDEX_FOLDER'],answer:searchAnswer},
 google:{label:'Google · AI Overview',keys:['KIM_AI_SERPAPI_KEY'],answer:searchAnswer},
 openai:{label:'ChatGPT · OpenAI API',keys:['KIM_AI_OPENAI_KEY'],answer:chatAnswer},
 perplexity:{label:'Perplexity · Agent API',keys:['KIM_AI_PERPLEXITY_KEY'],answer:chatAnswer}
}
const providers=Object.keys(systems)
export const facts={pending:'Не сверено',correct:'Факты подтверждены вручную',error:'Неточность',place:'Критично · адрес или служба',money:'Критично · пожертвования'}
const problems={access:'Проверьте доступ и ключ',limit:'Проверьте лимиты и баланс',network:'Нет связи с сервисом',timeout:'Время ожидания истекло',format:'Не удалось разобрать ответ',provider:'Ошибка сервиса',interrupted:'Проверка прервалась'}
const statuses={cited:'Ссылка на приход',mention:'Упоминание без ссылки',other:'Ссылки на другие сайты',unknown:'Источники недоступны',absent:'Нет ответа ИИ',working:'Запрос отправлен',error:'Сбой',queued:'Ожидает повтора',skipped:'Пропущено после сбоя'}
const answered=['cited','mention','other','unknown']
const digest=value=>createHash('sha256').update(value).digest('hex')

// Only the 30 versioned editorial controls can leave the server.
export function readControls(raw){
 const rows=raw.split(/\r?\n/).slice(1).map(s=>s.split('\t')).filter(row=>row[8])
 if(rows.length!==30||new Set(rows.map(r=>r[8])).size!==30||new Set(rows.map(r=>r[1])).size!==30)return []
 if(rows.some(row=>row.length!==9||!/^[SAL](?:0[1-9]|10)$/.test(row[8])||!/^[а-яё0-9 -]{3,110}$/u.test(row[1])))return []
 return rows.map(r=>({code:r[8],query:r[1],revision:digest(r[1])})).sort((a,b)=>a.code.localeCompare(b.code))
}
export const controls=readControls(existsSync(mapFile)?readFileSync(mapFile,'utf8'):'')
const plan=digest(JSON.stringify(controls))
const endpoints=new Set(['https://api.openai.com/v1/responses','https://api.perplexity.ai/v1/agent','https://serpapi.com/search.json','https://searchapi.api.cloud.yandex.net/v2/gen/search'])
const failure=kind=>Object.assign(Error(kind),{kind})
// Never log the request URL, response body or exception from fetch.
export async function requestJSON(url,options,transport=fetch){
 const parsed=URL.parse(url)
 if(!parsed||parsed.username||parsed.password||!endpoints.has(parsed.origin+parsed.pathname))throw failure('access')
 const signal=AbortSignal.timeout(45000)
 try{
  const res=await transport(url,{...options,signal,redirect:'error'})
  if(!res.ok){
   await res.body?.cancel()
   throw failure([401,403].includes(res.status)?'access':[402,429].includes(res.status)?'limit':'provider')
  }
  const chunks=[]
  let bytes=0
  for await(const chunk of res.body){
   bytes+=chunk.byteLength
   if(bytes>4*1024*1024)throw failure('format')
   chunks.push(chunk)
  }
  try{return JSON.parse(Buffer.concat(chunks).toString('utf8'))}catch{throw failure('format')}
 }catch(e){
  if(e?.kind&&Object.hasOwn(problems,e.kind))throw failure(e.kind)
  throw failure(signal.aborted?'timeout':'network')
 }
}

const rate=(k,n)=>n?new Intl.NumberFormat('ru',{style:'percent',maximumFractionDigits:1}).format(k/n):'—'
export function tally(rows){
 const count=(...list)=>rows.filter(r=>list.includes(r.status)).length
 const cited=count('cited'),mention=count('mention'),known=cited+mention+count('other')
 const answers=known+count('unknown'),complete=answers+count('absent')
 const reviewed=rows.filter(r=>answered.includes(r.status)&&r.fact&&r.fact!=='pending')
 return {answers,cited,mention,known,complete,unknown:count('unknown'),absent:count('absent'),failures:count('error','skipped'),
  checked:reviewed.length,correct:reviewed.filter(r=>r.fact==='correct').length,critical:reviewed.filter(r=>['money','place'].includes(r.fact)).length,
  share:rate(cited,known),coverage:rate(answers,complete)}
}

export function aiMonitor({db,env,origin,get,save,check,maintenance=false,live=()=>[],clock=()=>Date.now(),request=requestJSON}){
 db.exec(`CREATE TABLE IF NOT EXISTS ai_checks(
  id INTEGER PRIMARY KEY,origin TEXT NOT NULL,month TEXT NOT NULL,provider TEXT NOT NULL,code TEXT NOT NULL,
  revision TEXT NOT NULL,day TEXT NOT NULL,started INTEGER NOT NULL,attempt INTEGER NOT NULL,
  status TEXT NOT NULL,page TEXT DEFAULT '',mentioned INTEGER DEFAULT 0,model TEXT DEFAULT '',region TEXT DEFAULT '',
  problem TEXT DEFAULT '',fact TEXT DEFAULT 'pending',UNIQUE(origin,month,provider,code));
  CREATE INDEX IF NOT EXISTS ai_by_day ON ai_checks(origin,day)`)
 const run=(q,...params)=>db.prepare(q).run(...params)
 const all=(q,...params)=>db.prepare(q).all(...params)
 const today=()=>moscow(new Date(clock()))
 const enabled=()=>{
  const cfg=get('aiMonitor')
  return cfg.origin===origin&&cfg.plan===plan&&Array.isArray(cfg.providers)?providers.filter(p=>cfg.providers.includes(p)):[]
 }
 const ready=provider=>systems[provider].keys.every(k=>typeof env[k]==='string'&&/^\S+$/.test(env[k]))
 const blocked=!controls.length?'Нужны все 30 строк контроля из project/search-map.tsv.':maintenance?'На время обслуживания проверки приостановлены.':
  !origin.startsWith('https://')?'Для отправки нужен основной HTTPS-адрес.':''
 const allowed=p=>!blocked&&enabled().includes(p)&&ready(p)
 function configure({provider,mode,accept}){
  check(typeof provider==='string'&&Object.hasOwn(systems,provider)&&['on','off'].includes(mode),'Выберите систему')
  const active=new Set(enabled())
  if(mode==='on'){
   check(!blocked&&ready(provider)&&accept==='yes','Проверьте настройки и подтвердите расходы')
   active.add(provider)
  }else active.delete(provider)
  save('aiMonitor',{origin,plan,providers:[...active]})
 }
 const monthRows=month=>all('SELECT * FROM ai_checks WHERE origin=? AND month=? ORDER BY code',origin,month)
 function claim(){
  const active=enabled().filter(ready)
  if(blocked||!active.length)return
  const now=clock(),day=moscow(new Date(now)),month=day.slice(0,7)
  if(now<Date.parse(month+'-01T09:00:00+03:00'))return
  // Only short transactions. A crashed process never causes an automatic
  // replay of a possibly billable request.
  db.exec('BEGIN IMMEDIATE')
  try{
   const job=reserve(active,now,day,month)
   db.exec('COMMIT')
   return job
  }catch(e){db.exec('ROLLBACK');throw e}
 }
 function reserve(active,now,day,month){
   run("UPDATE ai_checks SET status='error',problem='interrupted' WHERE origin=? AND status='working' AND started<?",origin,now-120000)
   if(all("SELECT 1 FROM ai_checks WHERE origin=? AND status='working' LIMIT 1",origin).length)return
   const rows=monthRows(month)
   let task
   for(const provider of active){
    const used=rows.filter(r=>r.provider===provider)
    if(used.some(r=>r.status==='error'))continue
    const retry=used.find(r=>r.status==='queued')
    const question=retry?controls.find(q=>q.code===retry.code&&q.revision===retry.revision):controls.find(q=>!used.some(r=>r.code===q.code))
    if(!question||task&&task.done<=used.length)continue
    task={provider,question,retry,done:used.length}
   }
   if(!task)return
   const {provider,question,retry}=task
   let id=retry?.id
   if(id)run("UPDATE ai_checks SET status='working',started=?,day=?,attempt=attempt+1,problem='' WHERE id=?",now,day,id)
   else id=run(`INSERT INTO ai_checks(origin,month,provider,code,revision,day,started,attempt,status)
    VALUES(?,?,?,?,?,?,?,1,'working')`,origin,month,provider,question.code,question.revision,day,now).lastInsertRowid
   return {id,provider,query:question.query,started:now}

 }
 async function tick(){
  const job=claim()
  if(!job)return false
  const {provider,id,started,query}=job
  try{
   const response=await systems[provider].answer({provider,query,env,request:(url,opts)=>{
    if(!allowed(provider))throw failure('interrupted')
    return request(url,opts)
   }})
   const result=classify(response,origin,live())
   run(`UPDATE ai_checks SET status=?,page=?,mentioned=?,model=?,region=?
    WHERE id=? AND status='working' AND started=?`,result.status,result.page,Number(result.mentioned),response.model,response.region,id,started)
  }catch(e){
   const problem=Object.hasOwn(problems,e?.kind)?e.kind:'format'
   run("UPDATE ai_checks SET status='error',problem=? WHERE id=? AND status='working' AND started=?",problem,id,started)
  }
  return true
 }
 function recover({id,mode,attempt}){
  check(typeof id==='string'&&/^[1-9]\d*$/.test(id),'Выберите проверку')
  const row=all("SELECT * FROM ai_checks WHERE origin=? AND id=? AND month=? AND status='error'",origin,id,today().slice(0,7))[0]
  check(row&&String(row.attempt)===attempt&&['retry','skip'].includes(mode),'Обновите список проверок')
  if(mode==='retry')check(row.attempt===1&&allowed(row.provider)&&controls.some(q=>q.code===row.code&&q.revision===row.revision),'Повтор недоступен')
  const updated=run("UPDATE ai_checks SET status=? WHERE id=? AND status='error' AND attempt=?",mode==='retry'?'queued':'skipped',row.id,row.attempt)
  check(updated.changes===1,'Обновите список проверок')
 }
 function review({id,fact,previous}){
  check(typeof id==='string'&&/^[1-9]\d*$/.test(id)&&typeof fact==='string'&&typeof previous==='string'&&Object.hasOwn(facts,fact)&&Object.hasOwn(facts,previous),'Выберите оценку')
  const updated=run(`UPDATE ai_checks SET fact=? WHERE id=? AND origin=? AND fact=? AND status IN ('cited','mention','other','unknown')`,fact,id,origin,previous)
  check(updated.changes===1,'Сверьте ответ и обновите список')
 }
 function view({aiMonth,period='28',end=today()}={}){
  const current=today().slice(0,7),month=aiMonth??current
  check(typeof month==='string'&&validDay(month+'-01')&&month<=current&&['7','28','90'].includes(period)&&validDay(end)&&end<=today(),'Проверьте период наблюдения')
  const start=step(end,1-Number(period)),previous=step(start,-Number(period))
  const interval=all('SELECT * FROM ai_checks WHERE origin=? AND day BETWEEN ? AND ?',origin,previous,end)
  const rows=monthRows(month),active=enabled()
  const reports=providers.map(provider=>{
   const selected=rows.filter(r=>r.provider===provider)
   const details=selected.map(row=>{
    const q=controls.find(q=>q.code===row.code&&q.revision===row.revision)
    return {...row,label:statuses[row.status],reason:problems[row.problem],query:q?.query||'Формулировка изменилась',reviewable:answered.includes(row.status)}
   })
   const values=interval.filter(r=>r.provider===provider)
   return {provider,label:systems[provider].label,active:active.includes(provider),ready:ready(provider),
    details,month:tally(selected),groups:Object.entries(groups).map(([code,title])=>({title,code,...tally(selected.filter(r=>r.code.startsWith(code)))})),
    recent:tally(values.filter(r=>r.day>=start)),prior:tally(values.filter(r=>r.day<start))}
  })
  const stalled=reports.filter(r=>r.active&&(!r.ready||month===current&&r.details.some(d=>d.status==='error'))).length
  return {current,month,origin,blocked,controls,groups,facts,reports,stalled,active:active.length,show:!!aiMonth,
   changed:get('aiMonitor').providers?.length>0&&!active.length}
 }
 return {configure,recover,review,tick,view}
}
