function connectNote(button,status,kind,content,clear){
 let pending
 button.addEventListener('click',async event=>{
  event.preventDefault()
  if(button.disabled)return
  const text=content(),type=kind()
  status.hidden=false
  if(!text.trim()){status.textContent='Заполните записку.';return}
  button.disabled=true
  status.textContent='Отправляем…'
  try{
   if(!pending||pending.text!==text||pending.kind!==type)pending={kind:type,text,submission:crypto.randomUUID()}
   const result=await fetch('/notes',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(pending)})
   if(result.status===202){
    pending=null
    status.textContent='Сайт принял записку. Передача в приход и поминовение пока не подтверждены.'
    if(kind()===type&&content()===text)clear()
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
if(field){
 const kind=document.querySelector('#prayer-kind'),button=document.querySelector('#send-prayer')
 const hint=document.createElement('p')
 hint.setAttribute('role','status')
 button.before(hint)
 function refresh(){
  const option=kind.selectedOptions[0]
  button.hidden=option.dataset.open==='false'
  hint.textContent=option.dataset.noteInfo||''
  hint.hidden=!hint.textContent
 }
 kind.addEventListener('change',refresh)
 refresh()
}
if(field)connectNote(document.querySelector('#send-prayer'),document.querySelector('#prayer-state'),()=>document.querySelector('#prayer-kind').value,()=>field.value,()=>{field.value=''})
