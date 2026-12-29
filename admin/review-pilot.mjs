// Внутренний лист чтения. Берём редакционный план, не рабочую базу прихода.
import {DatabaseSync} from 'node:sqlite'
import {readFileSync,realpathSync,writeFileSync} from 'node:fs'
import {resolve,dirname,sep} from 'node:path'
import {fileURLToPath} from 'node:url'
import {strict as assert} from 'node:assert'
import {load} from 'cheerio'
import {render} from 'ejs'
import {articles} from './articles.mjs'
import {sourceReview,textDigest} from './source-review.mjs'

const read=name=>readFileSync(new URL(name,import.meta.url),'utf8')
const embed=name=>readFileSync(new URL('../docs/assets/'+name,import.meta.url)).toString('base64')
const agenda=[
 ['О больном близком','Как лучше ответить человеку, который молится, а близкому не становится легче? Что мы можем сказать о поминовении больного на службе в нашем приходе?'],
 ['Перед операцией','Уместны ли здесь обе молитвы своими словами? Проверьте, где заканчивается евангельская цитата и начинается личная просьба.'],
 ['О детях','Ясно ли читателю, что история о примирении в семье — наш пример? Что вы изменили бы в словах родительской молитвы?'],
 ['Перед экзаменом','Что сказать ребёнку, если экзамен сдать не удалось? Достаточно ли ясно, о чём мы просим Бога перед испытанием?'],
 ['Записка о здравии','Кому, где и до какого времени можно передать записку? Как объяснить, что делать, если крестильное имя неизвестно?'],
 ['Записка об упокоении','Подходит ли пример с именем «Любови»? Как посоветовать поступить родным, если они не знают, был ли человек крещён?'],
 ['Об усопших','Что вы оставили бы в совете семье в первые дни после утраты? Понятна ли разница между домашней молитвой, панихидой и отпеванием?'],
 ['Девятый и сороковой день','Подтверждаете ли вы отсчёт со дня смерти включительно? Как объяснить семье, когда прийти, если в памятный день службы нет?'],
 ['Сорокоуст','Принимает ли приход имена на сорокоуст? Если да, где их поминают, с какого дня считают сорок литургий и как семье узнать о начале поминовения?'],
 ['Молебен и панихида','Какие службы можно попросить совершить через наш приход? С кем договариваться о месте, времени и передаче имён?'],
 ['Молитва об учёбе','Верно ли приведён отрывок тропаря? Как отделить его при чтении от просьб школьника и взрослого? Отметьте слова, в которых нужно проверить ударение.'],
 ['Первый визит в приход','Где именно встречаться у креста и как дойти от остановки с коляской? Кто подтвердит дату ближайшего молебна и сообщит о переносе?']
]
const notes={
 '05':'В форму вставляют только имена, каждое с новой строки. Заголовок появится при печати. Получение записки в храме нужно подтвердить отдельно.',
 '06':'Для печати выберите «Об упокоении». В поле нужны только имена. Напечатайте пробный лист и проверьте, что заголовок один.',
 '08':'Контрольный пример. Для 25.12.2026 расчёт даёт 02.01.2027 и 02.02.2027. Для 21.02.2024 девятый день приходится на 29.02.2024.',
 '09':'В форме записок нет отдельного выбора сорокоуста. До подтверждения порядка направляем читателя в приход.',
 '10':'Проверьте отдельно, где совершают молебен и где панихиду. Форма для имён не назначает службу.',
 '12':'В статье карта ведёт на улицу. Нужен точный ориентир у креста. Телефон, почту и расписание следует подтвердить перед выпуском.'
}

export function reviewPacket(version){
 const db=new DatabaseSync(':memory:')
 try{
  const editor=articles(db,assert.ok)
  const drafts=editor.view({}).missing
  assert.equal(editor.live().length,0)
  const cards=agenda.map(([short,question],i)=>{
   const id=String(i+1).padStart(2,'0')
   const doc=drafts.find(row=>row.id===id)
   assert.ok(doc?.answer,'Нет полного материала №'+id)
   const record=sourceReview(doc,doc)
   assert.ok(record?.matches,'Повторите сверку источников для №'+id)
   const $=load(editor.render(doc.body),null,false)
   $('a').each((_,a)=>{
    const link=$(a),href=link.attr('href')||''
    if(!/^https:\/\//.test(href))link.replaceWith(link.contents())
    else link.attr({target:'_blank',rel:'noreferrer noopener'})
   })
   const digest=textDigest(doc)
   return {id,short,question,digest,title:doc.title,answer:doc.answer,record,body:$.html(),note:notes[id]}
  })
  return render(read('review-pilot.ejs'),{cards,version,embed,license:read('../docs/assets/fonts/OldStandard-OFL.txt')})
 }finally{db.close()}
}

export function writePacket(file,version){
 assert.ok(file&&/\.html$/.test(file)&&version?.trim(),'Укажите путь .html и редакцию исходников')
 const folder=realpathSync(dirname(resolve(file)))
 const root=realpathSync(resolve(import.meta.dirname,'..'))
 assert.ok(folder!==root&&!folder.startsWith(root+sep),'Сохраняйте внутреннюю вычитку вне каталога проекта')
 writeFileSync(file,reviewPacket(version),{flag:'wx',mode:0o600})
}

if(process.argv[1]===fileURLToPath(import.meta.url))writePacket(process.argv[2],process.argv[3])
