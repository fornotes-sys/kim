import {newsletter} from './newsletter.mjs'
import {scryptSync,timingSafeEqual} from 'node:crypto'
import {names} from './site.mjs'
const roles={admin:'Администратор',staff:'Сотрудник'}
const grants={
 visibility:{importVisibility:'Загружать отчёты и проверки цитирования'},
 articles:{editArticles:'Редактировать и импортировать',reviewArticles:'Богословская проверка',publishArticles:'Публиковать и планировать выпуск',priestArticles:'Священник — править, согласовывать и сразу публиковать статьи'},
 merch:{editMerch:'Изменять и публиковать товары'},
 events:{editEvents:'Изменять и публиковать фотографии'},
 build:{editBuild:'Изменять и публиковать этапы',fund:'Менять суммы сбора'},
 questions:{replyQuestions:'Брать в работу и отвечать по почте',draftQuestions:'Готовить публичный текст',reviewQuestions:'Согласовывать ответы',publishQuestions:'Публиковать и снимать ответы'},
 notes:{worship:'Подготовка к богослужению и отметки',retry:'Повторять отправку'},log:{},
 contacts:{sendBulletin:'Готовить и отправлять письма подписчикам',exportCSV:'Выгружать CSV',removeContact:'Удалять контакты'},
 routes:{editRoutes:'Настраивать получателей'},
 bank:{checkBank:'Проверять статус платежа',editBank:'Менять и отключать терминал'},
 metrics:{editMetrics:'Менять счётчики'},backups:{snapshot:'Создавать копии'}
}
const edits={merch:'editMerch',events:'editEvents',build:'editBuild',notes:'retry',contacts:'removeContact',routes:'editRoutes',bank:'editBank',metrics:'editMetrics',backups:'snapshot'}
const legacy={watch:['log'],editor:['merch','editMerch','events','editEvents','build','editBuild','fund','log'],clerk:['notes','retry','log']}
const events={mailingError:'Не подтверждена отправка письма подписчику',overload:'Повышенная нагрузка на сервер',bulletin:'Выпуск рассылки',question:'Новый вопрос священнику',letter:'Новое письмо прихожанина',readings:'Запас чтений или бесед меньше семи дней',note:'Новая записка',failed:'Ошибка пересылки записки',content:'Изменение материалов',backup:'Создана копия',alarm:'Ошибка копирования или проверки',access:'Вход в панель',team:'Изменение прав или уведомлений',contact:'Подтверждена подписка',unsubscribe:'Отписка',settings:'Изменение настроек'}
const sources={index:'Главная',prayer:'Молитва',merch:'Мерч',events:'Фотогалерея',build:'Строительство',other:'Другие страницы'}
const address=v=>typeof v==='string'&&v.length<=254&&/^[a-z0-9._+-]+@[a-z0-9.-]+\.[a-z]{2,}$/i.test(v)
const derive=(v,s)=>scryptSync(v,s,64,{N:32768,maxmem:67108864})
export function team({app,admin,db,file,mail,check,encrypt,decrypt,token,origin,hash,get,save}){
 db.exec(`CREATE TABLE IF NOT EXISTS staff(email TEXT PRIMARY KEY,role TEXT,salt TEXT,digest BLOB,version TEXT);
 CREATE TABLE IF NOT EXISTS activity(id INTEGER PRIMARY KEY,stamp INTEGER,kind TEXT,actor TEXT,status TEXT);
 CREATE TABLE IF NOT EXISTS contacts(id TEXT PRIMARY KEY,email TEXT,source TEXT,requested INTEGER,confirmed INTEGER,code TEXT,stop TEXT)`)
 const run=(q,...a)=>db.prepare(q).run(...a)
 const all=(q,...a)=>db.prepare(q).all(...a)
 const member=email=>db.prepare('SELECT * FROM staff WHERE email=?').get(email)
 if(!all('PRAGMA table_info(staff)').some(c=>c.name==='permissions'))
  db.exec("ALTER TABLE staff ADD COLUMN permissions TEXT NOT NULL DEFAULT '[]'")
 for(const [role,rights] of Object.entries(legacy))
  run("UPDATE staff SET role='staff',permissions=? WHERE role=?",JSON.stringify(rights),role)
 function record(kind,actor='Сайт',queued=false){
  const dest=queued?[]:get('routes')[kind]||[]
  const id=run('INSERT INTO activity(stamp,kind,actor,status) VALUES(?,?,?,?)',Date.now(),kind,actor,queued?'Настройки уведомлений применены':dest.length?'В очереди':'Только журнал').lastInsertRowid
  run('DELETE FROM activity WHERE id<=?',id-1000)
  if(dest.length)Promise.allSettled(dest.map(to=>mail.notify(to,'КиМ · '+events[kind],events[kind]+'\n'+origin+'/admin/log'))).then(results=>{
   const ok=results.filter(r=>r.status==='fulfilled').length
   run('UPDATE activity SET status=? WHERE id=?','Принято SMTP '+ok+' из '+dest.length,id)
  })
 }
 function login(email,password){
  if(typeof email!=='string'||typeof password!=='string'||password.length>256)return
  email=email.trim().toLowerCase()
  if(!email)return mail.valid(password)?{role:'admin',email:'Администратор',primary:true}:null
  const row=member(email)
  const digest=derive(password,row?.salt||'unknown')
  if(row&&timingSafeEqual(digest,row.digest))return {role:row.role,email,version:row.version,permissions:JSON.parse(row.permissions)}
 }
 const can=(u,k)=>u.role==='admin'||(k!=='withdrawArticles'&&u.permissions.includes(k))
 const allowed=u=>Object.fromEntries(Object.entries(names).filter(([k])=>can(u,k)))
 const current=u=>u.primary||member(u.email)?.version===u.version
 const home=u=>can(u,'questions')||writable(u,'notes','worship')||can(u,'routes')?'/admin/today':'/admin/'+Object.keys(allowed(u))[0]
 function writable(u,s,action){
  if(s==='users')return u.role==='admin'
  if(!Object.hasOwn(edits,s)||!can(u,s))return false
  const key=s==='notes'&&action==='worship'?'worship':s==='build'&&action==='fund'?'fund':s==='bank'&&action==='check'?'checkBank':edits[s]
  return can(u,key)
 }
 function view(section,u){
  const data={grants,can:k=>can(u,k),write:writable(u,section),roles,events,sources,enabled:mail.enabled}
  if(section==='users'||section==='routes')data.users=all('SELECT email,role,permissions FROM staff ORDER BY email').map(r=>({...r,permissions:JSON.parse(r.permissions)}))
  if(section==='routes')data.routes=get('routes')
  if(section==='log')data.activity=all('SELECT * FROM activity ORDER BY id DESC LIMIT 200').map(a=>({...a,actor:u.role==='admin'||u.email===a.actor?a.actor:a.actor.includes('@')?'Сотрудник':a.actor}))
  if(section==='contacts')Object.assign(data,subscriptions.view(u))
  return data
 }
 function update(section,b,actor){
  if(section==='users'){
   const email=String(b.email).trim().toLowerCase()
   check(address(email))
   if(b.action==='remove'){
    run('DELETE FROM staff WHERE email=?',email)
    const routes=get('routes')
    for(const k of Object.keys(routes))routes[k]=routes[k].filter(v=>v!==email)
    save('routes',routes)
   }else{
    const old=member(email),pw=b.password
    check(typeof b.role==='string'&&Object.hasOwn(roles,b.role))
    check((old&&!pw)||(typeof pw==='string'&&pw.length>=16&&pw.length<=256),'Пароль должен содержать от 16 до 256 символов')
    const salt=pw?token():old.salt
    const rights=[]
    if(b.role==='staff'){
     const selected=[b.rights??[]].flat()
     for(const [section,actions] of Object.entries(grants)){
      const extra=Object.keys(actions).filter(k=>selected.includes(k))
      if(selected.includes(section)||extra.length)rights.push(section,...extra)
     }
     check(rights.length,'Выберите хотя бы один раздел или действие сотрудника')
    }
    run('INSERT OR REPLACE INTO staff(email,role,salt,digest,version,permissions) VALUES(?,?,?,?,?,?)',email,b.role,salt,pw?derive(pw,salt):old.digest,token(),JSON.stringify(rights))
   }
  }else if(section==='routes'){
   const routes={}
   for(const k of Object.keys(events)){
    const value=b[k]??''
    check(typeof value==='string'&&value.length<=2048)
    routes[k]=[...new Set(value.toLowerCase().split(/[,;\s]+/).filter(Boolean))]
    check(routes[k].length<=10&&routes[k].every(address),'Проверьте получателей. До десяти адресов на событие.')
   }
   save('routes',routes)
  }else{
   check(typeof b.id==='string')
   check(subscriptions.stop(b.id,'admin'),'Подписка уже удалена.')
   record('unsubscribe',actor.email)
   return
  }
  record('team',actor.email)
 }
 const subscriptions=newsletter({app,admin,db,file,mail,encrypt,decrypt,token,origin,hash,record,can,current,sources,address})
 return {home,writable,login,current,allowed,record,view,update}
}
