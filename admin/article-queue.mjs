// Shared by the server and the static demo. Only explicit reading acknowledgements count.
export function articleQueue(items,query,actor,day,topicsFor){
 const {q='',status='',topic='',sort='draft',filter=''}=query
 const labels={draft:'Новые черновики сверху',topic:'По тематике',title:'По названию',edited:'Недавно дополнены',plan:'Ближайшая публикация',published:'Недавно опубликованы',update:'Срок дополнения'}
 const filters={pending:'Не согласованы',approved:'Согласованы',online:'На сайте',scheduled:'Запланированы',unread:'Я не читал',read:'Я прочитал',late:'Срок прошёл',empty:'Без отметок',extra:'Статьи 101–124',batch149:'Статьи 125–160',batch150:'Статьи 161–200'}
 const normal=s=>s.toLowerCase().replaceAll('ё','е')
 const needle=normal(q.trim())
 const themes=new Map()
 const counts={pending:0,approved:0,online:0,scheduled:0,unread:0,read:0,late:0,empty:0,extra:0,batch149:0,batch150:0}
 const rows=[]
 for(const item of items){
  const groups=topicsFor(item.id)
  const categories=groups.length?groups:[item.id.startsWith('day-')?{key:'days',title:'Беседы по Евангелию'}:Number(item.id)?{key:'other',title:'Другие темы'}:{key:'book',title:'Молитвослов'}]
  for(const t of categories)themes.set(t.key,t.title)
  const readers=item.readers||[],read=readers.some(r=>r.actor===actor)
  const approved=item.stage==='approved'&&!!item.reviewer&&!!item.checked
  const active=item.stage!=='archive'
  const planned=item.scheduled?.due||(!item.online||item.plannedAt>item.online.due?item.publishBy:null)
  const update=item.updateBy||item.reviewDate||''
  const publishLate=!!(active&&planned&&planned<Date.now()),updateLate=!!(active&&update&&update<day)
  const late=publishLate||updateLate
  const flags={pending:active&&!approved,approved,online:!!item.online,scheduled:!!item.scheduled,unread:!read&&active,read,late,empty:!readers.length&&active,extra:+item.id>100&&+item.id<=124,batch149:+item.id>=125&&+item.id<=160,batch150:+item.id>=161&&+item.id<=200}
  for(const key of Object.keys(flags))if(flags[key])counts[key]++
  if((status&&status!==item.stage)||(topic&&!categories.some(t=>t.key===topic))||(filter&&!flags[filter]))continue
  if(needle&&!normal([item.id,item.title,item.seo,item.query,item.answer,item.body,...readers.map(r=>r.actor)].join(' ')).includes(needle))continue
  rows.push({...item,categories,readers,read,approved,planned,update,late,publishLate,updateLate})
 }
 const cmp=(a,b)=>a.localeCompare(b,'ru',{numeric:true})
 const ascending=(a,b)=>a&&b?(a<b?-1:a>b?1:0):a?-1:b?1:0
 const order=(a,b)=>{
  switch(sort){
   case 'title':return cmp(a.title,b.title)
   case 'topic':return cmp(a.categories[0].title,b.categories[0].title)||cmp(a.title,b.title)
   case 'published':return (b.online?.due||0)-(a.online?.due||0)
   case 'plan':return ascending(a.planned,b.planned)
   case 'update':return ascending(a.update,b.update)
   case 'edited':return (b.editedAt||0)-(a.editedAt||0)
   default:return b.draftAt-a.draftAt
  }
 }
 rows.sort((a,b)=>order(a,b)||cmp(a.id,b.id))
 const args={q,status,topic,sort,filter}
 const pageSize=25,pages=Math.max(1,Math.ceil(rows.length/pageSize))
 const page=Math.min(pages,Math.max(1,parseInt(query.page,10)||1))
 function link(patch={}){
  const params=new URLSearchParams()
  for(const [k,v] of Object.entries({...args,page,...patch}))if(v&&!(k==='sort'&&v==='draft')&&!(k==='page'&&v===1))params.set(k,v)
  return '/admin/articles'+(params.size?'?'+params:'')
 }
 return {...args,rows,labels,filters,counts,link,page,pages,total:rows.length,items:rows.slice((page-1)*pageSize,page*pageSize),
  themes:[...themes].sort((a,b)=>cmp(a[1],b[1]))}
}
