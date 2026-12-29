import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import {execFileSync} from 'node:child_process'

const read=name=>readFileSync(new URL('../docs/admin/'+name,import.meta.url),'utf8')
const reports=runInNewContext(read('demo-reference.js')+'\n'+read('demo-reports.js')+'\ndemoReports')
const sample=JSON.parse(readFileSync(new URL('demo-sample.json',import.meta.url),'utf8'))
const now=new Date('2026-12-29T12:00:00+03:00')

test('Демо Pages · опубликованные шаблоны, стили и справочники соответствуют сборке',()=>{
 execFileSync(process.execPath,['make-demo.mjs','--check'],{cwd:import.meta.dirname})
})

test('Демо Pages · старый адрес Евангелия заменяет автоматическую строку календаря',()=>{
 const day='2026-12-25',alias='/kalendar/evangelie/',page='/calendar.html'
 const raw=day+';Google;'+alias+';20;2'
 assert.throws(()=>reports.parse(raw+'\n'+day+';Google;'+page+';30;1',day),/Дублируется/)
 const row=reports.parse(raw,day)[0]
 assert.equal(row.page,page)
 const google={}
 reports.sync('google',google,now)
 const old={...row,page:alias}
 const search=reports.restoreSearch({[reports.key(old)]:old})
 const records={search:{},formats:{}}
 const view=()=>reports.view(sample.report,records,{search,web:{google}},{},{end:day,period:'7'},day)
 const expected=view().items
 assert.equal(expected.length,1)
 assert.equal(expected[0].page,page)
 assert.equal(expected[0].days,7)
 search[reports.key(row)]={...row,n:25}
 assert.equal(view().items[0].n,expected[0].n+5)
 assert.equal(view().webmasters[1].current.manual,1)
})

test('Демо Pages · учитываются разные сутки источников, время проверки по Москве',()=>{
 const at=new Date('2026-12-29T07:30:00+03:00')
 const ya={},google={}
 reports.sync('yandex',ya,at)
 reports.sync('google',google,at)
 assert.equal(ya.day,'2026-12-29')
 assert.equal(google.day,'2026-12-28')
 assert.equal(ya.last,google.last)
 assert.match(google.last,/07:30/)
})

for(const [provider,source,page,oldest] of [
 ['yandex','Яндекс','/contacts.html','2026-12-15'],
 ['google','Google','/calendar.html','2026-07-02']
]){
 test('Демо Pages · '+source+' — сохранение истории и ручной поправки после смены суток',()=>{
  const state={},overrides={search:{},formats:{},web:{[provider]:state}}
  const records=reports.seed('2026-12-29')
  const view=(end)=>reports.view(sample.report,records,overrides,{}, {period:'7',end},'2026-12-30')
  const get=(end)=>view(end).items.find(r=>r.page===page&&r.source===source)
  reports.sync(provider,state,now)
  const first=get(oldest)
  assert.ok(first&&first.days===1)
  const row=reports.parse('2026-12-24;'+source+';'+page+';55;2','2026-12-29')[0]
  overrides.search[reports.key(row)]=row
  const corrected=get('2026-12-24')
  const next=new Date('2026-12-30T12:00:00+03:00')
  reports.sync(provider,state,next)
  const total=Object.keys(state.history).length
  reports.sync(provider,state,next)
  assert.equal(Object.keys(state.history).length,total)
  assert.deepEqual(get(oldest),first)
  assert.deepEqual(get('2026-12-24'),corrected)
  state.active=false
  assert.deepEqual(get(oldest),first)
  assert.deepEqual(get('2026-12-24'),corrected)
  assert.equal(view('2026-12-24').webmasters.find(r=>r.provider===provider).current.manual,8)
 })
}
