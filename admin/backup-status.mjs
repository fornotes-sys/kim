import {statfsSync} from 'node:fs'

export const hour=3600000

// A restart does not reset the clock. Do not let a future timestamp postpone new copies.
export function remaining(stamp,now=Date.now()){
 return Number.isSafeInteger(stamp)&&stamp>0&&stamp<=now?Math.max(0,stamp+hour-now):0
}

export function bytesLabel(n){
 if(!Number.isFinite(n)||n<0)return 'Нет данных'
 const unit=n>=2**30?3:n>=2**20?2:n>=1024?1:0
 return (n/1024**unit).toLocaleString('ru-RU',{maximumFractionDigits:1})+' '+['Б','КиБ','МиБ','ГиБ'][unit]
}

// VACUUM INTO rewrites a compact DB. Use both the last file and current live DB pages
// (including committed WAL changes). Other files and future growth are not predictable.
export function diskReport(dir,db,lastSize,read=statfsSync){
 try{
  const {bavail,bsize}=read(dir)
  const free=bavail*bsize
  const pages=db.prepare('PRAGMA page_count').get().page_count
  const spare=db.prepare('PRAGMA freelist_count').get().freelist_count
  const unit=db.prepare('PRAGMA page_size').get().page_size
  const estimate=Math.max(lastSize||0,(pages-spare)*unit)
  if(!Number.isFinite(free)||free<0||!Number.isFinite(estimate)||estimate<=0)throw Error()
  const count=Math.floor(free/estimate)
  return {available:bytesLabel(free),estimate:bytesLabel(estimate),count,
   warning:count===0?'Места может не хватить для следующей копии. Проверьте диск сейчас.':
    count<24?'При нынешнем размере копий свободного места осталось меньше чем на сутки. Проверьте диск.':''}
 }catch{
  return {available:'Нет данных',estimate:'Нет данных',count:null,warning:'Не удалось определить свободное место. Проверьте диск.'}
 }
}

export function backupProblem(last,storage,now=Date.now()){
 if(!last)return 'Пока нет резервных копий.'
 if(last.stamp>now)return 'Дата последней копии в будущем. Проверьте часы сервера.'
 if(!last.health?.startsWith('Исправна'))return 'Последняя копия не прошла проверку.'
 if(now-last.stamp>65*60000)return 'Свежей копии нет больше 65 минут.'
 return storage.warning
}
