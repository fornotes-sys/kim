import {aiMonitor} from './ai-monitor.mjs'

export function registerMonitor({admin,staff,...options}){
 const monitor=aiMonitor(options)
 admin.post('/visibility/ai',(req,res)=>{
  const {can}=staff.view('visibility',req.user)
  const b=req.body
  if(!can('visibility')||b?.csrf!==req.user.csrf)return res.sendStatus(403)
  if(b.op==='review'){
   if(!can('importVisibility'))return res.sendStatus(403)
   monitor.review(b)
   req.user.notice='Результат ручной сверки сохранён.'
  }else{
   if(!req.user.primary)return res.sendStatus(403)
   options.check(['configure','recover'].includes(b.op),'Выберите действие')
   monitor[b.op](b)
   req.user.notice={on:'Ежемесячная проверка включена.',off:'Новые запросы остановлены.',retry:'Повтор поставлен в очередь.',skip:'Сбой сохранён. Очередь продолжит работу.'}[b.mode]
  }
  staff.record('settings','Мониторинг ИИ · '+req.user.email)
  const month=b.op==='review'&&typeof b.aiMonth==='string'&&/^\d{4}-\d{2}$/.test(b.aiMonth)?b.aiMonth:null
  res.redirect(303,'/admin/visibility?'+(month?'aiMonth='+month:'ai=1')+'#ai')
 })
 // Wait between calls even if a provider is slow. Idle servers only
 // check the settings once a minute.
 async function advance(){
  let ran=false
  try{ran=await monitor.tick()}catch{console.error('Не удалось обработать очередь мониторинга ИИ')}
  setTimeout(advance,ran?10000:60000).unref()
 }
 setTimeout(advance,10000).unref()
 return monitor
}
