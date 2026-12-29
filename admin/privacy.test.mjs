import test from 'node:test'
import assert from 'node:assert/strict'
import {once} from 'node:events'
import {spawn} from 'node:child_process'
import {randomBytes} from 'node:crypto'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {readFileSync,mkdtempSync,rmSync} from 'node:fs'
import {load} from 'cheerio'
import {runInNewContext} from 'node:vm'
import {renderPage,docs} from './site.mjs'
import {revision,allowedVisit} from './privacy.mjs'

const metrics={active:true,ya:'123456789',ga:'G-TEST12345'}
function page(name,open=true,smtp=true){
 return load(renderPage(name,[],metrics,{},smtp,smtp,[],[],{},open))
}
test('Pages и закрытый сервер не собирают вопросы, имена и адрес для ответа',()=>{
 for(const $ of [load(readFileSync(join(docs,'index.html'),'utf8')),page('index',false),page('index',true,false)]){
  assert.equal($('link[href*=googleapis],link[href*=gstatic]').length,0)
  const q=$('[data-q-form]')
  assert.equal(q.attr('method'),'dialog')
  assert.equal(q.attr('action'),undefined)
  assert.equal(q.find('input:enabled,textarea:enabled,button:enabled').length,0)
  assert.equal(q.find('select option').length,6)
  assert.equal(q.find('a[href^="tel:"]').length,1)
  assert.equal($('form[action="/subscribe"],script[src="/notes.js"]').length,0)
  assert.ok(q.find('[data-q-info]').text().length)
 }
 assert.match(page('documents',false)('#privacy').text(),/приём закрыт/)
 assert.equal(page('index',false)('[data-stats]').length,0)
})
test('Согласие отделено от права подготовить ответ, от писем и от печати',()=>{
 const $=page('index')
 const q=$('form[action="/api/questions"]')
 assert.equal(q.find('textarea:enabled').length,1)
 assert.equal(q.find('input:checked').val(),'private')
 assert.equal(q.find('[name=consent][required]:not(:checked)').val(),revision)
 assert.equal($('[data-note-form] [data-note-agreement] [name=consent][required]:not(:checked)').length,2)
 assert.equal($('[data-note-form] [name=consent]').first().val(),revision)
 assert.equal($('form[action="/subscribe"] [name=consent][required]:not(:checked)').length,1)
 assert.equal($('a[href="/documents.html#privacy"]').length>=4,true)
 assert.equal(page('prayer')('[data-note-agreement] [name=consent]').val(),revision)
 assert.equal(page('prayer',false)('#print-prayer').length,1)
 assert.equal(page('prayer',false)('#send-prayer').length,0)
 assert.doesNotMatch(page('documents')('#privacy').text(),/Демонстрационная версия/)
})
test('Статистика · решение посетителя, запрет слежения и изоляция личных страниц',()=>{
 const cookie='kim_stats='+revision+'.yes'
 const ok=(originalUrl,headers={cookie})=>allowedVisit({method:'GET',originalUrl,headers})
 assert.ok(ok('/about.html'))
 for(const path of ['/','/prayer.html','/questions.html','/materials/','/molitvy/','/about.html?email=test','/calendar.html','/admin/'])assert.ok(!ok(path))
 for(const h of [{},{cookie:'kim_stats=2020.no'},{cookie,dnt:'1'},{cookie,'sec-gpc':'1'}])assert.ok(!ok('/about.html',h))
 for(const name of ['about','questions','index','prayer','calendar','contacts']){
  const $=page(name)
  assert.equal($('script[src^="https://mc.yandex"],script[src*="googletagmanager"]').length,0)
  assert.equal($('[data-ya]').length,name==='about'?1:0)
 }
 const events={},scripts=[]
 const buttons=['yes','no'].map(choice=>({dataset:{choice},setAttribute(){},addEventListener(_,fn){events[choice]=fn}}))
 const panel={dataset:{...metrics,revision},querySelector:()=>({}),querySelectorAll:()=>buttons}
 const document={querySelector:()=>panel,cookie:'',createElement:()=>({}),head:{append:el=>scripts.push(el.src)},addEventListener(){}}
 let reload=0
 const location={pathname:'/about.html',origin:'https://test.invalid',protocol:'https:',reload(){reload++}}
 const window={addEventListener(){}}
 const navigator={}
 const script=readFileSync(new URL('./statistics.js',import.meta.url),'utf8')
 const run=()=>runInNewContext(script,{window,document,navigator,location})
 run()
 assert.deepEqual(scripts,[])
 events.no()
 assert.deepEqual(scripts,[])
 events.yes()
 assert.equal(scripts.length,2)
 events.no()
 assert.equal(reload,1)
 document.cookie=cookie
 navigator.globalPrivacyControl=true
 run()
 assert.equal(scripts.length,2)
 navigator.globalPrivacyControl=false
 location.search='?q=test'
 run()
 assert.equal(scripts.length,2)
})
test('Приём закрыт и для прямого POST. Доверенный локальный прокси ограничивает каждого посетителя отдельно',async t=>{
 const make=()=>randomBytes(32).toString('hex')
 for(const proxy of [false,true]){
  const dir=mkdtempSync(join(tmpdir(),'kim-form-test-'))
  const port=proxy?'32236':'32235',origin='http://127.0.0.1:'+port
  const env={PORT:port,KIM_PASSWORD:make(),KIM_KEY:make(),KIM_ORIGIN:origin,KIM_DATA:dir}
  if(proxy)Object.assign(env,{KIM_TRUST_LOCAL_PROXY:'1',KIM_FORMS_REVISION:revision})
  const server=spawn(process.execPath,['server.mjs'],{cwd:import.meta.dirname,env,stdio:['ignore','pipe','inherit']})
  const done=once(server,'exit')
  try{
   await Promise.race([once(server.stdout,'data'),done.then(()=>{throw Error('server startup')})])
   const post=(path,ip)=>fetch(origin+path,{method:'POST',headers:{origin,...ip&&{'X-Forwarded-For':ip}},body:new URLSearchParams({consent:revision})}).then(r=>r.status)
   if(!proxy){
    for(const path of ['/notes','/api/questions','/subscribe','/confirm/sample','/visit/remind/test'])assert.equal(await post(path),503,path)
   }else{
    for(let i=0;i<15;i++)assert.equal(await post('/api/questions','192.0.2.1'),503)
    assert.equal(await post('/api/questions','192.0.2.1'),429)
    assert.equal(await post('/api/questions','192.0.2.2'),503)
   }
   assert.equal(await (await fetch(origin+'/robots.txt')).text(),'User-agent: *\nDisallow: /\n')
  }finally{
   server.kill();await done;rmSync(dir,{recursive:true,force:true})
  }
 }
})
