'use strict'
const key='kim.demo.v1'
const now=Date.now()
const sample=()=>({
 rows:structuredClone(initial.rows),metrics:{},bank:{},fund:{},routes:{},
 users:[{email:'editor@example.test',role:'staff',permissions:['log','events','editEvents']}],
 contacts:['reader','guest'].map((name,i)=>({email:name+'@example.test',id:name,requested:now-86400000,confirmed:now-80000000,source:i?'index':'merch'})),
 activity:[{kind:'access',actor:'Администратор',stamp:now,status:'Демо'}],
 notes:['О здравии','Об упокоении','Молитва общины'].map((title,i)=>({title,body:['Марии\nИоанна','Александра','Прошу молитв о путешествующих.'][i],id:'00000'+(103-i),created:now-i*3600000,state:i===1?'failed':'sent'})),
 backups:[backup(now-3600000)]
})
function backup(time){
 return {name:String(time),time:new Date(time).toLocaleString('ru-RU',{timeZone:'Europe/Moscow'}),size:49152,health:'Исправна · пример'}
}
let notice='',section,edit,db
function read(){
 try{return JSON.parse(localStorage.getItem(key))||sample()}catch{notice='Хранилище браузера недоступно.';return sample()}
}
db=read()
function draw(){
 const [page,params]=location.hash.slice(1).split('?')
 section=Object.hasOwn(initial.names,page)?page:'merch'
 const q=new URLSearchParams(params),id=q.get('edit')
 const items=db.rows.filter(r=>r.section===section).sort((a,b)=>a.position-b.position)
 edit=items.find(r=>r.id===id)
 if(section==='backups'&&db.backups.some(x=>x.name===q.get('verify'))) notice='Пример проверки завершён. Ошибок нет.'
 const model={...initial,...db,section,items,edit,form:!!edit||id==='new',roles,grants,events,sources,ready:true,enabled:true,write:true,can:()=>true,stale:false,csrf:'',notice}
 document.body.innerHTML=panelView(model,undefined,()=>teamView(model))
 document.title=initial.names[section]+' · Демо КиМ'
 notice=''
 window.scrollTo(0,0)
}
function message(text){
 const p=document.querySelector('.demo')
 p.textContent=text
 p.scrollIntoView({block:'center'})
}
async function imageData(file){
 if(!['image/png','image/webp','image/jpeg'].includes(file.type)||file.size>8388608)throw Error('Выберите JPEG, PNG или WebP до 8 МБ.')
 const bitmap=await createImageBitmap(file)
 const ratio=Math.min(1,1100/Math.max(bitmap.width,bitmap.height))
 const c=document.createElement('canvas')
 c.width=Math.max(1,bitmap.width*ratio);c.height=Math.max(1,bitmap.height*ratio)
 c.getContext('2d').drawImage(bitmap,0,0,c.width,c.height)
 bitmap.close()
 return c.toDataURL('image/webp',.82)
}
document.addEventListener('submit',async e=>{
 e.preventDefault()
 const form=e.target,s=section,old=edit
 if(form.dataset.reset){
  if(!confirm('Сбросить все локальные изменения и вернуть примеры?'))return
  localStorage.removeItem(key);db=sample();location.hash='merch';draw();return
 }
 const fd=new FormData(form),v=Object.fromEntries(fd),action=e.submitter?.value
 const next=structuredClone(db)
 let kind='settings',result='Сохранено в этом браузере.'
 try{
  if(action==='fund')next.fund={goal:v.goal,raised:v.raised}
  else if(['merch','events','build'].includes(s)){
   const image=v.photo?.size?await imageData(v.photo):old?.image||''
   const item={...old,id:old?.id||String(Date.now()),section:s,image,title:v.title,body:v.body,position:Number(v.position),price:v.price,date:v.date,status:v.status,alt:v.alt,published:action==='publish'}
   next.rows=next.rows.filter(r=>r.id!==item.id).concat(item)
   kind='content'
  }else if(s==='users'){
   const email=v.email.toLowerCase(),permissions=fd.getAll('rights')
   next.users=next.users.filter(u=>u.email!==email)
   if(action==='remove'){
    for(const k in next.routes)next.routes[k]=next.routes[k].filter(x=>x!==email)
   }else{
    if(v.role==='staff'&&!permissions.length)return message('Выберите доступные функции сотрудника.')
    for(const [k,a] of Object.entries(grants))if(Object.keys(a).some(x=>permissions.includes(x))&&!permissions.includes(k))permissions.push(k)
    next.users.push({email,permissions:v.role==='admin'?[]:permissions,role:v.role})
   }
   kind='team'
  }else if(s==='routes'){
   for(const k in events)next.routes[k]=v[k].toLowerCase().split(/[,;\s]+/).filter(Boolean)
   kind='team'
  }else if(s==='metrics')next.metrics={ya:v.ya,ga:v.ga,active:!!v.active}
  else if(s==='contacts'){next.contacts=next.contacts.filter(x=>x.id!==v.id);kind='unsubscribe'}
  else if(s==='notes'){next.notes.find(n=>n.id===v.id).state='sent';result='Пример выполнен. Письмо не отправлялось.';kind='note'}
  else if(s==='bank'){
   if(action==='check')return message('Учебный пример · платёж подтверждён. Запрос в банк не отправлялся.')
   next.bank=action==='clear'?{}:{mode:v.mode,terminal:v.terminal,configured:true}
  }else if(s==='backups'){next.backups.unshift(backup(Date.now()));kind='backup';result='Добавлен пример резервной копии.'}
  next.activity.unshift({kind,stamp:Date.now(),actor:'Администратор',status:'Только демо'})
  next.activity.length=Math.min(200,next.activity.length)
  localStorage.setItem(key,JSON.stringify(next));db=next;notice=result
  if(location.hash==='#'+s)draw()
  else location.hash=s
 }catch(err){message(err.name==='QuotaExceededError'?'Недостаточно места в браузере. Выберите фото меньшего размера.':'Не удалось сохранить. Проверьте данные и доступ к хранилищу браузера.')}
})
document.addEventListener('click',e=>{
 if(!e.target.closest('[data-export]'))return
 e.preventDefault()
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob(['\ufeffПочта;Источник\r\n'+db.contacts.map(c=>c.email+';'+sources[c.source]).join('\r\n')],{type:'text/csv'}))
 a.download='kim-demo.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)
})
window.addEventListener('hashchange',draw)
draw()
