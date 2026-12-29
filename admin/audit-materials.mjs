// Run with node audit-materials.mjs > ../project/audit-100.tsv.
// Reads repository drafts only. Never opens the application database.
import {DatabaseSync} from 'node:sqlite'
import {load} from 'cheerio'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {articles} from './articles.mjs'
import {publicPath} from './topics.mjs'
import {suggestions} from './search.mjs'
const db=new DatabaseSync(':memory:')
const editor=articles(db,assert.ok)
const rows=editor.view({}).missing.filter(a=>Number(a.id)>0).sort((a,b)=>a.id-b.id)
db.close()
assert.equal(rows.length,100)
const base=a=>publicPath(a).split('#')[0]
const source=new Map(readFileSync(new URL('../project/wordstat/annual.tsv',import.meta.url),'utf8').trimEnd().split(/\r?\n/).slice(1).map(s=>{
 const [key,q,,,all,ru,spb]=s.split('\t')
 return [key,{q,all,ru,spb}]
}))
const lines=[['№','ID WS','Запрос','Все','РФ','СПб','Основной адрес','Номера на странице','Ссылка на ответ','Внешних ссылок','Связанные темы','Заголовок для поиска','Краткий ответ','Заметка редактору']]
for(const a of rows){
 const group=rows.filter(b=>base(b)===base(a)).map(b=>b.id)
 const {q,all,ru,spb}=source.get(a.ws)
 const {links,note,answer}=suggestions.get(a.id)
 assert.equal(a.query,q)
 assert.equal(a.answer,answer)
 const $=load(editor.render(a.body),null,false)
 const sources=new Set($('a[href^="https://"]').map((_,el)=>$(el).attr('href')).get())
 lines.push([a.id,a.ws,q,all,ru,spb,base(a),group.join(' '),base(a)+'#short-answer-'+a.id,sources.size,links.join(' '),a.seo,a.answer,note])
}
const report=lines.map(row=>row.join('\t')).join('\n')+'\n'
if(process.argv.includes('--check')){
 const expected=readFileSync(new URL('../project/audit-100.tsv',import.meta.url),'utf8').replaceAll('\r\n','\n')
 assert.ok(report===expected,'Реестр project/audit-100.tsv расходится с материалами. Сверьте изменения перед выпуском.')
 console.log('Реестр совпал · 100 материалов')
}else process.stdout.write(report)
