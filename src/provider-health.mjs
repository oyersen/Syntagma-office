// Explicit metadata-only probes; no inference, no stored credentials or raw errors.
export function createProviderHealth(providers,{now=Date.now,cooldown=30000}={}){
 let busy=false;const last=new Map();
 const error=(status,message)=>Object.assign(Error(message),{status});
 const catalog=()=>providers.list().filter(p=>p.probeSupported===true&&p.configured);
 function list(){return catalog().map(p=>({id:p.id,model:p.model,last:last.get(p.id)||null}));}
 async function probe(body){
  if(body?.confirm!==true||typeof body.provider!=='string')throw error(400,'Metadata bağlantısı için açık onay gerekli.');
  const p=catalog().find(x=>x.id===body.provider);if(!p||typeof providers.probe!=='function')throw error(400,'Sağlayıcı metadata kontrolünü desteklemiyor veya kapalı.');
  if(busy)throw error(409,'Başka bağlantı kontrolü sürüyor.');
  const previous=last.get(p.id),started=now();if(previous&&started-previous.checkedAt<cooldown)throw error(429,'Bağlantı kontrolü için 30 saniye bekleyin.');
  busy=true;let status='failed';try{const r=await providers.probe(p.id);if(r?.provider===p.id&&r.model===p.model&&['key-reachable','model-listed','worker-reachable'].includes(r.status)&&r.inferenceVerified===false)status=r.status;}catch{/* Never expose upstream errors or credentials. */}finally{busy=false;}
  const result={status,checkedAt:now(),inferenceVerified:false};last.set(p.id,result);return {id:p.id,model:p.model,...result};
 }
 return {list,probe};
}
