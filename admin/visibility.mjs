import {topics,topicsFor,publicPath} from './topics.mjs'
import {moscow,step,validDay} from './readings.mjs'
const sources={'Яндекс':'search','Google':'search','ChatGPT':'ai','Алиса':'ai','Perplexity':'ai','Gemini':'ai','Copilot':'ai'}
const domains={'chatgpt.com':'ChatGPT','chat.openai.com':'ChatGPT','perplexity.ai':'Perplexity','www.perplexity.ai':'Perplexity','gemini.google.com':'Gemini','copilot.microsoft.com':'Copilot','alice.yandex.ru':'Алиса','www.google.com':'Google','www.google.ru':'Google','yandex.ru':'Яндекс','ya.ru':'Яндекс'}
const pagePattern=/^\/(?:materials\/topic\/[a-z-]+\/|[a-z]+\.html|(?:materials|kalendar|treby|molitvy|pominovenie|prosveshchenie|vera)\/(?:[a-z0-9-]+\/)?)?$/
const canonical=page=>page==='/index.html'?'/':page==='/kalendar/evangelie/'?'/calendar.html':page
export function visibilityPath({period,end,web}){
 const q=new URLSearchParams()
 if(['7','28','90'].includes(period))q.set('period',period)
 if(validDay(end)&&end<=moscow())q.set('end',end)
 if(web==='1')q.set('web','1')
 return '/admin/visibility'+(q.size?'?'+q:'')+(web==='1'?'#web':'')
}
function compareTopics(rows,live){
 const map=new Map(topics.map(t=>['/materials/topic/'+t.key+'/',new Set([t.title])]))
 for(const a of live){
  if(!Number(a.id))continue
  const path=publicPath(a).split('#')[0]
  if(!map.has(path))map.set(path,new Set())
  for(const t of topicsFor(a.id))map.get(path).add(t.title)
 }
 const result=new Map()
 for(const r of rows){
  const labels=[...(map.get(r.page)||[])]
  const title=labels.length===1?labels[0]:labels.length?'Несколько тем':'Общие страницы'
  const key=[title,r.kind,r.source].join('|')
  if(!result.has(key))result.set(key,{title,kind:r.kind,source:r.source})
  const group=result.get(key),period=r.recent?'current':'before'
  const counts=group[period]??={n:0,k:0}
  counts.n+=r.n
  counts.k+=r.k
 }
 return [...result.values()].sort((a,b)=>a.title.localeCompare(b.title,'ru'))
}
// Keep the imported rows intact. One source/day/page contributes only once
// to every report, including totals by topic and the monthly report.
// Old imports may use both calendar paths. INSERT OR REPLACE gives the
// latest correction the higher rowid. Leave the original data intact.
export const reportRows=`(
 SELECT day,source,CASE page WHEN '/kalendar/evangelie/' THEN '/calendar.html' ELSE page END AS page,kind,n,k,1 AS manual
 FROM visibility m WHERE origin=? AND (page NOT IN ('/calendar.html','/kalendar/evangelie/') OR NOT EXISTS (
  SELECT 1 FROM visibility newer WHERE newer.origin=m.origin AND newer.day=m.day AND newer.source=m.source
   AND newer.kind=m.kind AND newer.page IN ('/calendar.html','/kalendar/evangelie/') AND newer.rowid>m.rowid
 ))
 UNION ALL
 SELECT p.day,p.source,p.page,'search',p.n,p.k,0 FROM webmaster_pages p
 WHERE p.origin=? AND NOT EXISTS (
  SELECT 1 FROM visibility m WHERE m.origin=p.origin AND m.day=p.day AND m.source=p.source AND m.kind='search'
   AND m.page IN (p.page, CASE WHEN p.page='/calendar.html' THEN '/kalendar/evangelie/' END)
 ))`
