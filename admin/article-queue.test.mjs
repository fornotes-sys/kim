import test from 'node:test'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {articles} from './articles.mjs'
import {draftBatches} from './article-proposals.mjs'

const editor='Редактор',priest='Священник',reader='Читатель'
const rights=(...grants)=>key=>key==='articles'||grants.includes(key)
const edit=rights('editArticles'),sign=rights('priestArticles'),see=rights()
const publish=rights('editArticles','reviewArticles','publishArticles')
const ids=rows=>rows.map(a=>a.id)
const now=Date.parse('2027-01-03T23:58:00+03:00')
const card=id=>({
 id,rev:'1',title:'Пример '+id,answer:'Учебный ответ',seo:'Поиск '+id,body:'Учебный текст\n\nПродолжение',
 author:'Пробный автор',reviewer:'Подпись для проверки',sourceNote:'Учебное издание',verified:'yes',
 rightsNote:'Учебное разрешение',rightsOK:'yes',linksOK:'yes',responsible:editor,reviewDate:'2027-02-02'
})
function fixture(t,initial='new'){
 t.mock.timers.enable({apis:['Date'],now})
 const db=new DatabaseSync(':memory:')
 t.after(()=>db.close())
 const store=articles(db,assert.ok)
 const queue=(query={},actor=reader)=>store.view(query,actor).queue
 const change=(b,actor=editor,can=edit,primary=false)=>store.change(b,actor,can,primary)
 function request(batch){
  const v=store.view({})
  const choices=[...v.missing,...v.additional].filter(a=>batch==='all'?Number(a.id)>0:v.batch(a.id)===batch)
  return {op:'import',batch,ids:ids(choices).join(',')}
 }
 if(initial)change(request(initial))
 return {db,store,change,request,queue}
}

function samplePacket(batch=draftBatches[0]){
 const items=Array.from({length:batch.count},(_,i)=>{
  const id=String(i+batch.start)
  return {id,title:'Учебный текст '+id,answer:'Справка '+id,body:'Учебный материал',path:'/materials/test-'+id+'/',seo:'Справка '+id,author:''}
 })
 const notes=new Map(items.map(a=>[a.id,{basis:'Пример',question:'Проверить №'+a.id+'?'}]))
 return {items,notes,batch}
}

test('Статьи · повтор общего импорта не затирает правки, сроки и отметки',t=>{
 const {store,change,request,queue}=fixture(t,null)
 const all=request('all'),fresh=request('new')
 assert.equal(all.ids.split(',').length,124)
 assert.equal(fresh.ids.split(',').length,24)
 assert.throws(()=>change(fresh,priest,sign))
 change(fresh)
 change({...card('109'),op:'save'})
 change({id:'109',rev:'2',op:'read'},reader,see)
 change({id:'109',rev:'2',op:'plan',planRev:'0',updateBy:'2027-01-10'})
 assert.throws(()=>change(all),/импорта/)
 assert.equal(queue().total,24)
 const remainder=request('all')
 assert.equal(remainder.ids.split(',').length,100)
 t.mock.timers.tick(1000)
 change(remainder)
 for(const stale of [fresh,remainder,all])assert.throws(()=>change(stale),/импорта/)
 const v=store.view({id:'109'})
 assert.equal(v.count,124)
 assert.equal(v.current.rev,2)
 assert.equal(v.doc.title,card('109').title)
 assert.equal(v.task.updateBy,'2027-01-10')
 assert.deepEqual(v.acknowledgements.map(r=>r.actor),[reader])
 assert.ok(v.brief.basis&&v.brief.question)
 assert.ok(!('basis' in v.doc)&&!('question' in v.doc))
 assert.equal(queue().counts.pending,124)
 assert.equal(queue().items[0].draftAt,now+1000)
 assert.deepEqual(store.live(),[])
})

