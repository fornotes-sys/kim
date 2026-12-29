import test from 'node:test'
import assert from 'node:assert/strict'
import {runInNewContext} from 'node:vm'
import {readFileSync,existsSync} from 'node:fs'

const read=name=>readFileSync(new URL('../docs/admin/'+name,import.meta.url),'utf8')
const sample=JSON.parse(readFileSync(new URL('demo-sample.json',import.meta.url),'utf8'))
const album=sample.rows.find(row=>row.kind==='album')

// Use the generated Pages scripts with a simulated tab and bitmap decoder.
function tab(previous,full=false){
 const callbacks={},notices=[]
 const document={
  addEventListener(name,fn){callbacks[name]=fn},
  querySelector(){return null},
  body:{append(el){notices.push(el.textContent)}},
  createElement(){
   return {getContext(){return {drawImage:bitmap=>{this.name=bitmap.name}}},toDataURL(){return 'data:image/webp;base64,'+this.name}}
  }
 }
 const env={
  window:{addEventListener(){}},document,structuredClone,location:{hash:''},setTimeout(){},
  sessionStorage:{
   getItem:key=>key.endsWith('.day')?null:JSON.stringify(previous),
   setItem(){if(full)throw new DOMException('Full','QuotaExceededError')}
  },
  FormData:class{constructor(form){return form.fd}},
  createImageBitmap:async file=>({name:file.name,width:file.width||800,height:500,close(){}})
 }
 const script=['views.js','demo-reference.js','demo-reports.js','demo.js'].map(read).join('\n;\n')
 const state=runInNewContext(script.replace(/\ndraw\(\)\s*$/,'')+
  '\nsection="events";({pictures:demoPictures,db:()=>db})',env)
 return {...state,submit:callbacks.submit,notices}
}

test('Демо · в существующей вкладке появляется пример альбома, правки сохраняются',()=>{
 assert.equal(album.section,'events')
 assert.equal(album.image,album.photos[album.cover].image)
 for(const {image,alt} of album.photos){
  assert.ok(alt&&existsSync(new URL('../docs/'+image,import.meta.url)))
 }
 const old=tab().db()
 old.rows=old.rows.filter(r=>r.kind!=='album')
 old.rows.find(r=>r.section==='events').title='Старое фото'
 const restored=tab(old).db()
 assert.ok(restored.rows.some(r=>r.title==='Старое фото'))
 restored.rows.find(r=>r.kind==='album').title='Мой альбом'
 const albums=tab(restored).db().rows.filter(r=>r.kind==='album')
 assert.equal(albums.length,1)
 assert.equal(albums[0].title,'Мой альбом')
})

test('Демо · одиночный снимок, преобразование, подписи, сортировка, новая обложка и удаление',async()=>{
 const {pictures}=tab()
 const files=['AA==','AQ=='].map(name=>({name,type:'image/png',size:1024}))
 const one=await pictures('events',null,{alt:'Площадка'},files.slice(0,1))
 const rows=[{file:1,alt:'Первый'},{original:0},{file:0,alt:'Обложка'}]
 const saved=await pictures('events',one,{kind:'album',pictures:JSON.stringify(rows),cover:'2'},files)
 assert.equal(saved.photos[0].image,'data:image/webp;base64,AQ==')
 assert.equal(saved.photos[1].alt,'Площадка')
 assert.equal(saved.alt,'Обложка')
 const updated=await pictures('events',saved,{pictures:'[{"original":2},{"original":0}]'},[])
 assert.equal(updated.cover,0)
 assert.equal(updated.photos.length,2)
 assert.equal((await pictures('build',one,{clearPhoto:'yes'},[])).image,'')
 await assert.rejects(pictures('events',saved,{pictures:'[{"original":0,"image":"/other"}]'},[]),/состав/)
 await assert.rejects(pictures('events',null,{kind:'album'},Array(5).fill({...files[0],size:8*1024*1024})),/32 МБ/)
 await assert.rejects(pictures('merch',null,{},[{...files[0],width:70000}]),/32 мегапиксел/)
})

test('Демо · переполненная вкладка не теряет прежнюю запись и не добавляет событие в журнал',async()=>{
 const app=tab(undefined,true)
 const before=JSON.stringify(app.db())
 const fd=new FormData()
 fd.set('kind','album')
 fd.set('title','Тестовый альбом')
 fd.set('photo',new File(['test'],'AA==',{type:'image/png'}))
 const form={method:'post',isConnected:true,fd,dataset:{},getAttribute:()=>'/admin/events'}
 await app.submit({preventDefault(){},target:form,submitter:{value:'draft',getAttribute(){}}})
 assert.match(app.notices.at(-1),/не хватает места/)
 assert.equal(JSON.stringify(app.db()),before)
 assert.ok(!form.dataset.saving)
})
