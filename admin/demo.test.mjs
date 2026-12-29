import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import {DatabaseSync} from 'node:sqlite'
import {moscow,step} from './readings.mjs'
import {visibility} from './visibility.mjs'
import {formatReport} from './formats.mjs'
import {monthly} from './monthly.mjs'
import {topics} from './topics.mjs'

const read=name=>readFileSync(new URL('../docs/admin/'+name,import.meta.url),'utf8')
const sample=JSON.parse(readFileSync(new URL('demo-sample.json',import.meta.url),'utf8'))
const reports=runInNewContext(read('demo-reference.js')+'\n'+read('demo-reports.js')+'\ndemoReports')
const plain=x=>JSON.parse(JSON.stringify(x))
const today=moscow()
const check=(ok,message)=>assert.ok(ok,message)
function fixture(t){
 const db=new DatabaseSync(':memory:')
 t.after(()=>db.close())
 db.exec('CREATE TABLE donations(state,issue,net,goal,terminal,created)')
 const search=visibility(db,check),formats=formatReport(db,check),months=monthly(db,check)
 const data=reports.seed(today)
 search.apply(Object.values(data.search))
 formats.apply(Object.values(data.formats))
 const overrides={search:{},formats:{}}
 const saved={}
 const view=q=>reports.view(sample.report,data,overrides,saved,q,today)
 return {view,search,formats,months,overrides,saved}
}

test('Pages — шаблоны, запрет индексации и публичный справочник',()=>{
 const html=read('index.html')
 assert.match(html,/name="robots" content="noindex,nofollow"/)
 for(const rule of ["form-action 'none'","connect-src 'none'","base-uri 'none'"])assert.ok(html.includes(rule))
 const {demoTopics,demoRefs}=runInNewContext(read('demo-reference.js')+'\n;({demoTopics,demoRefs})')
 assert.deepEqual(plain(demoTopics),Object.fromEntries(topics.map(t=>[t.key,t.title])))
 const calendar=JSON.parse(readFileSync(new URL('readings.json',import.meta.url),'utf8'))
 assert.deepEqual(plain(demoRefs),Object.fromEntries(calendar.map(r=>[r.day,r.ref])))
 assert.ok(read('views.js').startsWith('const sample='+readFileSync(new URL('demo-sample.json',import.meta.url),'utf8')))
})

test('Поиск и ИИ — одинаковые периоды, итоги и замена строк с серверной панелью',t=>{
 const {search,formats,overrides,view}=fixture(t)
 for(const n of [42,51]){
  for(const [name,api,raw] of [
   ['search',search,today+';Google;/materials/;'+n+';4\n'+today+'\tАлиса\t/index.html\t5\t2'],
   ['formats',formats,today+';W;opens;'+n+'\n'+today+';C;downloads;12']
  ]){
   const rows=reports.parse(raw,today,name==='formats')
   assert.deepEqual(plain(rows),api.parse(raw))
   api.apply(rows)
   for(const r of rows)overrides[name][reports.key(r)]=r
  }
  for(const period of ['7','28','90'])for(const end of [today,step(today,-5),step(today,-195)]){
   const demo=view({period,end}),server=search.view({period,end})
   for(const field of ['start','end','previous','period'])assert.equal(demo[field],server[field])
   for(const row of server.summary)for(const when of ['current','before']){
    const got=demo.summary.find(r=>r.kind===row.kind)[when]
    assert.equal(got?.n,row[when]?.n)
    assert.equal(got?.k,row[when]?.k)
   }
   const expected=formats.view(end).summary
   assert.equal(demo.formats.summary.length,expected.length)
   for(const r of expected){
    const same=demo.formats.summary.find(x=>r.period===x.period&&r.kind===x.kind&&r.measure===x.measure)
    for(const when of ['current','before'])for(const k of ['days','n'])assert.equal(same[when]?.[k],r[when]?.[k])
   }
  }
 }
})

test('Проверка строк, дубликатов, дат и итогов за месяц',t=>{
 const {view,months,saved}=fixture(t)
 for(const line of [';Google;/;1;2',';Google;/admin/;2;1',';Google;/;2;1\n'+today+';Google;/index.html;2;1'])assert.throws(()=>reports.parse(today+line,today))
 for(const line of [';X;opens;1',';V;opens;-5',';C;audio;12\n'+today+';C;audio;12'])assert.throws(()=>reports.parse(today+line,today,true))
 assert.throws(()=>reports.parse(step(today,1)+';Google;/;1;0',today))
 assert.throws(()=>reports.checkRange({feast:today},today))
 const month=today.slice(0,7),labels=sample.report.monthly.labels
 const v={month,scope:'online',rev:'0',verified:'yes',visitors:'75',returning:'10',indexed:'0',target:'10'}
 assert.throws(()=>reports.saveMonth({...v,returning:'76'},labels))
 saved[month]={online:reports.saveMonth(v,labels)}
 months.save(v)
 for(const q of [{month,feast:today,prior:step(today,-60)},{month:step(month+'-01',-1).slice(0,7)}]){
  const server=months.view(q),demo=view(q).monthly
  assert.deepEqual(plain(demo.periods),plain(server.periods))
  for(const k of ['v','returns','coverage','notes'])assert.deepEqual(plain(demo.scopes[0][k]),plain(server.scopes[0][k]))
 }
})

test('Демо мониторинга — четыре системы, примеры и ручная оценка без запросов',()=>{
 const ai=runInNewContext(read('demo-ai.js')+'\ndemoAI')
 const args=[step(today,-27),today,step(today,-55),today,today.slice(0,7)]
 const report=ai(...args)
 assert.equal(report.controls.length,30)
 assert.equal(report.active,0)
 assert.ok(report.blocked)
 assert.equal(report.reports.length,4)
 assert.ok(report.reports.every(r=>!r.active&&!r.ready&&r.details.length===30))
 const first=report.reports[0],entry=first.details.find(d=>d.reviewable&&d.fact==='pending')
 const rated=ai(...args,{[entry.id]:'correct'})
 assert.equal(rated.reports[0].month.correct,first.month.correct+1)
 assert.equal(rated.reports[0].month.checked,first.month.checked+1)
 assert.equal(rated.reports[1].month.checked,report.reports[1].month.checked)
 const archived=ai(...args.slice(0,4),'2001-01')
 assert.ok(archived.reports.every(r=>r.details.length===0))
})

test('Демо вебмастеров · остановка сохраняет историю, ручная строка заменяет только один день и адрес',t=>{
 const {view,overrides}=fixture(t)
 const read=()=>view({period:'7',web:'1'})
 const baseline=read()
 assert.equal(baseline.showWeb,true)
 assert.ok(baseline.webmasters.every(s=>!s.active))
 overrides.web={google:{active:true,day:today,last:'Демо'}}
 const active=read().webmasters[1]
 assert.equal(active.latest,step(today,-4))
 assert.equal(active.current.days,7)
 assert.equal(active.current.n,baseline.webmasters[1].current.n+24+25+26)
 const row=reports.parse(step(today,-5)+';Google;/calendar.html;40;2',today)[0]
 overrides.search[reports.key(row)]=row
 overrides.web.google.active=false
 const stopped=read()
 assert.equal(stopped.webmasters[1].active,false)
 assert.equal(stopped.webmasters[1].current.n,active.current.n+15)
 assert.equal(stopped.webmasters[1].current.manual,8)
 assert.equal(stopped.webmasters[0].current.n,baseline.webmasters[0].current.n)
})
