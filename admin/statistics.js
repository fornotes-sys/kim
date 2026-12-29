;(()=>{
 const panel=document.querySelector('[data-stats]')
 if(!panel)return
 const {revision,ya,ga}=panel.dataset
 const key='kim_stats='+revision+'.'
 const read=()=>document.cookie.split(';').map(c=>c.trim()).find(c=>c.startsWith(key))?.slice(key.length)
 const blocked=navigator.doNotTrack==='1'||navigator.globalPrivacyControl===true
 const status=panel.querySelector('[role=status]')
 let loaded=false
 function script(src){
  const el=document.createElement('script')
  el.async=true
  el.referrerPolicy='no-referrer'
  el.src=src
  document.head.append(el)
 }
 function update(){
  const choice=read(),granted=!blocked&&choice==='yes'
  status.textContent=blocked?'Статистика отключена в настройках браузера.':granted?'Сбор статистики разрешён.':choice==='no'?'Сбор статистики отключён.':'До вашего согласия счётчики отключены.'
  for(const button of panel.querySelectorAll('button')){
   const on=button.dataset.choice==='yes'
   button.disabled=blocked&&on
   button.setAttribute('aria-pressed',String(on?granted:blocked||choice==='no'))
  }
  if(!granted&&loaded){location.reload();return}
  if(!granted||loaded||location.search||location.hash||!ya&&!ga)return
  loaded=true
  if(ya){
   window.ym=function(){(window.ym.a=window.ym.a||[]).push(arguments)}
   window.ym.l=Date.now()
   window.ym(Number(ya),'init',{webvisor:false,clickmap:false,trackLinks:false,accurateTrackBounce:false,sendReferrer:false})
   script('https://mc.yandex.ru/metrika/tag.js')
  }
  if(ga){
   window.dataLayer=window.dataLayer||[]
   window.gtag=function(){window.dataLayer.push(arguments)}
   window.gtag('js',new Date())
   window.gtag('config',ga,{page_location:location.origin+location.pathname,page_referrer:'',allow_google_signals:false,allow_ad_personalization_signals:false})
   script('https://www.googletagmanager.com/gtag/js?id='+encodeURIComponent(ga))
  }
 }
 for(const button of panel.querySelectorAll('button'))button.addEventListener('click',()=>{
  const choice=button.dataset.choice
  document.cookie=key+choice+'; Path=/; Max-Age=15552000; SameSite=Lax'+(location.protocol==='https:'?'; Secure':'')
  if(read()!==choice){
   status.textContent='Браузер не сохранил выбор. Проверьте настройки cookie.'
   return
  }
  update()
 })
 window.addEventListener('pageshow',update)
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)update()})
 update()
})()
