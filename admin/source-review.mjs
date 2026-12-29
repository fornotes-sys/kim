import {createHash} from 'node:crypto'
import {existsSync,readFileSync} from 'node:fs'

// This register describes the text in the editorial plan. It never writes
// author, source checks or approval into a version in the working database.
const file=new URL('../project/source-review.tsv',import.meta.url)
const records=new Map()
if(existsSync(file)){
 for(const line of readFileSync(file,'utf8').trimEnd().split(/\r?\n/).slice(1)){
  const [id,finding,basis,refs,question,date,digest]=line.split('\t')
  if(!refs||!digest)continue
  const references=refs.split(' ').map(value=>{
   const url=URL.parse(value)
   if(url?.protocol==='https:'&&!url.username&&!url.password)return {href:url.href,label:url.hostname}
   return {label:value}
  })
  records.set(id,{finding,basis,references,question,date,digest})
 }
}

export function textDigest({id,title,seo,answer,body}){
 const fields=[id,title,seo,answer,body].map(s=>(s||'').replaceAll('\r\n','\n').trim())
 return createHash('sha256').update(JSON.stringify(fields)).digest('hex')
}

export function sourceReview(doc,source){
 const row=records.get(doc.id)
 if(!row)return null
 const {digest,references,...info}=row
 // Captions come only from the registered plan, never from an unsaved edit.
 const labels=new Map()
 if(source&&textDigest(source)===digest){
  for(const [,caption,href] of source.body.matchAll(/\[([^\]\n]+)\]\((https:\/\/[^)\s]+)\)/g)){
   const url=URL.parse(href)
   if(url)labels.set(url.href,caption)
  }
 }
 return {...info,matches:digest===textDigest(doc),references:references.map(ref=>{
  if(!ref.href)return ref
  const url=new URL(ref.href)
  const caption=labels.get(url.href)||url.pathname.split('/').filter(Boolean).at(-1)+url.search
  return {...ref,label:caption+' · '+url.hostname}
 })}
}
