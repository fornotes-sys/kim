// Preparation and display windows are editorial dates, never parish service times.
export const seasons=[
 {title:'Радоница · 11 мая',start:'2027-03-16',from:'2027-03-30',until:'2027-05-11',peak:'апрель',count:3820,annual:3838,ws:128,ids:['22','23','21','06']},
 {title:'Свв. равноапп. Кирилл и Мефодий · 24 мая',start:'2027-03-01',from:'2027-04-24',until:'2027-05-24',peak:'май',count:2184,annual:7881,ws:463,ids:['11','34','35','36','38']},
 {title:'Экзамены и защита диплома',start:'2027-03-01',from:'2027-05-01',until:'2027-06-30',peak:'июнь',count:96027,annual:228373,ws:454,ids:['04','43','44']},
 {title:'Перед учебным годом',start:'2027-06-01',from:'2027-08-01',until:'2027-09-01',peak:'август',count:4457,annual:5018,ws:19,ids:['45','46','11']}
]
export function selections(live,day){
 return seasons.filter(s=>s.from<=day&&day<=s.until).map(s=>({
  title:s.title,items:s.ids.map(id=>live.find(a=>a.id===id)).filter(Boolean)
 })).filter(s=>s.items.length)
}
export function seasonPlan(list,day){
 return seasons.map(s=>({...s,phase:day>s.until?'Завершено':day>=s.from?'В подборке':day>=s.start?'Пора подготовить':'В плане',
  items:s.ids.map(id=>list.find(x=>x.id===id)).filter(Boolean)}))
}
