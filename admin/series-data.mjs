import {createHash} from 'node:crypto'
import {readFileSync,lstatSync} from 'node:fs'

const read=name=>readFileSync(new URL('../project/adults-90/'+name,import.meta.url),'utf8')
const month=JSON.parse(read('month.json'))
export const styles=month.styles
export const plan=read('releases.tsv').trim().split(/\r?\n/).slice(1).map(line=>{
 const [id,,date,,series,title,format,brief,related,reading,link,condition,reviewers,,minutes]=line.split('\t')
 return {id,date:date.split('.').reverse().join('-'),series,title,format,brief,related,reading,link,condition,reviewers,minutes:+minutes}
})
const missing=plan.filter(p=>!month.drafts[p.id]?.trim())
export const packetName='KiM-Series-158.json'
export const receipt='seriesPacket158'
const checksum='87dba41c42cc8f50a2a46cbc7788a0b214b9b4622539451e36a7a10c38aa09f4'

export function readIssues(path){
 const stat=lstatSync(path)
 if(!stat.isFile()||stat.size>1024*1024)throw Error('Проверьте файл выпусков.')
 const bytes=readFileSync(path)
 if(createHash('sha256').update(bytes).digest('hex')!==checksum)throw Error('Файл выпусков изменён.')
 const {version,drafts,sources}=JSON.parse(bytes)
 if(version!==1||missing.length!==33||[drafts,sources].some(v=>!v||Object.keys(v).length!==missing.length))throw Error('Неполная подборка выпусков.')
 return missing.map(({id,date})=>{
  const body=drafts[id],links=sources[id]
  if(typeof body!=='string'||!body.trim()||body.length>30000||!Array.isArray(links)||
   !links.every(s=>typeof s==='string'&&URL.canParse(s)&&new URL(s).protocol==='https:'))throw Error('Проверьте выпуск '+id)
  return {id,date,body,links}
 })
}

export function prepareSeries(db){
 db.exec(`CREATE TABLE IF NOT EXISTS series_work(
 id TEXT PRIMARY KEY,date TEXT,body TEXT,checked INTEGER DEFAULT 0,
 reviewer TEXT DEFAULT '',audio TEXT DEFAULT '',image INTEGER DEFAULT 0,rev INTEGER DEFAULT 0);
 CREATE TABLE IF NOT EXISTS series_public(id TEXT PRIMARY KEY,rev INTEGER,stamp INTEGER);
 CREATE TABLE IF NOT EXISTS series_sources(id TEXT PRIMARY KEY,links TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS series_versions(
 id TEXT NOT NULL,version INTEGER NOT NULL,date TEXT NOT NULL,body TEXT NOT NULL,
 editor TEXT NOT NULL DEFAULT '',editedAt INTEGER,PRIMARY KEY(id,version));
 CREATE TABLE IF NOT EXISTS series_reads(
 id TEXT NOT NULL,version INTEGER NOT NULL,actor TEXT NOT NULL,stamp INTEGER NOT NULL,
 PRIMARY KEY(id,version,actor),FOREIGN KEY(id,version) REFERENCES series_versions(id,version));
 CREATE TABLE IF NOT EXISTS format_feedback(day TEXT,kind TEXT,answer TEXT,n INTEGER,PRIMARY KEY(day,kind,answer))`)
 const columns=db.prepare('PRAGMA table_info(series_work)').all()
 for(const name of ['checkedBy','checkedAt']){
  if(!columns.some(c=>c.name===name))db.exec("ALTER TABLE series_work ADD COLUMN "+name+" TEXT DEFAULT ''")
 }
 const init=db.prepare('INSERT OR IGNORE INTO series_work(id,date,body) VALUES(?,?,?)')
 for(const p of plan)init.run(p.id,p.date,month.drafts[p.id]||'')
 // Only copy an approved matching revision. Never infer a live page from a newer draft.
 const cols=db.prepare('PRAGMA table_info(series_public)').all()
 for(const name of ['body','date','title']){
  if(!cols.some(c=>c.name===name))db.exec('ALTER TABLE series_public ADD COLUMN '+name+' TEXT')
 }
 if(!cols.some(c=>c.name==='body')){
  const migrate=db.prepare(`UPDATE series_public AS s SET body=w.body,date=w.date,title=?
   FROM series_work AS w WHERE s.id=? AND s.body IS NULL AND s.id=w.id AND s.rev=w.rev
   AND w.checked=1 AND w.reviewer<>'' AND trim(w.body)<>'' AND (w.id<>'L02' OR w.image=1)`)
  for(const p of plan)migrate.run(p.title,p.id)
 }
 if(!cols.some(c=>c.name==='version'))db.exec('ALTER TABLE series_public ADD COLUMN version INTEGER')
 // A release from 1.58 can be the only remaining copy of a previous text.
 // Keep that copy first. A publication timestamp is not an edit or a read.
 db.exec(`INSERT INTO series_versions(id,version,date,body)
  SELECT p.id,1,p.date,p.body FROM series_public p WHERE p.body IS NOT NULL AND p.version IS NULL
  AND NOT EXISTS(SELECT 1 FROM series_versions v WHERE v.id=p.id);
  UPDATE series_public AS p SET version=(SELECT max(v.version) FROM series_versions v
   WHERE v.id=p.id AND p.body=v.body AND p.date=v.date)
  WHERE p.body IS NOT NULL AND p.version IS NULL`)
 seedVersions(db)
}

function seedVersions(db){
 // Untouched empty briefs have no text yet. Their first import or edit is version 1.
 db.exec(`INSERT INTO series_versions(id,version,date,body)
  SELECT w.id,coalesce(v.version,0)+1,w.date,w.body FROM series_work w
  LEFT JOIN series_versions v ON v.id=w.id AND v.version=(SELECT max(version) FROM series_versions WHERE id=w.id)
  WHERE (w.body<>'' OR w.rev<>0 OR v.version IS NOT NULL)
  AND (v.version IS NULL OR w.body<>v.body OR w.date<>v.date)`)
}

// Called inside the same offline transaction and backup boundary as the 200 articles.
export function addIssues(db,issues){
 if(!db.isTransaction)throw Error('Для импорта нужна транзакция.')
 prepareSeries(db)
 const fill=db.prepare(`UPDATE series_work SET body=?,rev=rev+1 WHERE id=? AND date=? AND rev=0
  AND body='' AND checked=0 AND reviewer='' AND checkedBy='' AND checkedAt='' AND image=0 AND audio=''
  AND NOT EXISTS(SELECT 1 FROM series_public WHERE id=series_work.id)`)
 const source=db.prepare('INSERT INTO series_sources(id,links) VALUES(?,?)')
 let added=0
 for(const {id,date,body,links} of issues){
  if(!fill.run(body,id,date).changes)continue
  source.run(id,JSON.stringify(links))
  added++
 }
 seedVersions(db)
 const result={done:true,added,kept:issues.length-added,at:Date.now()}
 db.prepare('INSERT INTO settings(k,v) VALUES(?,?)').run(receipt,JSON.stringify(result))
 return result
}
