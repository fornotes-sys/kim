import express from 'express'
import {rateLimit} from 'express-rate-limit'
import {publicPath} from './topics.mjs'
import {moscow,step} from './readings.mjs'

export const sections=[
 ['L','Храм рядом с вами',[12,13,14,15,16,17,18,19,20]],
 ['W','Сегодня в нашем приходе',[5,6,9,10,42]],
 ['V','Голос прихода',[29,33,34,35,36,37,38,39,40,41,42]],
 ['G','Вместе с внуками',[34,35,36,37,38,39,40,41,43]],
 ['P','Как поговорить с ребёнком',[3,4,11,43,44,45,46,47]],
 ['C','Если близкий болеет',[1,2,47,48,49,50]]
]
const day=86400000
export function selected(value){
 const keys=[].concat(value||[])
 if(!keys.length||keys.some(k=>!sections.some(([key])=>key===k)))return ''
 return [...new Set(keys)].sort().join('')
}
export function choose(list,keys,now){
 return list.filter(a=>a.due<=now&&a.due>now-7*day&&sections.some(([k,,ids])=>keys.includes(k)&&
 (ids.includes(+a.id)||a.id.startsWith(k)||k==='W'&&a.id==='day-'+moscow(new Date(now)))))
 .sort((a,b)=>b.due-a.due).slice(0,6)
}
const events={first:'Первый визит',back:'Возврат за 28 дней',read:'Статья на экране от 15 секунд',regular:'Чтение в три разных дня',save:'Закладка',resume:'Продолжение чтения',next:'Связанный материал',meet:'Знакомство с приходом',contact:'Переход к контактам',help:'Интерес к участию',involved:'Контакт или помощь после трёх дней чтения'}
export function returns({app,admin,staff,db,mail,origin,editorial,encrypt,decrypt,env,hash}){
 const cols=db.prepare('PRAGMA table_info(contacts)').all()
 for(const field of ['weekly TEXT','general INTEGER DEFAULT 1','manage TEXT','asked INTEGER','chosen INTEGER'])
  if(!cols.some(c=>field.startsWith(c.name+' ')))db.exec('ALTER TABLE contacts ADD COLUMN '+field)
 db.exec(`CREATE TABLE IF NOT EXISTS weekly_outbox(week TEXT,recipient TEXT,state TEXT,PRIMARY KEY(week,recipient));
 CREATE TABLE IF NOT EXISTS reader_counts(day TEXT,event TEXT,n INTEGER,PRIMARY KEY(day,event))`)
 const active=mail.enabled&&env.KIM_WEEKLY==='1'
 const members=()=>db.prepare('SELECT * FROM contacts WHERE confirmed IS NOT NULL AND weekly IS NOT NULL').all()
 const live=()=>editorial.live().filter(a=>!a.id.startsWith('day-'))
 const render=(res,data)=>res.set({'Cache-Control':'no-store','Referrer-Policy':'no-referrer','X-Robots-Tag':'noindex','Content-Security-Policy':"default-src 'self'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'"}).render('community',{sections,publicPath,active,keys:'',message:'',list:[],mode:'home',...data})
 app.get('/community/',(req,res)=>render(res,{list:live(),message:req.query.off==='1'?'Подборка отключена.':''}))
 app.get(['/community.css','/community.js'],(req,res)=>res.sendFile(req.path.slice(1),{root:import.meta.dirname}))
 const member=code=>db.prepare('SELECT * FROM contacts WHERE confirmed IS NOT NULL AND manage=?').get(code)
 app.get('/weekly/:code',(req,res)=>{
  const c=member(req.params.code)
  if(!c)return res.sendStatus(404)
  render(res,{mode:'manage',keys:c.weekly?decrypt(c.weekly):'',manage:c.manage,stop:c.stop})
 })
 app.post('/weekly/:code',express.urlencoded({extended:false,limit:'2kb'}),(req,res)=>{
  if(req.get('origin')!==origin)return res.sendStatus(403)
  const c=member(req.params.code),keys=selected(req.body?.topics)
  if(!c)return res.sendStatus(404)
  const off=req.body?.off==='yes'
  if(!off&&(!keys||req.body?.consent!=='yes'))return res.sendStatus(400)
  if(off&&!c.general){
   db.prepare('DELETE FROM contacts WHERE id=?').run(c.id)
   staff.record('unsubscribe')
   return res.redirect(303,'/community/?off=1#letter')
  }
  db.prepare('UPDATE contacts SET weekly=?,chosen=? WHERE id=?').run(off?null:encrypt(keys),Date.now(),c.id)
  render(res,{mode:'manage',keys:off?'':keys,manage:c.manage,stop:c.stop,message:off?'Еженедельная подборка отключена.':'Выбор сохранён.'})
 })
 app.post('/reader-event',rateLimit({limit:120,windowMs:60000}),express.text({limit:'80b'}),(req,res)=>{
  if(req.get('origin')!==origin||typeof req.body!=='string'||!Object.hasOwn(events,req.body))return res.sendStatus(400)
  db.prepare('INSERT INTO reader_counts VALUES(?,?,1) ON CONFLICT(day,event) DO UPDATE SET n=n+1').run(moscow(),req.body)
  db.prepare('DELETE FROM reader_counts WHERE day<?').run(step(moscow(),-56))
  res.sendStatus(204)
 })
 admin.get('/articles/return',(req,res)=>{
  if(!staff.view('articles',req.user).can('articles'))return res.sendStatus(403)
  const counts=db.prepare('SELECT event,sum(n) n FROM reader_counts WHERE day>=? GROUP BY event').all(step(moscow(),-27))
  const states=db.prepare('SELECT state,count(*) n FROM weekly_outbox WHERE week>=? GROUP BY state').all(step(moscow(),-27))
  const now=Date.now(),list=editorial.live()
  render(res,{mode:'report',counts,states,events,total:members().length,preview:k=>choose(list,k,now)})
 })
 async function send(now=Date.now()){
  const today=moscow(new Date(now))
  if(!active||new Date(today).getUTCDay()!==0||new Date(now+10800000).getUTCHours()<10)return
  db.prepare('DELETE FROM weekly_outbox WHERE week<?').run(step(today,-35))

  const ids=members().map(c=>c.manage)
  for(const code of ids){
   const c=member(code)
   if(!c?.weekly)continue
   const items=choose(editorial.live(),decrypt(c.weekly),Date.parse(today+'T10:00:00+03:00'))
   if(!items.length)continue
   const id=hash(code)
   if(!db.prepare("INSERT OR IGNORE INTO weekly_outbox VALUES(?,?,'pending')").run(today,id).changes)continue
   let state='sent'
   try{
    const rows=items.map(a=>a.title+'\n'+origin+publicPath(a))
    await mail.notify(decrypt(c.email),'Письмо за неделю · Кирилл и Мефодий на Пулковских высотах',
     ['Добрый день! Вы выбрали эти темы в приходской рассылке. Вот что можно почитать на этой неделе.',...rows,
      'Познакомиться с приходом\n'+origin+'/community/#meet','Изменить темы\n'+origin+'/weekly/'+code,'Отписаться от всех писем\n'+origin+'/unsubscribe/'+c.stop].join('\n\n'))
   }catch{state='failed'}
   db.prepare('UPDATE weekly_outbox SET state=? WHERE week=? AND recipient=?').run(state,today,id)
  }
 }
 if(active&&env.KIM_WEEKLY_TIMER!=='off'){
  let busy=false
  const tick=async()=>{if(busy)return;busy=true;try{await send()}catch{console.error('Ошибка еженедельной рассылки')}finally{busy=false}}
  setInterval(tick,900000).unref()
  setImmediate(tick)
 }
 return send
}
