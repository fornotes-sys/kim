import {moscow,step,validDay} from './readings.mjs'

export const formats={
 W:['Выбрать чтение на сегодня','Для чтения дома в течение недели','Распечатать лист на неделю'],
 V:['Понять отрывок Евангелия','Для самостоятельного чтения или разговора в семье','Прочитать текст беседы крупным шрифтом'],
 C:['Попросить о помощи или предложить её','Для разговора с близким человеком','Сохранить памятку без подключения к сети'],
 P:['Обсудить с ребёнком трудный вопрос','Для разговора дома или по телефону','Прочитать примеры вместе'],
 G:['Заняться вместе','Для домашних занятий, в том числе по телефону','Распечатать задание и выполнить его по шагам'],
 L:['Познакомиться с приходом','Для тех, кто живёт рядом или следит за стройкой издалека','Сохранить письмо для чтения дома']
}
export const measures={opens:'Открытия',audio:'Запуски аудио',downloads:'Скачивания',contacts:'Обращения к открытым контактам'}
export function formatReport(db,check){
 db.exec('CREATE TABLE IF NOT EXISTS format_totals(day TEXT,kind TEXT,measure TEXT,n INTEGER,PRIMARY KEY(day,kind,measure))')
 const set=db.prepare('INSERT OR REPLACE INTO format_totals VALUES(?,?,?,?)')
 const range=db.prepare('SELECT kind,measure,sum(n) n,count(*) days FROM format_totals WHERE day BETWEEN ? AND ? GROUP BY kind,measure')
 function parse(raw){
  check(typeof raw==='string'&&raw.trim().length>0,'Вставьте строки сводки')
  const seen=new Set()
  const rows=raw.trim().split(/\r?\n/).map((line,i)=>{
   const [day,kind,measure,value,...extra]=line.split(/[;\t]/).map(s=>s.trim())
   const id=day+kind+measure
   check(validDay(day)&&day<=moscow()&&Object.hasOwn(formats,kind)&&Object.hasOwn(measures,measure)&&
    /^\d{1,9}$/.test(value)&&!extra.length&&!seen.has(id),'Проверьте строку '+(i+1))
   seen.add(id)
   return {day,kind,measure,n:Number(value)}
  })
  check(rows.length<=2400,'Допустимо до 2400 строк')
  return rows
 }
 function view(end){
  const summary=[]
  for(const period of [28,90]){
   const start=step(end,1-period)
   const prev=range.all(step(start,-period),step(start,-1))
   const rows=range.all(start,end)
   for(const kind of Object.keys(formats)){
    for(const measure of Object.keys(measures)){
     const match=x=>x.kind===kind&&x.measure===measure
     const current=rows.find(match),before=prev.find(match)
     if(current||before)summary.push({period,kind,measure,current,before})
    }
   }
  }
  return {summary,measures}
 }
 return {parse,view,apply:rows=>{for(const r of rows)set.run(r.day,r.kind,r.measure,r.n)}}
}
