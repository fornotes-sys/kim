const hour=3600000
const folders=['Новые','Ждут ответа','Отвеченные','Архив','Напоминания']
const date=new Intl.DateTimeFormat('ru-RU',{dateStyle:'short',timeStyle:'short',timeZone:'Europe/Moscow'})
const pageSize=5
export function maxInbox({db,hash,open,config,authorized,tell,history}){
 const run=(s,...a)=>db.prepare(s).run(...a)
 const all=(s,...a)=>db.prepare(s).all(...a)
 const owner=p=>hash('inbox:'+p.id)
 db.exec(`CREATE TABLE IF NOT EXISTS max_inbox(
  recipient TEXT,qid INTEGER,kind TEXT,turn INTEGER,folder INTEGER,due INTEGER,
  snooze INTEGER DEFAULT 0,rev INTEGER DEFAULT -1,PRIMARY KEY(recipient,qid));
  CREATE INDEX IF NOT EXISTS inbox_due ON max_inbox(due);
  CREATE INDEX IF NOT EXISTS inbox_question ON max_inbox(qid);`)
 function grant(p,row){
  run(`INSERT INTO max_inbox(recipient,qid,kind,turn,folder,due) VALUES(?,?,?,?,?,?)
   ON CONFLICT(recipient,qid) DO UPDATE SET kind=excluded.kind,turn=excluded.turn,
   folder=excluded.folder,due=excluded.due,snooze=0,rev=-1 WHERE excluded.turn>max_inbox.turn`,
   owner(p),row.qid,row.kind,row.turn,row.turn?1:0,row.created+24*hour)
 }
 function forget(p){
  if(!p)return run('DELETE FROM max_inbox')
  for(const kind of ['question','letter'])if(!p.kinds?.includes(kind))
   run('DELETE FROM max_inbox WHERE recipient=? AND kind=?',owner(p),kind)
 }
 function opened(id,qid){
  run('UPDATE max_inbox SET folder=1 WHERE recipient=? AND qid=? AND folder=0',owner({id}),qid)
 }
 // Only decrypt a thread when the panel or mail importer changed it.
 function refresh(){
  for(const r of all(`SELECT i.*,q.payload,q.rev AS current FROM max_inbox i
    JOIN questions q ON q.id=i.qid WHERE i.rev<>q.rev`)){
   const q=open(r.payload), replies=q.replies||[]
   const newer=replies.slice(r.turn)
   const incoming=newer.some(m=>m.state==='incoming')
   const sent=newer.some(m=>m.state==='sent')
   // A later incoming turn needs its own successful delivery.
   if(incoming){
    run('DELETE FROM max_inbox WHERE recipient=? AND qid=?',r.recipient,r.qid)
    continue
   }
   let folder=r.folder
   if(folder!==3){
    if(sent)folder=2
    else if(folder===0&&(q.status==='В работе'||replies.length))folder=1
   }
   run('UPDATE max_inbox SET rev=?,folder=?,due=?,snooze=? WHERE recipient=? AND qid=?',
    r.current,folder,folder>=2?null:r.due,folder>=2?0:r.snooze,r.recipient,r.qid)
  }
 }
 const item=(p,id)=>db.prepare('SELECT * FROM max_inbox WHERE recipient=? AND qid=?').get(owner(p),id)
 function actions(p,id){
  const r=item(p,id)
  if(!r||!p.kinds.includes(r.kind))return ['Меню']
  const suffix=' №'+id+'.'+r.turn
  const buttons=r.folder<2?['Отложить'+suffix]:[]
  if(r.snooze)buttons.push('Снять напоминание'+suffix)
  buttons.push((r.folder===3?'Вернуть':'В архив')+suffix,'Меню')
  return buttons
 }
 function command(cfg,p,text){
  const menu=/^(меню|\/start|\/menu)$/i.test(text)
  const list=text.match(/^(Новые|Ждут ответа|Отвеченные|Архив|Напоминания)(?: · \d+| · стр\. (\d{1,8}))?$/)
  const op=text.match(/^(Открыть|Отложить|Через час|Через 3 часа|Завтра в 10:00|Снять напоминание|В архив|Вернуть) №(\d{1,15})\.(\d{1,10})$/)
  if(!menu&&!list&&!op)return
  refresh()
  const key=owner(p)
  const say=(body,buttons=['Меню'])=>tell(cfg,p.uid,body,{quiet:true,buttons})
  if(menu||list){
   const where=' FROM max_inbox i JOIN questions q ON q.id=i.qid WHERE recipient=? AND kind IN (?,?)'
   const args=[key,p.kinds[0],p.kinds[1]||null]
   const counts=[0,0,0,0,0]
   for(const r of all('SELECT folder,count(*) AS n,sum(snooze) AS delayed'+where+' GROUP BY folder',...args)){
    counts[r.folder]=r.n
    counts[4]+=r.delayed
   }
   if(menu)return say('Вопросы священнику · выберите раздел.\nОтложенные вопросы находятся в «Напоминаниях» и «Ждут ответа».',
    folders.map((f,i)=>f+' · '+counts[i]))
   const label=list[1],index=folders.indexOf(label)
   if(!counts[index])return say(label+' · пока пусто.')
   const total=Math.ceil(counts[index]/pageSize),page=Math.min(total,Number(list[2])||1)
   const order=index===4?' AND snooze=1 ORDER BY due,i.qid':' AND folder='+index+' ORDER BY q.activity DESC,i.qid DESC'
   const slice=all('SELECT i.*,q.activity,q.payload'+where+order+' LIMIT ? OFFSET ?',...args,pageSize,(page-1)*pageSize)
   const buttons=slice.map(r=>'Открыть №'+r.qid+'.'+r.turn)
   if(page>1)buttons.push(label+' · стр. '+(page-1))
   if(page<total)buttons.push(label+' · стр. '+(page+1))
   const lines=slice.map(r=>'№'+r.qid+' · '+(open(r.payload).topic||'Вопрос')+' · '+date.format(r.activity)+(r.snooze?' · напомнить '+date.format(r.due):''))
   return say([label+' · '+page+' из '+total+' · МСК',...lines].join('\n'),[...buttons,'Меню'])
  }
  const [,action,id,turn]=op,r=item(p,id)
  if(!r||!p.kinds.includes(r.kind)||r.turn!==Number(turn))return say('Список изменился. Откройте меню заново.')
  const update=(folder,due=null,snooze=0)=>run('UPDATE max_inbox SET folder=?,due=?,snooze=? WHERE recipient=? AND qid=?',folder,due,snooze,key,id)
  if(action==='Открыть'){
   return history(cfg,p.uid,{uid:p.uid,id:p.id,kind:r.kind,qid:r.qid,until:Date.now()+7*24*hour})
  }
  if(action==='В архив'&&r.folder!==3){
   update(3)
   return say('Вопрос №'+id+' в личном архиве. Напоминания отключены.')
  }
  if(action==='Вернуть'&&r.folder===3){
   const replies=open(db.prepare('SELECT payload FROM questions WHERE id=?').get(id).payload).replies||[]
   const sent=replies.slice(r.turn).some(m=>m.state==='sent')
   update(sent?2:1,sent?null:Date.now()+24*hour)
   return say('Вопрос №'+id+' возвращён в «'+folders[sent?2:1]+'».')
  }
  if(r.folder>=2)return say('Вопрос уже закрыт.')
  if(action==='Отложить')return say('Когда напомнить о вопросе №'+id+'? Время московское.',
   [...['Через час','Через 3 часа','Завтра в 10:00'].map(s=>s+' №'+id+'.'+turn),'Меню'])
  if(action==='Снять напоминание'&&r.snooze){
   update(1)
   return say('Напоминание по вопросу №'+id+' отменено.')
  }
  const now=Date.now()
  const due={'Через час':now+hour,'Через 3 часа':now+3*hour,
   'Завтра в 10:00':Math.floor((now+3*hour)/(24*hour))*24*hour+31*hour}[action]
  if(!due)return say('Список изменился. Откройте меню заново.')
  update(1,due,1)
  return say('Напомню о вопросе №'+id+' · '+date.format(due)+' МСК.',actions(p,id))
 }
 async function remind(){
  refresh()
  for(const r of all('SELECT * FROM max_inbox WHERE due<=? ORDER BY due LIMIT 20',Date.now())){
   const cfg=config()
   const p=cfg?.bindings.find(b=>owner(b)===r.recipient&&b.kinds.includes(r.kind)&&authorized(b))
   if(!p){run('DELETE FROM max_inbox WHERE recipient=? AND qid=?',r.recipient,r.qid);continue}
   const current=item(p,r.qid)
   if(current?.turn!==r.turn||current.due!==r.due)continue
   const q=db.prepare('SELECT rev FROM questions WHERE id=?').get(r.qid)
   if(!q||q.rev!==current.rev)continue
   try{
    await tell(cfg,p.uid,'Напоминание · вопрос №'+r.qid+' ждёт ответа.',
     {buttons:['Открыть №'+r.qid+'.'+r.turn,'Меню']})
    run('UPDATE max_inbox SET due=NULL,snooze=0 WHERE recipient=? AND qid=? AND due=? AND turn=?',r.recipient,r.qid,r.due,r.turn)
   }catch{
    run('UPDATE max_inbox SET due=? WHERE recipient=? AND qid=? AND due=? AND turn=?',Date.now()+15*60000,r.recipient,r.qid,r.due,r.turn)
   }
  }
 }
 return {opened,grant,forget,command,actions,remind,refresh}
}
