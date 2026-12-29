import {editorialIssues,guarded} from './library.mjs'
import {moscow} from './readings.mjs'
import {publicPath} from './topics.mjs'
import {randomUUID} from 'node:crypto'
export function releases(db,check){
 db.exec(`CREATE TABLE IF NOT EXISTS article_releases(
 token TEXT PRIMARY KEY,id TEXT,rev INTEGER,due INTEGER,actor TEXT,withdrawn INTEGER,
 FOREIGN KEY(id,rev) REFERENCES article_versions(id,rev));
 CREATE INDEX IF NOT EXISTS due_articles ON article_releases(id,withdrawn,due)`)
 // A release withdrawn after going live is still part of the publication history.
 const rows=(now=Date.now())=>db.prepare(`WITH history AS (
 SELECT id,min(due) AS firstPublished FROM article_releases
 WHERE due<=? AND (withdrawn IS NULL OR withdrawn>=due) GROUP BY id
 ), ranked AS (
 SELECT *,row_number() OVER(PARTITION BY id,due>? ORDER BY due DESC,rowid DESC) AS position
 FROM article_releases WHERE withdrawn IS NULL)
 SELECT r.token,r.due,r.rev,v.doc,h.firstPublished FROM ranked r
 LEFT JOIN history h ON h.id=r.id
 JOIN article_versions v ON v.id=r.id AND v.rev=r.rev
 WHERE r.position=1 AND v.stage='approved' ORDER BY r.due DESC`).all(now,now).map(r=>({...JSON.parse(r.doc),token:r.token,due:r.due,firstPublished:r.firstPublished,rev:r.rev}))
 function live(now=Date.now()){
  const byId=new Map()
  for(const item of rows(now))if(item.due<=now&&!byId.has(item.id)){
   const {sourceBy,sourceNote,rightsBy,rightsNote,linksOK,reviewDate,responsible,permit,...a}=item
   byId.set(a.id,a)
  }
  return [...byId.values()].sort((a,b)=>a.id.localeCompare(b.id))
 }
 function status(id,now=Date.now(),items=rows(now)){
  const active=items.filter(x=>x.id===id)
  return {online:active.find(x=>x.due<=now),scheduled:active.find(x=>x.due>now)}
 }
 function update(b,actor,now=Date.now()){
  const {id,op}=b
  check(typeof id==='string')
  const {online,scheduled}=status(id,now)
  if(op==='cancel'||op==='withdraw'){
   const item=op==='cancel'?scheduled:online
   check(item&&item.token===b.token,'Статус изменился. Обновите страницу.')
   if(op==='cancel')db.prepare('UPDATE article_releases SET withdrawn=? WHERE token=?').run(now,item.token)
   else db.prepare('UPDATE article_releases SET withdrawn=? WHERE id=? AND due<=? AND withdrawn IS NULL').run(now,id,now)
   return id
  }
  const v=db.prepare('SELECT * FROM article_versions WHERE id=? ORDER BY rev DESC LIMIT 1').get(id)
  const doc=v&&JSON.parse(v.doc)
  if(guarded(id))check(doc?.permit,'Материал остаётся в черновиках до допуска владельца.')
  check(v&&v.stage==='approved'&&String(v.rev)===b.rev,'Опубликовать можно только последнюю проверенную версию')
  check(!scheduled&&online?.rev!==v.rev,'Версия уже открыта или есть запланированный выпуск')
  check(doc.reviewer&&doc.checked,'Нужна богословская проверка с подписью.')
  const others=rows(now).filter(a=>a.id!==id)
  check(!others.some(a=>a.seo.toLowerCase()===doc.seo?.toLowerCase()),'Такой поисковый заголовок уже занят')
  check(doc.path!=='/molitvy/'&&!others.some(a=>publicPath(a)===publicPath(doc)),'Проверьте адрес материала. По нему уже открыта другая страница.')
  let due=now
  if(op==='schedule'){
   check(typeof b.when==='string'&&/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(b.when))
   due=Date.parse(b.when+':00+03:00')
   check(due>now&&new Date(due+10800000).toISOString().slice(0,16)===b.when,'Укажите будущую дату по Москве')
  }else check(op==='publish')
  const issues=editorialIssues(doc,moscow(new Date(due)))
  check(!issues.length,'Перед выпуском проверьте карточку. Осталось проверить — '+issues.join(', ')+'.')
  db.prepare('INSERT INTO article_releases VALUES(?,?,?,?,?,NULL)').run(randomUUID(),id,v.rev,due,actor)
  return id
 }
 function overview(){
  const now=Date.now(),items=rows(now)
  return id=>status(id,now,items)
 }
 function revoke(id){
  db.prepare('UPDATE article_releases SET withdrawn=? WHERE id=? AND withdrawn IS NULL').run(Date.now(),id)
 }
 return {live,status,update,overview,revoke}
}
