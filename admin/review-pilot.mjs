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

const pilotAgenda=[
 ...agenda.map(([short,question],i)=>[String(i+1).padStart(2,'0'),short,question]),
 ['23','Записка на Радоницу','Где и до какого времени можно передать имена на Радоницу? Как родным узнать, что записка дошла до прихода?'],
 ['25','До сорокового дня','Что посоветовать семье, если все могут собраться только в выходной, а сороковой день приходится на будни?'],
 ['66','Выбор крёстных','Как вы советуете родителям выбирать крёстных? У кого узнать, когда и где проходят беседы перед крещением?'],
 ['75','Подготовка к причастию','Что важно сказать тому, кто давно не причащался или ухаживает за больным родителем? Как договориться с вами о беседе?']
]

// These fingerprints identify the local manuscripts, not a verified church
// edition. Review changes in the Markdown and cited sources before updating.
const prayerURL=slug=>'https://azbyka.ru/molitvoslov/'+slug+'.html'
const morning=prayerURL('molitvy-utrennie-bez-tolkovanij')
const evening=prayerURL('molitvy-na-son-gryadushhim-bez-tolkovanij')
const communion=prayerURL('posledovanie-ko-svyatomu-prichashheniyu')
const thanks=prayerURL('blagodarstvennye-molitvy-po-svyatom-prichashhenii')
const prayers=[
 {id:'prayerbook',short:'Домашний молитвослов',sections:13,
  digest:'8b1d43f614788b98070ef46cd0874ae2c94320f85c7480545e5026eacc3abc30',
  links:['https://azbyka.ru/biblia/?Ps.50','https://azbyka.ru/biblia/?Ps.90',morning,evening,communion,thanks],
  question:'Верно ли объяснено, как меняется начало молитв в пасхальные дни? Понятно ли, где начинаются примеры, составленные редакцией?',
  basis:'Псалмы 50 и 90, утреннее и вечернее правила, Последование и благодарственные молитвы. В тексте есть ссылки на «Азбуку веры».',
  check:'Отдельно сверьте указания для Светлой седмицы и молитвы за близких.'},
 {id:'rule-short',short:'Краткое правило',sections:4,
  digest:'54c124e9163275a9c15380f0a604484e15836510d52be043c1fb5fe2d4713010',
  links:[prayerURL('molitvennoe-pravilo-prp-serafima-sarovskogo')],
  question:'Верно ли переданы порядок и число повторений молитв? Как объяснить, кому подойдёт такое правило?',
  basis:'Краткое правило преподобного Серафима Саровского.',
  check:'Сверьте также наставления о молитве в течение дня.'},
 {id:'rule-morning',short:'Утро · избранное',sections:7,
  digest:'3f37c07382e275b1db286bd0827853ce5497629a7ae2cbdae69d9e13559bae74',links:[morning],
  question:'Достаточно ли ясно, что это избранные молитвы? Как лучше объяснить слова, незнакомые начинающему?',
  basis:'Избранные тексты из утреннего правила.',
  check:'Сверьте молитву преподобного Макария Великого и слова поминовения живых и усопших.'},
 {id:'rule-evening',short:'Вечер · избранное',sections:6,
  digest:'add6f3fccbf38282ba0b8b2639f6ec530ca17c57a2c3983f736587d4e3bec9a5',links:[evening],
  question:'Какие из этих молитв вы оставили бы для первого знакомства с вечерним правилом? Верны ли пояснения в конце главы?',
  basis:'Избранные молитвы на сон грядущим.',
  check:'Сверьте заголовки и границы каждой молитвы с полным правилом.'},
 {id:'rule-thanks',short:'После причастия · пять молитв',sections:6,
  digest:'0f1c6981ecfd80d2bdbb80fe5cd889e57f41ad29235e48604994c76f27c742a3',links:[thanks],
  question:'Понятно ли, где заканчивается эта подборка и как найти продолжение? Что стоит пояснить человеку, который читает молитвы дома?',
  basis:'Первые пять благодарственных молитв после причащения.',
  check:'Сверьте последовательность, имена авторов и окончание пятой молитвы.'},
 {id:'full-morning',short:'Утро · полное правило',sections:30,
  digest:'d6e363a51d9976a056f5c7f5ae101b78c52520cbcf80d1b785dafc0bbdaf0e57',links:[morning],
  question:'В каком порядке вы советуете читать краткие молитвы о близких и подробный помянник? Что нужно пояснить перед чтением?',
  basis:'Утреннее правило с кратким и подробным поминовением.',
  check:'Прочитайте с ударениями. Сверьте начало, десять молитв, помянник и окончание.'},
 {id:'full-evening',short:'Вечер · полное правило',sections:23,
  digest:'a029b5d635098cc5fd9b49c7df0bfcf132acf96a669ae90b573f4da6e1a65623',links:[evening],
  question:'Верно ли расположены молитвы после отпуста? Как объяснить, когда читают исповедание грехов за день?',
  basis:'Молитвы на сон грядущим, в том числе молитвы перед сном.',
  check:'Сверьте ударения, молитвы святителя Иоанна Златоуста по числу часов дня и ночи и порядок заключительных молитв.'},
 {id:'full-communion',short:'Перед причастием · Последование',sections:29,
  digest:'ca134fa4c0e8c6edf3e77d158df068596a51ea6444b71021183e21406ce18e52',links:[communion],
  question:'Все ли части Последования стоят на своих местах? Что следует уточнить для человека, который готовится к причастию впервые?',
  basis:'Последование ко Святому Причащению. Псалмы, канон, молитвы и стихи перед Причащением.',
  check:'Сверьте припевы канона, переходы между песнями, имена авторов и ударения.'},
 {id:'full-thanks',short:'После причастия · полный чин',sections:12,
  digest:'cabca2010d319772051ca6729803d7491b4a04b465ce370f54817497fc8b83a4',links:[thanks],
  question:'Верно ли указано, после какой литургии читают именно этот чин? Подходит ли выбранное окончание?',
  basis:'Благодарственные молитвы после литургии святителя Иоанна Златоуста.',
  check:'Сверьте тропарь, кондак и заключительные молитвы. Для других литургий нужны отдельные указания.'}
]
const sets={
 first:{name:'Первые двенадцать материалов',file:'KiM-12',count:12,
  intro:'Просим прочитать тексты и отметить, что стоит уточнить или изменить. В первую очередь нужны решения о приёме записок, поминовении усопших и месте встреч у креста.'},
 pilot:{name:'Шестнадцать материалов для первого выпуска',file:'KiM-16',count:16,
  intro:'Просим проверить первые двенадцать текстов и ещё четыре ответа. Как передать имена на Радоницу? Когда собраться семье до сорокового дня? Как выбрать крёстных и подготовиться к причастию?'},
 prayerbook:{name:'Молитвослов · девять текстов',file:'KiM-Prayerbook-9',count:9,
  intro:'Просим сверить тексты и ударения с изданием, которым пользуются в приходе. В замечаниях укажите издание, страницу и первые слова спорного места. Ссылки на «Азбуку веры» приведены для сравнения. Право на публикацию нужно проверить отдельно.'}
}

