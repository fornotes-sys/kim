;(()=>{
 const saved='kim.saved.v1',places='kim.places.v1',stats='kim.reader.v1'
 const get=(key,initial)=>JSON.parse(localStorage.getItem(key)||JSON.stringify(initial))
 const put=(key,value)=>localStorage.setItem(key,JSON.stringify(value))
 const today=()=>new Date().toLocaleDateString('sv-SE',{timeZone:'Europe/Moscow'})
 function count(event){
  try{
   const record=get(stats,null)
   if(!record||navigator.webdriver)return
   const date=today()
   if(record.day!==date){
    record.days=record.days.filter(d=>Date.parse(date)-Date.parse(d)<28*86400000)
    record.day=date
    record.days.push(date)
    record.done=[]
   }
   if(record.done.includes(event))return
   record.done.push(event)
   put(stats,record)
   fetch('/reader-event',{method:'POST',body:event,credentials:'omit',referrerPolicy:'origin',keepalive:true}).catch(()=>{})
  }catch{}
 }
 function visit(){
  const data=get(stats,null)
  if(!data)return
  const days=new Set([...data.days.filter(d=>Date.parse(today())-Date.parse(d)<28*86400000),today()])
  if(!data.days.length)count('first')
  else if(days.size>1)count('back')
  else if(!data.days.includes(today()))put(stats,{...data,day:today(),days:[today()],done:[]})
 }
 const empty=document.querySelector('#empty'),opt=document.querySelector('#stats')
 const shelf=document.querySelector('#books')
 function unavailable(){
  if(shelf&&empty)empty.textContent='Браузер блокирует сохранение. Можно добавить страницу в закладки браузера.'
  if(opt)opt.disabled=true
 }
 try{
  visit()
  if(document.querySelector('article.km-story')){
   let seconds=0
   const clock=setInterval(()=>{
    if(document.hidden)return
    if(![...document.querySelectorAll('article.km-story')].some(a=>{
     const r=a.getBoundingClientRect()
     return r.top<innerHeight*.75&&r.bottom>innerHeight*.25
    }))return
    if(++seconds<15)return
    clearInterval(clock)
    const data=get(stats,null)
    if(!data||navigator.webdriver)return
    const reads=[...new Set([...(data.reads||[]).filter(d=>Date.parse(today())-Date.parse(d)<28*86400000),today()])]
    put(stats,{...data,reads})
    count('read')
    if(reads.length>=3)count('regular')
   },1000)
  }
  if(location.hash==='#meet')count('meet')
  addEventListener('hashchange',()=>{if(location.hash==='#meet')count('meet')})
  if(opt){
   opt.checked=!!get(stats,null)
   opt.onchange=()=>{
    try{
     if(opt.checked){put(stats,{days:[]});visit()}
     else localStorage.removeItem(stats)
    }catch{unavailable()}
   }
  }
  document.addEventListener('click',e=>{
   const a=e.target.closest('a')
   if(a?.dataset.event){
    count(a.dataset.event)
    const data=get(stats,null)
    if(data&&['contact','help'].includes(a.dataset.event)&&(data.reads||[]).filter(d=>Date.parse(today())-Date.parse(d)<28*86400000).length>=3)count('involved')
   }
   if(a?.closest('.km-next'))count('next')
  })
  const books=()=>new Set(get(saved,[]))
  function drop(id){
   const ids=books(),pos=get(places,{})
   ids.delete(id);delete pos[id]
   put(saved,[...ids]);put(places,pos)
  }
  function button(label,fn){
   const b=document.createElement('button')
   b.type='button';b.textContent=label
   b.onclick=()=>{try{fn()}catch{b.textContent='Не удалось сохранить в браузере'}}
   return b
  }
  function render(){
   const ids=books(),pos=get(places,{})
   if(shelf){
    let total=0
    for(const row of shelf.querySelectorAll('[data-book]')){
     const id=row.dataset.book,a=row.querySelector('a')
     row.hidden=!ids.has(id)
     if(row.hidden)continue
     total++
     row.replaceChildren(a)
     if(Number.isInteger(pos[id])){
      const link=document.createElement('a')
      link.href=a.href.split('#')[0]+'#resume-'+id
      link.textContent='Продолжить'
      row.append(' · ',link)
     }
     row.append(button('Убрать',()=>{drop(id);render()}))
    }
    empty.hidden=total>0
    const clear=shelf.querySelector('#clear')
    clear.hidden=!ids.size
    clear.onclick=()=>{localStorage.removeItem(saved);localStorage.removeItem(places);render()}
   }
   for(const b of document.querySelectorAll('[data-bookmark]')){
    b.textContent=ids.has(b.dataset.bookmark)?'Убрать из закладок':'Сохранить'
    b.setAttribute('aria-pressed',String(ids.has(b.dataset.bookmark)))
   }
  }
  for(const story of document.querySelectorAll('article.km-story[id^="material-"]')){
   const id=story.id.slice(9)
   const paras=[...story.querySelectorAll('[data-narration] p,[data-narration] h3,[data-narration] li')]
   const current=()=>Math.max(0,paras.findLastIndex(p=>p.getBoundingClientRect().top<=innerHeight*.32))
   const tools=document.createElement('div')
   tools.className='reader-tools'
   if(!story.querySelector('[data-save]')){
    const b=button('Сохранить',()=>{
     const ids=books()
     if(ids.has(id))drop(id)
     else{ids.add(id);put(saved,[...ids]);count('save')}
     render()
    })
    b.dataset.bookmark=id;tools.append(b)
   }
   const link=document.createElement('a')
   link.href='/community/#books';link.textContent='Мои закладки'
   tools.append(link)
   story.querySelector('.km-by')?.after(tools)
   if(location.hash==='#resume-'+id&&books().has(id)){
    const pos=get(places,{})[id]
    addEventListener('load',()=>{(paras[pos]||story).scrollIntoView({block:'center'});count('resume')},{once:true})
   }
   function remember(){
    try{
     if(!books().has(id)||!paras.length)return
     const {top,bottom}=story.getBoundingClientRect()
     if(top>=innerHeight||bottom<=0)return
     put(places,{...get(places,{}),[id]:current()})
    }catch{}
   }
   let timer
   addEventListener('scroll',()=>{clearTimeout(timer);timer=setTimeout(remember,300)},{passive:true})
   addEventListener('pagehide',remember)
  }
  render()
  addEventListener('pageshow',render)
  addEventListener('storage',render)
 }catch{unavailable()}
})()
