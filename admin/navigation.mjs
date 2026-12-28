// Public destinations only. Articles and their topics come from editorial.live().
export const directory=[
 ['/molitvy/','Молитвослов','Молитвы, избранное и закладки'],
 ['/calendar.html#gospel','Чтения дня','Евангелие и другие библейские чтения по датам'],
 ['/calendar.html','Церковный календарь','Праздники, посты и дни памяти святых'],
 ['/calendar.html#schedule','Богослужения','Расписание служб и встреч прихода'],
 ['/prayer.html','Записки','Подготовить и распечатать записку о здравии или об упокоении'],
 ['/#questions','Задать вопрос священнику','Форма личного обращения'],
 ['/questions.html','Ответы на вопросы','Крещение, венчание, исповедь и причастие'],
 ['/saints.html','Святые Кирилл и Мефодий','Жизнь и труды братьев'],
 ['/about.html','О храме','Приход и проект храма'],
 ['/place.html','Пулковские высоты','Место будущего храма'],
 ['/build.html','Строительство','Ход работ и этапы строительства'],
 ['/build.html#reports','Отчёты о строительстве','Смета и отчёты прихода'],
 ['/#build','Игра «Сложи часовню»','Мини-игра в разделе строительства'],
 ['/chronicle.html','Летопись','История прихода'],
 ['/events.html','События и фотографии','Фотогалерея прихода'],
 ['/help.html','Как помочь','Волонтёры и помощь делом'],
 ['/merch.html','Мерч','Коллекция прихода'],
 ['/contacts.html','Контакты','Как связаться с приходом и настоятелем'],
 ['/contacts.html#route','Как добраться','Маршрут к месту встречи'],
 ['/documents.html','Документы','Реквизиты, оферта и политика конфиденциальности']
].map(([href,title,answer])=>({href,title,answer,body:''}))

export function completeNavigation($){
 // The shared Pages header replaces the older server-only prayerbook links.
 if($('.kim-quick').length){
  $('.site-header .nav__list a[href="/molitvy/"],#mobile-menu a[href="/molitvy/"]').closest('li').remove()
  $('.colophon__nav a[href="/molitvy/"]').remove()
  $('.kim-quick a,#mobile-menu a,.colophon__nav a').each((_,el)=>{
   const href=$(el).attr('href')
   if(['molitvy/','materials/','calendar.html#gospel'].includes(href))$(el).attr('href','/'+href)
  })
 }
 const mobile=$('#mobile-menu .mobile-menu__list')
 const footer=$('.colophon__nav')
 const links=[['/materials/','Материалы и поиск'],...directory.map(({href,title})=>[href,title])]
 for(const nav of [mobile,footer]){
  if(!nav.length)continue
  const mobileList=nav===mobile
  for(const [href,title] of links){
   const existing=nav.find('a').filter((_,el)=>'/'+$(el).attr('href').replace(/^\//,'')===href)
   if(existing.length){
    if(href==='/questions.html')existing.text('Ответы на вопросы')
    continue
   }
   const a=$('<a>').attr('href',href).text(title)
   const item=mobileList?$('<li>').append(a.attr('data-menu-close','')):a
   const after=href==='/materials/'?'/molitvy/':href==='/#build'?'build.html':href.includes('#')?href.split('#')[0].slice(1):null
   const near=after&&nav.find('a[href="'+after+'"]').first()
   if(href==='/#questions'){
    const answers=nav.find('a[href="questions.html"]').first()
    if(answers.length){(mobileList?answers.parent():answers).before(item);continue}
   }
   if(near?.length)(mobileList?near.parent():near).after(item)
   else nav.append(item)
  }
 }
}
