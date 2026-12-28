for(const form of document.querySelectorAll('form[data-connection]')){
 const result=form.querySelector('[role=status]')
 form.addEventListener('input',()=>{result.hidden=true})
 form.addEventListener('submit',async event=>{
  if(!event.submitter)return
  event.preventDefault()
  const data=new URLSearchParams(new FormData(form))
  data.set('action',event.submitter.value)
  result.hidden=false
  result.textContent='Проверяем защищённое соединение…'
  const controls=[...form.elements]
  for(const field of controls)field.disabled=true
  try{
   const response=await fetch(form.getAttribute('action'),{method:'POST',headers:{Accept:'application/json'},body:data,redirect:'error'})
   if(response.status===409){result.textContent='Настройки уже изменились. Обновите страницу.';return}
   if(response.status===429){result.textContent='Слишком много проверок. Повторите через 15 минут.';return}
   const answer=await response.json()
   if(answer.saved){
    form.querySelector('[name=pass]').value=''
    location.replace('/admin/mailbox?updated='+form.closest('section').id+'-'+answer.version+'#'+form.closest('section').id)
    return
   }
   result.textContent=answer.text
  }catch{
   result.textContent='Не удалось получить результат. Проверьте соединение и обновите страницу.'
  }finally{
   for(const field of controls)field.disabled=false
  }
 })
}