test('Статьи · страницы, поиск, темы и порядок сохраняются при переходах',t=>{
 const {queue,change,store}=fixture(t,'all')
 assert.equal(store.importBatch(samplePacket()),36)
 assert.equal(store.importBatch(samplePacket(draftBatches[1])),40)
 assert.equal(queue({filter:'batch150'}).total,40)
 assert.deepEqual(ids(queue({filter:'batch150',page:'2'}).items),Array.from({length:15},(_,i)=>String(186+i)))
 const q=queue()
 assert.equal(q.pages,8)
 assert.equal(queue({filter:'batch149'}).total,36)
 assert.deepEqual(ids(queue({filter:'batch149',page:'2'}).items),Array.from({length:11},(_,i)=>String(150+i)))
 assert.equal(queue({filter:'extra'}).total,24)
 assert.equal(queue({filter:'extra',topic:'family'}).total,7)
 const pages=Array.from({length:q.pages},(_,i)=>queue({page:String(i+1)}).items)
 assert.deepEqual(pages.map(rows=>rows.length),Array(8).fill(25))
 assert.deepEqual(ids(pages.flat()),Array.from({length:200},(_,i)=>String(i+1).padStart(2,'0')))
 assert.equal(queue({page:'9999'}).page,8)
 assert.equal(queue({page:'-1'}).page,1)
 const byTopic=queue({sort:'topic'}).rows.map(a=>a.categories[0].title)
 assert.deepEqual(byTopic,[...byTopic].sort((a,b)=>a.localeCompare(b,'ru')))
 // A single card may belong to more than one topic.
 for(const topic of ['family','care'])assert.ok(ids(queue({topic}).rows).includes('47'))
 change({...card('111'),op:'save',title:'Ёлка во дворе'})
 const params={q:' Елка ',topic:'care',filter:'pending',sort:'title',status:'draft'}
 const result=queue(params)
 assert.deepEqual(ids(result.items),['111'])
 assert.deepEqual(Object.fromEntries(new URL(result.link({id:'111'}),'https://example.test').searchParams),{...params,id:'111'})
 assert.equal(queue({...params,topic:'loss'}).total,0)
 const titles=queue({sort:'title'}).rows.map(a=>a.title)
 assert.deepEqual(titles,[...titles].sort((a,b)=>a.localeCompare(b,'ru',{numeric:true})))
 for(const invalid of [{filter:'constructor'},{sort:'other'},{status:'bad'},{q:['01']},{page:['1','2']}])assert.throws(()=>queue(invalid))
})

test('Статьи · отметки двух читателей относятся только к прочитанной версии',t=>{
 const {store,change,queue}=fixture(t)
 const id='110',mark={id,rev:'1',op:'read',actor:'Чужая подпись'}
 assert.deepEqual(store.view({id},reader).acknowledgements,[])
 assert.throws(()=>change(mark,reader,()=>false))
 change(mark,reader,see)
 t.mock.timers.tick(1000)
 change(mark,reader,see)
 assert.deepEqual(ids(queue({filter:'read'}).items),[id])
 assert.equal(queue({filter:'unread'},priest).total,24)
 assert.equal(queue({filter:'empty'}).total,23)
 change(mark,priest,sign)
 const expected=[{actor:reader,stamp:now},{actor:priest,stamp:now+1000}]
 assert.deepEqual(queue({filter:'read',q:'читатель'},priest).items[0].readers,expected)
 t.mock.timers.tick(1000)
 change({...card(id),op:'save'},priest,sign)
 assert.throws(()=>change(mark,reader,see),/изменилась/)
 assert.equal(queue({filter:'read'}).total,0)
 assert.equal(queue({filter:'empty'}).total,24)
 const v=store.view({id,version:'1'})
 assert.deepEqual(v.acknowledgements.map(r=>({...r})),expected)
 assert.deepEqual(v.task.readers,[])
 assert.equal(v.task.draftAt,now)
 assert.equal(v.task.editedAt,now+2000)
 assert.equal(queue({sort:'edited'}).items[0].id,id)
 assert.deepEqual(store.live(),[])
})

