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
  const day=document.querySelector('#service-day')
  if(day){if(day.showPicker)day.form.classList.add('localized');day.onchange=()=>{if(day.value)day.form.requestSubmit()}}
 }
 init()
 return {init}
})()
