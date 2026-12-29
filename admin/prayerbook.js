;(()=>{
 const root=document.querySelector('.pb')
 if(!root)return
 const all=s=>[...root.querySelectorAll(s)],one=s=>root.querySelector(s)
 const key='kim.prayers.v1',current=root.dataset.current
 let prefs={},timer
 function notify(t){
  one('.pb-status').textContent=t
  clearTimeout(timer)
  timer=setTimeout(()=>one('.pb-status').textContent='',3500)
 }
 try{prefs=JSON.parse(localStorage.getItem(key))||{}}catch{}
 if(typeof prefs!=='object'||Array.isArray(prefs))prefs={}
 for(const k of ['fav','marks'])if(!Array.isArray(prefs[k]))prefs[k]=[]
 function save(message){
  try{localStorage.setItem(key,JSON.stringify(prefs));notify(message)}
  catch{notify('Браузер запретил сохранение. Изменения действуют до перезагрузки.')}
 }
 function toggle(k,id){
  const found=prefs[k].includes(id)
  prefs[k]=found?prefs[k].filter(x=>x!==id):[id,...prefs[k]]
  return !found
 }
 function pressed(el,value){el.setAttribute('aria-pressed',String(value))}
 function stars(){
  for(const el of all('[data-fav]')){
   const active=prefs.fav.includes(el.dataset.fav)
   pressed(el,active)
   if(current)el.lastChild.textContent=active?'В избранном':'В избранное'
  }
 }
 stars()
 for(const b of all('[data-fav]'))b.onclick=()=>{
  save(toggle('fav',b.dataset.fav)?'Добавлено в избранное':'Удалено из избранного')
  stars()
  if(!current)filter()
 }
 if(current){
  const header=document.querySelector('header')
  function adjust(){root.style.setProperty('--bar',header&&['sticky','fixed'].includes(getComputedStyle(header).position)?header.offsetHeight+'px':'0px')}
  adjust()
  window.addEventListener('resize',adjust)
  if(matchMedia('(max-width:780px)').matches)one('details').open=false
  const night=one('[data-night]')
  function settings(){
   root.classList.toggle('night',!!prefs.night)
   pressed(night,!!prefs.night)
   if(Number.isInteger(prefs.size))root.style.setProperty('--type',Math.max(18,Math.min(36,prefs.size))+'px')
  }
  settings()
  night.onclick=()=>{prefs.night=!prefs.night;settings();save('Режим чтения изменён')}
  for(const b of all('[data-size]'))b.onclick=()=>{
   const p=one('section')
   if(!p)return
   const target=all('section').find(el=>el.getBoundingClientRect().bottom>170)
   const top=target?.getBoundingClientRect().top
   prefs.size=Math.max(18,Math.min(36,parseInt(getComputedStyle(p).fontSize)+Number(b.dataset.size)*2))
   settings()
   if(target&&top<170)scrollBy(0,target.getBoundingClientRect().top-top)
   save('Размер текста · '+prefs.size)
  }
  for(const b of all('[data-mark]')){
   const id=current+'#'+b.dataset.mark
   pressed(b,prefs.marks.includes(id))
   b.onclick=()=>{
    const active=toggle('marks',id)
    pressed(b,active)
    save(active?'Место сохранено в закладках':'Закладка удалена')
   }
  }
  return
 }
 const input=one('input')
 if(!input)return
 const rows=all('[data-id]'),empty=one('.pb-empty'),saved=one('.pb-saved')
 let topic='Все темы'
 const norm=t=>t.toLowerCase().replaceAll('ё','е')
 const aliases={болезнь:'болен больница операция здоровье болеет болящем тревожно страх',семья:'ребенок дети родителей мама папа рождение',учеба:'школа экзамен студент',дорога:'путь поездка путешествие',усопших:'память смерть утрата'}
 function matches(row){
  const words=norm(input.value.trim()).split(/\s+/)
  const topics=norm(row.dataset.groups)
  const extra=Object.entries(aliases).filter(([k])=>topics.includes(k)).map(([,v])=>v).join(' ')
  const haystack=norm(row.textContent+' '+Object.values(JSON.parse(row.dataset.parts)).join(' ')+' '+extra)
  return words.every(t=>haystack.includes(t))
 }
 function filter(){
  const view=['fav','marks'].includes(location.hash.slice(1))?location.hash.slice(1):'all'
  for(const b of all('[data-view]'))pressed(b,b.dataset.view===view)
  for(const b of all('[data-topic]'))pressed(b,b.dataset.topic===topic)
  saved.replaceChildren()
  let count=0
  for(const row of rows){
   const match=(topic==='Все темы'||row.dataset.groups.split('|').includes(topic))&&matches(row)
   row.hidden=!match||view==='marks'||(view==='fav'&&!prefs.fav.includes(row.dataset.id))
   if(!row.hidden)count++
  }
  if(view==='marks')for(const id of prefs.marks){
   if(typeof id!=='string')continue
   const [key,hash]=id.split('#')
   const row=rows.find(r=>r.dataset.id===key)
   if(!row||!/^s-[a-f0-9]+-\d+$/.test(hash))continue
   const a=row.querySelector('a').cloneNode(true)
   const title=JSON.parse(row.dataset.parts)[hash]
   if(!title)continue
   a.hash=hash
   a.textContent=title+' · '+a.textContent
   if(topic!=='Все темы'&&!row.dataset.groups.split('|').includes(topic)||!norm(a.textContent).includes(norm(input.value.trim())))continue
   const item=document.createElement('div'),remove=document.createElement('button')
   item.className='pb-row'
   remove.textContent='×'
   remove.setAttribute('aria-label','Удалить закладку · '+title)
   remove.onclick=()=>{toggle('marks',id);save('Закладка удалена');filter()}
   item.append(a,remove);saved.append(item);count++
  }
  empty.hidden=count>0
  empty.textContent=input.value||topic!=='Все темы'?'Ничего не найдено. Выберите все темы или измените запрос.':view==='marks'?'Нажмите на значок закладки рядом с заголовком во время чтения.':'Нажмите на сердце рядом с молитвой, чтобы сохранить её здесь.'
 }
 for(const b of all('[data-topic]'))b.onclick=()=>{topic=b.dataset.topic;filter()}
 for(const b of all('[data-view]'))b.onclick=()=>{topic='Все темы';input.value='';location.hash=b.dataset.view;filter()}
 input.oninput=filter
 window.addEventListener('hashchange',filter)
 filter()
})()
