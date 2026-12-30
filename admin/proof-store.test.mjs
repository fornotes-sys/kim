import test from 'node:test'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {proofStore} from './proof-store.mjs'

const importer='reader@example.test',editor='editor@example.test'
const article={kind:'article',id:'01',version:2,token:'a'.repeat(64),body:'Вариант для обсуждения',note:'Проверить дату'}
const issue={kind:'series',id:'W03',version:1,token:'b'.repeat(64),body:'',note:'Оставить как есть'}
const current=[{...article,body:'Исходный текст'},{...issue,body:'Сценарий'}]
const packet=(...items)=>({format:'kim-feedback-1',items})
const invalid={code:'PROOF_INVALID'},conflict={code:'PROOF_CONFLICT'}
function fixture(t){
 const db=new DatabaseSync(':memory:')
 t.after(()=>db.close())
 return {db,...proofStore(db)}
}

test('Вычитка · замечания отдельно от рукописи, без подписи от имени читателя',t=>{
 const {db,receive,list,decide,countOpen}=fixture(t)
 const original=structuredClone(current)
 const file=packet({...article,note:'  Проверить дату\r\n '},issue)
 assert.deepEqual(receive(file,current,importer),{added:2,stale:0,duplicates:0})
 assert.equal(countOpen(),2)
 const [note,proposal]=list(current)
 assert.deepEqual([note.id,proposal.id],['W03','01'])
 assert.deepEqual(current,original)
 assert.equal(proposal.note,article.note)
 assert.equal(proposal.importedBy,importer)
 assert.equal(proposal.decidedBy,null)
 assert.throws(()=>decide(note.key,'accept',current,editor,()=>true),conflict)
 assert.throws(()=>decide(proposal.key,'review',current,editor),conflict)
 assert.equal(decide(String(note.key),'review',current,editor),'reviewed')
 assert.equal(countOpen(),1)
 assert.equal(decide(proposal.key,'dismiss',current,editor),'dismissed')
 const reopened=proofStore(db)
 assert.deepEqual(reopened.receive(packet(article,issue),current,editor),{added:0,stale:0,duplicates:2})
 assert.equal(reopened.countOpen(),0)
 assert.deepEqual(reopened.list(current).map(r=>[r.state,r.importedBy,r.decidedBy]),
  [['reviewed',importer,editor],['dismissed',importer,editor]])
})

test('Вычитка · весь файл отклоняется при ошибке в последней строке',t=>{
 const {receive,list}=fixture(t)
 const bad=[null,[],{...article,version:0},{...article,version:'2'},{...article,version:1.5},
  {...article,token:article.token.slice(1)},{...article,token:'z'.repeat(64)},
  {...article,id:'99'},{...article,id:1},{...article,kind:'series'},{...article,body:null},
  {...article,note:'\u0000'},{...article,body:'\ud800'},{...article,note:'я'.repeat(2001)},
  {...article,body:'я'.repeat(30001)},{...article,note:'\n',body:' '},
  {...article,author:'Сотрудник'},{...article,state:'approved'},{...article,read:true},
  {...article,body:' '+current[0].body+'\r\n',note:''},{...issue,note:'Ещё замечание'}]
 for(const row of bad)assert.throws(()=>receive(packet(issue,row),current,importer),invalid)
 for(const file of [null,packet(),{items:[article]}, {...packet(article),format:'kim-proof-1'},
  {...packet(article),actor:editor},packet(...Array(253).fill(article))]){
  assert.throws(()=>receive(file,current,importer),invalid)
 }
 assert.deepEqual(list(current),[])
})

