import {readFileSync} from 'node:fs'
const rows=readFileSync(new URL('./search-50.tsv',import.meta.url),'utf8').trim().split(/\r?\n/).slice(1)
export const suggestions=new Map(rows.map(row=>{
 const [id,seo,answer,links]=row.split('\t')
 return [id,{seo,answer,links:links.split(' ')}]
}))