export function visibility(db,check,live=()=>[],origin=''){
 const schema=`CREATE TABLE IF NOT EXISTS visibility(
 origin TEXT NOT NULL,day TEXT,source TEXT,page TEXT,kind TEXT,n INTEGER,k INTEGER,
 PRIMARY KEY(origin,day,source,page,kind))`
 db.exec(schema)
 // Bind pre-upgrade imports to the original site once. Never mix them
 // with reports for a different domain, even for the same path and day.
 if(!db.prepare('PRAGMA table_info(visibility)').all().some(column=>column.name==='origin')){
  db.exec('BEGIN IMMEDIATE')
  try{
   if(!db.prepare('PRAGMA table_info(visibility)').all().some(column=>column.name==='origin')){
    db.exec('ALTER TABLE visibility RENAME TO visibility_legacy')
    db.exec(schema)
    db.prepare('INSERT INTO visibility SELECT ?,day,source,page,kind,n,k FROM visibility_legacy ORDER BY rowid').run(origin)
    db.exec('DROP TABLE visibility_legacy')
   }
   db.exec('COMMIT')
  }catch(e){db.exec('ROLLBACK');throw e}
 }
 db.exec(`CREATE TABLE IF NOT EXISTS webmaster_pages(
 origin TEXT NOT NULL,source TEXT NOT NULL,day TEXT NOT NULL,page TEXT NOT NULL,
 n INTEGER NOT NULL,k INTEGER NOT NULL,PRIMARY KEY(origin,source,day,page)) WITHOUT ROWID`)
 function record(req,res){
  if(req.method!=='GET'||!pagePattern.test(req.path)||req.headers.dnt==='1'||req.headers['sec-gpc']==='1'||!req.headers.referer)return
  let host
  try{host=new URL(req.headers.referer).hostname}catch{return}
  if(!Object.hasOwn(domains,host))return
  const page=canonical(req.path)
  res.once('finish',()=>{
   if(res.statusCode!==200||!res.getHeader('content-type')?.startsWith('text/html'))return
   try{
    db.prepare(`INSERT INTO visibility VALUES(?,?,?,?,'ref',1,0) ON CONFLICT(origin,day,source,page,kind) DO UPDATE SET n=n+1`).run(origin,moscow(),domains[host],page)
   }catch{console.error('Не удалось учесть переход')}
  })
 }
 function parse(raw){
  check(typeof raw==='string'&&raw.trim().length>0,'Вставьте строки отчёта')
  const seen=new Set()
  const rows=raw.trim().split(/\r?\n/).map((line,i)=>{
   const [day,source,page,v,w,...extra]=line.split(/[;\t]/).map(s=>s.trim())
   const msg='Проверьте строку '+(i+1)+' и формат данных'
   check(validDay(day)&&day<=moscow()&&Object.hasOwn(sources,source)&&pagePattern.test(page)&&page.length<180&&!extra.length,msg)
   check(/^\d{1,9}$/.test(v)&&/^\d{1,9}$/.test(w)&&Number(w)<=Number(v),msg)
   const kind=sources[source],path=canonical(page)
   const id=day+source+path
   check(!seen.has(id),'Дублируется строка '+(i+1))
   seen.add(id)
   return {day,source,page:path,kind,n:Number(v),k:Number(w)}
  })
  check(rows.length<=500,'До 500 строк за один импорт')
  return rows
 }
 function apply(rows){
  const put=db.prepare('INSERT OR REPLACE INTO visibility VALUES(?,?,?,?,?,?,?)')
  for(const a of rows)put.run(origin,a.day,a.source,a.page,a.kind,a.n,a.k)
 }
 function view({period='28',end=moscow()}={}){
  check(['7','28','90'].includes(period)&&validDay(end)&&end<=moscow(),'Проверьте период')
  const start=step(end,1-Number(period)),previous=step(start,-Number(period))
  const rows=db.prepare(`SELECT source,page,kind,day>=? AS recent,sum(n) AS n,sum(k) AS k,count(*) AS days
   FROM ${reportRows} WHERE day BETWEEN ? AND ? GROUP BY source,page,kind,recent ORDER BY kind,source,page`).all(start,origin,origin,previous,end)
  const summarize=(kind,recent)=>{
   const values=rows.filter(x=>x.kind===kind&&x.recent===recent)
   return values.length?values.reduce((a,x)=>({n:a.n+x.n,k:a.k+x.k}),{n:0,k:0}):null
  }
  return {byTopic:compareTopics(rows,live()),start,end,period,previous,items:rows.filter(x=>x.recent),summary:['search','ai','ref'].map(kind=>({kind,current:summarize(kind,1),before:summarize(kind,0)}))}
 }
 return {parse,apply,view,record}
}