test('Статьи · сроки по Москве сохраняются отдельно от выпуска и защищены от устаревшей формы',t=>{
 const {store,change,queue}=fixture(t)
 const plan={op:'plan',id:'109',rev:'1',planRev:'0',publishBy:'2027-01-03T23:59',updateBy:'2027-01-04'}
 assert.throws(()=>change(plan,reader,see),/права/)
 for(const bad of [{publishBy:'2027-02-29T10:15'},{publishBy:'2027-01-03T24:00'},{updateBy:'2027-04-31'}])
  assert.throws(()=>change({...plan,...bad}),/Проверьте/)
 change(plan,priest,sign)
 assert.throws(()=>change({...plan,updateBy:''}),/Сроки изменились/)
 change({...plan,id:'110',publishBy:'2027-01-04T00:30',updateBy:'2027-01-03'})
 const ordered=queue({sort:'plan'}).items
 assert.deepEqual(ids(ordered.slice(0,2)),['109','110'])
 assert.equal(ordered[0].planned,Date.parse('2027-01-03T20:59:00Z'))
 assert.deepEqual(ids(queue({sort:'update'}).items.slice(0,2)),['110','109'])
 assert.equal(queue({filter:'late'}).total,0)
 t.mock.timers.tick(61000)
 assert.deepEqual(ids(queue({filter:'late'}).items),['109'])
 t.mock.timers.tick(59000)
 const late=queue({filter:'late'}).items
 assert.deepEqual(late.map(a=>[a.id,a.publishLate,a.updateLate]),[['109',true,false],['110',false,true]])
 const v=store.view({id:'109'})
 assert.equal(v.current.rev,1)
 assert.equal(v.task.planRev,1)
 assert.equal(v.task.editedAt,null)
 assert.equal(v.scheduled,undefined)
 assert.deepEqual(store.live(),[])
 change({op:'plan',id:'109',rev:'1',planRev:'1'})
 assert.deepEqual(ids(queue({filter:'late'}).items),['110'])
 assert.equal(store.view({id:'109'}).task.planRev,2)
})

test('Статьи · расписание определяет время выхода, исполненный план не просрочен после новых правок',t=>{
 const {store,change,queue}=fixture(t)
 const id='110',fields=card(id)
 change({id,op:'plan',rev:'1',planRev:'0',publishBy:'2027-01-03T23:59'})
 change({...fields,op:'save'})
 change({id,op:'submit',rev:'2'})
 change({id,op:'approve',rev:'3',reviewer:fields.reviewer},editor,publish)
 change({id,op:'schedule',rev:'4',when:'2027-01-04T00:01'},editor,publish)
 t.mock.timers.tick(120000)
 const scheduled=queue({filter:'scheduled'}).items
 assert.deepEqual(ids(scheduled),[id])
 assert.equal(scheduled[0].planned,now+180000)
 assert.equal(scheduled[0].late,false)
 assert.throws(()=>change({...fields,op:'approvePublish',rev:'4'},priest,sign),/Статус выпуска/)
 assert.deepEqual(store.live(),[])
 t.mock.timers.tick(60000)
 assert.equal(queue({filter:'scheduled'}).total,0)
 assert.deepEqual(ids(store.live()),[id])
 t.mock.timers.tick(1000)
 change({...fields,op:'save',rev:'4',body:'Новый абзац'},priest,sign)
 const current=queue({filter:'online'}).items[0]
 assert.equal(current.planned,null)
 assert.equal(current.late,false)
 change({id,op:'plan',rev:'5',planRev:'1',publishBy:'2027-01-03T23:59',updateBy:'2027-01-06'})
 assert.equal(queue({filter:'online'}).items[0].planned,null)
 change({id,op:'plan',rev:'5',planRev:'2',publishBy:'2027-01-05T00:00'})
 assert.equal(queue({filter:'online'}).items[0].planned,Date.parse('2027-01-05T00:00:00+03:00'))
 assert.equal(store.live()[0].body,fields.body)
})

