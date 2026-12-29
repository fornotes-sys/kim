// API samples only. Keep the query identical to the editorial baseline.
// Search is localized to the parish's city, never to the visitor.
const place={country:'RU',city:'Saint Petersburg',region:'Saint Petersburg'}
const systems={
 openai:{
  url:'https://api.openai.com/v1/responses',key:'KIM_AI_OPENAI_KEY',
  options:{model:'gpt-5.4-mini-2026-03-17',tool_choice:'required',max_tool_calls:1,
   tools:[{type:'web_search',user_location:{type:'approximate',...place}}]}
 },
 perplexity:{
  url:'https://api.perplexity.ai/v1/agent',key:'KIM_AI_PERPLEXITY_KEY',
  options:{effort:'fast@2026-11-11.0',max_steps:1,tools:[{type:'web_search',user_location:place}]}
 }
}

function check(condition){
 if(!condition)throw Error('format')
}

// Perplexity assigns global source IDs across search steps. A candidate in
// search_results is not a citation unless the answer cites that exact ID.
// https://docs.perplexity.ai/docs/agent-api/prompt-guide
function numberedSources(output,text){
 const results=output.filter(item=>item?.type==='search_results')
 check(results.length)
 const byId=new Map()
 for(const item of results){
  check(Array.isArray(item.results))
  for(const result of item.results){
   const id=String(result?.id)
   if(!/^[1-9]\d*$/.test(id))continue
   if(byId.has(id)&&byId.get(id)!==result.url)byId.set(id,null)
   else byId.set(id,result.url)
  }
 }
 return [...text.matchAll(/\[(?:web:)?([1-9]\d*)\](?!\()/g)].map(m=>byId.get(m[1]))
}

function readAnswer(provider,data){
 check(data?.status==='completed'&&!data.error&&!data.incomplete_details&&Array.isArray(data.output))
 check(typeof data.model==='string'&&/^[\w.\/-]{1,96}$/.test(data.model))
 const meta={model:data.model,region:'Санкт-Петербург · RU'}
 const parts=data.output.filter(item=>item?.type==='message'&&item.role==='assistant'&&item.phase!=='commentary').flatMap(item=>{
  check(item.status==='completed'&&Array.isArray(item.content))
  return item.content
 })
 if(parts.some(p=>p?.type==='refusal'))return {...meta,absent:true,text:'',urls:[],sourcesKnown:false}
 check(parts.every(p=>p?.type==='output_text'&&typeof p.text==='string'))
 const text=parts.map(p=>p.text).join('\n').trim()
 check(text)
 // For OpenAI take only URL annotations on the final answer. Never use raw
 // Markdown links, web_search_call.action.sources or provider search snippets.
 // https://developers.openai.com/api/docs/guides/tools-web-search
 const links=[]
 if(provider==='openai')check(data.output.some(item=>item?.type==='web_search_call'&&item.status==='completed'))
 else links.push(...numberedSources(data.output,text))
 for(const part of parts){
  check(part.annotations===undefined||Array.isArray(part.annotations))
  for(const a of part.annotations||[])if(a?.type==='url_citation')links.push(a.url)
 }
 // The site matcher must see the unnormalized path, including any dot segments.
 const urls=new Set()
 for(const link of links){
  const u=typeof link==='string'&&URL.parse(link)
  if(u&&['http:','https:'].includes(u.protocol)&&!u.username&&!u.password)urls.add(link)
 }
 return {...meta,text,urls:[...urls],sourcesKnown:urls.size>0}
}

export async function chatAnswer({provider,query,env,request}){
 if(!Object.hasOwn(systems,provider))throw Error('provider')
 const {url,key,options}=systems[provider]
 const token=env[key]
 check(typeof token==='string'&&/^\S+$/.test(token)&&typeof query==='string'&&query.trim())
 const data=await request(url,{
  method:'POST',redirect:'error',
  headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},
  body:JSON.stringify({...options,input:query,store:false,max_output_tokens:2048})
 })
 return readAnswer(provider,data)
}
