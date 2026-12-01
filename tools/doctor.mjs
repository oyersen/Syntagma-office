import {createProviders} from '../src/providers.mjs';
const providers=createProviders();
console.log('SYNTAGMA — configuration check');
console.table(providers.list().map(p=>({provider:p.label,status:p.configured?'configured (not authenticated)':'disabled'})));
if(process.argv.includes('--gateway')){
  const port=Number(process.env.OPENCLAW_PORT||18789),token=process.env.OPENCLAW_TOKEN;
  if(!token||!Number.isInteger(port)||port<1||port>65535){console.error('Gateway token/port missing or invalid.');process.exitCode=1;}
  else try{
    const r=await fetch('http://127.0.0.1:'+port+'/v1/models',{headers:{Authorization:'Bearer '+token},redirect:'error',signal:AbortSignal.timeout(5000)});
    if(!r.ok)throw Error('Gateway HTTP '+r.status);
    const data=await r.json(),ids=new Set(data.data?.map(x=>x.id)||[]);
    const names=['OPENCLAW_CODEX_AGENT','OPENCLAW_CLAUDE_AGENT','OPENCLAW_GEMINI_AGENT'];
    for(const name of names){const id=process.env[name];if(!id)continue;const ok=ids.has('openclaw/'+id);console.log(name+': '+(ok?'found':'not found'));if(!ok)process.exitCode=1;}
    console.log('Gateway reachable. No inference performed; model auth and quotas still unverified.');
  }catch{console.error('Gateway check failed. Review port, token, and enabled HTTP endpoints.');process.exitCode=1;}
}

const probe=process.argv.find(a=>a.startsWith('--probe='));
if(probe){
 const id=probe.slice('--probe='.length);
 if(!providers.list().some(p=>p.id===id&&p.configured&&p.probeSupported)){console.error('Provider is disabled or does not support metadata checks.');process.exitCode=1;}
 else try{console.log(JSON.stringify(await providers.probe(id)));console.log('Metadata only. No inference performed; generation, quota and billing remain unverified.');}
 catch(e){console.error('Provider metadata probe failed: '+e.message);process.exitCode=1;}
}
