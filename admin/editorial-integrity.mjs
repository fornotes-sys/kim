import {plan,receipt} from './series-data.mjs'

const articleIDs=new Set(Array.from({length:200},(_,i)=>String(i+1).padStart(2,'0')))
const issueIDs=new Set(plan.map(r=>r.id))
const text=s=>typeof s==='string'&&s.trim().length>0
const positive=n=>Number.isSafeInteger(n)&&n>0
const day=s=>typeof s==='string'&&/^\d{4}-\d\d-\d\d$/.test(s)&&Number.isFinite(Date.parse(s))&&new Date(s).toISOString().startsWith(s)
const rows=(db,sql)=>db.prepare(sql).iterate()
function check(ok){if(!ok)throw Error()}

function articles(db){
 const latest=new Map()
 let articleVersions=0
 for(const r of rows(db,'SELECT id,rev,stage,doc FROM article_versions ORDER BY id,rev')){
  const doc=JSON.parse(r.doc)
  check(text(r.id)&&doc.id===r.id&&r.rev===(latest.get(r.id)||0)+1)
  check(['draft','editing','review','approved','archive'].includes(r.stage))
  check(text(doc.title)&&typeof doc.body==='string')
  if(r.stage==='approved')check(text(doc.reviewer)&&positive(doc.checked)&&text(doc.body))
  if(articleIDs.has(r.id)){
   check(text(doc.body))
   articleVersions++
  }
  latest.set(r.id,r.rev)
 }
 for(const id of articleIDs)check(latest.has(id))
 for(const r of rows(db,'SELECT id,doc FROM article_briefs')){
  const brief=JSON.parse(r.doc)
  check(latest.has(r.id)&&text(brief.basis)&&text(brief.question))
 }
 for(const r of rows(db,'SELECT id,rev,actor,stamp FROM article_reads')){
  check(positive(r.rev)&&r.rev<=latest.get(r.id)&&text(r.actor)&&positive(r.stamp))
 }
 check(!db.prepare('SELECT 1 FROM article_edits e LEFT JOIN article_versions v USING(id,rev) WHERE v.id IS NULL LIMIT 1').get())
 for(const r of rows(db,'SELECT id,seq,updateBy FROM article_plans'))check(latest.has(r.id)&&positive(r.seq)&&(!r.updateBy||day(r.updateBy)))
 for(const r of rows(db,'SELECT r.token,r.due,r.withdrawn,v.stage FROM article_releases r LEFT JOIN article_versions v USING(id,rev)')){
  check(r.stage==='approved'&&text(r.token)&&positive(r.due)&&(r.withdrawn===null||positive(r.withdrawn)))
 }
 return {articles:articleIDs.size,articleVersions}
}

function calendar(db,tables,strict){
 const imported=JSON.parse(db.prepare('SELECT v FROM settings WHERE k=?').get(receipt)?.v||'null')
 if(!tables.has('series_work')){
  check(!strict&&!imported&&!tables.has('proof_feedback')&&![...tables].some(k=>k.startsWith('series_')))
  return {series:0,seriesVersions:0}
 }
 const publicFields=new Set(db.prepare('PRAGMA table_info(series_public)').all().map(r=>r.name))
 const history=tables.has('series_versions')
 check(tables.has('series_public')&&history===tables.has('series_reads')&&history===publicFields.has('version'))
 check((!strict&&!tables.has('proof_feedback'))||history)
 check((!history&&!imported)||tables.has('series_sources'))
 if(tables.has('series_sources'))check(['body','date','title'].every(name=>publicFields.has(name)))
 const work=new Map()
 for(const r of rows(db,'SELECT id,date,body,rev,checked,reviewer FROM series_work')){
  check(issueIDs.has(r.id)&&!work.has(r.id)&&day(r.date)&&typeof r.body==='string')
  check(Number.isSafeInteger(r.rev)&&r.rev>=0&&[0,1].includes(r.checked))
  check(!r.reviewer||r.checked===1)
  if(r.checked)check(text(r.body))
  work.set(r.id,r)
 }
 check(work.size===52&&work.size===issueIDs.size)
 if(tables.has('series_sources')){
  let count=0
  for(const r of rows(db,'SELECT id,links FROM series_sources')){
   const links=JSON.parse(r.links)
   check(work.has(r.id)&&Array.isArray(links)&&links.every(url=>text(url)&&URL.parse(url)?.protocol==='https:'))
   count++
  }
  if(imported)check(imported.done===true&&imported.added===count&&imported.kept+count===33)
 }
 let seriesVersions=0
 if(history){
  const latest=new Map()
  for(const r of rows(db,'SELECT id,version,date,body FROM series_versions ORDER BY id,version')){
   check(work.has(r.id)&&day(r.date)&&typeof r.body==='string'&&r.version===(latest.get(r.id)?.version||0)+1)
   latest.set(r.id,r)
   seriesVersions++
  }
  for(const r of work.values()){
   const v=latest.get(r.id)
   // An untouched task is not a manuscript. An intentionally cleared draft still has a revision.
   if(!v&&r.body===''&&r.rev===0)continue
   check(v&&r.body===v.body&&r.date===v.date)
  }
  for(const r of rows(db,'SELECT actor,stamp,v.body FROM series_reads LEFT JOIN series_versions v USING(id,version)')){
   check(text(r.body)&&text(r.actor)&&positive(r.stamp))
  }
 }
 const published=history?db.prepare('SELECT body,date FROM series_versions WHERE id=? AND version=?'):null
 for(const r of rows(db,'SELECT * FROM series_public')){
  check(work.has(r.id)&&positive(r.rev)&&positive(r.stamp))
  // Legacy releases before 1.58 did not retain an independent copy of the text.
  if(!publicFields.has('body'))continue
  if(r.body===null){
   check(r.date===null&&r.title===null&&r.version==null)
   continue
  }
  check(day(r.date)&&text(r.body)&&text(r.title))
  if(history){
   const version=published.get(r.id,r.version)
   check(version?.body===r.body&&version.date===r.date)
  }
 }
 return {series:work.size,seriesVersions}
}

