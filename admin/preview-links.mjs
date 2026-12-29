// Run from admin/. Only public directory entries and Scripture references belong on Pages.
import {load} from 'cheerio'
import {readFileSync,writeFileSync,mkdirSync,copyFileSync} from 'node:fs'
import {directory} from './navigation.mjs'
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
 $('meta[name=description],meta[property="og:description"]').remove()
 $('[aria-current]').removeAttr('aria-current')
 $('main').html(search?render(read('catalog.ejs'),{topic:null,choices:[],q:'',rows:[],guides:directory}):render(read('prayerbook.ejs'),prayerView([],null,()=>'')))
 $('head').append('<style>'+read(search?'portal.css':'prayerbook.css')+'</style>')
 if(search){
  $('.km-find').attr('action','./').after('<p role="status" id="matches"></p>')
  $('.km-find input').attr('placeholder','Например, записки или календарь')
  $('body').append('<script src="filter.js"></script>')
  writeFileSync(docs+'materials/filter.js','const descriptions='+JSON.stringify(directory.map(a=>a.answer))+';\n'+read('preview-filter.js'))
 }
 if(search)$('.nav__list a[href="materials/"]').attr('aria-current','page')
 $('main a[href="/questions.html"]').attr('href','/#questions')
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
