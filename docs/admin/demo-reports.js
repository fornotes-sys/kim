'use strict'
// Учебные данные живут только в текущей вкладке. Для каждой даты хранится одно значение.
const demoReports = (() => {
 const sources={'Яндекс':'search',Google:'search',ChatGPT:'ai','Алиса':'ai',Perplexity:'ai',Gemini:'ai',Copilot:'ai'}
 const pathPattern=/^\/(?:materials\/topic\/[a-z-]+\/|[a-z]+\.html|(?:materials|kalendar|treby|molitvy|pominovenie|prosveshchenie|vera)\/(?:[a-z0-9-]+\/)?)?$/
 const topicNames=demoTopics
 const shift=(day,n)=>new Date(Date.parse(day)+n*86400000).toISOString().slice(0,10)
 const valid=(day,today)=>/^\d{4}-\d\d-\d\d$/.test(day)&&day>='1901-01-01'&&day<=today&&Number.isFinite(Date.parse(day))&&shift(day,0)===day
 const ratio=(n,d)=>n==null||!d?'нет данных':(100*n/d).toLocaleString('ru-RU',{maximumFractionDigits:2})+' %'
 const number=s=>/^\d{1,9}$/.test(s)
 const key=r=>r.day+'|'+(r.source||r.kind)+'|'+(r.page||r.measure)+'|'+r.kind
 const canonical=page=>page==='/index.html'?'/':page==='/kalendar/evangelie/'?'/calendar.html':page
 // В старой вкладке поправка могла сохраниться по адресу до переадресации.
 function restoreSearch(saved){
  const rows={}
  for(const row of Object.values(saved)){
   const current={...row,page:canonical(row.page)}
   rows[key(current)]=current
  }
  return rows
 }
 function parse(raw,today,formats=false){
  if(!raw?.trim())throw Error('Вставьте строки сводки.')
  const lines=raw.trim().split(/\r?\n/),limit=formats?2400:500,seen=new Set()
  if(lines.length>limit)throw Error('За один раз можно загрузить до '+limit+' строк.')
  return lines.map((line,i)=>{
   const [day,a,b,n,k,...extra]=line.split(/[;\t]/).map(s=>s.trim())
   const ok=formats
    ?/^[WVCPGL]$/.test(a)&&['opens','audio','downloads','contacts'].includes(b)&&k===undefined
    :Object.hasOwn(sources,a)&&pathPattern.test(b)&&b.length<180&&number(k)&&+k<=+n
   if(!ok||extra.length||!valid(day,today)||!number(n))throw Error('Проверьте строку '+(i+1)+' и формат данных.')
   const row=formats?{day,kind:a,measure:b,n:+n}:{day,source:a,page:canonical(b),kind:sources[a],n:+n,k:+k}
   if(seen.has(key(row)))throw Error('Дублируется строка '+(i+1)+'.')
   seen.add(key(row))
   return row
  })
 }
 function seed(today){
  const search={},formats={}
  for(let i=0;i<180;i++){
   const day=shift(today,-i)
   const rows=[
    {source:'Яндекс',kind:'search',page:'/materials/topic/family/',n:16+i%9,k:1+i%3},
    {source:'Google',kind:'search',page:'/materials/',n:10+i%7,k:i%3},
    {source:'Яндекс',kind:'ref',page:'/',n:i%5,k:0}
   ]
   if(i%3===0)rows.push({source:'ChatGPT',kind:'ai',page:'/materials/topic/notes/',n:2,k:i%2})
   for(const r of rows)search[key({...r,day})]={...r,day}
   for(const [j,kind] of [...'WVCPGL'].entries()){
    const r={day,kind,measure:'opens',n:9-j+i%4}
    formats[key(r)]=r
   }
  }
  return {search,formats}
 }
 function checkRange(q,today){
  if(q.end&&!valid(q.end,today))throw Error('Выберите дату не позднее сегодняшней.')
  if(q.month&&!valid(q.month+'-01',today))throw Error('Проверьте месяц отчёта.')
  if((q.feast||q.prior)&&!(valid(q.feast,today)&&valid(q.prior,today)&&q.prior<q.feast))throw Error('Укажите обе даты праздника. Предыдущий праздник должен быть раньше текущего.')
 }
 function saveMonth(v,labels){
  if(v.verified!=='yes')throw Error('Подтвердите проверку сводки.')
  const result={}
  for(const name of Object.keys(labels)){
   const raw=v[name]??''
   if(raw!==''&&!number(raw))throw Error('Укажите целое число от 0 до 999999999.')
   result[name]=raw===''?null:+raw
  }
  for(const [a,d] of [['returning','visitors'],['indexed','target'],['noteDone','noteStart']]){
   if(result[a]!=null&&(result[d]==null||result[a]>result[d]))throw Error('Сверьте поля «'+labels[d]+'» и «'+labels[a]+'».')
  }
  return result
 }
 function compare(rows,end,period,group,describe){
  const start=shift(end,1-period),previous=shift(start,-period),map=new Map()
  for(const row of rows){
   if(row.day<previous||row.day>end)continue
   const id=group(row)
   if(!map.has(id))map.set(id,describe(row))
   const counts=map.get(id)[row.day>=start?'current':'before']??={n:0,k:0,days:0}
   counts.n+=row.n;counts.k+=row.k||0;counts.days++
  }
  return [...map.values()]
 }
 const services={
  yandex:{label:'Яндекс Вебмастер',source:'Яндекс',page:'/contacts.html',days:14,delay:2,zone:'Europe/Moscow'},
  google:{label:'Google Search Console',source:'Google',page:'/calendar.html',days:180,delay:4,zone:'America/Los_Angeles'}
 }
 // Учебная загрузка дополняет историю. При пересечении окон уже показанные числа остаются прежними.
 function download(provider,day,history={}){
  if(!day)return history
  const {source,page,days,delay}=services[provider]
  for(let i=delay;i<=days;i++){
   const row={day:shift(day,-i),source,page,kind:'search',n:20+i%15,k:i%6,automatic:true}
   history[key(row)]??=row
  }
  return history
 }
 function sync(provider,state,at=new Date()){
  const day=at.toLocaleDateString('sv-SE',{timeZone:services[provider].zone})
  const history=state.history||download(provider,state.day)
  const last=at.toLocaleString('ru-RU',{dateStyle:'short',timeStyle:'short',timeZone:'Europe/Moscow'})
  Object.assign(state,{active:true,day,last,history:download(provider,day,history)})
 }
 function view(base,records,overrides,months,q,today){
  const end=q.end||today,period=['7','28','90'].includes(q.period)?q.period:'28'
  const start=shift(end,1-period),previous=shift(start,-period)
  const automatic={}
  const webmasters=Object.entries(services).map(([provider,{label,source}])=>{
   const state=overrides.web?.[provider]||{}
   const {active=false,last='',day}=state
   Object.assign(automatic,state.history||download(provider,day))
   return {provider,label,source,active,ready:true,last,latest:day?shift(day,-services[provider].delay):''}
  })
  const rows=Object.values({...automatic,...records.search,...overrides.search})
  for(const item of webmasters){
   const part=rows.filter(r=>r.kind==='search'&&r.source===item.source)
   const totals=list=>list.length?{n:list.reduce((s,r)=>s+r.n,0),k:list.reduce((s,r)=>s+r.k,0),
    days:new Set(list.map(r=>r.day)).size,manual:list.filter(r=>!r.automatic).length}:null
   item.current=totals(part.filter(r=>r.day>=start&&r.day<=end))
   item.before=totals(part.filter(r=>r.day>=previous&&r.day<start))
  }
  const samples=Object.values({...records.formats,...overrides.formats})
  const totals=compare(rows,end,period,r=>r.kind,r=>({kind:r.kind}))
  const summary=['search','ai','ref'].map(kind=>totals.find(r=>r.kind===kind)||{kind})
  const title=r=>topicNames[r.page.match(/^\/materials\/topic\/([a-z-]+)\/$/)?.[1]]||'Общие страницы'
  const byTopic=compare(rows,end,period,r=>[title(r),r.kind,r.source].join('|'),r=>({title:title(r),kind:r.kind,source:r.source})).sort((a,b)=>a.title.localeCompare(b.title,'ru'))
  const items=compare(rows,end,period,r=>[r.page,r.kind,r.source].join('|'),({page,kind,source})=>({page,kind,source}))
   .filter(r=>r.current).map(({current,page,kind,source})=>({page,kind,source,...current}))
  const formats={...base.formats,summary:[28,90].flatMap(days=>compare(samples,end,days,r=>r.kind+r.measure,r=>({kind:r.kind,measure:r.measure,period:days})))}
  function traffic(start,end){
   const part=rows.filter(r=>r.kind==='search'&&r.day>=start&&r.day<=end)
   const sum=k=>part.length?part.reduce((s,r)=>s+r[k],0):null
   const shows=sum('n'),clicks=sum('k')
   return {start,end,shows,clicks,days:new Set(part.map(r=>r.day)).size,ctr:ratio(clicks,shows)}
  }
  const month=q.month||today.slice(0,7),first=month+'-01',last=shift(shift(first,32).slice(0,7)+'-01',-1)
  const periods=[traffic(first,last>today?today:last)]
  if(q.feast)for(const d of [q.feast,q.prior])periods.push(traffic(shift(d,-27),d))
  const scopes=base.monthly.scopes.map(row=>{
   const v=months[month]?.[row.scope]||{}
   return {...row,v,returns:ratio(v.returning,v.visitors),coverage:ratio(v.indexed,v.target),notes:ratio(v.noteDone,v.noteStart)}
  })
  const monthly={...base.monthly,month,periods,scopes,feast:q.feast,prior:q.prior}
  return {...base,start,end,period,previous,items,summary,byTopic,monthly,formats,webmasters,showWeb:q.web==='1',showMonth:!!q.month,showFormats:q.formats==='1'}
 }
 return {seed,view,parse,checkRange,saveMonth,key,sync,restoreSearch}
})()
