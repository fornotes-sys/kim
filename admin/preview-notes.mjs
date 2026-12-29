// Sample data for preview and the initial opt-in Render setup. Sample names match docs/admin/demo.js.
const samples=[
 ['DEMO-001','health','forty','Марии Сергия Иоанна Елены Павла Анны Ольги'],
 ['DEMO-002','health','once','Александра Николая Софии Татианы Андрея Ирины Евгения'],
 ['DEMO-003','health','once','Веры Надежды Любови Илии Петра Димитрия'],
 ['DEMO-004','health','once','Михаила Феодора Виктора Наталии Константина Алексия'],
 ['DEMO-005','repose','forty','Василия Галины Георгия Александры'],
 ['DEMO-006','repose','once','Лидии Валентина Бориса Анастасии'],
 ['DEMO-007','health',null,'Владимира Екатерины'],
 ['DEMO-008','repose',null,'Аркадия Раисы'],
 ['DEMO-M01','health','prayer','Светланы Нины Ксении'],
 ['DEMO-P01','repose','memorial','Георгия Бориса Петра']
]

export function seedPreviewNotes({db,encrypt,day}){
 if(!db.isTransaction)throw Error('Для учебных записок нужна транзакция.')
 for(const table of ['notes','note_routes','intentions','readings']){
  if(db.prepare('SELECT 1 FROM '+table+' LIMIT 1').get())throw Error('Для учебных записок нужна пустая база записок.')
 }
 const date=Date.parse(day+'T00:00:00Z')
 if(!Number.isFinite(date)||new Date(date).toISOString().slice(0,10)!==day)throw Error('Проверьте дату учебной службы.')
 const ago=n=>new Date(date-n*86400000).toISOString().slice(0,10)
 const midnight=Date.parse(day+'T00:00:00+03:00')
 const now=Math.max(midnight,Math.min(Date.now(),midnight+86399999))
 // Simulated delivery is terminal. No queue entry or recipient is created.
 const note=db.prepare("INSERT INTO notes(id,created,kind,body,state,attempts,due) VALUES(?,?,?,?,'sent',0,0)")
 const assign=db.prepare('INSERT INTO intentions(id,rite,start,closed) VALUES(?,?,?,?)')
 const mark=db.prepare('INSERT INTO readings(id,day,printed,done) VALUES(?,?,?,?)')
 for(const [i,[id,kind,rite,names]] of samples.entries()){
  const ongoing=id==='DEMO-001'
  note.run(id,now-(ongoing?4*86400000:(samples.length-i)*600000),kind,encrypt(names.replaceAll(' ','\n')))
  if(!rite)continue
  const done=rite==='memorial'?now:null
  assign.run(id,rite,ongoing?ago(3):day,done)
  if(ongoing)for(let n=3;n>=1;n--)mark.run(id,ago(n),null,now-n*86400000)
  if(rite==='prayer'||rite==='memorial')mark.run(id,day,now,done)
 }
}
