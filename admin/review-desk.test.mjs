import test from 'node:test'
import assert from 'node:assert/strict'
import {reviewDesk} from './review-desk.mjs'
const now=Date.parse('2026-12-30T21:15:00Z')
const article=(id,data={})=>({id,title:'Учебный материал',read:false,rev:1,stage:'draft',...data})
const issue=(id,date,data={})=>({id,title:'Учебный выпуск',date,body:'Учебный текст',read:false,...data})

test('Что проверить · граница суток по Москве и семь дней с сегодняшнего',()=>{
 const list=[issue('V01','2026-12-30'),issue('V02','2026-12-31'),issue('V03','2027-01-06'),issue('V04','2027-01-07')]
 const tasks=[article('01',{planned:now-60000}),article('02',{update:'2026-12-31',planned:now+60000})]
 const desk=filter=>reviewDesk(tasks,list,{filter},now)
 assert.equal(desk().today,'2026-12-31')
 assert.equal(desk().end,'2027-01-06')
 assert.deepEqual(desk('week').rows.map(r=>r.id),['01','02','V02','V03'])
 assert.deepEqual(desk('today').rows.map(r=>r.id),['01','02','V02'])
 assert.deepEqual(desk('late').rows.map(r=>r.id),['V01','01'])
 assert.equal(desk('today').totals.articles.today,2)
 assert.equal(desk('today').totals.series.today,1)
 assert.equal(desk('update').rows.length,1)
 assert.equal(desk('update').rows[0].dates.length,2)
})

test('Что проверить · у новой редакции и открытой страницы разные состояния',()=>{
 const list=[issue('V01','2020-03-01',{online:2,current:true,read:true,reviewer:'Редактор'}),
  issue('V02','2020-03-02',{online:3,current:false}),issue('V03','2020-03-01',{body:' '})]
 const tasks=[article('01',{online:{rev:1},rev:2,approved:true,read:true}),article('02',{stage:'archive'})]
 const desk=filter=>reviewDesk(tasks,list,{filter},now)
 assert.deepEqual(desk('changes').rows.map(r=>r.id),['V02','01'])
 assert.deepEqual(desk('late').rows.map(r=>r.id),['V02'])
 assert.equal(desk('online').rows.length,3)
 assert.equal(desk('approved').rows.length,2)
 assert.equal(desk('pending').rows.length,1)
 assert.equal(desk('unread').rows.length,1)
 assert.equal(desk().totals.articles.all,1)
 assert.equal(desk().totals.series.all,2)
 assert.ok(!JSON.stringify(desk()).includes('Учебный текст'))
})

test('Что проверить · по 25 на странице, отдельные итоги и точные ссылки без повторов',()=>{
 const tasks=Array.from({length:200},(_,i)=>article(String(i+1)))
 const list=Array.from({length:52},(_,i)=>issue('W'+i,'2027-01-01'))
 const desk=query=>reviewDesk(tasks,list,query,now)
 assert.equal(desk({type:'series'}).pages,3)
 assert.equal(desk({type:'articles'}).pages,8)
 const all=desk({})
 assert.equal(all.totals.series.unread,52)
 assert.equal(all.totals.articles.unread,200)
 assert.equal(all.pages,11)
 assert.equal(new Set(Array.from({length:all.pages},(_,i)=>desk({page:i+1}).rows.map(r=>r.url)).flat()).size,252)
 const last=desk({filter:'unread',type:'series',page:'999'})
 assert.equal(last.page,3)
 assert.equal(last.rows.length,2)
 assert.equal(last.link('unread','series',2),'/admin/articles/desk?type=series&filter=unread&page=2')
 assert.equal(desk({type:'constructor',filter:'__proto__',page:'-1'}).link(),'/admin/articles/desk')
})