test('Статьи · согласование и выпуск сохраняют старую публикацию до нового решения',t=>{
 const {store,change,queue}=fixture(t)
 const id='109',first={op:'approvePublish',...card(id)}
 for(const can of [edit,see,rights('publishArticles'),rights('reviewArticles')])
  assert.throws(()=>change(first,reader,can),/права/)
 assert.throws(()=>change({...first,verified:''},priest,sign),/источника/)
 assert.throws(()=>change({...first,reviewer:''},priest,sign),/reviewer/)
 change(first,priest,sign)
 const firstRelease=store.live()[0]
 assert.equal(firstRelease.rev,2)
 assert.equal(firstRelease.reviewer,first.reviewer)
 assert.deepEqual(ids(queue({filter:'approved'}).items),[id])
 assert.deepEqual(ids(queue({filter:'read'},priest).items),[id])
 for(const key of ['readers','draftAt','publishBy','updateBy','rightsBy','sourceBy','brief'])assert.ok(!(key in firstRelease))
 const token=firstRelease.token
 t.mock.timers.tick(1000)
 change({...first,op:'save',rev:'2',body:'Вторая редакция'},priest,sign)
 const current=queue({filter:'online'}).items[0]
 assert.equal(current.approved,false)
 assert.equal(current.online.rev,2)
 assert.equal(current.rev,3)
 assert.deepEqual(current.readers,[])
 assert.equal(store.live()[0].body,first.body)
 for(const op of ['withdraw','archive'])assert.throws(()=>change({op,id,token,rev:'3'},editor,publish),/администратор/)
 const revised={...first,rev:'3',body:'Вторая редакция'}
 assert.throws(()=>change(revised,priest,sign),/Статус выпуска/)
 change({...revised,online:token},priest,sign)
 assert.equal(store.live().length,1)
 assert.equal(store.live()[0].body,revised.body)
 assert.equal(store.live()[0].firstPublished,firstRelease.due)
 assert.throws(()=>change({op:'withdraw',id,token},editor,()=>true),/Статус изменился/)
 change({op:'withdraw',id,token:store.live()[0].token},editor,()=>true)
 assert.deepEqual(store.live(),[])
})

test('Статьи · совпадение SEO-заголовка отменяет правку, подпись, прочтение и выпуск вместе',t=>{
 const {db,store,change,queue}=fixture(t)
 change({...card('109'),op:'approvePublish'},priest,sign)
 const id='110',publishNext={...card(id),op:'approvePublish'}
 const snapshot=()=>['article_versions','article_edits','article_reads','article_releases'].map(table=>
  db.prepare('SELECT * FROM '+table+' WHERE id=? ORDER BY rowid').all(id))
 db.exec('BEGIN IMMEDIATE')
 change({op:'read',id,rev:'1'},reader,see)
 const before=snapshot()
 assert.throws(()=>change({...publishNext,seo:card('109').seo.toUpperCase()},priest,sign),/заголовок уже занят/)
 assert.deepEqual(snapshot(),before)
 assert.deepEqual(ids(store.live()),['109'])
 assert.equal(store.view({id}).current.stage,'draft')
 t.mock.timers.tick(1000)
 change(publishNext,priest,sign)
 db.exec('COMMIT')
 assert.deepEqual(ids(queue({filter:'online',sort:'published'}).items),['110','109'])
 assert.deepEqual(ids(store.live()),['109','110'])
})

