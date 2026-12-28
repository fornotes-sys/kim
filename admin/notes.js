function connectNote(button,status,kind,content,clear){
 button.addEventListener('click',async event=>{
  event.preventDefault()
  const text=content()
  status.hidden=false
  if(!text.trim()){status.textContent='Заполните записку.';return}
  button.disabled=true
  status.textContent='Отправляем…'
  try{
   const result=await fetch('/notes',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({kind:kind(),text})})
   if(result.status===202){
    status.textContent='Записка принята приходом.'
    if(content()===text)clear()
    const subscription=document.querySelector('#newsletter')
    if(subscription){
     const link=document.createElement('a')
     link.href='#newsletter'
     link.textContent='Подписаться на новости прихода'
     link.addEventListener('click',()=>{subscription.open=true})
     status.append(' ',link)
    }
   }else status.textContent=result.status===400?'Проверьте текст. До 25 имён, по одному на строке, кириллицей.':result.status===429?'Слишком много запросов. Повторите через 15 минут.':'Отправка недоступна. Попробуйте позже.'
  }catch{status.textContent='Не удалось подтвердить приём. Проверьте соединение.'}
  finally{button.disabled=false}
 })
}
for(const form of document.querySelectorAll('[data-note-form]')){
 const button=form.querySelector('[type=submit]')
 connectNote(button,form.querySelector('[data-note-status]'),()=>form.dataset.noteForm,()=>new FormData(form).getAll('name').join('\n'),()=>form.reset())
 form.addEventListener('submit',e=>{e.preventDefault();e.stopImmediatePropagation();button.click()},true)
}
const field=document.querySelector('#prayer-text')
if(field)connectNote(document.querySelector('#send-prayer'),document.querySelector('#prayer-state'),()=>document.querySelector('#prayer-kind').value,()=>field.value,()=>{field.value=''})
