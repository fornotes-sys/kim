import {createHash} from 'node:crypto'
import {readFileSync,lstatSync} from 'node:fs'

const read=name=>readFileSync(new URL('../project/adults-90/'+name,import.meta.url),'utf8')
const month=JSON.parse(read('month.json'))
export const styles=month.styles
export const plan=read('releases.tsv').trim().split(/\r?\n/).slice(1).map(line=>{
 const [id,,date,,series,title,format,brief,,reading,link,condition,reviewers,,minutes]=line.split('\t')
 return {id,date:date.split('.').reverse().join('-'),series,title,format,brief,reading,link,condition,reviewers,minutes:+minutes}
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
 const migrate=db.prepare(`UPDATE series_public AS s SET body=w.body,date=w.date,title=?
  FROM series_work AS w WHERE s.id=? AND s.body IS NULL AND s.id=w.id AND s.rev=w.rev
  AND w.checked=1 AND w.reviewer<>'' AND trim(w.body)<>'' AND (w.id<>'L02' OR w.image=1)`)
 for(const p of plan)migrate.run(p.title,p.id)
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
 const result={done:true,added,kept:issues.length-added,at:Date.now()}
 db.prepare('INSERT INTO settings(k,v) VALUES(?,?)').run(receipt,JSON.stringify(result))
 return result
}
