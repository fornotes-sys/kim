// Run from admin/. Only public directory entries and Scripture references belong on Pages.
import {load} from 'cheerio'
import {readFileSync,writeFileSync,mkdirSync,copyFileSync} from 'node:fs'
import {terms} from './search-terms.mjs'
import {searchDirectory} from './navigation.mjs'
import {readings} from './readings.mjs'
import {prayerView} from './prayerbook.mjs'
import {render} from 'ejs'
const docs='../docs/'
const read=p=>readFileSync(p,'utf8')
for(const dir of ['materials','molitvy'])mkdirSync(docs+dir,{recursive:true})
for(const section of ['materials','molitvy']){
 const $=load(read(docs+'questions.html'))
 const search=section==='materials'
 const name=search?'Материалы и поиск':'Молитвослов'
 $('title').text(name+' · Приход на Пулковских высотах')
 $('meta[property="og:title"]').attr('content',name)
 const description=search?'Поиск по разделам прихода. Здесь можно найти расписание, чтения дня и ответы на вопросы.':'Молитвы готовятся к публикации. Пока можно задать вопрос священнику.'
 $('meta[name=description],meta[property="og:description"]').attr('content',description)
 $('meta[property="og:image"]').attr('content','../assets/img/hero.webp')
 $('[aria-current]').removeAttr('aria-current')
 const catalog={topic:null,choices:[],q:'',rows:[],guides:searchDirectory,faq:[],replies:[],editions:[],groups:[],thanks:false}
 $('main').html(search?render(read('catalog.ejs'),catalog):render(read('prayerbook.ejs'),prayerView([],null,()=>'')))
 $('head').append('<style>'+read(search?'portal.css':'prayerbook.css')+'</style>')
 if(search){
  $('main').prepend('<nav class="crumbs" aria-label="Путь по сайту"><a href="/">Главная</a><span aria-current="page">Материалы прихода</span></nav>')
  // Pages searches the public directory only, without article counters or favourites.
  $('[data-count],[data-saved-link],#saved').remove()
  $('main a[href="/prayer.html#note"]').attr('href','/prayer.html#prayer-kind')
  $('.km-find').attr('action','./').after('<p role="status" id="matches"></p>')
  $('.km-find input').attr('placeholder','Например, записки или календарь')
  $('body').append('<script src="filter.js"></script>')
  writeFileSync(docs+'materials/filter.js',terms.toString()+'\nconst descriptions='+JSON.stringify(searchDirectory.map(a=>a.answer))+';\n'+read('preview-filter.js'))
 }
 if(search)$('.nav__list a[href="materials/"]').attr('aria-current','page')
 for(const key of ['href','src'])$('['+key+']').each((_,el)=>{
  let v=$(el).attr(key)
  if(/^(?:https?:|tel:|mailto:|#|filter.js)/.test(v))return
  $(el).attr(key,'../'+v.replace(/^\//,''))
 })
 writeFileSync(docs+section+'/index.html',$.html())
}
copyFileSync('readings.css',docs+'assets/css/reading-preview.css')
const days=Object.fromEntries([...readings].map(([day,{ref,title,bible,commentary}])=>[day,{ref,title,bible,commentary}]))
writeFileSync(docs+'assets/js/reading-preview.js','const publicReadings='+JSON.stringify(days)+';\n'+read('preview-reading.js'))
