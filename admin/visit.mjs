import {validDay} from './readings.mjs'
export function upcoming(rows,now=Date.now()){
 return rows.filter(r=>validDay(r.day)&&/^([01]\d|2[0-3]):[0-5]\d$/.test(r.time)&&Date.parse(r.day+'T'+r.time+':00+03:00')>now)
 .sort((a,b)=>(a.day+a.time).localeCompare(b.day+b.time))
}
export function visitRoutes(admin,get,save,check){
 admin.post('/visit/schedule',(req,res)=>{
  if(!req.user.primary||req.body?.csrf!==req.user.csrf)return res.sendStatus(403)
  const {day,time,op,confirm}=req.body
  const rows=upcoming(get('visit').rows||[])
  const match=r=>r.day===day&&r.time===time
  if(op==='remove'){
   check(rows.some(match),'Обновите расписание')
   save('visit',{rows:rows.filter(r=>!match(r))})
  }else{
   check(op==='add'&&confirm==='yes'&&typeof time==='string'&&upcoming([{day,time}]).length,'Подтвердите будущую дату и время по Москве')
   check(!rows.some(match),'Это время уже есть в расписании')
   save('visit',{rows:[...rows,{day,time}]})
  }
  res.redirect(303,'/admin/events')
 })
}
export function showVisit($,page,rows){
 const next=upcoming(rows)[0]
 if(page==='index'){
  if(next)$('.vis-strip time').attr('datetime',next.day+'T'+next.time+':00+03:00').text(new Date(next.day+'T12:00Z').toLocaleDateString('ru-RU',{timeZone:'Europe/Moscow',day:'numeric',month:'long'})+' в '+next.time)
  return
 }
 const where='у поклонного креста на улице Евгения Котова в Шушарах'
 const text=next?'Ближайший молебен '+where+' — '+new Date(next.day+'T12:00Z').toLocaleDateString('ru-RU',{timeZone:'Europe/Moscow',day:'numeric',month:'long',year:'numeric'})+' в '+next.time+' по Москве.':'Дату следующего молебна пока не объявили. Встречаемся '+where+'.'
 if(page==='calendar')$('#schedule p').first().text(text)
 if(page==='contacts')$('#route .leaf-copy p').last().text(text+' ').append($('<a href="tel:+79112758682">Уточнить по телефону</a>'))
}
