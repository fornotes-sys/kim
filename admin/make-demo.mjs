// Compile the actual server views without shipping the server, its database or draft texts.
import fs from 'node:fs'
import ejs from 'ejs'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const read=f=>fs.readFileSync(f,'utf8')
function write(name,body){
 const path='../docs/admin/'+name
 if(!process.argv.includes('--check'))return fs.writeFileSync(path,body)
 if(read(path)!==body)throw Error('Устарел '+path+'. Выполните node make-demo.mjs из admin.')
}
const views=new Map()
function compile(name){
 if(views.has(name))return
 let source=read(name+'.ejs').replace(/<script[^>]*><\/script>/g,'')
 // A workstation backup cannot be created or checked from the static demo.
 if(name==='panel')source=source.replace(/<% if\(locals\.portable\)\{ %>[\s\S]*?<% \} %>/g,'')
 if(name==='panel')source=source.replace('photo=i=>','photo=i=>i.image.startsWith("data:image/")?i.image:')
 if(name==='article-list')source=source.replace("<%- include('article-upload') %>",'')
 if(name==='rail')source=source.replace('Выйти','Сбросить демо')
 views.set(name,ejs.compile(source,{client:true,compileDebug:false}).toString().replace(/[ \t]+$/gm,''))
 for(const match of source.matchAll(/include\(['"]([\w-]+)['"]/g))compile(match[1])
}
for(const name of ['panel','today','series'])compile(name)
const photoPlan=';const demoPhotos=(()=>{\n'+read('photo-plan.mjs').replace(/^export /gm,'')+'\nreturn {planPhotos,photoFields}\n})()\n'
write('views.js','const sample='+read('demo-sample.json')+'\n'+read('article-queue.mjs').replace('export function','function')+'\nconst templates={'+Array.from(views,([key,value])=>JSON.stringify(key)+':'+value).join(',\n')+'}\n'+photoPlan)
for(const name of ['panel','home','studio','series','photos'])write(name+'.css',read(name+'.css').replaceAll('/assets/','../assets/'))

for(const name of ['studio.js','photos.js','worship.js','article-form.js'])write(name,read(name))

// Export only public reading references and topic labels for the demo filters.
const {topics}=await import('./topics.mjs')
const refs=Object.fromEntries(JSON.parse(read('readings.json')).map(({day,ref})=>[day,ref]))
const labels=Object.fromEntries(topics.map(({key,title})=>[key,title]))
write('demo-reference.js','const demoRefs='+JSON.stringify(refs)+'\nconst demoTopics='+JSON.stringify(labels)+'\n')
