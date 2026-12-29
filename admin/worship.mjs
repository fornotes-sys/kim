import {createHash} from 'node:crypto'
export const today=()=>new Date().toLocaleDateString('sv-SE',{timeZone:'Europe/Moscow'})
const rites={once:'Литургия',forty:'Сорокоуст',prayer:'Молебен',memorial:'Панихида'}
const valid=d=>typeof d==='string'&&/^\d{4}-\d\d-\d\d$/.test(d)&&Number.isFinite(Date.parse(d))&&new Date(d).toISOString().startsWith(d)
export function initWorship(db){
 db.exec(`CREATE TABLE IF NOT EXISTS intentions(
 id TEXT PRIMARY KEY REFERENCES notes(id) ON DELETE CASCADE,
 rite TEXT NOT NULL, start TEXT NOT NULL, closed INTEGER);
 CREATE TABLE IF NOT EXISTS readings(
 id TEXT REFERENCES intentions(id) ON DELETE CASCADE, day TEXT, printed INTEGER, done INTEGER,
 PRIMARY KEY(id,day));`)
}
export function worship(db,mail,check){
 const run=(sql,...args)=>db.prepare(sql).run(...args)
 function view(day,from='',to=''){
  check(valid(day)&&(!from||valid(from))&&(!to||valid(to))&&(!from||!to||from<=to),'Проверьте даты')
  const rows=new Map(db.prepare(`SELECT i.*, count(r.done) AS total, max(r.printed) AS hasPrint, group_concat(CASE WHEN r.done IS NOT NULL THEN r.day END) AS history,
    max(CASE WHEN r.day=? THEN r.done END) AS done,
    max(CASE WHEN r.day=? THEN r.printed END) AS printed
    FROM intentions i LEFT JOIN readings r USING(id) GROUP BY i.id`).all(day,day).map(r=>[r.id,r]))
  const inbox=[],groups=[],assigned=[]
  for(const n of mail.inbox()){
   if(!['health','repose'].includes(n.kind))continue
   const received=new Date(n.created).toLocaleDateString('sv-SE',{timeZone:'Europe/Moscow'})
   const r=rows.get(n.id)
   const item={id:n.id,title:n.title,kind:n.kind,received,lines:n.body.split('\n'),...r}
   if(!r){
    if((!from||received>=from)&&(!to||received<=to))inbox.push(item)
    continue
   }
   item.limit=r.rite==='forty'?40:1
   assigned.push(item)
   if(!r.done&&(r.closed||r.start>day||(r.rite!=='forty'&&r.start!==day)))continue
   let group=groups.find(g=>g.kind===n.kind&&g.rite===r.rite&&g.done===!!r.done)
   if(!group){
    group={kind:n.kind,title:n.title,rite:r.rite,done:!!r.done,items:[]}
    groups.push(group)
   }
   group.items.push(item)
  }
  for(const g of groups){
   g.items.sort((a,b)=>a.id.localeCompare(b.id))
   g.names=g.items.flatMap(x=>x.lines)
   g.printed=g.items.every(x=>x.printed)
   g.key=createHash('sha256').update(JSON.stringify([day,g.rite,g.done,g.items.map(x=>[x.id,x.total,x.printed,x.done])])).digest('hex')
  }
  return {day,from,to,groups,assigned,inbox,rites,now:today()}
 }
 function change(b){
  const {day,op,rite}=b
  const v=view(day,b.from,b.to)
  if(op==='assign'){
   const ids=[b.id].flat()
   check(Object.hasOwn(rites,rite)&&ids.length&&ids.length<=300,'Выберите до 300 записок')
   const allowed=new Map(v.inbox.map(n=>[n.id,n]))
   for(const id of new Set(ids)){
    const n=allowed.get(id)
    check(n&&n.received<=day,'Проверьте дату службы и обновите список записок')
    check(!(rite==='prayer'&&n.kind!=='health'||rite==='memorial'&&n.kind!=='repose'),'Для молебна выберите записки о здравии, для панихиды — об упокоении')
    run('INSERT INTO intentions(id,rite,start) VALUES(?,?,?)',id,rite,day)
   }
   return 'Записки включены в подготовку'
  }
  if(op==='remove'){
   check(typeof b.id==='string'&&run('DELETE FROM intentions WHERE id=? AND NOT EXISTS(SELECT 1 FROM readings WHERE id=?)',b.id,b.id).changes,'Уже есть отметки. Обновите список.')
   return 'Записка возвращена во входящие'
  }
  const g=v.groups.find(g=>g.key===b.key)
  check(g,'Список изменился. Обновите страницу и проверьте имена.')
  check(['print','unprint','done','undo'].includes(op)&&g.done===(op==='undo'))
  check(op!=='done'||day<=v.now,'Подтвердить поминовение можно только в день службы или позднее')
  const selected=new Set([b.selected].flat())
  const items=b.scope==='selected'?g.items.filter(n=>selected.has(n.id)):g.items
  check(!b.scope||b.scope==='selected')
  if(b.scope==='selected'){
   check(['done','undo'].includes(op)&&items.length>0&&items.length===selected.size,'Выберите записки из текущего списка')
  }
  for(const n of items){
   if(op==='unprint'){
    run('DELETE FROM readings WHERE id=? AND day=? AND done IS NULL',n.id,day)
   }else if(op==='undo'){
    if(n.printed)run('UPDATE readings SET done=NULL WHERE id=? AND day=?',n.id,day)
    else run('DELETE FROM readings WHERE id=? AND day=?',n.id,day)
    run('UPDATE intentions SET closed=NULL WHERE id=?',n.id)
   }else{
    run(`INSERT INTO readings(id,day,printed,done) VALUES(?,?,?,?)
     ON CONFLICT(id,day) DO UPDATE SET printed=coalesce(excluded.printed,printed),done=excluded.done`,
     n.id,day,op==='print'?Date.now():null,op==='done'?Date.now():null)
    if(op==='done'&&n.total+1===n.limit)run('UPDATE intentions SET closed=? WHERE id=?',Date.now(),n.id)
   }
  }
  return {unprint:'Отметка печати снята',print:'Печать отмечена',done:'Поминовение подтверждено',undo:'Подтверждение отменено. Проверьте список перед новой печатью.'}[op]
 }
 return {view,change}
}

export function expireNotes(db,now=Date.now()){
 const cutoff=now-30*86400000
 db.prepare(`DELETE FROM notes WHERE state='sent' AND created<?
   AND NOT EXISTS(SELECT 1 FROM intentions i WHERE i.id=notes.id
   AND (i.closed IS NULL OR i.closed>=?))`).run(cutoff,cutoff)
}
