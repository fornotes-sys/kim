;(()=>{
 const ignore=new Set(['как','что','где','мне','когда','можно','надо','или','для','если','мой','ваш','вопрос','здравствуйте','очень','хочу','нужно','почему','после','перед','пожалуйста','подскажите'])
 function tokens(text){
  return [...new Set((text.toLowerCase().replaceAll('ё','е').match(/[а-яa-z0-9]{3,}/g)||[])
   .filter(w=>!ignore.has(w)).map(w=>/^крестить|^крещ/.test(w)?'крещ':w.slice(0,5)))]
 }
 function score(query,text){
  const words=tokens(text)
  return query.filter(k=>words.some(w=>w.startsWith(k))).length
 }
 const box=document.querySelector('[data-qa-search]')
 if(box){
  const entries=[...document.querySelectorAll('.qa-entry')]
  box.hidden=false
  box.querySelector('input').addEventListener('input',e=>{
   const term=e.target.value.trim(),query=tokens(term)
   let n=0
   for(const a of entries){
    const text=a.querySelector('h2').textContent+' '+a.querySelector('p').textContent+' '+a.dataset.search
    a.hidden=query.length?!score(query,text):!text.toLowerCase().includes(term.toLowerCase())
    if(!a.hidden)n++
   }
   box.querySelector('p').textContent=!term?'':n?'Найдено ответов — '+n:'Попробуйте другое слово или задайте свой вопрос.'
  })
 }
 const field=document.querySelector('[data-q-form] textarea[name=question]')
 if(!field)return
 const panel=document.createElement('div')
 panel.className='q-form__status'
 panel.setAttribute('aria-live','polite')
 panel.hidden=true
 field.closest('label').after(panel)
 let data=[],timer
 function show(){
  panel.replaceChildren()
  const query=tokens(field.value).slice(0,20)
  const rows=query.length?data.map(a=>({...a,rank:score(query,a.title)})).filter(a=>a.rank).sort((a,b)=>b.rank-a.rank).slice(0,3):[]
  panel.hidden=!rows.length
  if(rows.length){
   panel.append('Возможно, здесь уже есть ответ')
   for(const a of rows){
    const link=document.createElement('a')
    link.href=a.href
    link.target='_blank'
    link.rel='noopener noreferrer'
    link.textContent=a.title
    link.className='link-arrow link-arrow--light'
    panel.append(document.createElement('br'),link)
   }
  }
 }
 field.addEventListener('input',()=>{clearTimeout(timer);timer=setTimeout(show,200)})
 field.form.addEventListener('reset',()=>{clearTimeout(timer);panel.hidden=true;panel.replaceChildren()})
 // The draft never leaves the form until the visitor submits it.
 field.addEventListener('focus',async()=>{
  try{
   const r=await fetch('/api/public-answers',{credentials:'omit',cache:'no-store',referrerPolicy:'no-referrer'})
   if(r.ok){data=await r.json();show()}
  }catch{ /* A failed lookup must not block submission. */ }
 },{once:true})
})()
