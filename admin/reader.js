;(()=>{
 const synth=window.speechSynthesis
 let owner=null,serial=0
 function stop(){
  serial++
  if(owner){owner.reset();owner=null;synth.cancel()}
 }
 function button(label,parent,fn){
  const b=document.createElement('button')
  b.type='button';b.textContent=label;b.onclick=fn;parent.append(b)
  return b
 }
 for(const body of document.querySelectorAll('[data-narration]')){
  const bar=document.createElement('div')
  bar.className='km-reader'
  body.before(bar)
  const font=button('Крупнее',bar,()=>{
   font.setAttribute('aria-pressed',String(body.classList.toggle('km-large')))
   font.textContent=body.classList.contains('km-large')?'Обычный размер':'Крупнее'
  })
  font.setAttribute('aria-pressed','false')
  if(!synth||!window.SpeechSynthesisUtterance)continue
  const files=[...body.parentElement.querySelectorAll('.km-track audio')]
  if(files.some(el=>el.getAttribute('src').includes('-text-')))continue
  const msg=document.createElement('small')
  msg.role='status'
  const speed=document.createElement('select')
  speed.setAttribute('aria-label','Скорость чтения')
  for(const n of [0.8,1,1.2])speed.add(new Option(n+'×',n,false,n===1))
  const play=button('Слушать',bar,()=>{
   if(owner===controls){
    if(synth.paused){synth.resume();play.textContent='Пауза'}
    else{synth.pause();play.textContent='Продолжить'}
    return
   }
   speak(body.innerText)
  })
  const end=button('Стоп',bar,stop)
  const controls={reset(){end.hidden=true;play.textContent='Слушать';msg.textContent=''}}
  controls.reset()
  bar.append(speed,msg)
  function speak(text){
   stop()
   for(const audio of document.querySelectorAll('.km-track audio'))audio.pause()
   const voice=synth.getVoices().find(v=>v.localService&&/^ru([-_]|$)/i.test(v.lang))
   if(!voice){msg.textContent='Для прослушивания нужен русский голос на устройстве.';return}
   const chunks=text.replace(/\s+/g,' ').match(/.{1,155}(?:\s|$)|.{1,155}/gu)||[]
   const id=serial
   owner=controls;end.hidden=false;play.textContent='Пауза'
   let i=0
   function read(){
    if(id!==serial)return
    if(i===chunks.length){owner=null;controls.reset();return}
    const u=new SpeechSynthesisUtterance(chunks[i++])
    u.voice=voice;u.lang='ru-RU';u.rate=Number(speed.value)
    u.onend=read
    u.onerror=()=>{if(serial===id){stop();msg.textContent='Не удалось включить голос устройства.'}}
    synth.speak(u)
   }
   synth.resume();read()
  }
  if(files.length)continue
  for(const quote of body.querySelectorAll('blockquote, p > em:only-child')){
   if(!/^[«"]?(Господи,|Святые Кирилл|Боже,)/i.test(quote.textContent))continue
   const target=document.createElement('div')
   target.className='km-reader'
   quote.after(target)
   button('Слушать молитву',target,()=>speak(quote.innerText))
  }
 }
 document.addEventListener('play',e=>{
  if(!e.target.matches?.('.km-track audio'))return
  stop()
  for(const other of document.querySelectorAll('.km-track audio'))if(other!==e.target)other.pause()
 },true)
 window.addEventListener('pagehide',stop)
})()