test('Статьи · для №51–100 согласие владельца относится только к проверенному тексту',t=>{
 const {store,change}=fixture(t,'fourth')
 const initial=store.view({})
 assert.equal(initial.count,50)
 assert.ok(initial.rows.every(a=>initial.guarded(a.id)))
 assert.ok(!initial.guarded('50')&&!initial.guarded('101')&&initial.guarded('prayerbook'))
 for(const id of ['51','100']){
  const quick={...card(id),op:'approvePublish',permit:{by:'Подмена',rev:1}}
  assert.throws(()=>change(quick,priest,sign),/допуск/)
  change({...quick,op:'save'},priest,sign)
  const allow={op:'allow',id,rev:'2',confirm:'yes'}
  assert.throws(()=>change(allow,editor,publish),/владелец/)
  change(allow,'Владелец',()=>true,true)
  assert.throws(()=>change({...quick,rev:'3',body:'Подмена'},priest,sign),/допуск/)
  assert.equal(store.view({id}).current.rev,3)
  change({...quick,rev:'3',body:quick.body.replaceAll('\n','\r\n')},priest,sign)
  const online=store.view({id}).online.token
  assert.throws(()=>change({id,op:'revoke',online,rev:'4',confirm:'yes'},editor,publish),/владелец/)
  change({...quick,op:'save',rev:'4',answer:'Изменённый ответ'},priest,sign)
  assert.ok(!store.view({id}).doc.permit)
  assert.throws(()=>change({...quick,online,rev:'5',answer:'Изменённый ответ'},priest,sign),/допуск/)
  assert.equal(store.live().find(a=>a.id===id).answer,quick.answer)
 }
})

test('Статьи · загрузка 125–160 сохраняет прежние версии, чтение, планы, выпуск и архив',t=>{
 const {db,store,change,queue}=fixture(t,null)
 const packet=samplePacket()
 for(const doc of packet.items.slice(0,3)){
  db.prepare("INSERT INTO article_versions VALUES(?,1,'draft',?,?,?,'')").run(doc.id,editor,now,JSON.stringify(doc))
 }
 change({...card('125'),op:'save'})
 change({id:'125',op:'read',rev:'2'},reader,see)
 change({id:'125',op:'plan',rev:'2',planRev:'0',updateBy:'2027-01-15'})
 change({...card('126'),op:'approvePublish'},priest,sign)
 change({id:'127',rev:'1',op:'archive'})
 const saved=()=>['article_versions','article_plans','article_reads','article_edits','article_releases'].map(table=>
  db.prepare("SELECT * FROM "+table+" WHERE id IN ('125','126','127') ORDER BY rowid").all())
 const before=saved()
 t.mock.timers.tick(1000)
 db.exec('BEGIN IMMEDIATE')
 assert.equal(store.importBatch(packet),33)
 db.exec('COMMIT')
 assert.equal(store.importBatch(packet),0)
 assert.deepEqual(store.view({id:'128'}).brief,packet.notes.get('128'))
 assert.equal(store.view({id:'125'}).brief,null)
 assert.deepEqual(saved(),before)
 assert.deepEqual(ids(store.live()),['126'])
 assert.equal(store.view({id:'127'}).current.stage,'archive')
 assert.equal(queue().total,36)
 const added=queue().rows.filter(a=>+a.id>=128)
 assert.equal(added.length,33)
 for(const row of added){
  assert.ok(row.rev===1&&row.stage==='draft'&&!row.online&&!row.scheduled&&!row.readers.length)
  assert.ok(!row.author&&!row.reviewer&&!row.checked&&!row.permit&&!row.verified&&!row.rightsOK&&!row.linksOK)
  assert.ok(!row.publishBy&&!row.updateBy)
 }
})

test('Статьи · №200 входит во вторую подборку, пересечение и неполный набор отклоняются',t=>{
 const {store,queue}=fixture(t,null)
 const first=samplePacket(),second=samplePacket(draftBatches[1])
 assert.throws(()=>store.importBatch({...second,items:second.items.slice(1)}))
 assert.throws(()=>store.importBatch({...second,items:[...second.items.slice(1),second.items[1]]}))
 assert.throws(()=>store.importBatch({...second,items:[...second.items.slice(1),first.items[0]],notes:new Map([...first.notes,...second.notes])}))
 assert.equal(queue().total,0)
 assert.equal(store.importBatch(second),40)
 assert.equal(store.importBatch(first),36)
 assert.equal(store.importBatch(second),0)
 assert.deepEqual(store.view({id:'200'}).brief,second.notes.get('200'))
 assert.equal(queue({filter:'batch150',topic:'help'}).total,10)
 assert.equal(queue().counts.unread,76)
 assert.equal(queue().counts.pending,76)
 assert.deepEqual(store.live(),[])
})
