import {existsSync,readFileSync} from 'node:fs'
import {join} from 'node:path'
import {createHash} from 'node:crypto'
import {topicsFor} from './topics.mjs'

// A separate queue keeps the original 100-item research corpus reproducible.
const sets=[['family',101,108],['care',109,116],['parish',117,124]]
export const isBatch149=id=>Number(id)>=125&&Number(id)<=160
export const packetName='KiM-Drafts-125-160.json'
export const packetLimit=256*1024

// The repository is public. Drafts are supplied separately.
// Pin the exact editorial batch, without accepting arbitrary article fields.
export function privateProposals(bytes){
 if(!Buffer.isBuffer(bytes)||bytes.length>packetLimit||
    createHash('sha256').update(bytes).digest('hex')!=='cc2897558ac6eeca9fcead79a0abdb88ad68c2c6099b988bc52d74abb14a4e29'){
  throw Error('Выберите исходный файл '+packetName+' без изменений.')
 }
 return prepare(join(import.meta.dirname,'../project'),[[packetName,125,160,JSON.parse(bytes.toString('utf8'))]])
}

export function proposals(folder){
 const groups=[]
 for(const [name,start,end] of sets){
  const file=join(folder,'next',name+'.json')
  if(existsSync(file))groups.push([name,start,end,JSON.parse(readFileSync(file,'utf8'))])
 }
 return prepare(folder,groups)
}

function prepare(folder,groups){
 const notes=new Map(),items=[]
 const annual=join(folder,'wordstat','annual.tsv')
 // A related phrase is context for an editor, never a measured volume for a new title.
 const phrases=new Map(existsSync(annual)?readFileSync(annual,'utf8').trimEnd().split(/\r?\n/).slice(1).map(row=>row.split('\t').slice(0,2)):[])
 for(const [name,start,end,entries] of groups){
  if(!Array.isArray(entries)||entries.length!==end-start+1)throw Error('Проверьте состав подборки '+name)
  for(const entry of entries){
   const {id,title,answer,body,seo,path,next,query,topic,basis,question,ws='—'}=entry
   if(![id,title,answer,body,seo,path,next,query,topic,basis,question,ws].every(s=>typeof s==='string'&&s.trim())
      ||!/^1\d\d$/.test(id)||+id<start||+id>end||notes.has(id)||!/^\/materials\/[a-z0-9-]+\/$/.test(path)
      ||items.some(a=>a.path===path||a.seo===seo||a.title===title||a.query===query)||!topicsFor(id).some(t=>t.key===topic)
      ||next===id||!entries.some(other=>other.id===next)
      ||(ws!=='—'&&(!/^\d{1,3}$/.test(ws)||phrases.size&&!phrases.has(ws)))
      ||title.length>200||seo.length>200||answer.length>800||body.length>30000)throw Error('Проверьте карточку '+id+' в '+name)
   notes.set(id,{basis,question,phrase:phrases.get(ws)})
   const type=entry.type||'Практическая заметка'
   if(!['Практическая заметка','Духовная беседа','Справка','Семейное занятие'].includes(type))throw Error('Проверьте жанр статьи '+id)
   items.push({id,title,answer,body,seo,path,next,query,type,ws,volume:'',author:''})
  }
 }
 return {items,notes}
}
