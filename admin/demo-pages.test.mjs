import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'

const read=name=>readFileSync(new URL('../docs/admin/'+name,import.meta.url),'utf8')
const reports=runInNewContext(read('demo-reference.js')+'\n'+read('demo-reports.js')+'\ndemoReports')
const sample=JSON.parse(readFileSync(new URL('demo-sample.json',import.meta.url),'utf8'))
const now=new Date('2026-12-29T12:00:00+03:00')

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
