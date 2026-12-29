// Synthetic reports only. This demo never configures services or sends queries.
const demoAI=(start,end,previous,today,aiMonth,ratings={})=>{
 const current=today.slice(0,7)
 const month=/^\d{4}-(0[1-9]|1[0-2])$/.test(aiMonth)&&aiMonth<=current?aiMonth:current
 const groups={S:'Жизненные ситуации',A:'Действия',L:'Приход'}
 const facts={pending:'Не сверено',correct:'Факты подтверждены вручную',error:'Неточность',place:'Критично · адрес или служба',money:'Критично · пожертвования'}
 const examples={
  S:['как впервые прийти в храм','что делать если опоздал на службу','как рассказать ребёнку о молитве','можно ли прийти с коляской','как задать вопрос после службы','что взять на встречу с приходом','как помочь соседу добраться до храма','где почитать о церковных праздниках','как начать читать евангелие дома','что делать если не знаю слов молитвы'],
  A:['как узнать расписание служб','где найти календарь встреч','как передать записку','как написать священнику','как уточнить дорогу','где посмотреть фотографии встреч','как предложить помощь приходу','как выбрать книгу для чтения','где найти ответы на вопросы','как узнать о ближайшей беседе'],
  L:['чем живёт приход','как связаться с приходом','где встречаются прихожане','какие занятия проходят для детей','как идёт строительство храма','что известно о месте строительства','кому посвящён храм','где посмотреть летопись прихода','где узнать о проекте храма','где найти документы прихода']
 }
 const controls=Object.entries(examples).flatMap(([group,items])=>items.map((query,i)=>({code:group+String(i+1).padStart(2,'0'),query})))
 const links=['/about.html','/calendar.html','/questions.html','/contacts.html','/build.html','/place.html','/saints.html','/chronicle.html','/events.html','/documents.html']
 const systems={yandex:'Яндекс · GenSearch',google:'Google · AI Overview',openai:'ChatGPT · OpenAI API',perplexity:'Perplexity · Agent API'}
 const labels={cited:'Ссылка на приход',mention:'Упоминание без ссылки',other:'Ссылки на другие сайты',unknown:'Источники недоступны',absent:'Нет ответа ИИ'}
 const percent=new Intl.NumberFormat('ru',{style:'percent',maximumFractionDigits:1})
 const tally=rows=>{
  const count=status=>rows.filter(r=>r.status===status).length
  const cited=count('cited'),mention=count('mention'),known=cited+mention+count('other'),unknown=count('unknown'),answers=known+unknown,complete=rows.length
  const checked=rows.filter(r=>r.reviewable&&r.fact!=='pending')
  return {cited,mention,known,unknown,answers,complete,absent:count('absent'),failures:0,
   coverage:complete?percent.format(answers/complete):'—',share:known?percent.format(cited/known):'—',
   checked:checked.length,correct:checked.filter(r=>r.fact==='correct').length,critical:checked.filter(r=>['money','place'].includes(r.fact)).length}
 }
 const months=Array.from({length:7},(_,i)=>new Date(Date.UTC(+today.slice(0,4),+today.slice(5,7)-1-i,1)).toISOString().slice(0,7))
 const reports=Object.entries(systems).map(([provider,label],index)=>{
  const rows=months.flatMap(m=>controls.map(({code,query},i)=>{
   const id=m.replace('-','')+(index+1)+String(i+1).padStart(2,'0')
   const n=(Number(m.slice(-2))*11+i*7+index*3)%23
   const status=n<4+index?'cited':n<10?'mention':n<19?'other':n<22?'unknown':'absent'
   const day=m+'-0'+Math.min(1+i%4,m===current?Number(today.slice(-2)):4)
   const fact=Object.hasOwn(facts,ratings[id])?ratings[id]:n===0?'correct':'pending'
   const page=status==='cited'?(code[0]==='L'?links[i%10]:code[0]==='A'?'/calendar.html':'/questions.html'):''
   return {id,code,query,day,model:'Учебный пример',region:'Запрос не отправлялся',status,label:labels[status],mentioned:n===19,page,fact,reviewable:status!=='absent'}
  }))
  const details=rows.filter(r=>r.day.startsWith(month))
  return {provider,label,active:false,ready:false,details,month:tally(details),
   groups:Object.entries(groups).map(([code,title])=>({code,title,...tally(details.filter(r=>r.code.startsWith(code)))})),
   recent:tally(rows.filter(r=>r.day>=start&&r.day<=end)),prior:tally(rows.filter(r=>r.day>=previous&&r.day<start))}
 })
 return {current,month,origin:'https://fornotes-sys.github.io/kim',controls,groups,facts,reports,active:0,stalled:0,show:!!aiMonth,changed:false,
  blocked:'Демо. Запросы и результаты вымышлены. Показаны последние семь месяцев. Сервисы отключены, расходов нет. Оценки сохраняются только в этой вкладке.'}
}
