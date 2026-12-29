window.KimStudio=(()=>{
 function init(signal){
  const rail=document.getElementById('rail')
  if(!rail)return
  // Observe the natural menu height, including role changes and wrapped labels.
  // CSS handles scrolling and viewport height changes without a scroll handler.
  if('ResizeObserver' in window){
   const observer=new ResizeObserver(([entry])=>{
    const height=entry.borderBoxSize?.[0]?.blockSize??rail.getBoundingClientRect().height
    rail.style.setProperty('--rail-height',height+'px')
   })
   observer.observe(rail,{box:'border-box'})
   signal?.addEventListener('abort',()=>observer.disconnect(),{once:true})
  }
  const toggles=document.querySelectorAll('[aria-controls="rail"]')
  let opener
  function toggle(on){
   rail.classList.toggle('visible',on)
   document.querySelector('main').inert=on
   toggles.forEach(t=>t.setAttribute('aria-expanded',String(on)))
   if(on){opener=document.activeElement;rail.querySelector('a')?.focus()}
   else opener?.focus()
  }
  matchMedia('(max-width:950px)').addEventListener('change',e=>{
   if(!e.matches&&rail.classList.contains('visible'))toggle(false)
  },{signal})
  toggles.forEach(t=>t.onclick=()=>toggle(!rail.classList.contains('visible')))
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&rail.classList.contains('visible'))toggle(false)},{signal})
  const editor=document.querySelector('.series-editor')
  if(editor&&!editor.elements.body.readOnly){
   const {body,date}=editor.elements
   const other=document.querySelectorAll('main form:not(.series-editor) button[name=action]')
   const dirty=()=>body.value!==body.defaultValue||date.value!==date.defaultValue
   const changed=()=>{
    const active=dirty()
    editor.querySelector('.series-unsaved').hidden=!active
    for(const button of other)button.disabled=active
   }
   editor.addEventListener('input',changed,{signal})
   editor.addEventListener('change',changed,{signal})
   window.addEventListener('pageshow',changed,{signal})
   changed()
   // Only the server editor navigates away on save. Keep the demo tab self-contained.
   if(location.pathname.startsWith('/admin/articles/')){
    let leaving=false
    editor.addEventListener('submit',()=>{leaving=true},{signal})
    window.addEventListener('pageshow',()=>{leaving=false},{signal})
    window.addEventListener('beforeunload',event=>{
     if(!leaving&&dirty()){event.preventDefault();event.returnValue=true}
    },{signal})
   }
  }
  const day=document.querySelector('#service-day')
  if(day){if(day.showPicker)day.form.classList.add('localized');day.onchange=()=>{if(day.value)day.form.requestSubmit()}}
 }
 init()
 return {init}
})()
