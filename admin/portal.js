if(matchMedia('(min-width:901px)').matches)for(const toc of document.querySelectorAll('.km-toc'))toc.open=true
const dateField=document.querySelector('#km-date')
if(dateField)dateField.addEventListener('input',()=>{
 const date=dateField.valueAsNumber
 document.querySelector('#km-days').textContent=Number.isFinite(date)?[8,39].map(n=>
  (n+1)+'-й день — '+new Date(date+n*86400000).toLocaleDateString('ru-RU',{timeZone:'UTC'})
 ).join(' · '):''
})

;(()=>{
 const key='kim.saved.v1'
 const buttons=[...document.querySelectorAll('[data-save]')]
 const panel=document.querySelector('#saved')
 if(!panel&&!buttons.length)return
 const links=document.querySelectorAll('[data-saved-link]')
 const status=document.createElement('span')
 status.setAttribute('role','status')
 function read(){
  const data=JSON.parse(localStorage.getItem(key)||'[]')
  return new Set(Array.isArray(data)?data.filter(id=>typeof id==='string'):[])
 }
 function render(){
  const only=panel&&location.hash==='#saved'&&!location.search
  let saved
  try{saved=read()}catch{
   for(const b of buttons)b.hidden=true
   for(const link of links)link.hidden=true
   if(panel){panel.before(status);status.textContent='Избранное недоступно в этом браузере.'}
   return
  }
  for(const link of links)link.hidden=false
  if(panel){
   panel.hidden=!only
   document.querySelector('[data-count]').hidden=!!only
   panel.querySelector('[data-empty]').hidden=buttons.some(b=>saved.has(b.dataset.save))
  }
  for(const b of buttons){
   const active=saved.has(b.dataset.save)
   b.hidden=false
   b.setAttribute('aria-pressed',String(active))
   b.textContent=active?'В избранном':'В избранное'
   const entry=b.closest('.km-entry')
   if(entry)entry.hidden=!!only&&!active
  }
 }
 for(const b of buttons)b.addEventListener('click',()=>{
  try{
   const saved=read(),id=b.dataset.save
   if(saved.has(id))saved.delete(id)
   else saved.add(id)
   localStorage.setItem(key,JSON.stringify([...saved]))
   render()
   if(!panel&&saved.has(id)){
    b.after(status)
    status.textContent='Сохранено в этом браузере.'
   }else status.textContent=''
   if(b.closest('.km-entry')?.hidden)panel.querySelector('a').focus()
  }catch{
   b.after(status)
   status.textContent='Не удалось сохранить выбор. Проверьте настройки браузера.'
  }
 })
 addEventListener('storage',render)
 addEventListener('pageshow',render)
 addEventListener('hashchange',render)
 render()
})()
