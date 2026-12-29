import {validDay} from './readings.mjs'

export function articleTasks(db,check){
 db.exec(`CREATE TABLE IF NOT EXISTS article_reads(
 id TEXT NOT NULL,rev INTEGER NOT NULL,actor TEXT NOT NULL,stamp INTEGER NOT NULL,
 PRIMARY KEY(id,rev,actor),FOREIGN KEY(id,rev) REFERENCES article_versions(id,rev));
 CREATE TABLE IF NOT EXISTS article_edits(
 id TEXT NOT NULL,rev INTEGER NOT NULL,PRIMARY KEY(id,rev),FOREIGN KEY(id,rev) REFERENCES article_versions(id,rev));
 CREATE TABLE IF NOT EXISTS article_plans(
 id TEXT PRIMARY KEY,seq INTEGER NOT NULL,publishBy INTEGER,updateBy TEXT,actor TEXT NOT NULL,stamp INTEGER NOT NULL)`)
 function edited(id,rev){
  db.prepare('INSERT INTO article_edits VALUES(?,?)').run(id,rev)
 }
 function read(id,rev,actor){
  db.prepare('INSERT OR IGNORE INTO article_reads VALUES(?,?,?,?)').run(id,rev,actor,Date.now())
 }
 function readers(id,rev){
  return db.prepare('SELECT actor,stamp FROM article_reads WHERE id=? AND rev=? ORDER BY stamp,actor').all(id,rev)
 }
 function plan(b,actor){
  const {id,planRev,publishBy='',updateBy=''}=b
  check(typeof publishBy==='string'&&typeof updateBy==='string')
  let when=null
  if(publishBy){
   check(/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(publishBy),'Проверьте срок публикации.')
   when=Date.parse(publishBy+':00+03:00')
   check(Number.isFinite(when)&&new Date(when+10800000).toISOString().slice(0,16)===publishBy,'Проверьте дату и время по Москве.')
  }
  check(!updateBy||validDay(updateBy),'Проверьте срок дополнения.')
  const current=db.prepare('SELECT seq,publishBy,stamp FROM article_plans WHERE id=?').get(id)
  const previous=current?.seq||0
  check(String(previous)===planRev,'Сроки изменились. Обновите карточку.')
  db.prepare('INSERT OR REPLACE INTO article_plans VALUES(?,?,?,?,?,?)').run(id,previous+1,when,updateBy,actor,current?.publishBy===when?current.stamp:Date.now())
 }
 function decorate(list){
  // Read only the metadata for old revisions, never the whole draft history.
  const meta=new Map(db.prepare(`SELECT v.id,min(v.created) draftAt,
   max(CASE WHEN e.rev IS NOT NULL THEN v.created END) editedAt,
   p.seq planRev,p.stamp plannedAt,p.publishBy,p.updateBy FROM article_versions v LEFT JOIN article_edits e USING(id,rev) LEFT JOIN article_plans p USING(id) GROUP BY v.id`).all().map(row=>[row.id,row]))
  const byVersion=new Map()
  for(const r of db.prepare(`SELECT id,actor,stamp FROM article_reads JOIN
    (SELECT id,max(rev) rev FROM article_versions GROUP BY id) USING(id,rev) ORDER BY stamp,actor`).all()){
   if(!byVersion.has(r.id))byVersion.set(r.id,[])
   byVersion.get(r.id).push({actor:r.actor,stamp:r.stamp})
  }
  return list.map(a=>({...a,...meta.get(a.id),readers:byVersion.get(a.id)||[]}))
 }
 return {edited,read,readers,plan,decorate}
}