function proofs(db,tables,strict){
 let feedback=0,decisions=0
 if(!tables.has('proof_feedback')){
  check(!strict)
  return {feedback,decisions}
 }
 const article=db.prepare('SELECT doc FROM article_versions WHERE id=? AND rev=?')
 const issue=db.prepare('SELECT body FROM series_versions WHERE id=? AND version=?')
 for(const r of rows(db,'SELECT * FROM proof_feedback')){
  const isArticle=r.kind==='article'
  check(isArticle?articleIDs.has(r.id):r.kind==='series'&&issueIDs.has(r.id))
  check(positive(r.version)&&text(r.importedBy)&&positive(r.importedAt)&&/^[0-9a-f]{64}$/.test(r.token))
  check(typeof r.body==='string'&&typeof r.note==='string'&&(text(r.body)||text(r.note)))
  feedback++
  // A stale proposal can refer to an edition that never existed on this device.
  if(r.state==='pending'||r.state==='stale'){
   check(r.decidedBy===null&&r.decidedAt===null)
   continue
  }
  check(['accepted','reviewed','dismissed'].includes(r.state)&&text(r.decidedBy)&&positive(r.decidedAt))
  if(r.state==='reviewed')check(r.body==='')
  if(r.state==='accepted'){
   const next=r.version+1
   const body=isArticle?JSON.parse(article.get(r.id,next)?.doc||'null')?.body:issue.get(r.id,next)?.body
   check(text(r.body)&&body===r.body)
  }
  decisions++
 }
 return {feedback,decisions}
}

function worship(db){
 let notes=0
 for(const r of rows(db,'SELECT id,kind FROM notes')){
  check(text(r.id)&&['health','repose','request'].includes(r.kind))
  notes++
 }
 check(!db.prepare('SELECT 1 FROM note_routes r LEFT JOIN notes n USING(id) WHERE n.id IS NULL LIMIT 1').get())
 const assigned=new Map()
 for(const r of rows(db,'SELECT i.id,i.rite,i.start,i.closed,n.kind FROM intentions i LEFT JOIN notes n USING(id)')){
  check(text(r.id)&&['health','repose'].includes(r.kind)&&day(r.start))
  check(['once','forty','prayer','memorial'].includes(r.rite))
  if(r.rite==='prayer')check(r.kind==='health')
  if(r.rite==='memorial')check(r.kind==='repose')
  assigned.set(r.id,{...r,total:0})
 }
 let commemorations=0
 for(const r of rows(db,'SELECT id,day,printed,done FROM readings')){
  const n=assigned.get(r.id)
  check(n&&day(r.day)&&(n.rite==='forty'?r.day>=n.start:r.day===n.start))
  check(r.printed===null||positive(r.printed))
  if(r.done===null)check(positive(r.printed))
  else{
   check(positive(r.done))
   n.total++
   commemorations++
  }
 }
 for(const n of assigned.values()){
  const limit=n.rite==='forty'?40:1
  check(n.total<=limit&&(n.total===limit?positive(n.closed):n.closed===null))
 }
 return {notes,commemorations}
}

// Run only SELECTs against a stopped workstation or a verified, private snapshot.
// Never return manuscript data, account names, SQL diagnostics or paths.
export function inspectEditorial(db,{strict=false}={}){
 try{
  const tables=new Set(db.prepare("SELECT name FROM sqlite_schema WHERE type='table'").all().map(r=>r.name))
  for(const name of ['settings','article_versions','article_releases','article_edits','article_plans',
   'article_reads','article_briefs','notes','intentions','readings','note_routes'])check(tables.has(name))
  return {...articles(db),...calendar(db,tables,strict),...proofs(db,tables,strict),...worship(db)}
 }catch{throw Error('Проверьте целостность материалов, замечаний и записок в резервной копии.')}
}
