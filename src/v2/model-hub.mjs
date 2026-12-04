import {randomUUID} from 'node:crypto';
import {fail} from './auth.mjs';
import {audit} from './db.mjs';

const CORE_MODELS=Object.freeze([
 {id:'demo',provider:'demo',label:'Demo · Simülasyon',version:'v1',accessType:'demo',costLabel:'0₺ · Simülasyon',defaultEnabled:true},
 {id:'ollama',provider:'ollama',label:'Ollama · Yerel API',version:'local',accessType:'local',costLabel:'0₺ · Yerel',defaultEnabled:true},
 {id:'openrouter:free',provider:'openrouter',label:'OpenRouter (:free)',version:'free-tier',accessType:'free_cloud',costLabel:'Ücretsiz Bulut',defaultEnabled:false},
 {id:'deepseek:free',provider:'deepseek',label:'DeepSeek (Free API)',version:'free-tier',accessType:'free_cloud',costLabel:'Ücretsiz Bulut',defaultEnabled:false}
]);

const FORBIDDEN_INPUT_KEYS=new Set(['url','endpoint','baseUrl','base_url','apiKey','api_key','token','secret','password','authorization','headers']);
const ROLES=new Set(['planner','maker','reviewer']);

function classifyAccess(id,provider){
 if(id==='demo'||provider==='demo')return 'demo';
 if(id.startsWith('ollama')||provider==='ollama')return 'local';
 if(id.includes(':free')||provider==='openrouter'||provider==='deepseek')return 'free_cloud';
 return null;
}

function summarizeRole(rows){
 if(!rows.length)return null;
 const passed=rows.filter(r=>r.passed===1).length;
 const score=Math.round((passed/rows.length)*100);
 const latest=rows.reduce((max,r)=>Math.max(max,r.recorded_at||0),0);
 return {score,sampleCount:rows.length,measuredAt:latest};
}

