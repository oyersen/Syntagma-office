import {randomUUID,timingSafeEqual} from 'node:crypto';
import {createServer} from 'node:http';
export const PROTOCOL='syntagma-native/1';
const ENGINES=['codex','claude'],MODEL=/^[A-Za-z0-9][A-Za-z0-9._-]{0,99}$/,TOKEN=/^[A-Za-z0-9_-]{32,128}$/,UUID=/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/;
const MAX_PROMPT=131072,MAX_WIRE=262144,MAX_TEXT=24000;
const validPrompt=p=>typeof p==='string'&&p.trim()&&Buffer.byteLength(p)<=MAX_PROMPT;
const count=n=>Number.isSafeInteger(n)&&n>=0?n:undefined;
export function nativeConfig(env={}){
 const engines=ENGINES.filter(e=>env['SYNTAGMA_NATIVE_'+e.toUpperCase()+'_ENABLED']==='1').map(engine=>({engine,model:env['SYNTAGMA_NATIVE_'+engine.toUpperCase()+'_MODEL']}));
 const port=Number(env.SYNTAGMA_NATIVE_PORT||4195),token=env.SYNTAGMA_NATIVE_TOKEN;
 if(engines.length&&(!TOKEN.test(token||'')||!Number.isInteger(port)||port<1024||port>65535||engines.some(e=>typeof e.model!=='string'||!MODEL.test(e.model))))throw Error('Native runtime ayarı geçersiz.');
 return {engines,port,token};
}
async function boundedJson(stream){let n=0;const chunks=[];for await(const c of stream){const b=Buffer.from(c);n+=b.length;if(n>MAX_WIRE)throw Error('Native runtime yanıt sınırı.');chunks.push(b);}return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(Buffer.concat(chunks)));}
export function createNativeProviders(env={},request=fetch){
 const {engines,port,token}=env.ENABLE_LIVE==='1'?nativeConfig(env):{engines:[]};
 const find=id=>engines.find(e=>'native-'+e.engine===id),ready=id=>!!find(id);
 const list=()=>ENGINES.map(engine=>{const id='native-'+engine,e=find(id);return {id,label:engine==='codex'?'Codex CLI · Native':'Claude Code · İsteğe bağlı',model:e?.model||null,configured:!!e,probeSupported:!!e,connection:'native-worker'};});
 async function call(path,body,signal){try{const r=await request('http://127.0.0.1:'+port+path,{method:body?'POST':'GET',headers:{Authorization:'Bearer '+token,Accept:'application/json',...(body?{'Content-Type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{}),credentials:'omit',redirect:'error',signal:signal?AbortSignal.any([signal,AbortSignal.timeout(body?95000:5000)]):AbortSignal.timeout(body?95000:5000)});if(!r.ok||!r.headers.get('content-type')?.startsWith('application/json')){await r.body?.cancel();throw Error();}const d=await boundedJson(r.body);if(d?.protocol!==PROTOCOL)throw Error();return d;}catch{throw Error('Sağlayıcı native worker bağlantısı veya yanıtı başarısız.');}}
 async function probe(id){const e=find(id);if(!e)throw Error('Sağlayıcı kapalı.');const d=await call('/v1/native/health');if(!Array.isArray(d.engines)||!d.engines.some(x=>x.engine===e.engine&&x.model===e.model))throw Error('Sağlayıcı native model eşleşmedi.');return {provider:id,model:e.model,status:'worker-reachable',inferenceVerified:false};}
 async function run(id,prompt,onUsage,signal){const e=find(id);if(!e||!validPrompt(prompt))throw Error('Sağlayıcı kapalı veya girdi geçersiz.');const requestId=randomUUID();const d=await call('/v1/native/run',{requestId,...e,prompt},signal);if(d.requestId!==requestId||d.engine!==e.engine||d.model!==e.model||d.status!=='completed'||typeof d.output!=='string'||!d.output.trim()||d.output.length>MAX_TEXT)throw Error('Sağlayıcı native yürütme başarısız.');onUsage?.({input:count(d.usage?.input),output:count(d.usage?.output)});return d.output;}
 return {ids:ENGINES.map(e=>'native-'+e),ready,list,probe,run};
}
// Only bind this worker to a dedicated isolated host's loopback; no generic command API.
export function createNativeWorker({engines,token,run}){
 if(!TOKEN.test(token||'')||!Array.isArray(engines)||!engines.length||engines.length>2||new Set(engines.map(e=>e.engine)).size!==engines.length||engines.some(e=>!ENGINES.includes(e.engine)||!MODEL.test(e.model))||typeof run!=='function')throw Error('Native worker ayarı geçersiz.');
 let busy=false,attempts=0,day=-1;const seen=new Set();
 const server=createServer(async(req,res)=>{
  const send=(status,data)=>{if(!res.destroyed){res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(JSON.stringify({protocol:PROTOCOL,...data}));}};
  const a=Buffer.from(req.headers.authorization||''),b=Buffer.from('Bearer '+token);
  if(req.headers.origin||a.length!==b.length||!timingSafeEqual(a,b))return send(403,{status:'denied'});
  if(req.method==='GET'&&req.url==='/v1/native/health')return send(200,{engines});
  if(req.method!=='POST'||req.url!=='/v1/native/run')return send(404,{status:'denied'});
  if(req.headers['content-type']!=='application/json')return send(415,{status:'denied'});
  if(busy)return send(409,{status:'busy'});
  busy=true;const abort=new AbortController();res.once('close',()=>abort.abort());
  try{
   const d=await boundedJson(req);if(!d||Object.keys(d).sort().join(',')!=='engine,model,prompt,requestId'||!UUID.test(d.requestId||'')||!validPrompt(d.prompt)||!engines.some(e=>e.engine===d.engine&&e.model===d.model))return send(400,{status:'denied'});
   const today=Math.floor(Date.now()/86400000);if(day!==today){day=today;attempts=0;}
   if(attempts>=10||seen.size>=1000)return send(429,{status:'limited'});if(seen.has(d.requestId))return send(409,{status:'duplicate'});
   seen.add(d.requestId);attempts++;if(abort.signal.aborted)return;
   const r=await run(d,{signal:abort.signal});if(abort.signal.aborted)return;
   if(typeof r?.output!=='string'||!r.output.trim()||r.output.length>MAX_TEXT)throw Error();
   return send(200,{requestId:d.requestId,engine:d.engine,model:d.model,status:'completed',output:r.output,usage:{input:count(r.usage?.input),output:count(r.usage?.output)}});
  }catch{return send(502,{status:'failed'});}finally{busy=false;}
 });server.requestTimeout=15000;server.headersTimeout=5000;return server;
}
