import {articleTasks} from './article-tasks.mjs'
import {articleQueue} from './article-queue.mjs'
import {proposals,draftBatches} from './article-proposals.mjs'
import {sourceReview} from './source-review.mjs'
import {suggestions} from './search.mjs'
import {readFileSync,existsSync} from 'node:fs'
import {join} from 'node:path'
import {library,groups,editorialIssues,guarded,needsChecks,bookIds,rules,fullRules} from './library.mjs'
import {topicsFor,publicPath} from './topics.mjs'
import {seasonPlan} from './seasons.mjs'
import {validDay,drafts,moscow,readings,dayDraft,preparation} from './readings.mjs'
import {releases} from './releases.mjs'
import MarkdownIt from 'markdown-it'
const md=new MarkdownIt({html:false}).disable(['image'])
const stages={draft:'Черновик',editing:'Редактура',review:'На проверке',approved:'Проверено',archive:'В архиве'}
const actions={save:['editArticles','draft'],edit:['editArticles','editing'],submit:['editArticles','review'],approve:['reviewArticles','approved'],return:['reviewArticles','editing'],restore:['editArticles','draft'],archive:['editArticles','archive']}
const folder=join(import.meta.dirname,'../project')
const normal=s=>s.toLowerCase().replaceAll('ё','е')
const bodyLimit=id=>fullRules.includes(id)?40000:30000
const batch=id=>Number(id)>100?'new':fullRules.includes(id)?'full':rules.includes(id)?'rules':id==='prayerbook'?'book':Number(id)>50?'fourth':id.startsWith('day-')?'days':Number(id)>24?'third':Number(id)>12?'second':'first'
function pilot(){
 const plan=join(folder,'editorial-100.tsv')
 if(!existsSync(plan))return []
 return readFileSync(plan,'utf8').trim().split(/\r?\n/).slice(1,101).flatMap(line=>{
  const [num,,title,path,type,next,,ws,query,volume]=line.split('\t')
  const id=num.padStart(2,'0'),file=join(folder,'pilot',id+'.md')
  if(!existsSync(file))return []
  const [heading,...lines]=readFileSync(file,'utf8').split(/\r?\n/)
  if(heading!=='## '+title)return []
  const text=lines.join('\n').trim(),hint=suggestions.get(id)
  // 51–100 already include the lead in Markdown. Keep it exactly once.
  const lead=Number(id)>50?text.split('\n\n')[0]:''
  const answer=lead||hint?.answer||''
  return [{id,title,path,type,next:next.padStart(2,'0'),ws,query,volume,body:text.slice(lead.length).trim(),author:'',answer,seo:hint?.seo||title}]
 })
}
const bookPath='/molitvy/domashniy-molitvoslov/'
function readDoc(json){
 const doc=JSON.parse(json)
 // Older imports used the prayer catalogue URL. Preserve stored revisions.
 if(doc.id==='prayerbook'&&doc.path==='/molitvy/')doc.path=bookPath
 return doc
}
function resetChecks(doc){
 return {...doc,sourceBy:'',rightsBy:'',linksOK:false,permit:null,reviewer:'',checked:null}
}
function prayerbook(){
 return bookIds.flatMap(id=>{
  const file=join(folder,'pilot',id+'.md')
  if(!existsSync(file))return []
  const [heading,answer,...parts]=readFileSync(file,'utf8').trim().split(/\r?\n\r?\n/)
  const title=heading.slice(3)
  return [{id,title,answer,body:parts.join('\n\n'),path:id==='prayerbook'?bookPath:'/molitvy/'+id+'/',type:'Молитвослов',next:id==='prayerbook'?'55':'prayerbook',ws:'—',query:'Сборник по нескольким темам',volume:'',author:'',seo:title}]
 })
}
function preview(doc,list){
 if(!bookIds.includes(doc.id))return {html:md.render(doc.body),chapters:[],books:[]}
 const tokens=md.parse(doc.body,{})
 const chapters=[]
 tokens.forEach((token,i)=>{
  if(token.type!=='heading_open'||token.tag!=='h3')return
  const anchor='prayer-'+(chapters.length+1)
  token.attrSet('id',anchor)
  chapters.push({anchor,title:tokens[i+1].content})
 })
 const books=bookIds.map(key=>list.find(x=>x.id===key)).filter(x=>x&&x.id!==doc.id&&x.stage!=='archive')
 return {html:md.renderer.render(tokens,md.options,{}),chapters,books}
}
export function articles(db,check){
 db.exec(`CREATE TABLE IF NOT EXISTS article_versions(
 id TEXT,rev INTEGER,stage TEXT NOT NULL,actor TEXT NOT NULL,created INTEGER NOT NULL,
 doc TEXT NOT NULL,comment TEXT NOT NULL,PRIMARY KEY(id,rev))`)
 db.exec('CREATE TABLE IF NOT EXISTS article_briefs(id TEXT PRIMARY KEY,doc TEXT NOT NULL)')
 const shelf=library(db)
 const release=releases(db,check)
 const tasks=articleTasks(db,check),extra=proposals(folder)
 const brief=id=>extra.notes.get(id)||JSON.parse(db.prepare('SELECT doc FROM article_briefs WHERE id=?').get(id)?.doc||'null')
 const cyclesFile=join(folder,'pilot','cycles.json')
 const cycles=existsSync(cyclesFile)?JSON.parse(readFileSync(cyclesFile,'utf8')):[]
 const sources=[...pilot(),...prayerbook(),...drafts()]
 const all=()=>db.prepare('SELECT id, max(rev) rev, stage,doc FROM article_versions GROUP BY id ORDER BY id').all().map(row=>({...readDoc(row.doc),rev:row.rev,stage:row.stage}))
 const history=id=>db.prepare('SELECT * FROM article_versions WHERE id=? ORDER BY rev DESC').all(id).map(v=>({...v,doc:readDoc(v.doc)}))
 function add(doc,rev,stage,actor,comment=''){
  db.prepare('INSERT INTO article_versions VALUES(?,?,?,?,?,?,?)').run(doc.id,rev,stage,actor,Date.now(),JSON.stringify(doc),comment)
 }
 // Called within the same transaction as the import receipt.
 function importBatch({batch,items,notes},actor='Редакционный план'){
  check(draftBatches.includes(batch)&&items.length===batch.count&&new Set(items.map(a=>a.id)).size===batch.count&&
   items.every(a=>/^\d{3}$/.test(a.id)&&+a.id>=batch.start&&+a.id<=batch.end&&notes.has(a.id)))
  const known=new Set(db.prepare('SELECT DISTINCT id FROM article_versions').all().map(row=>row.id))
  const pending=items.filter(a=>!known.has(a.id))
  const insert=db.prepare('INSERT INTO article_briefs(id,doc) VALUES(?,?)')
  for(const doc of pending){
   add(doc,1,'draft',actor,'Подборка '+batch.label)
   insert.run(doc.id,JSON.stringify(notes.get(doc.id)))
  }
  return pending.length
 }
 function progress(actor){
  const overview=release.overview()
  return articleQueue(tasks.decorate(all().map(a=>({...a,...overview(a.id)}))),{},actor,moscow(),topicsFor).rows
 }
 // The decision and its draft share a transaction. No fields except the text come from the file.
 function applyProof(id,version,body,actor){
  check(db.isTransaction&&typeof id==='string'&&typeof actor==='string'&&actor.trim())
  const v=history(id)[0]
  check(v&&v.rev===version&&v.stage!=='archive'&&!release.status(id).scheduled,'Проверьте версию статьи и отложенный выпуск.')
  check(typeof body==='string'&&body.length<=30000&&body.isWellFormed()&&!body.includes('\0'))
  const clean=s=>s.replace(/\r\n?/g,'\n').trim()
  const text=clean(body)
  check(text&&text!==clean(v.doc.body),'Текст пуст или совпадает с текущей версией.')
  add({...resetChecks(v.doc),body:text},version+1,'draft',actor,'Правка после вычитки версии '+version)
  tasks.edited(id,version+1)
  return id
 }
 function view(query,actor=''){
  const {id,version,q='',status=''}=query
  for(const key of ['q','status','topic','sort','filter','page'])check(query[key]===undefined||typeof query[key]==='string'&&query[key].length<=200)
  check(typeof q==='string'&&q.length<=200&&(!status||Object.hasOwn(stages,status)))
  const list=all(),missing=sources.filter(x=>!list.some(y=>y.id===x.id))
  const additional=extra.items.filter(x=>!list.some(y=>y.id===x.id))
  const overview=release.overview()
  missing.sort((a,b)=>(parseInt(b.volume)||0)-(parseInt(a.volume)||0))
  const day=moscow(),{fortnight,reserve}=preparation(overview,day)
  const planned=tasks.decorate(list.map(a=>({...a,...overview(a.id)})))
  const queue=articleQueue(planned,query,actor,day,topicsFor)
  check((!query.filter||Object.hasOwn(queue.filters,query.filter))&&Object.hasOwn(queue.labels,queue.sort))
  const result={guarded,needsChecks,library:shelf.dashboard([...planned,...missing],reserve,day),firstReading:readings.keys().next().value,lastReading:[...readings.keys()].at(-1),bodyLimit,topicsFor,publicPath,batch,reserve,seasonal:seasonPlan([...planned,...missing],day),
   fortnight:fortnight.map(x=>({...x,doc:planned.find(a=>a.id==='day-'+x.day)})),rows:queue.rows,queue,additional,missing,stages,q,status,count:list.length,current:null}
  if(!id)return result
  check(typeof id==='string'&&list.some(x=>x.id===id))
  const versions=history(id),current=versions[0],shown=version?versions.find(x=>String(x.rev)===version):current
  check(shown,'Нет такой версии')
  const source=sources.find(x=>x.id===id),hint=suggestions.get(id)
  const suggestion=source&&hint?{...hint,body:source.body,answer:source.answer,
   links:hint.links.map(key=>list.find(x=>x.id===key)||sources.find(x=>x.id===key)).filter(Boolean)}:null
  const task=planned.find(a=>a.id===id)
  const acknowledgements=tasks.readers(id,shown.rev)
  return {...result,task,acknowledgements,brief:brief(id),issues:editorialIssues(shown.doc,day),suggestion,evidence:sourceReview(shown.doc,source),cycles:cycles.filter(([, ,ids])=>ids.includes(Number(id))).map(([title,hint,ids])=>({title,hint,steps:ids.map(n=>{const key=String(n).padStart(2,"0");return {id:key,title:list.find(x=>x.id===key)?.title||sources.find(x=>x.id===key)?.title||key,ready:list.some(x=>x.id===key)}})})),...release.status(id),current,shown,versions,doc:shown.doc,...preview(shown.doc,list),next:list.find(x=>x.id===shown.doc.next)}
 }
 function change(b,actor,can,primary=false){
  const op=b.op
  if(['publish','schedule','cancel','withdraw'].includes(op)){
   if(op==='withdraw')check(can('withdrawArticles'),'Снять статью может только администратор.')
   check(can('publishArticles'),'Нет права выпуска')
   return release.update(b,actor)
  }
  if(op==='newDay'){
   check(can('editArticles')&&readings.has(b.day),'Нет проверенного чтения')
   const doc=dayDraft(readings.get(b.day))
   check(!history(doc.id).length,'Беседа уже добавлена. Обновите список.')
   add(doc,1,'draft',actor,'Из календаря')
   return doc.id
  }
  if(op==='import'){
   check(can('editArticles'))
   const source=view({})
   const missing=[...source.missing,...source.additional].filter(a=>b.batch==='all'?Number(a.id)>0:batch(a.id)===(b.batch||'first'))
   check(missing.length&&missing.map(x=>x.id).join(',')===b.ids,'Обновите список импорта')
   for(const doc of missing)add(doc,1,'draft',actor,'Из редакционного плана')
   return ''
  }
  const quick=op==='approvePublish'
  if(quick)check(can('priestArticles')||(can('editArticles')&&can('reviewArticles')&&can('publishArticles')),'Нет права согласовать и опубликовать статью.')
  if(op==='read'||op==='plan'){
   check(can('articles')&&typeof b.id==='string'&&typeof b.rev==='string')
   const current=history(b.id)[0]
   check(current&&String(current.rev)===b.rev,'Статья изменилась. Откройте свежую версию.')
   if(op==='read')tasks.read(b.id,current.rev,actor)
   else{
    check(can('editArticles')||can('priestArticles'),'Нет права редактировать сроки.')
    tasks.plan(b,actor)
   }
   return b.id
  }
  const ownerOp=op==='allow'||op==='revoke'
  check(typeof op==='string'&&typeof b.id==='string'&&(ownerOp||quick||Object.hasOwn(actions,op)))
  if(ownerOp)check(primary===true&&guarded(b.id),'Решение о допуске принимает владелец сайта.')
  const [right,stage]=ownerOp?['publishArticles','draft']:quick?['priestArticles','approved']:actions[op]
  check(quick||can(right)||(op==='save'&&can('priestArticles')),'Нет права на это действие')
  const versions=history(b.id),v=versions[0]
  check(v&&String(v.rev)===b.rev,'Материал уже изменён. Вернитесь назад, скопируйте свои правки и откройте свежую версию.')
  let doc=v.doc,changed=false
  if(op==='archive'&&release.status(doc.id).online)check(can('withdrawArticles'),'Архивировать статью на сайте может только администратор.')
  if(quick){
   const {online,scheduled}=release.status(doc.id)
   check(v.stage!=='archive'&&!scheduled&&online?.rev!==v.rev&&(online?.token||'')===(b.online||''),'Статус выпуска изменился. Обновите статью.')
  }
  if(op==='allow'||op==='submit'||op==='approve'){
   if(op!=='allow'&&guarded(doc.id))check(doc.permit,'Материал остаётся в черновиках до допуска владельца.')
   if(needsChecks(doc.id)){
    const missing=editorialIssues(doc,moscow())
    check(!missing.length,'Заполните карточку. Осталось проверить — '+missing.join(', ')+'.')
   }
  }
  const field=(k,max,required=false)=>{
   const s=b[k]??''
   check(typeof s==='string'&&s.length<=max&&(!required||s.trim()),'Проверьте поле «'+k+'»')
   return s.replaceAll('\r\n','\n').trim()
  }
  let comment=field('comment',1200,op==='return')
  if(ownerOp){
   check(b.confirm==='yes','Подтвердите решение для этой карточки.')
   if(op==='allow'){
    check(['draft','editing'].includes(v.stage)&&!doc.permit,'Проверьте статус карточки.')
    doc={...doc,permit:{by:actor,at:Date.now(),rev:v.rev}}
    comment='Владелец допустил версию '+v.rev+' к богословской проверке.'
   }else{
    const {online,scheduled}=release.status(doc.id)
    check(doc.permit||online||scheduled,'У карточки нет действующего допуска.')
    check((online?.token||'')===(b.online||'')&&(scheduled?.token||'')===(b.scheduled||''),'Статус выпуска изменился. Обновите карточку.')
    release.revoke(doc.id)
    doc=resetChecks(doc)
    comment='Владелец отозвал допуск.'+(online?' Материал снят с сайта.':'')+(scheduled?' Запланированный выпуск отменён.':'')
   }
  }else if(op==='restore'){
   const old=versions.find(x=>String(x.rev)===b.version)
   check(old&&old!==v)
   doc=needsChecks(old.doc.id)?resetChecks(old.doc):old.doc
   comment='Восстановлена версия '+old.rev
  }else if(op==='save'||quick){
   const fields={title:field('title',200,true),author:field('author',160),answer:field('answer',800),body:field('body',bodyLimit(doc.id),true),seo:field('seo',200)}
   if(needsChecks(doc.id)){
    const sourceNote=field('sourceNote',400),reviewDate=field('reviewDate',10)
    const rightsNote=field('rightsNote',400),responsible=field('responsible',160)
    check(!reviewDate||validDay(reviewDate),'Проверьте дату разбора.')
    Object.assign(fields,{sourceNote,rightsNote,responsible,reviewDate})
   }
   changed=Object.keys(fields).some(k=>fields[k]!==String(doc[k]??'').replaceAll('\r\n','\n').trim())
   if(!quick||changed||needsChecks(doc.id)&&editorialIssues(doc,moscow()).length){
    doc={...resetChecks(doc),...fields}
    if(needsChecks(doc.id))Object.assign(doc,{
     sourceBy:fields.sourceNote&&b.verified==='yes'?actor:'',rightsBy:fields.rightsNote&&b.rightsOK==='yes'?actor:'',linksOK:b.linksOK==='yes'
    })
   }
   if(quick){
    check(!guarded(doc.id)||doc.permit,'Сохраните правки. Для изменённого текста нужен новый допуск владельца.')
    const issues=editorialIssues(doc,moscow())
    check(!issues.length,'Перед публикацией проверьте — '+issues.join(', ')+'.')
    doc={...doc,reviewer:field('reviewer',120,true),checked:Date.now()}
   }
   check(!all().some(x=>x.id!==doc.id&&normal(x.title)===normal(doc.title)),'Материал с таким заголовком уже есть')
  }else if(right==='reviewArticles'){
   if(op==='approve')doc={...doc,reviewer:field('reviewer',120,true),checked:Date.now()}
   check(v.stage==='review','Сначала отправьте материал на проверку')
  }else if(op==='submit'){
   check(['draft','editing'].includes(v.stage)&&doc.author,'Укажите автора и сохраните редакцию перед отправкой')
  }else if(op==='edit')check(v.stage==='draft')
  if((op==='return'||op==='archive')&&guarded(doc.id))doc=resetChecks(doc)
  if(stage!=='approved')doc={...doc,reviewer:'',checked:null}
  const rev=v.rev+1
  // The approval, acknowledgement and public release must succeed together.
  if(quick)db.exec('SAVEPOINT immediate_release')
  try{
   add(doc,rev,stage,actor,comment)
   if(changed||op==='restore')tasks.edited(doc.id,rev)
   if(stage==='approved')tasks.read(doc.id,rev,actor)
   if(quick){
    release.update({id:doc.id,op:'publish',rev:String(rev)},actor)
    db.exec('RELEASE immediate_release')
   }
  }catch(e){
   if(quick)db.exec('ROLLBACK TO immediate_release; RELEASE immediate_release')
   throw e
  }
  return doc.id
 }
 return {progress,proofBrief:brief,applyProof,importBatch,requestTopic:shelf.request,groups:list=>groups(cycles,list),reserve:day=>preparation(release.overview(),day).reserve,view,change,live:release.live,render:text=>md.render(text)}
}
