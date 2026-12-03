import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {setTimeout as sleep} from 'node:timers/promises';

// Only use against the fresh beta process started by the isolated QA checkout.
export async function acceptBeta(base,password,{waitMs=20000,pollMs=100}={}){
 const url=new URL(base);
 if(url.protocol!=='http:'||url.hostname!=='127.0.0.1'||!url.port||url.username||url.password||url.pathname!=='/'||url.search||url.hash)throw Error('Loopback beta address required.');
 assert.ok(typeof password==='string'&&password.length>=12);
 let cookie='';const report=[];
 async function call(path,{method='GET',body,expected=200,authenticated=true,headers={}}={}){
  const response=await fetch(url.origin+path,{method,redirect:'error',signal:AbortSignal.timeout(3000),headers:{...(authenticated&&cookie?{Cookie:cookie}:{}),...(body===undefined?{}:{'Content-Type':'application/json','X-Syntagma-Request':'1'}),...headers},...(body===undefined?{}:{body:JSON.stringify(body)})});
  assert.equal(response.status,expected,path);return response;
 }
 const json=async(path,options)=> (await call(path,options)).json();
 await json('/health');await json('/api/state',{authenticated:false,expected:401});
 await json('/api/login',{method:'POST',body:{name:'admin',password},headers:{Origin:'http://example.invalid'},expected:403});
 const login=await call('/api/login',{method:'POST',body:{name:'admin',password}});const user=await login.json();assert.equal(user.role,'ADMIN');
 cookie=login.headers.get('set-cookie')?.split(';')[0]||'';assert.match(cookie,/^syntagma_session=[a-f0-9]{64}$/);report.push('authentication');
 try{
  const initial=await json('/api/state');assert.equal(initial.agents.length,3);assert.equal(initial.jobs.length,0);assert.equal(initial.active,null);assert.equal(initial.queued,0);assert.ok(initial.agents.every(a=>a.provider==='demo'));assert.deepEqual(initial.providers.filter(p=>p.configured).map(p=>p.id),['demo']);assert.deepEqual(initial.mcpChoices,[]);assert.deepEqual(initial.executionChoices,[]);assert.deepEqual(await json('/api/admin/provider-health'),[]);assert.deepEqual(await json('/api/artifacts'),[]);assert.equal((await json('/api/admin/usage')).liveCallsToday,0);report.push('fresh-demo-only');
  const page=await call('/');assert.match(await page.text(),/AI İŞ GÜCÜ SİSTEMİ \/ BETA/);
  for(const path of ['/vendor/three.module.js','/vendor/three.core.js','/v2/app.js','/v2/toast.js','/v2/wizard.js','/v2/scene.js','/v2/office-view.js','/v2/render-budget.js','/v2/render-resources.js','/v2/graphics-quality.js','/v2/performance-monitor.js','/v2/context-lifecycle.js','/v2/job-history.js','/v2/workspace-nav.js','/v2/command-center.js','/v2/avatar-rig.js','/v2/label-layout.js','/v2/dashboard-panel.js','/v2/provider-panel.js','/v2/project-panel.js']){const r=await call(path);assert.match(r.headers.get('content-type')||'',/javascript/,path);assert.ok((await r.arrayBuffer()).byteLength>(path.startsWith('/vendor/')?1000:0),path);}
  report.push('local-assets');
  const title='Beta kabul testi — örnek teslim';
  await json('/api/admin/integrations',{method:'PUT',body:{enabled:true}});
  const job=await json('/api/jobs',{method:'POST',body:{title,agents:['nova'],exportFile:true},expected:202});assert.match(job.id,/^[a-f0-9-]{36}$/);
  let detail;const deadline=Date.now()+waitMs;
  do{detail=await json('/api/jobs/'+job.id);if(!['queued','running'].includes(detail.job.status))break;await sleep(pollMs);}while(Date.now()<deadline);
  assert.equal(detail.job.status,'completed','Demo task must complete');assert.ok(detail.events.some(e=>e.kind==='agent.output'&&e.text.includes('SİMÜLASYON')));assert.ok(detail.events.some(e=>e.kind==='artifact.created'));report.push('demo-workflow');
  const artifacts=await json('/api/artifacts');assert.equal(artifacts.length,1);const a=artifacts[0];assert.equal(a.job,job.id);const response=await call('/api/artifacts/'+a.id);const bytes=Buffer.from(await response.arrayBuffer());assert.equal(bytes.length,a.bytes);assert.equal(createHash('sha256').update(bytes).digest('hex'),a.sha256);assert.equal(response.headers.get('x-artifact-sha256'),a.sha256);assert.match(bytes.toString('utf8'),/SİMÜLASYON/);report.push('artifact-integrity');
  for(const days of [7,30]){const d=await json('/api/admin/dashboard?days='+days);assert.equal(d.days,days);assert.equal(d.series.length,days);assert.equal(d.jobs.find(x=>x.status==='completed')?.n,1);assert.equal(d.calls.attempts,1);assert.equal(d.calls.demo,1);assert.equal(d.calls.live,0);assert.equal(d.artifacts,1);}
  const usage=await json('/api/admin/usage');assert.equal(usage.liveCallsToday,0);assert.equal(usage.providers.find(p=>p.provider==='demo')?.calls,1);report.push('dashboard-and-usage');
 }finally{await json('/api/logout',{method:'POST',body:{}});await json('/api/state',{expected:401});}
 report.push('logout');return report;
}
