if(matchMedia('(min-width:901px)').matches)for(const toc of document.querySelectorAll('.km-toc'))toc.open=true
const dateField=document.querySelector('#km-date')
if(dateField)dateField.addEventListener('input',()=>{
 const date=dateField.valueAsNumber
 document.querySelector('#km-days').textContent=Number.isFinite(date)?[8,39].map(n=>
  (n+1)+'-й день — '+new Date(date+n*86400000).toLocaleDateString('ru-RU',{timeZone:'UTC'})
 ).join(' · '):''
})
