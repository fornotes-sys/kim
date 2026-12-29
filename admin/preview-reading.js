{
 const box=document.querySelector('#gospel')
 const raw=new URLSearchParams(location.search).get('date')
 const date=raw>='1901-01-01'&&raw<='2099-12-31'&&/^\d{4}-\d{2}-\d{2}$/.test(raw)&&Number.isFinite(Date.parse(raw))&&new Date(raw).toISOString().startsWith(raw)?raw:new Date().toLocaleDateString('sv-SE',{timeZone:'Europe/Moscow'})
 const r=publicReadings[date]
 const data=document.querySelector('#calendar-data')
 const entries=JSON.parse(data.textContent)
 if(r&&!entries.feasts.some(f=>f.date===date))entries.days[date]={...entries.days[date],saint:r.title}
 data.textContent=JSON.stringify(entries)
 document.querySelector('.kc-calendar').dataset.serverDay=date
 box.innerHTML='<div class="rg-date"><time></time> · Москва <span id="msk"></span></div><h2></h2><p class="rg-label"></p><div class="rg-links"></div>'
 box.querySelector('time').dateTime=date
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
 const adjacent=n=>new Date(Date.parse(date)+n*86400000).toISOString().slice(0,10)
 if(date>'1901-01-01')add('?date='+adjacent(-1)+'#gospel','← Накануне')
 add('calendar.html#gospel','Сегодня')
 if(date<'2099-12-31')add('?date='+adjacent(1)+'#gospel','Следующий день →')
}
