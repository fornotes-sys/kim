{
 const box=document.querySelector('#gospel')
 const raw=new URLSearchParams(location.search).get('date')
 const date=/^\d{4}-\d{2}-\d{2}$/.test(raw)&&Number.isFinite(Date.parse(raw))&&new Date(raw).toISOString().startsWith(raw)?raw:new Date().toLocaleDateString('sv-SE',{timeZone:'Europe/Moscow'})
 const r=publicReadings[date]
 document.querySelector('.kc-calendar').dataset.serverDay=date
 box.innerHTML='<div class="rg-date"><time></time> · Москва <span id="msk"></span></div><h2></h2><p class="rg-label"></p><div class="rg-links"></div>'
 box.querySelector('time').textContent=new Date(date).toLocaleDateString('ru-RU',{dateStyle:'long',timeZone:'UTC'})
 box.querySelector('h2').textContent=r?.title||'Чтения на выбранную дату'
 const add=(url,label)=>{
  const a=document.createElement('a')
  a.href=url
  a.textContent=label
  box.querySelector('.rg-links').append(a)
 }
 if(r){
  box.querySelector('.rg-label').textContent=(r.commentary?'Евангелие дня':'Чтение дня')+' · '+r.ref
  add(r.bible,r.commentary?'Прочитать Евангелие':'Прочитать отрывок')
  if(r.commentary)add(r.commentary,'Толкование')
 }
 add('https://azbyka.ru/days/'+date,'Все чтения дня на «Азбуке веры»')
 add('calendar.html#gospel','Сегодня')
}