test('Вычитка · в списке нет рукописей, в карточке только выбранный вариант',t=>{
 const {receive,list}=fixture(t)
 receive(packet(article,{...issue,body:'  Сценарий\r\n'}),current,importer)
 const [note,proposal]=list(current,0)
 assert.deepEqual([note.hasBody,proposal.hasBody],[0,1])
 for(const pick of [0,null,['1'],'1x','999']){
  assert.ok(list(current,pick).every(r=>r.body===null&&r.note===null))
 }
 const [first,second]=list(current,String(proposal.key))
 assert.equal(first.note,null)
 assert.equal(second.body,article.body)
 assert.equal(second.note,article.note)
 const [selected,other]=list(current,note.key)
 assert.equal(selected.body,'')
 assert.equal(selected.note,issue.note)
 assert.equal(other.body,null)
})

test('Вычитка · 252 разных рукописи, точные границы полей и повторная загрузка',t=>{
 const {receive,list}=fixture(t)
 const items=Array.from({length:252},(_,i)=>i<200?{...article,id:String(i+1)}:{...issue,id:'V'+(i-199)})
 const originals=items.map(r=>({...r,body:'Первая редакция'}))
 items[0].body='я'.repeat(30000)
 items[0].note='а'.repeat(2000)
 assert.deepEqual(receive(packet(...items),originals,importer),{added:252,stale:0,duplicates:0})
 assert.deepEqual(receive(packet(...items.reverse()),originals,importer),{added:0,stale:0,duplicates:252})
 assert.equal(list(originals).length,252)
})

test('Вычитка · при новой версии, несовпадении текста или пропаже черновика применить нельзя',t=>{
 const {receive,decide,list,countOpen}=fixture(t)
 const other={...article,token:'c'.repeat(64)}
 assert.deepEqual(receive(packet(other),current,importer),{added:1,stale:1,duplicates:0})
 assert.equal(countOpen(),1)
 const [old]=list([other])
 assert.equal(old.state,'stale')
 let calls=0
 const apply=()=>calls++
 assert.throws(()=>decide(old.key,'accept',[other],editor,apply),conflict)
 assert.equal(decide(old.key,'dismiss',current,editor),'dismissed')
 receive(packet(article,issue),current,importer)
 for(const next of [[],[other],[{...article,version:3}]]){
  const [note,proposal]=list(next)
  assert.deepEqual([note.state,proposal.state],['stale','stale'])
  assert.throws(()=>decide(proposal.key,'accept',next,editor,apply),conflict)
  assert.throws(()=>decide(note.key,'review',next,editor),conflict)
 }
 assert.equal(calls,0)
})

test('Вычитка · создание черновика и приём правки проходят одной транзакцией',t=>{
 const {db,receive,decide,list}=fixture(t)
 db.exec('CREATE TABLE drafts(body TEXT)')
 receive(packet(article),current,importer)
 const [{key}]=list(current)
 const write=row=>db.prepare('INSERT INTO drafts VALUES(?)').run(row.body)
 for(const k of ['0','1.0',[],null,'1x',10])assert.throws(()=>decide(k,'accept',current,editor,write),conflict)
 for(const op of ['publish','approve','read','delete'])assert.throws(()=>decide(key,op,current,editor,write),conflict)
 assert.throws(()=>decide(key,'accept',current,editor),conflict)
 assert.throws(()=>decide(key,'accept',current,editor,row=>{write(row);return false}),conflict)
 assert.throws(()=>decide(key,'accept',current,editor,row=>{write(row);throw Error('Отказ')}),/Отказ/)
 assert.deepEqual(db.prepare('SELECT * FROM drafts').all(),[])
 assert.equal(list(current)[0].state,'pending')
 assert.equal(decide(key,'accept',current,editor,write),'accepted')
 assert.throws(()=>decide(key,'accept',current,editor,write),conflict)
 assert.throws(()=>decide(key,'dismiss',current,editor),conflict)
 assert.deepEqual(receive(packet(article),[{...article,version:3}],editor),{added:0,stale:0,duplicates:1})
 assert.deepEqual(db.prepare('SELECT * FROM drafts').all().map(row=>row.body),[article.body])
 assert.equal(list([])[0].state,'accepted')
})