export function createModelHub(db,providers,operations,{now=Date.now}={}){
 function baseDefinitions(){
  const listed=typeof providers?.list==='function'?providers.list():[];
  const byId=new Map();
  for(const m of CORE_MODELS){
   const prov=listed.find(p=>p.id===m.provider||p.id===m.id);
   byId.set(m.id,{...m,modelName:prov?.model||null,configured:m.id==='demo'?true:!!prov?.configured});
  }
  for(const p of listed){
   if(byId.has(p.id)||byId.has(p.id+':free'))continue;
   const accessType=classifyAccess(p.id,p.id.split(':')[0]);
   if(!accessType)continue; // Paid/unsupported providers are excluded per ADR-010.
   byId.set(p.id,{
    id:p.id,
    provider:p.id.split(':')[0],
    label:p.label||p.id,
    version:p.model||'local',
    modelName:p.model||null,
    accessType,
    costLabel:accessType==='local'?'0₺ · Yerel':accessType==='demo'?'0₺ · Simülasyon':'Ücretsiz Bulut',
    defaultEnabled:accessType!=='free_cloud',
    configured:!!p.configured
   });
  }
  return Array.from(byId.values());
 }

 function catalog(){
  const defs=baseDefinitions();
  const policies=new Map(db.prepare('SELECT id,enabled,cloud_consent,data_warning_ack,updated_at FROM model_hub_policies').all().map(r=>[r.id,r]));
  const benchRows=db.prepare('SELECT model_id,role,passed,recorded_at FROM model_hub_benchmarks').all();
  const usage=operations.summary();
  const usageByProvider=new Map((usage.providers||[]).map(u=>[u.provider,u]));

  const models=defs.map(m=>{
   const pol=policies.get(m.id);
   const isCloud=m.accessType==='free_cloud';
   const enabled=isCloud
    ?Boolean(pol&&pol.enabled===1&&pol.cloud_consent===1&&pol.data_warning_ack===1)
    :pol?pol.enabled===1:m.defaultEnabled;

   const rows=benchRows.filter(r=>r.model_id===m.id);
   const scores={
    planner:summarizeRole(rows.filter(r=>r.role==='planner')),
    maker:summarizeRole(rows.filter(r=>r.role==='maker')),
    reviewer:summarizeRole(rows.filter(r=>r.role==='reviewer'))
   };
   const measuredCount=rows.length;
   const provUsage=usageByProvider.get(m.provider)||usageByProvider.get(m.id)||null;

   return {
    id:m.id,
    provider:m.provider,
    label:m.label,
    version:m.version,
    modelName:m.modelName,
    accessType:m.accessType,
    costLabel:m.costLabel,
    configured:m.configured,
    enabled,
    requiresConsent:isCloud,
    cloudConsent:pol?pol.cloud_consent===1:false,
    dataWarningAck:pol?pol.data_warning_ack===1:false,
    dataWarning:isCloud?'Görev bağlamı harici sağlayıcıya gönderilir.':null,
    measuredCount,
    scores,
    usage:provUsage?{
     calls:provUsage.calls,
     measured:provUsage.measured,
     inputTokens:provUsage.input_tokens??null,
     outputTokens:provUsage.output_tokens??null
    }:{calls:0,measured:0,inputTokens:null,outputTokens:null}
   };
  });

  return {
   quota:{liveCallsToday:usage.liveCallsToday,dailyLiveLimit:usage.dailyLiveLimit},
   policy:{allowPaid:false,autoFallback:false},
   models
  };
 }

 function setPolicy(body,user){
  if(user.role!=='ADMIN')throw fail(403,'Admin yetkisi gerekli.');
  if(!body||typeof body!=='object'||Array.isArray(body))throw fail(400,'Geçersiz istek.');
  for(const key of Object.keys(body)){
   if(FORBIDDEN_INPUT_KEYS.has(key))throw fail(400,'Serbest URL veya gizli anahtar ekleme desteklenmez.');
  }
  const modelId=typeof body.modelId==='string'?body.modelId.trim():'';
  if(!modelId)throw fail(400,'Model kimliği gerekli.');
  const defs=baseDefinitions();
  const target=defs.find(d=>d.id===modelId);
  if(!target)throw fail(404,'Model katalogda bulunamadı.');
  if(typeof body.enabled!=='boolean')throw fail(400,'enabled alanı boolean olmalı.');

  const isCloud=target.accessType==='free_cloud';
  const cloudConsent=body.cloudConsent===true;
  const dataWarningAck=body.dataWarningAck===true;
  if(isCloud&&body.enabled&&(!cloudConsent||!dataWarningAck)){
   throw fail(400,'Ücretsiz bulut sağlayıcısı için açık onay ve veri aktarımı uyarısı onayı zorunludur.');
  }

  const ts=now();
  db.prepare(`
   INSERT INTO model_hub_policies(id,access_type,enabled,cloud_consent,data_warning_ack,updated_by,updated_at)
   VALUES(?,?,?,?,?,?,?)
   ON CONFLICT(id) DO UPDATE SET
    enabled=excluded.enabled,
    cloud_consent=excluded.cloud_consent,
    data_warning_ack=excluded.data_warning_ack,
    updated_by=excluded.updated_by,
    updated_at=excluded.updated_at
  `).run(target.id,target.accessType,body.enabled?1:0,cloudConsent?1:0,dataWarningAck?1:0,user.id,ts);

  audit(db,user.id,'model_hub.policy:'+target.id+':'+(body.enabled?'enabled':'disabled'));
  return catalog().models.find(m=>m.id===target.id);
 }

 function recordBenchmark(body,user){
  if(user.role!=='ADMIN')throw fail(403,'Admin yetkisi gerekli.');
  if(!body||typeof body!=='object'||Array.isArray(body))throw fail(400,'Geçersiz istek.');
  for(const key of Object.keys(body)){
   if(FORBIDDEN_INPUT_KEYS.has(key))throw fail(400,'Serbest URL veya gizli anahtar ekleme desteklenmez.');
  }
  const modelId=typeof body.modelId==='string'?body.modelId.trim():'';
  const role=typeof body.role==='string'?body.role.trim():'';
  const source=typeof body.source==='string'&&body.source.trim()?body.source.trim().slice(0,80):'aqe';
  if(!baseDefinitions().some(d=>d.id===modelId))throw fail(404,'Model katalogda bulunamadı.');
  if(!ROLES.has(role))throw fail(400,'Geçersiz rol.');
  if(typeof body.passed!=='boolean')throw fail(400,'passed alanı boolean olmalı.');

  const latency=Number.isSafeInteger(body.latencyMs)&&body.latencyMs>=0?body.latencyMs:null;
  const inputTokens=Number.isSafeInteger(body.inputTokens)&&body.inputTokens>=0?body.inputTokens:null;
  const outputTokens=Number.isSafeInteger(body.outputTokens)&&body.outputTokens>=0?body.outputTokens:null;
  const id=randomUUID();
  db.prepare('INSERT INTO model_hub_benchmarks(id,model_id,role,passed,latency_ms,input_tokens,output_tokens,source,recorded_at) VALUES(?,?,?,?,?,?,?,?,?)')
   .run(id,modelId,role,body.passed?1:0,latency,inputTokens,outputTokens,source,now());
  audit(db,user.id,'model_hub.benchmark:'+modelId+':'+role);
  return catalog().models.find(m=>m.id===modelId);
 }

 return {catalog,setPolicy,recordBenchmark};
}
