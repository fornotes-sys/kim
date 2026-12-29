// One set of print controls, shared by /admin/notes and the static demo.
window.KimWorship=(()=>{
 function init(signal){
  const main=document.querySelector('.worship .notes-desk')
  if(!main)return
  const get=selector=>main.querySelector(selector)
  const day=get('.nd-day [name=day]'),print=get('#print'),rite=get('#pick-rite')
  const picks=Array.from(main.querySelectorAll('.pick'))
  const forms='form[action="/admin/notes/worship"]'
  const started=day.defaultValue
  function reveal(target){
   if(['choose','all-notes'].includes(target))get('#'+target).open=true
   if(target==='assigned')get('#all-notes').open=true
  }
  reveal(location.hash.split('#').at(-1))
  main.addEventListener('click',e=>{
   const link=e.target.closest('a')
   if(link)reveal(link.hash.split('#').at(-1))
  },{signal})
  const filters=get('.nd-filters')
  if(filters){
   filters.hidden=false
   filters.addEventListener('click',e=>{
    const button=e.target.closest('button[data-filter]')
    if(!button)return
    const filter=button.dataset.filter
    for(const option of filters.querySelectorAll('button'))option.setAttribute('aria-pressed',String(option===button))
    for(const row of main.querySelectorAll('.note-item')){
     row.hidden=filter!=='all'&&row.dataset.state!==filter&&row.dataset.rite!==filter
    }
   },{signal})
  }
  for(const all of main.querySelectorAll('#choose .all')){
   const enabled=[...all.closest('fieldset').querySelectorAll('[name=id]:enabled')]
   all.disabled=!enabled.length
   all.onchange=()=>enabled.forEach(el=>el.checked=all.checked)
   for(const el of enabled)el.onchange=()=>{
    all.checked=enabled.every(e=>e.checked)
    all.indeterminate=!all.checked&&enabled.some(e=>e.checked)
   }
  }
  main.addEventListener('submit',e=>{
   if(!e.target.matches(forms))return
   if(day.value!==started){e.preventDefault();return}
   const op=e.submitter?.value
   if(!['done','undo'].includes(op))return
   const subset=e.target.elements.scope?.value==='selected'
   const count=new FormData(e.target).getAll('selected').length
   if(subset&&!count){e.preventDefault();alert('Выберите хотя бы одну записку.');return}
   // The demo handles simulated confirmations in its own submit listener.
   if(signal)return
   const question=op==='done'?'Подтвердить поминовение':'Отменить подтверждение поминовения'
   const which=e.target.elements.returnTo?.value==='register'?
    ' для всех имён этой записки за '+started.split('-').reverse().join('.')+'?':subset?' для выбранных записок ('+count+')?':' для всего списка за эту дату?'
   if(!confirm(question+which))e.preventDefault()
  },{signal})
  function refresh(){
   const changed=day.value!==started
   get('#dateHint').hidden=!changed
   main.classList.toggle('nd-stale',changed)
   for(const button of main.querySelectorAll(forms+' button'))button.disabled=changed
   if(!print)return
   let lists=0,names=0
   for(const pick of picks){
    const sheet=pick.closest('.sheet')
    sheet.classList.toggle('omit',!pick.checked)
    if(pick.checked){
     lists++
     names+=sheet.querySelectorAll('.roll>div').length
    }
   }
   const size=get('#size').value
   document.body.style.setProperty('--names',size+'pt')
   document.body.classList.toggle('compact',get('#paper').value==='A5'||Number(size)>20)
   get('#selection').textContent=changed?'Дата изменена':('К печати · списков '+lists+' из '+picks.length+' · имён '+names)
   print.disabled=changed||!lists
  }
  if(print){
   rite.onchange=()=>{
    if(rite.value==='custom')return
    for(const pick of picks){
     const {done,rite:code}=pick.closest('.sheet').dataset
     pick.checked=rite.value==='all'||(rite.value==='pending'?done==='false':code===rite.value)
    }
   }
   for(const pick of picks)pick.onchange=()=>rite.value='custom'
   let rule
   const clear=()=>{
    if(!rule)return
    const {sheet,page}=rule
    const index=Array.from(sheet.cssRules).indexOf(page)
    if(index>=0)sheet.deleteRule(index)
    rule=null
   }
   function prepare(){
    refresh()
    clear()
    for(const sheet of document.styleSheets){
     try{
      const paper=get('#paper').value==='A5'?'A5':'A4'
      const index=sheet.insertRule('@page { size:'+paper+';margin:14mm }',sheet.cssRules.length)
      rule={sheet,page:sheet.cssRules[index]}
      break
     }catch{}
    }
   }
   window.addEventListener('beforeprint',prepare,{signal})
   window.addEventListener('afterprint',clear,{signal})
   signal?.addEventListener('abort',clear,{once:true})
   print.onclick=()=>{refresh();if(!print.disabled){prepare();window.print()}}
  }
  main.addEventListener('change',refresh,{signal})
  day.addEventListener('input',refresh,{signal})
  refresh()
 }
 init()
 return {init}
})()
