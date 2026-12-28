import {createHash,timingSafeEqual,randomUUID} from 'node:crypto'
export const goals={build:'Строительство храма',parish:'Содержание прихода'}
export function sign(fields,password){
 const values={...fields,Password:password}
 const text=Object.keys(values).sort().filter(k=>k!=='Token'&&typeof values[k]!=='object').map(k=>values[k]).join('')
 return createHash('sha256').update(text).digest('hex')
}
export function authentic(body,secret){
 return !!body&&typeof body.Token==='string'&&/^[a-f0-9]{64}$/.test(body.Token)&&!Object.hasOwn(body,'Password')&&
 timingSafeEqual(Buffer.from(body.Token),Buffer.from(sign(body,secret)))
}
export function kopecks(s){
 if(typeof s!=='string'||!/^\d{1,7}([.,]\d{1,2})?$/.test(s))return 0
 const [whole,part='']=s.split(/[.,]/)
 return Number(whole)*100+Number(part.padEnd(2,'0'))
}
export function giving(db,origin,request=fetch){
 db.exec(`CREATE TABLE IF NOT EXISTS parish_reports(
 revision INTEGER PRIMARY KEY, month TEXT, goal TEXT, gross INTEGER, returned INTEGER, spent INTEGER, reference TEXT, at INTEGER);
 CREATE TABLE IF NOT EXISTS demo_orders(
 id TEXT PRIMARY KEY, terminal TEXT NOT NULL, goal TEXT NOT NULL CHECK(goal IN ('build','parish')),
 amount INTEGER NOT NULL CHECK(amount>0), created INTEGER NOT NULL, payment TEXT,
 status TEXT NOT NULL, gross INTEGER DEFAULT 0, returned INTEGER DEFAULT 0, review INTEGER DEFAULT 0,
 UNIQUE(terminal,payment));
 CREATE TABLE IF NOT EXISTS demo_history(id TEXT, at INTEGER, status TEXT, gross INTEGER, returned INTEGER);`)
 const find=id=>db.prepare('SELECT * FROM demo_orders WHERE id=?').get(id)
 const valid=c=>c?.mode==='test'&&typeof c.terminal==='string'&&/^[a-zA-Z0-9_-]+DEMO$/.test(c.terminal)&&!!c.secret
 async function api(c,method,fields){
  if(!valid(c))throw Error('DEMO')
  const body={TerminalKey:c.terminal,...fields}
  body.Token=sign(body,c.secret)
  const r=await request('https://securepay.tinkoff.ru/v2/'+method,{method:'POST',headers:{'Content-Type':'application/json'},redirect:'error',signal:AbortSignal.timeout(8000),body:JSON.stringify(body)})
  if(!r.ok)throw Error('HTTP')
  const data=await r.json()
  if(data.Success!==true||data.TerminalKey!==c.terminal)throw Error('bank')
  return data
 }
 function update(row,status,gross=row.gross,returned=row.returned,review=0,payment=row.payment){
  db.exec('BEGIN IMMEDIATE')
  try{
   db.prepare('UPDATE demo_orders SET payment=?,status=?,gross=?,returned=?,review=? WHERE id=?').run(payment,status,gross,returned,review,row.id)
   db.prepare('INSERT INTO demo_history VALUES(?,?,?,?,?)').run(row.id,Date.now(),status,gross,returned)
   db.exec('COMMIT')
  }catch(e){db.exec('ROLLBACK');throw e}
 }
 async function start(c,id,goal,amount){
  if(!valid(c)||!/^https:\/\//.test(origin)||typeof id!=='string'||!/^[a-f0-9]{32}$/.test(id)||typeof goal!=='string'||!Object.hasOwn(goals,goal)||!Number.isSafeInteger(amount)||amount<100||amount>100000000)throw Error('input')
  db.prepare("INSERT INTO demo_orders(id,terminal,goal,amount,created,status) VALUES(?,?,?,?,?,'INIT')").run(id,c.terminal,goal,amount,Date.now())
  const row=find(id)
  try{
   const data=await api(c,'Init',{OrderId:id,Amount:amount,Description:goals[goal],NotificationURL:origin+'/api/tbank/demo',PayType:'O'})
   if(data.OrderId!==id||Number(data.Amount)!==amount||!/^\d{1,30}$/.test(String(data.PaymentId)))throw Error('order')
   const url=new URL(data.PaymentURL)
   if(!['https://securepay.tinkoff.ru','https://securepay.tbank.ru','https://pay.tbank.ru'].includes(url.origin)||url.username||url.password)throw Error('url')
   update(row,'NEW',0,0,0,String(data.PaymentId))
   return url.href
  }catch(e){update(row,'INIT_UNKNOWN',0,0,1);throw e}
 }
 function apply(id,data){
  const row=find(id)
  if(!row)throw Error('unknown')
  const status=data.Status
  if(!row.payment||data.TerminalKey!==row.terminal||data.OrderId!==id||String(data.PaymentId)!==row.payment||data.Success!==true||Number(data.Amount)!==row.amount){
   update(row,row.status,row.gross,row.returned,1)
   throw Error('mismatch')
  }
  if(row.status===status){
   if(row.review&&status!=='PARTIAL_REFUNDED')update(row,status)
   return
  }
  if(row.status==='REFUNDED'||row.status==='REVERSED')return
  if(status==='REFUNDED')update(row,status,row.amount,row.amount)
  else if(status==='PARTIAL_REFUNDED')update(row,status,row.amount,row.returned,1)
  else if(row.status==='PARTIAL_REFUNDED')return
  else if(status==='CONFIRMED')update(row,status,row.amount)
  else if(row.gross)return
  else if(['REJECTED','CANCELED','DEADLINE_EXPIRED','REVERSED','AUTH_FAIL'].includes(row.status))return
  else if(['NEW','FORM_SHOWED','AUTHORIZED','AUTHORIZING','CONFIRMING','REJECTED','CANCELED','REVERSED','AUTH_FAIL','DEADLINE_EXPIRED'].includes(status))update(row,status)
  else update(row,row.status,row.gross,row.returned,1)
 }
 async function sync(c,id,event){
  const row=find(id)
  if(!valid(c)||!row?.payment||row.terminal!==c.terminal)throw Error('order')
  if(event&&(!authentic(event,c.secret)||event.TerminalKey!==row.terminal||event.OrderId!==id||String(event.PaymentId)!==row.payment))throw Error('notification')
  if(event&&event.Status==='CONFIRMED'&&Number(event.Amount)!==row.amount)throw Error('amount')
  const data=await api(c,'GetState',{PaymentId:row.payment})
  apply(id,data)
 }
 function report(b){
  const amounts=['gross','returned','spent'].map(k=>kopecks(b[k]))
  if(typeof b.goal!=='string'||!Object.hasOwn(goals,b.goal)||typeof b.month!=='string'||!/^20\d\d-(0[1-9]|1[0-2])$/.test(b.month)||
   b.month>new Date().toLocaleDateString('sv-SE',{timeZone:'Europe/Moscow'}).slice(0,7)||
   typeof b.reference!=='string'||!b.reference.trim()||b.reference.length>100||
   amounts.some((v,i)=>!v&&!/^0([.,]00?)?$/.test(b[['gross','returned','spent'][i]])))throw Error('report')
  db.prepare('INSERT INTO parish_reports(month,goal,gross,returned,spent,reference,at) VALUES(?,?,?,?,?,?,?)').run(b.month,b.goal,...amounts,b.reference.trim(),Date.now())
 }
 function view(){
  const reports=db.prepare('SELECT * FROM parish_reports WHERE revision IN (SELECT max(revision) FROM parish_reports GROUP BY month,goal) ORDER BY month DESC,goal').all()
  const rows=db.prepare('SELECT * FROM demo_orders ORDER BY created DESC LIMIT 50').all()
  const totals=Object.entries(goals).map(([goal,label])=>({goal,label,...db.prepare(`SELECT count(*) AS orders, total(review) AS pending,
  total(CASE WHEN review=0 THEN gross ELSE 0 END) AS gross,
  total(CASE WHEN review=0 THEN returned ELSE 0 END) AS returned FROM demo_orders WHERE goal=?`).get(goal)}))
  return {reports,rows,totals,goals,id:randomUUID().replaceAll('-','')}
 }
 return {report,start,sync,view,valid}
}
