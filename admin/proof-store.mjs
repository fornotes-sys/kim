import {createHash} from 'node:crypto'

const ref=r=>r.kind+':'+r.id
const index=items=>new Map(items.map(item=>[ref(item),item]))
const matches=(r,item)=>item?.version===r.version&&item.token===r.token
const validKey=k=>['string','number'].includes(typeof k)&&/^[1-9]\d*$/.test(k)&&Number.isSafeInteger(Number(k))
const clean=s=>s.replace(/\r\n?/g,'\n').trim()
const fields=(obj,keys)=>obj&&typeof obj==='object'&&!Array.isArray(obj)&&
 Object.keys(obj).length===keys.length&&keys.every(k=>Object.hasOwn(obj,k))
const text=(s,n)=>typeof s==='string'&&s.length<=n&&s.isWellFormed()&&!/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/.test(s)
function invalid(){
 throw Object.assign(Error('Проверьте файл с замечаниями.'),{code:'PROOF_INVALID'})
}
function conflict(){
 throw Object.assign(Error('Обновите список замечаний и проверьте версию текста.'),{code:'PROOF_CONFLICT'})
}

// Neither the file nor the version fingerprint identifies a person. Only the
// signed-in operator is recorded, separately for import and for each decision.
export function proofStore(db){
 db.exec(`CREATE TABLE IF NOT EXISTS proof_feedback(
  key INTEGER PRIMARY KEY, signature TEXT NOT NULL UNIQUE,
  kind TEXT NOT NULL,id TEXT NOT NULL,version INTEGER NOT NULL,token TEXT NOT NULL,
  note TEXT NOT NULL,body TEXT NOT NULL,
  state TEXT NOT NULL CHECK(state IN ('pending','stale','dismissed','accepted','reviewed')),
  importedBy TEXT NOT NULL,importedAt INTEGER NOT NULL,decidedBy TEXT,decidedAt INTEGER)`)
 const columns='key,kind,id,version,token,state,importedBy,importedAt,decidedBy,decidedAt'
 const insert=db.prepare(`INSERT INTO proof_feedback
  (signature,kind,id,version,token,note,body,state,importedBy,importedAt)
  VALUES(?,?,?,?,?,?,?,?,?,?) ON CONFLICT(signature) DO NOTHING`)
 const open=db.prepare("SELECT count(*) AS n FROM proof_feedback WHERE state IN ('pending','stale')")
 const all=db.prepare(`SELECT ${columns},octet_length(body)>0 AS hasBody,
  CASE WHEN :pick IS NULL OR key=:pick THEN note END AS note,
  CASE WHEN :pick IS NULL OR key=:pick THEN body END AS body
  FROM proof_feedback ORDER BY key DESC`)
 const find=db.prepare('SELECT '+columns+',note,body FROM proof_feedback WHERE key=?')
 const finish=db.prepare(`UPDATE proof_feedback SET state=?,decidedBy=?,decidedAt=?
  WHERE key=? AND state IN ('pending','stale')`)
 function transaction(work){
  db.exec('BEGIN IMMEDIATE')
  try{
   const result=work()
   db.exec('COMMIT')
   return result
  }catch(error){
   db.exec('ROLLBACK')
   throw error
  }
 }
 function receive(packet,current,actor){
  if(typeof actor!=='string'||!actor.trim()||!fields(packet,['format','items'])||packet.format!=='kim-feedback-1'||
   !Array.isArray(packet.items)||!packet.items.length||packet.items.length>252)invalid()
  const known=index(current),seen=new Set(),now=Date.now()
  return transaction(()=>{
   const counts={added:0,duplicates:0,stale:0}
   for(const r of packet.items){
    if(!fields(r,['kind','id','version','token','note','body'])||
     !['article','series'].includes(r.kind)||typeof r.id!=='string'||
     !Number.isSafeInteger(r.version)||r.version<1||typeof r.token!=='string'||!/^[a-f0-9]{64}$/.test(r.token)||
     !text(r.note,2000)||!text(r.body,30000))invalid()
    const item=known.get(ref(r))
    if(!item||seen.has(ref(r)))invalid()
    seen.add(ref(r))
    const note=clean(r.note),proposal=clean(r.body),same=matches(r,item)
    const body=same&&proposal===clean(item.body)?'':proposal
    if(!note&&!body)invalid()
    const signature=createHash('sha256').update(JSON.stringify([r.kind,r.id,r.version,r.token,note,proposal])).digest('hex')
    const result=insert.run(signature,r.kind,r.id,r.version,r.token,note,body,same?'pending':'stale',actor,now)
    if(!result.changes)counts.duplicates++
    else{
     counts.added++
     if(!same)counts.stale++
    }
   }
   return counts
  })
 }
 function list(current,key){
  const known=index(current)
  // The queue needs only a flag. Fetch the manuscript for the chosen card.
  const pick=key===undefined?null:validKey(key)?Number(key):0
  return all.all({pick}).map(row=>{
   if(row.state==='pending'&&!matches(row,known.get(ref(row))))row.state='stale'
   return row
  })
 }
 function decide(key,decision,current,actor,apply){
  if(typeof actor!=='string'||!actor.trim()||!validKey(key))conflict()
  return transaction(()=>{
   const row=find.get(Number(key))
   if(!row||!['pending','stale'].includes(row.state))conflict()
   let state='dismissed'
   if(decision!=='dismiss'){
    if(row.state!=='pending'||!matches(row,index(current).get(ref(row))))conflict()
    if(decision==='accept'&&row.body&&typeof apply==='function'){
     // The draft and the decision must survive (or roll back) together.
     const result=apply(row)
     if(result===false||result?.then)conflict()
     state='accepted'
    }else if(decision==='review'&&!row.body&&row.note)state='reviewed'
    else conflict()
   }
   if(finish.run(state,actor,Date.now(),Number(key)).changes!==1)conflict()
   return state
  })
 }
 return {receive,list,decide,countOpen:()=>open.get().n}
}
