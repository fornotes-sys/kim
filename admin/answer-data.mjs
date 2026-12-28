import {createHash,randomUUID} from 'node:crypto'

export const sections={
 baptism:'Крещение',sacraments:'Подготовка к таинствам',service:'Богослужение',
 fast:'Пост',parish:'Церковная жизнь',other:'Другое'
}
export const priest='Иерей Кирилл Александрович Шатров'
export function anonymous(title,answer,name){
 const value=(title+' '+answer).normalize('NFKC').replace(/[\u200B-\u200D\uFEFF]/gu,'')
 if(/@|(?:\d[ ().+–—-]*){10}|https?:|www\.|(?:^|\s)(?:t\.me|vk\.com)\/|\b\d{1,2}[./]\d{1,2}[./]\d{4}\b/iu.test(value))return false
 const normalize=s=>s.toLowerCase().replaceAll('ё','е').replace(/[^а-яa-z]+/gu,' ').trim()
 const full=normalize(name||'')
 return !full.includes(' ')||!(' '+normalize(value)+' ').includes(' '+full+' ')
}
export function identify(q){
 q.publicKey??=randomUUID()
 q.publishedAt=Date.now()
}
// Only approved public fields. Older publications have no confirmed byline.
export function publication(q){
 if(!q.live||q.visibility!=='public'||q.draft?.stage!=='published'||!q.draft.reviewer)return null
 const {title,answer,section,signed}=q.draft
 const key=q.publicKey||createHash('sha256').update(JSON.stringify([title,answer])).digest('hex').slice(0,32)
 const published=q.publishedAt||q.decisions?.findLast(e=>e.stage==='published')?.time
 return {id:key,title,answer,section:Object.hasOwn(sections,section)?section:'other',
  signed:signed===true,published,href:'/otvety/'+key+'/'}
}
