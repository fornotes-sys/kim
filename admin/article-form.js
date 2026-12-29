// The server repeats all checks. Keep incomplete changes on screen in the browser.
function initArticleDesk(){
 const filters=document.querySelector('.ar-filters')
 if(filters&&matchMedia('(max-width:740px)').matches)filters.open=false
 const form=document.querySelector('.ar-review')
 if(!form)return
 const details=form.querySelector('details')
 const fields=[...form.querySelectorAll('details input:not([type=hidden]):not([type=checkbox]),details textarea')].filter(el=>el.name!=='comment')
 const changed=()=>fields.some(el=>el.value.trim()!==el.defaultValue.trim())
 const alert=form.querySelector('[role=alert]')
 if(!alert)return
 const show=(event,message,field)=>{
  event.preventDefault()
  alert.hidden=false
  alert.textContent=message
  if(field){
   details.open=true
   field.setCustomValidity(message)
   field.focus()
   field.reportValidity()
   field.setCustomValidity('')
  }
 }
 form.addEventListener('submit',event=>{
  if(event.submitter?.value!=='approvePublish')return
  if(changed()&&form.dataset.permit==='true'){
   details.open=true
   return show(event,'Сохраните правки в черновике. Для новой редакции нужен повторный допуск владельца.')
  }
  for(const field of fields){
   if(!field.value.trim())return show(event,'Заполните поле перед публикацией.',field)
  }
  if(changed()||form.dataset.complete!=='true'){
   const incomplete=form.querySelector('input[type=checkbox]:not(:checked)')
   if(incomplete)return show(event,'Подтвердите проверку этой редакции.',incomplete)
  }
  const date=form.elements.reviewDate
  const today=new Date().toLocaleDateString('sv-SE',{timeZone:'Europe/Moscow'})
  if(date&&date.value<=today)return show(event,'Выберите дату после сегодняшнего дня.',date)
 })
}
initArticleDesk()
