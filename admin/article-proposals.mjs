import {existsSync,readFileSync} from 'node:fs'
import {join} from 'node:path'
import {topicsFor} from './topics.mjs'

// A separate queue keeps the original 100-item research corpus reproducible.
export function proposals(folder){
 const notes=new Map(),items=[]
 for(const name of ['family','care','parish']){
  const file=join(folder,'next',name+'.json')
  if(!existsSync(file))continue
  for(const entry of JSON.parse(readFileSync(file,'utf8'))){
   const {id,title,answer,body,seo,path,next,query,topic,basis,question}=entry
   if(!/^1(?:0[1-9]|1\d|2[0-4])$/.test(id)||notes.has(id)||!/^\/materials\/[a-z0-9-]+\/$/.test(path)
      ||items.some(a=>a.path===path||a.seo===seo)||!topicsFor(id).some(t=>t.key===topic)
      ||![id,title,answer,body,seo,next,query,basis,question].every(s=>typeof s==='string'&&s.trim())
      ||title.length>200||seo.length>200||answer.length>800||body.length>30000)throw Error('Проверьте карточку '+id+' в '+name)
   notes.set(id,{basis,question})
   items.push({id,title,answer,body,seo,path,next,query,type:'Практическая заметка',ws:'—',volume:'',author:''})
  }
 }
 return {items,notes}
}