function articleRecord(doc,entry){
 const [id,short,question]=entry
 const record=sourceReview(doc,doc)
 assert.ok(record?.matches,'Повторите сверку источников для №'+id)
 return {short,question,record,note:notes[id]}
}
function prayerRecord(doc,digest,$){
 const entry=prayers.find(p=>p.id===doc.id)
 assert.ok(entry,'Проверьте состав молитвослова.')
 assert.equal(digest,entry.digest,'Изменился исходник '+doc.id+'. Сверьте его с предыдущей редакцией.')
 assert.equal($('h3').length,entry.sections,'Проверьте разделы '+doc.id)
 assert.deepEqual($('a').map((_,a)=>$(a).attr('href')).get(),entry.links,'Проверьте ссылки '+doc.id)
 return {short:entry.short,question:entry.question,record:{basis:entry.basis,question:entry.check}}
}

export function reviewPacket(version,mode='first'){
 assert.ok(typeof mode==='string'&&Object.hasOwn(sets,mode),'Выберите набор first, pilot или prayerbook.')
 const set=sets[mode],book=mode==='prayerbook'
 const db=new DatabaseSync(':memory:')
 try{
  const editor=articles(db,assert.ok)
  const {library}=editor.view({})
  assert.equal(editor.live().length,0)
  const drafts=book?library.books:mode==='first'?library.pilot.slice(0,12):library.pilot
  const expected=book?prayers.map(p=>p.id):pilotAgenda.slice(0,set.count).map(item=>item[0])
  assert.deepEqual(drafts.map(d=>d.id),expected,'Проверьте состав набора '+mode)
  const cards=drafts.map((doc,i)=>{
   const {id,title,answer}=doc
   assert.ok(title&&answer&&doc.body,'Нет полного материала '+id)
   const digest=textDigest(doc)
   const $=load(editor.render(doc.body),null,false)
   const info=book?prayerRecord(doc,digest,$):articleRecord(doc,pilotAgenda[i])
   $('a').each((_,a)=>{
    const link=$(a),url=URL.parse(link.attr('href')||'')
    if(url?.protocol!=='https:'||url.username||url.password)return link.replaceWith(link.contents())
    const map=id==='12'&&url.origin==='https://yandex.ru'&&url.pathname==='/maps/'
    if(!book&&!map)assert.ok(info.record.references.some(ref=>ref.href===url.href),'Ссылка отсутствует в реестре №'+id)
    link.attr({target:'_blank',rel:'noreferrer noopener'})
   })
   const sections=[]
   if(book)$('h3').each((n,heading)=>{
    const anchor='section-'+id+'-'+(n+1)
    sections.push({anchor,title:$(heading).text()})
    $(heading).attr('id',anchor)
   })
   return {id,label:book?String(i+1).padStart(2,'0'):id,digest,title,answer,sections,body:$.html(),...info}
  })
  return render(read('review-pilot.ejs'),{cards,version,book,mode,set,embed,license:read('../docs/assets/fonts/OldStandard-OFL.txt')})
 }finally{db.close()}
}

export function writePacket(file,version,mode='first'){
 assert.ok(file&&/\.html$/.test(file)&&version?.trim(),'Укажите путь .html и редакцию исходников')
 const folder=realpathSync(dirname(resolve(file)))
 const root=realpathSync(resolve(import.meta.dirname,'..'))
 assert.ok(folder!==root&&!folder.startsWith(root+sep),'Сохраняйте внутреннюю вычитку вне каталога проекта')
 writeFileSync(file,reviewPacket(version,mode),{flag:'wx',mode:0o600})
}

if(process.argv[1]===fileURLToPath(import.meta.url))writePacket(process.argv[2],process.argv[3],process.argv[4])
