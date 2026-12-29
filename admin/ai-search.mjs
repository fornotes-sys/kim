// The caller selects the fixed public query, bounds network requests and
// aggregates the answer in memory. Never follow links returned by a provider.
const yandex={model:'Yandex Search API · GenSearch',region:'Россия · SEARCH_TYPE_RU'}
const google={model:'Google AI Overview · SerpApi',region:'Россия · gl=ru, hl=ru'}
const absent=system=>({...system,absent:true,text:'',urls:[],sourcesKnown:false})
const validString=value=>typeof value==='string'&&value.trim().length>0
function check(value){
 if(!value)throw Error('format')
}

function answer(system,text,links){
 check(validString(text))
 const urls=new Set()
 for(const link of links){
  const u=validString(link)&&URL.parse(link)
  if(u&&['http:','https:'].includes(u.protocol)&&!u.username&&!u.password)urls.add(link)
 }
 return {...system,text:text.trim(),urls:[...urls],sourcesKnown:urls.size>0}
}

// https://aistudio.yandex.ru/ru/docs/search-api/api-ref/GenSearch/search
async function genSearch(query,env,request){
 const {KIM_AI_YANDEX_KEY:key,KIM_AI_YANDEX_FOLDER:folderId}=env
 check(validString(key)&&validString(folderId))
 const data=await request('https://searchapi.api.cloud.yandex.net/v2/gen/search',{
  method:'POST',redirect:'error',
  headers:{Authorization:'Api-Key '+key,'Content-Type':'application/json'},
  body:JSON.stringify({folderId,searchType:'SEARCH_TYPE_RU',messages:[{role:'ROLE_USER',content:query}],getPartialResults:false})
 })
 check(data&&!data.error)
 if(data.isAnswerRejected===true)return absent(yandex)
 const message=data.message
 check(validString(message?.content)&&(!message.role||message.role==='ROLE_ASSISTANT'))
 const text=message.content.trim()
 if(/^(?:Ничего не нашлось\.|Не удалось извлечь информацию по запросу из найденных документов\.)/u.test(text))return absent(yandex)
 check(data.sources===undefined||Array.isArray(data.sources))
 // 'sources' also contains candidate documents that the answer did not use.
 const used=(data.sources||[]).filter(s=>s?.used===true)
 return answer(yandex,text,used.map(s=>s.url))
}

// Only the generated text can establish a mention. A source title, snippet of
// an organic result, suggested follow-up or thumbnail is not part of this text.
function overviewText(blocks,depth=0){
 check(Array.isArray(blocks)&&depth<10)
 const parts=[]
 for(const block of blocks){
  check(block&&typeof block==='object')
  for(const key of ['title','subtitle','snippet'])if(validString(block[key]))parts.push(block[key])
  for(const key of ['list','text_blocks'])if(block[key])parts.push(overviewText(block[key],depth+1))
  if(Array.isArray(block.table))parts.push(...block.table.flat().filter(validString))
 }
 return parts.join('\n')
}

// https://serpapi.com/ai-overview and https://serpapi.com/google-ai-overview-api
async function aiOverview(query,env,request){
 const key=env.KIM_AI_SERPAPI_KEY
 check(validString(key))
 async function search(params){
  const url=new URL('https://serpapi.com/search.json')
  url.search=new URLSearchParams({...params,no_cache:'true',api_key:key})
  const data=await request(url.href,{method:'GET',redirect:'error'})
  check(data?.search_metadata?.status==='Success'&&!data.error&&!data.ai_overview?.error)
  return data.ai_overview
 }
 let overview=await search({engine:'google',hl:'ru',gl:'ru',device:'desktop',q:query})
 if(overview===undefined)return absent(google)
 // An extra request is sometimes required. Use only the opaque token, never
 // the provider-supplied serpapi_link. A failed second lookup is not absence.
 if(!overview?.text_blocks&&validString(overview?.page_token)){
  overview=await search({engine:'google_ai_overview',page_token:overview.page_token})
 }
 const text=overviewText(overview?.text_blocks)
 check(overview.references===undefined||Array.isArray(overview.references))
 return answer(google,text,(overview.references||[]).map(r=>r?.link))
}

export async function searchAnswer({provider,query,env,request}){
 check(validString(query))
 if(provider==='yandex')return genSearch(query,env,request)
 if(provider==='google')return aiOverview(query,env,request)
 throw Error('provider')
}
