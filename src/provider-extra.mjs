// Opt-in text-only adapters. No arbitrary URLs, tool calls, or automatic fallback.
const FREE_MODEL=/^[a-z0-9][a-z0-9._-]{0,63}\/[a-z0-9][a-z0-9._-]{0,127}:free$/;
const LOCAL_MODEL=/^(?:[a-z0-9][a-z0-9._-]{0,63}\/)?[a-z0-9][a-z0-9._-]{0,127}:[a-z0-9][a-z0-9._-]{0,63}$/i;
const keyOK=k=>typeof k==='string'&&k.length>0&&k.length<=512&&!/[\s\x00-\x1f\x7f]/.test(k);
const noTools=m=>m&&m.role==='assistant'&&!m.function_call&&(m.tool_calls===undefined||Array.isArray(m.tool_calls)&&m.tool_calls.length===0);
const MAX_RESPONSE=524288,MAX_PROMPT=262144;
async function jsonRequest(request,url,{method='GET',headers={},body,timeout=5000}={}){
 let response;
 try{response=await request(url,{method,headers:{Accept:'application/json',...(body===undefined?{}:{'Content-Type':'application/json'}),...headers},...(body===undefined?{}:{body:JSON.stringify(body)}),redirect:'error',credentials:'omit',signal:AbortSignal.timeout(timeout)});}catch{throw Error('Sağlayıcı bağlantısı başarısız veya zaman aşımı.');}
 if(!response.ok){await response.body?.cancel().catch(()=>{});throw Error('Sağlayıcı HTTP '+response.status+' — ayarları ve kotayı kontrol edin.');}
 try{
  if(!response.headers.get('content-type')?.toLowerCase().startsWith('application/json')){await response.body?.cancel();throw Error();}
  const reader=response.body.getReader(),chunks=[];let n=0;
  try{for(;;){const {done,value}=await reader.read();if(done)break;n+=value.byteLength;if(n>MAX_RESPONSE){await reader.cancel();throw Error();}chunks.push(Buffer.from(value));}}finally{reader.releaseLock();}
  const data=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(Buffer.concat(chunks)));if(!data||typeof data!=='object'||Array.isArray(data)||data.error)throw Error();return data;
 }catch{throw Error('Sağlayıcı yanıtı geçersiz, eksik veya çok büyük.');}
}
export function createExtraProviders(env={},request=fetch){
 const routerModel=env.OPENROUTER_MODEL||'',localModel=env.OLLAMA_MODEL||'',key=env.OPENROUTER_API_KEY,port=Number(env.OLLAMA_PORT||11434),live=env.ENABLE_LIVE==='1';
 const routerOK=typeof routerModel==='string'&&FREE_MODEL.test(routerModel)&&!routerModel.startsWith('openrouter/')&&keyOK(key);
 const localOK=typeof localModel==='string'&&LOCAL_MODEL.test(localModel)&&!localModel.toLowerCase().includes('cloud')&&Number.isInteger(port)&&port>=1&&port<=65535;
 const ids=['openrouter','ollama'];
 const ready=id=>live&&(id==='openrouter'?routerOK:id==='ollama'?localOK:false);
 const info=id=>({model:ready(id)?(id==='openrouter'?routerModel:localModel):null,connection:id==='openrouter'?'external-free-variant':'loopback',configured:ready(id)});
 const requireReady=id=>{if(!ready(id))throw Error('Sağlayıcı etkin veya yapılandırılmış değil.');};
 const routerHeaders={Authorization:'Bearer '+key};
 const base='http://127.0.0.1:'+port;
 async function run(id,prompt,onUsage,{structured=false}={}){
  requireReady(id);if(typeof prompt!=='string'||Buffer.byteLength(prompt,'utf8')>MAX_PROMPT)throw Error('Model girdi sınırı aşıldı.');
  const messages=[{role:'user',content:prompt}];let output,usage;
  if(id==='openrouter'){
   const r=await jsonRequest(request,'https://openrouter.ai/api/v1/chat/completions',{method:'POST',headers:routerHeaders,timeout:90000,body:{model:routerModel,messages,stream:false,max_completion_tokens:2048,provider:{allow_fallbacks:false,require_parameters:true,data_collection:'deny',max_price:{prompt:0,completion:0,request:0,image:0}}}});
   usage={input:r.usage?.prompt_tokens,output:r.usage?.completion_tokens};onUsage?.(usage);
   const c=r.choices?.[0];if(r.model!==routerModel||c?.finish_reason!=='stop'||!noTools(c.message)||typeof r.usage?.cost==='number'&&r.usage.cost!==0)throw Error('OpenRouter model, bitiş veya maliyet denetimi başarısız.');output=c.message.content;
  }else{
   const r=await jsonRequest(request,base+'/api/chat',{method:'POST',timeout:90000,body:{model:localModel,messages,stream:false,...(structured?{format:'json'}:{}),options:{num_predict:2048}}});
   usage={input:r.prompt_eval_count,output:r.eval_count};onUsage?.(usage);
   if(r.model!==localModel||r.done!==true||r.done_reason!=='stop'||!noTools(r.message))throw Error('Ollama model veya bitiş denetimi başarısız.');output=r.message.content;
  }
  if(typeof output!=='string'||!output.trim()||output.length>24000)throw Error('Sağlayıcı boş, desteklenmeyen veya çok uzun çıktı döndürdü.');return output;
 }
 async function probe(id){
  requireReady(id);
  if(id==='openrouter'){
   const r=await jsonRequest(request,'https://openrouter.ai/api/v1/key',{headers:routerHeaders});if(!r.data||typeof r.data!=='object'||Array.isArray(r.data)||r.data.is_management_key===true||r.data.is_provisioning_key===true)throw Error('Normal model API anahtarı gerekli.');
   return {provider:id,status:'key-reachable',model:routerModel,inferenceVerified:false};
  }
  const r=await jsonRequest(request,base+'/api/tags');if(!Array.isArray(r.models)||!r.models.some(m=>m?.name===localModel&&(!m.model||m.model===localModel)))throw Error('Ollama modeli yerel katalogda bulunamadı.');return {provider:id,status:'model-listed',model:localModel,inferenceVerified:false};
 }
 return {ids,ready,info,run,probe};
}
