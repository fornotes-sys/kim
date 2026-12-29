function connectNote(button,status,kind,content,clear){
 let previous='',requestId,busy=false
 button.addEventListener('click',async event=>{
  event.preventDefault()
  if(busy)return
  const text=content(),key=kind()+'|'+text
  if(key!==previous){requestId=crypto.randomUUID();previous=key}
  status.hidden=false
  if(!text.trim()){status.textContent='Заполните записку.';return}
  const consent=(button.form||document).querySelector('[data-note-agreement] input')
  if(!consent?.checked){status.textContent='Подтвердите согласие на передачу записки в приход.';consent?.focus();return}
  busy=true;button.disabled=true
  status.textContent='Отправляем…'
  try{
   const result=await fetch('/notes',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({kind:kind(),text,requestId,consent:consent.value})})
   if(result.status===202){
    previous='';consent.checked=false
    status.textContent='Записка принята сайтом и поставлена в очередь для передачи в приход.'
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
  finally{busy=false;button.disabled=false;refresh()}
 })
}
for(const form of document.querySelectorAll('[data-note-form]')){
 const button=form.querySelector('[type=submit]')
 if(!button)continue
 connectNote(button,form.querySelector('[data-note-status]'),()=>form.dataset.noteForm,()=>new FormData(form).getAll('name').join('\n'),()=>form.reset())
 form.addEventListener('submit',e=>{e.preventDefault();e.stopImmediatePropagation();button.click()},true)
}
const field=document.querySelector('#prayer-text')
if(field)connectNote(document.querySelector('#send-prayer'),document.querySelector('#prayer-state'),()=>document.querySelector('#prayer-kind').value,()=>field.value,()=>{field.value=''})

function refresh(){
 const select=document.querySelector('#prayer-kind')
 if(!select)return
 const option=select.selectedOptions[0]
 const button=document.querySelector('#send-prayer')
 if(button){
  button.hidden=option.dataset.open!=='yes'
  const agreement=document.querySelector('[data-note-agreement]')
  if(agreement)agreement.hidden=button.hidden
 }
 const info=document.querySelector('#note-info')
 if(info)info.textContent=option.dataset.info
}
document.querySelector('#prayer-kind')?.addEventListener('change',refresh)
refresh()
