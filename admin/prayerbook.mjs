import {createHash} from 'node:crypto'
import {load} from 'cheerio'

const categories=[
 ['Каждый день',['rule-morning','rule-evening','rule-short','prayerbook','full-morning','full-evening',55]],
 ['Семья и дети',[3,47,50,51,52,53,64]],
 ['Болезнь и тревога',[1,2,47,54]],
 ['Учёба',[4,11,43,44]],
 ['Работа и дорога',[59,61,62,64]],
 ['Об усопших',[7]],
 ['Благодарность',[44,57,'rule-thanks','full-thanks']],
 ['Причащение',['rule-thanks','prayerbook','full-communion','full-thanks']]
]
const daily=['rule-morning','rule-evening','rule-short','prayerbook','rule-thanks']
export function prayerRows(live){
 return live.filter(a=>a.path.startsWith('/molitvy/')).map(a=>{
  const groups=categories.filter(([,ids])=>ids.includes(Number(a.id))||ids.includes(a.id)).map(([title])=>title)
  const order=daily.indexOf(a.id)
  return {...a,groups,rank:order<0?100:order,href:'/molitvy/read/'+a.id+'/'}
 }).sort((a,b)=>a.rank-b.rank)
}
function splitSections(current,render){
 const sections=[]
 if(current){
  const $=load(render(current.body),null,false)
  const seen=new Map()
  for(const node of $.root().children().toArray()){
   const el=$(node)
   if(!sections.length||el.is('h1,h2,h3,h4,h5,h6')){
    const title=el.is('h1,h2,h3,h4,h5,h6')?el.text():'Начало'
    const key=createHash('sha256').update(title).digest('hex').slice(0,14)
    const n=seen.get(key)||0
    seen.set(key,n+1)
    sections.push({id:'s-'+key+'-'+n,title,html:''})
    if(el.is('h1,h2,h3,h4,h5,h6'))continue
   }
   sections.at(-1).html+=$.html(node)
  }
 }
 return sections
}
export function prayerView(rows,current,render){
 const topics=categories.map(([name])=>name).filter(name=>rows.some(a=>a.groups.includes(name)))
 const sections=current?splitSections(current,render):[]
 if(!current)for(const row of rows)row.parts=Object.fromEntries(splitSections(row,render).map(s=>[s.id,s.title]))
 return {rows,current,topics,sections}
}
