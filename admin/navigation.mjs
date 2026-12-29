// Public destinations only. Articles and their topics come from editorial.live().
export const directory=[
 ['/molitvy/','Молитвослов','Молитвы, избранное и закладки'],
 ['/calendar.html#gospel','Чтения дня','Евангелие и другие библейские чтения по датам'],
 ['/calendar.html','Церковный календарь','Праздники, посты и дни памяти святых'],
 ['/calendar.html#schedule','Богослужения','Расписание богослужений и встреч прихода. Время служб и молебнов у поклонного креста. Шушары'],
 ['/prayer.html','Записки','Как подготовить записку онлайн и распечатать её. Образец записи имён о здравии и об упокоении'],
 ['/#questions','Задать вопрос священнику','Форма личного обращения'],
 ['/questions.html','Ответы на вопросы','Крещение, венчание, исповедь и причастие'],
 ['/saints.html','Свв. равноапп. Кирилл и Мефодий','Жизнь и труды братьев'],
 ['/about.html','О храме','Приход на Пулковских высотах. Здесь можно посмотреть проект храма и эскизы'],
 ['/place.html','Пулковские высоты','Место будущего храма'],
 ['/build.html','Строительство','Ход работ и этапы строительства храма. На что можно пожертвовать'],
 ['/build.html#reports','Отчёты о строительстве','Смета и отчёты прихода'],
 ['/#build','Игра «Сложи часовню»','Мини-игра в разделе строительства'],
 ['/chronicle.html','Летопись','История прихода'],
 ['/events.html','События и фотографии','Фотогалерея прихода'],
 ['/help.html','Как помочь','Волонтёры и помощь делом. Как пожертвовать на содержание храма'],
 ['/merch.html','Мерч','Коллекция прихода'],
 ['/contacts.html','Контакты','Храм святых равноапостольных Кирилла и Мефодия на Пулковских высотах, Шушары. Настоятель храма. Как связаться с общиной и написать в приход. Телефон и электронная почта'],
 ['/contacts.html#route','Как добраться','Маршрут к месту встречи на Пулковских высотах. Где будет храм. Поклонный крест на улице Евгения Котова и место, где планируют построить церковь'],
 ['/documents.html','Документы','Реквизиты, оферта и политика конфиденциальности']
].map(([href,title,answer])=>({href,title,answer,body:''}))

// Keep the home page searchable without adding another link to the menus.
export const searchDirectory=[
 ...directory,
 {href:'/',title:'Главная страница прихода',answer:'Храм святых равноапостольных Кирилла и Мефодия на Пулковских высотах. Санкт-Петербург, Шушары',body:''}
]

export function completeNavigation($){
 // Pages uses project-relative paths. Server pages can be nested.
 $('.site-header a,.vis-strip a,#mobile-menu a,.colophon__nav a').each((_,el)=>{
  const href=$(el).attr('href')
  if(['molitvy/','materials/','materials/#search','calendar.html#gospel'].includes(href))$(el).attr('href','/'+href)
 })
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
