import {createExtraProviders} from './provider-extra.mjs';
const ID=/^[a-z][a-z0-9-]{0,23}$/;
export function createProfiles(env={},request=fetch){
 const profiles=new Map();
 // Demo startup ignores profile configuration completely.
 if(env.ENABLE_LIVE==='1'){
  let rows;try{rows=JSON.parse(env.SYNTAGMA_MODEL_PROFILES||'[]');}catch{throw Error('Model profili JSON geçersiz.');}
  if(!Array.isArray(rows)||rows.length>8)throw Error('En fazla 8 model profili.');
  for(const r of rows){
   if(!r||typeof r!=='object'||Array.isArray(r)||Object.keys(r).some(k=>!['id','adapter','model'].includes(k))||typeof r.id!=='string'||!ID.test(r.id)||!['openrouter','ollama'].includes(r.adapter)||typeof r.model!=='string'||profiles.has('profile-'+r.id))throw Error('Model profili tanımı geçersiz.');
   const scoped={...env,...(r.adapter==='openrouter'?{OPENROUTER_MODEL:r.model}:{OLLAMA_MODEL:r.model})};
   const adapter=createExtraProviders(scoped,request);
   // Validate model/port without requiring a real key at configuration time.
   if(!createExtraProviders({...scoped,OPENROUTER_API_KEY:'validation-only'},request).ready(r.adapter))throw Error('Model profili model veya port ayarı geçersiz.');
   profiles.set('profile-'+r.id,{adapter,kind:r.adapter,model:r.model});
  }
 }
 const has=id=>profiles.has(id);
 const ready=id=>!!profiles.get(id)?.adapter.ready(profiles.get(id).kind);
 const list=()=>Array.from(profiles,([id,p])=>({id,label:id.slice(8)+' · '+p.kind,...p.adapter.info(p.kind),adapter:p.kind,model:p.model,configured:ready(id),probeSupported:ready(id)}));
 async function run(id,prompt,onUsage,options){const p=profiles.get(id);if(!p||!ready(id))throw Error('Sağlayıcı etkin veya yapılandırılmış değil.');return p.adapter.run(p.kind,prompt,onUsage,options);}
 async function probe(id){const p=profiles.get(id);if(!p||!ready(id))throw Error('Sağlayıcı etkin veya yapılandırılmış değil.');const r=await p.adapter.probe(p.kind);return {...r,provider:id};}
 return {has,ready,list,run,probe};
}
