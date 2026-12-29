// Run from admin/. An optional argument selects a separate copy of docs/ for verification.
import {load} from 'cheerio'
import {readFileSync,writeFileSync,mkdirSync,copyFileSync} from 'node:fs'
import {join} from 'node:path'
import {terms} from './search-terms.mjs'
import {searchDirectory} from './navigation.mjs'
import {readings} from './readings.mjs'
import {prayerView} from './prayerbook.mjs'
import {publicPath} from './topics.mjs'
import {render} from 'ejs'
const docs=join(process.argv[2]||'../docs','/')
const read=p=>readFileSync(p,'utf8')
for(const dir of ['materials','molitvy'])mkdirSync(docs+dir,{recursive:true})
for(const section of ['materials','molitvy']){
 const $=load(read(docs+'questions.html'))
 const search=section==='materials'
 const name=search?'Материалы и поиск':'Молитвослов'
 $('title').text(name+' · Приход на Пулковских высотах')
 $('meta[property="og:title"]').attr('content',name)
 $('meta[property="og:image"]').attr('content','../assets/img/hero.webp')
 const description=search?'Найдите расписание, форму для записки или ответ на свой вопрос в разделах сайта прихода.':'Здесь появятся молитвы для чтения дома. Уже сейчас можно задать личный вопрос священнику.'
 $('meta[name=description],meta[property="og:description"]').remove()
 for(const key of ['description','og:description'])$('head').append($('<meta>').attr(key==='description'?'name':'property',key).attr('content',description))
 $('[aria-current]').removeAttr('aria-current')
 // Pages has only directory search. Never copy articles, replies or drafts into this build.
 $('main').html(search?render(read('catalog.ejs'),{
  topic:null,choices:[],q:'',rows:[],guides:searchDirectory,faq:[],replies:[],editions:[],groups:[],topics:[],thanks:false,publicPath
 }):render(read('prayerbook.ejs'),prayerView([],null,()=>'')))
 $('head').append('<style>'+read(search?'portal.css':'prayerbook.css')+'</style>')
 if(search){
  $('main').prepend('<nav class="crumbs" aria-label="Путь по сайту"><a href="/">Главная</a><span aria-current="page">Материалы прихода</span></nav>')
  $('[data-count],[data-saved-link],#saved').remove()
  $('main a[href="/prayer.html#note"]').attr('href','/prayer.html#prayer-kind')
  $('.nav__list a[href="materials/"]').attr('aria-current','page')
  $('.km-find').attr('action','./').after('<p role="status" id="matches"></p>')
  $('.km-find input').attr('placeholder','Например, записки или календарь')
  $('body').append('<script src="filter.js"></script>')
  writeFileSync(docs+'materials/filter.js',terms.toString()+'\nconst descriptions='+JSON.stringify(searchDirectory.map(a=>a.answer))+';\n'+read('preview-filter.js'))
 }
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
