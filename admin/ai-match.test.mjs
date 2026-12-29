import test from 'node:test'
import assert from 'node:assert/strict'
import {classify} from './ai-match.mjs'

const origin='https://parish.invalid'
const reply={text:'Сведения о службе',urls:['https://another.invalid/article'],sourcesKnown:true}
const run=extra=>classify({...reply,...extra},origin)
test('Цитата привязана к источнику и очищенному публичному пути',()=>{
 for(const [suffix,expected] of [
  ['','/'],['/index.html/?utm_source=test','/'],['/help.html?goal=build#giving','/help.html'],
  ['/treby/','/treby/'],['/materials','/materials/'],['/materials/topic/family/','/materials/topic/family/'],
  ['/molitvy/','/molitvy/'],['/molitvy/read/01/','/molitvy/read/01/'],
  ['/molitvy//o-zdravii#material-01','/molitvy/o-zdravii/'],
  ['/calendar.html?date=2027-01-02#schedule','/calendar.html'],
  ['/contacts.html?name=test&email=example#route','/contacts.html']
 ]){
  const urls=[...reply.urls,'https://WWW.PARISH.INVALID:443'+suffix,origin+'/build.html']
  assert.deepEqual(run({urls}),{status:'cited',page:expected,mentioned:false},suffix)
 }
 assert.equal(classify({...reply,urls:[origin]},'https://www.parish.invalid').status,'cited')
})

test('Одинаковые имена святых и соседние приходы не дают совпадения',()=>{
 for(const text of ['Храм святых равноапостольных Кирилла и Мефодия на Пулковских высотах.',
  'Община при церкви Кирилла и Мефодия в Шушарах.', 'Приход свв. равноап. Кирилла и Мефодия (Шушары)',
  'Кирилло-Мефодиевский храм на Пулковских высотах','В Шушарах строится храм Кирилла и Мефодия',
  'Читайте на сайте PARISH.invalid.', '[Сайт](https://www.parish.invalid/contacts.html?test=1)',
 ]){
  assert.deepEqual(run({text}),{status:'mention',page:'',mentioned:true},text)
  assert.deepEqual(run({text,urls:[]}),{status:'unknown',page:'',mentioned:true},text)
 }
 for(const text of ['КиМ','Кирилл и Мефодий', 'Храм Кирилла и Мефодия в Купчино. В Шушарах другая община.',
  'В Шушарах тоже чтят Кирилла и Мефодия', 'Пулковские высоты. Храм Кирилла и Мефодия в Москве',
  'notparish.invalid', 'x.parish.invalid', 'parish.invalid.example', 'https://other.invalid/?url=https://parish.invalid',
  'https://parish.invalid@another.invalid', 'mail@parish.invalid']){
  assert.deepEqual(run({text}),{status:'other',page:'',mentioned:false},text)
 }
})

test('Зеркала, закрытые пути, имена и параметры не попадают в отчёт',()=>{
 for(const value of [
  'https://parish.invalid.other.invalid/', 'http://parish.invalid',origin+':444/',
  'https://mirror.parish.invalid','https://another.invalid@parish.invalid',
  'https://parish.invalid@another.invalid','https://parish.invalid./','https://%70arish.invalid',
  'https://parish.invalid\\@another.invalid','https://another.invalid/'+origin,
  ...['/admin/','/confirm/secret','/narration/audio','/media/x','/api/questions','/notes','/subscribe/manage',
      '/private.html','/molitvy/read/secret/','/molitvy/personal-data/',
      '/admin/../contacts.html','/%2e%2e/contacts.html','/materials/topic/private/'].map(p=>origin+p),
 ]){
  const out=run({urls:[value]})
  assert.notEqual(out.status,'cited',value)
  assert.equal(out.page,'')
 }
 assert.equal(run({urls:[origin+'/materials/?q=test']}).page,'/materials/')
 const url=origin+'/molitvy/o-zdravii/'
 assert.equal(classify({...reply,urls:[url]},origin,[]).status,'unknown')
 assert.equal(classify({...reply,urls:[url]},origin,[{id:'01',path:'/molitvy/o-zdravii/'}]).status,'cited')
})

test('Нет ответа, пропущенные источники и обычная выдача считаются раздельно',()=>{
 assert.deepEqual(run({absent:true,text:origin,urls:[origin]}),{status:'absent',page:'',mentioned:false})
 for(const extra of [{urls:[]},{urls:undefined},{urls:[null,{},'javascript:example','broken']},{sourcesKnown:false,urls:[origin]}]){
  assert.deepEqual(run(extra),{status:'unknown',page:'',mentioned:false})
 }
 assert.equal(run({urls:['https://other.invalid/%D0%90']}).status,'other')
 assert.equal(classify(reply,'http://127.0.0.1:3010').status,'unknown')
})
