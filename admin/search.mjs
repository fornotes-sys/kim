import {readFileSync} from 'node:fs'

// The editorial note and search query stay in the private workspace.
// Only a reviewed article version supplies public titles, answers and text.
const rows=readFileSync(new URL('./search-100.tsv',import.meta.url),'utf8').trimEnd().split(/\r?\n/).slice(1)
export const suggestions=new Map(rows.map(row=>{
 const [id,seo,answer,links,note]=row.split('\t')
 return [id,{seo,answer,links:links.split(' '),note}]
}))
