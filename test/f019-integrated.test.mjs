import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {buildV2} from '../src/v2/server.mjs';
import {openDb} from '../src/v2/db.mjs';
import {createWorkforce} from '../src/v2/workforce.mjs';
import {createOperations} from '../src/v2/operations.mjs';
import {createBackup,verifyBackup,restoreBackup} from '../tools/backup.mjs';

const password='fixture-only-integrated-password-123';
const sql='CREATE TABLE customers (id INTEGER PRIMARY KEY); CREATE TABLE orders (id INTEGER PRIMARY KEY, customer_id INTEGER REFERENCES customers(id));';
const envelope=(id,content)=>JSON.stringify({deliverables:[{id,content}]});
const wait=ms=>new Promise(r=>setTimeout(r,ms));
function fixture(t,providers){
 const dir=mkdtempSync(join(tmpdir(),'syntagma-f019-')),file=join(dir,'office.sqlite');let server,url;
 const close=async()=>{if(server?.listening)await new Promise(r=>server.close(r));};
 t.after(async()=>{await close();rmSync(dir,{recursive:true,force:true});});
 async function start(){server=buildV2({file,env:{SYNTAGMA_ADMIN_PASSWORD:password,ENABLE_LIVE:'0'},providers,delay:0});await new Promise(r=>server.listen(0,'127.0.0.1',r));url='http://127.0.0.1:'+server.address().port;}
 async function req(path,method='GET',body,cookie=''){const response=await fetch(url+'/api/'+path,{method,headers:{...(cookie?{Cookie:cookie}:{}),...(method==='GET'?{}:{'Content-Type':'application/json','X-Syntagma-Request':'1'})},...(method==='GET'?{}:{body:JSON.stringify(body??{})})});let data;try{data=await response.json();}catch{data=null;}return {status:response.status,data,cookie:response.headers.get('set-cookie')?.split(';')[0]};}
 async function login(name){const response=await req('login','POST',{name,password});assert.equal(response.status,200);return response.cookie;}
 async function finished(id,cookie){for(let i=0;i<150;i++){const response=await req('jobs/'+id,'GET',undefined,cookie);if(response.data?.job&&!['queued','running'].includes(response.data.job.status))return response.data;await wait(10);}throw Error('fixture job did not finish');}
 return {dir,file,start,close,req,login,finished};
}

test('F-019.1/2/4/5 company → project contract → AQE → dashboard survives restart and isolated recovery',async t=>{
 let members=[],calls=0;const providers={list:()=>[{id:'demo'},{id:'fixture'}],ready:id=>['demo','fixture'].includes(id),run:async(_id,r)=>{calls++;r.onUsage({input:3,output:5});if(r.session.endsWith('ceo-plan'))return '```json\n'+JSON.stringify({steps:members.slice(1,-1).map(id=>({agentId:id,task:'Somut teslimat üret'}))})+'\n```';if(r.session.endsWith('review-1'))return JSON.stringify({decision:'revise',feedback:'API teslimini netleştir',agentId:members[2]});if(r.session.endsWith('review-2'))return JSON.stringify({decision:'approve',feedback:'Uygun'});if(r.session.includes('-'+members[1]+'-'))return envelope('schema',sql);return envelope('api','export function handler(req,res){res.end("ok");}');}};
 const h=fixture(t,providers);await h.start();let admin=await h.login('admin');
 assert.equal((await h.req('admin/users','POST',{name:'operator',role:'OPERATOR',password},admin)).status,200);
 assert.equal((await h.req('admin/users','POST',{name:'viewer',role:'VIEWER',password},admin)).status,200);
 const operator=await h.login('operator'),viewer=await h.login('viewer');
 const preview=await h.req('admin/company/preview','POST',{name:'F019 Studio',templateId:'software'},admin);assert.equal(preview.status,200);
 const installed=await h.req('admin/company/install','POST',{...preview.data,confirm:true},admin);assert.equal(installed.status,201);
 const state=(await h.req('state','GET',undefined,admin)).data;members=state.companies[0].members.map(m=>m.agent_id);assert.equal(members.length,4);
 for(const id of members){const agent=state.agents.find(a=>a.id===id);assert.equal((await h.req('admin/agents/'+id,'PUT',{...agent,provider:'fixture'},admin)).status,200);}
 const project=await h.req('projects','POST',{name:'Verde',agents:members},admin);assert.equal(project.status,201);
 const task=await h.req('projects/'+project.data.id+'/tasks','POST',{title:'Şema ve API'},admin);assert.equal(task.status,201);
 const contract={purpose:'Verde müşteri ve sipariş API',requirements:['Sipariş müşteri FK'],acceptanceCriteria:['Geçerli SQL','JS syntax'],requiredExperts:members.slice(1,-1),deliverables:[{id:'schema',agentId:members[1],format:'sql',requiredTables:['customers','orders']},{id:'api',agentId:members[2],format:'javascript'}]};
 assert.equal((await h.req('project-tasks/'+task.data.id+'/run','POST',{expectedJob:null,mode:'autonomous',confirmLive:true,contract:{...contract,requiredExperts:['missing']}},operator)).status,422);
 const started=await h.req('project-tasks/'+task.data.id+'/run','POST',{expectedJob:null,mode:'autonomous',confirmLive:true,contract},operator);assert.equal(started.status,202);
 const job=await h.finished(started.data.id,admin);assert.equal(job.job.status,'completed');assert.equal(job.contract.explicit,true);assert.deepEqual(job.contract.requiredExperts,contract.requiredExperts);
 assert.equal(calls,6);assert.equal(job.usage.length,6);assert.ok(job.usage.every(u=>u.input_tokens===3&&u.output_tokens===5));
 const kinds=job.events.map(e=>e.kind);for(const kind of ['plan.created','output.version','validator.result','review.decision','revision.detail','response.normalized','deliverable.ready'])assert.ok(kinds.includes(kind),kind);
 assert.deepEqual(job.events.filter(e=>e.kind==='output.version').map(e=>JSON.parse(e.text).version),[1,1,2]);
 assert.equal(JSON.parse(job.events.find(e=>e.kind==='output.version'&&e.actor===members[2]).text).dependencies[members[1]],1);
 assert.equal((await h.req('jobs/'+started.data.id)).status,401);
 assert.equal((await h.req('jobs/'+started.data.id,'GET',undefined,viewer)).status,200); // shared local workspace, no tenant claim
 assert.equal((await h.req('jobs','POST',{title:'forbidden',agents:members},viewer)).status,403);
 assert.equal((await h.req('admin/dashboard','GET',undefined,operator)).status,403);
 const dashboard=await h.req('admin/dashboard','GET',undefined,admin);assert.equal(dashboard.status,200);assert.equal(dashboard.data.calls.live,6);assert.ok(dashboard.data.jobs.some(x=>x.status==='completed'&&x.n>=1));
 await h.close();await h.start();admin=await h.login('admin');const after=await h.req('jobs/'+started.data.id,'GET',undefined,admin);assert.equal(after.status,200);assert.deepEqual(after.data.contract,job.contract);assert.deepEqual(after.data.events,job.events);assert.deepEqual(after.data.usage,job.usage);
 const bundle=join(h.dir,'backup'),restored=join(h.dir,'restored');await createBackup(h.file,bundle);await verifyBackup(bundle);await assert.rejects(restoreBackup(bundle,h.dir));const result=await restoreBackup(bundle,restored);const db=openDb(result.file);try{assert.equal(db.prepare('SELECT status FROM jobs WHERE id=?').get(started.data.id).status,'completed');assert.deepEqual(JSON.parse(db.prepare('SELECT contract FROM job_contracts WHERE job=?').get(started.data.id).contract),job.contract);assert.deepEqual(db.prepare('SELECT * FROM events WHERE job=? ORDER BY seq').all(started.data.id).map(e=>({...e})),job.events);const restoredUsage=db.prepare('SELECT agent,provider,status,input_tokens,output_tokens,created,finished FROM usage_log WHERE job=? ORDER BY created').all(started.data.id);assert.deepEqual(restoredUsage.map(JSON.stringify).sort(),job.usage.map(JSON.stringify).sort());assert.equal(db.prepare('SELECT count(*) n FROM sessions').get().n,0);}finally{db.close();}const source=openDb(h.file);try{assert.equal(source.prepare('SELECT status FROM jobs WHERE id=?').get(started.data.id).status,'completed');assert.equal(source.prepare('SELECT count(*) n FROM events WHERE job=?').get(started.data.id).n,job.events.length);}finally{source.close();}
});

test('F-019.3/4 API cancellation respects ownership and never publishes a late result',async t=>{
 let entered,release;const started=new Promise(r=>entered=r),hold=new Promise(r=>release=r);let calls=0;
 const providers={list:()=>[{id:'demo'}],ready:()=>true,run:async()=>{calls++;entered();await hold;return '{}';}};
 const h=fixture(t,providers);await h.start();const admin=await h.login('admin');
 for(const [name,role] of [['owner','OPERATOR'],['other','OPERATOR'],['viewer','VIEWER']])assert.equal((await h.req('admin/users','POST',{name,role,password},admin)).status,200);
 const owner=await h.login('owner'),other=await h.login('other'),viewer=await h.login('viewer');
 const response=await h.req('jobs','POST',{title:'İptal fixture',agents:['atlas','nova','iris'],mode:'autonomous'},owner);assert.equal(response.status,202);await started;
 assert.equal((await h.req('jobs/'+response.data.id+'/cancel','POST',{},viewer)).status,403);
 assert.equal((await h.req('jobs/'+response.data.id+'/cancel','POST',{},other)).status,403);
 assert.equal((await h.req('jobs/'+response.data.id+'/cancel','POST',{},owner)).data.status,'cancelling');release();
 const job=await h.finished(response.data.id,owner);assert.equal(job.job.status,'cancelled');assert.equal(calls,1);assert.ok(!job.events.some(e=>['deliverable.ready','task.completed'].includes(e.kind)));
});

test('F-019.3 provider error fails and refreshed dependency requires second review',async t=>{
 const owner={id:'owner',role:'ADMIN'};
 for(const failure of ['provider-error']){
  const db=openDb(':memory:');t.after(()=>db.close());db.exec("UPDATE agents SET provider='fixture'");let calls=0;
  const providers={ready:()=>true,run:async()=>{calls++;throw Error(failure);}};
  const wf=createWorkforce(db,providers,{delay:0,operations:createOperations(db)});
  const job=wf.submit({title:failure,agents:['atlas','nova','iris'],mode:'autonomous',confirmLive:true},owner);await job.done;
  assert.equal(db.prepare('SELECT status FROM jobs WHERE id=?').get(job.id).status,'failed');assert.equal(calls,1);
  assert.equal(db.prepare('SELECT status FROM usage_log WHERE job=?').get(job.id).status,'failed');
  assert.equal(db.prepare("SELECT count(*) n FROM events WHERE job=? AND kind='deliverable.ready'").get(job.id).n,0);
 }
 const db=openDb(':memory:');t.after(()=>db.close());db.exec("UPDATE agents SET provider='fixture'; INSERT INTO objects(id,type,name,x,z,rotation) VALUES('d4','desk','Code',9,0,0); INSERT INTO agents(id,name,role,provider,desk,department) VALUES('code','Code','maker','fixture','d4','Geli?tirme')");let calls=0;
 const providers={ready:()=>true,run:async(_id,r)=>{calls++;r.onUsage({input:2,output:3});if(r.session.endsWith('ceo-plan'))return JSON.stringify({steps:[{agentId:'nova',task:'SQL'},{agentId:'code',task:'JS'}]});if(r.session.endsWith('review-1')||r.session.endsWith('review-2'))return JSON.stringify({decision:'approve',feedback:'Uygun'});if(r.session.includes('-nova-'))return envelope('schema',r.session.endsWith('revision')?sql:'CREATE TABLE orders (id INTEGER, customer_id INTEGER REFERENCES missing(id));');return envelope('api','export const api=1;');}};
 const wf=createWorkforce(db,providers,{delay:0,operations:createOperations(db)});
 const contract={purpose:'SQL ve API',requirements:['FK'],acceptanceCriteria:['Geçerli SQL ve JS'],requiredExperts:['nova','code'],deliverables:[{id:'schema',agentId:'nova',format:'sql',requiredTables:['customers','orders']},{id:'api',agentId:'code',format:'javascript'}]};
 const job=wf.submit({title:'Sınırlı yenileme',agents:['atlas','nova','code','iris'],mode:'autonomous',confirmLive:true,contract},owner);await job.done;
 assert.equal(db.prepare('SELECT status FROM jobs WHERE id=?').get(job.id).status,'completed');assert.equal(calls,7);
 const events=db.prepare('SELECT kind FROM events WHERE job=?').all(job.id).map(e=>e.kind);assert.ok(events.includes('output.stale')&&events.includes('dependency.revalidated')&&events.includes('deliverable.ready'));assert.ok(!events.includes('review.unresolved'));
});

test('QA-023-03 runtime timeout rejects a late provider response without reviving the job',async t=>{
 const db=openDb(':memory:');t.after(()=>db.close());db.exec("UPDATE agents SET provider='fixture'");
 let calls=0,release,entered;const late=new Promise(r=>release=r),started=new Promise(r=>entered=r);
 const providers={ready:()=>true,run:async(_id,r)=>{calls++;entered();await late;r.onUsage({input:99,output:99});return JSON.stringify({steps:[{agentId:'nova',task:'Geç plan'}]});}};
 const wf=createWorkforce(db,providers,{delay:0,callTimeout:20,operations:createOperations(db)});
 const job=wf.submit({title:'Geç yanıt',agents:['atlas','nova','iris'],mode:'autonomous',confirmLive:true},{id:'owner',role:'ADMIN'});
 await started;await Promise.race([job.done,wait(1000).then(()=>{throw Error('Runtime timeout işlemedi');})]);
 const status=()=>db.prepare('SELECT status FROM jobs WHERE id=?').get(job.id).status;
 const events=()=>db.prepare('SELECT kind,text FROM events WHERE job=? ORDER BY seq').all(job.id);
 assert.equal(status(),'failed');assert.equal(calls,1);
 assert.deepEqual({...db.prepare('SELECT status,input_tokens,output_tokens FROM usage_log WHERE job=?').get(job.id)},{status:'failed',input_tokens:null,output_tokens:null});
 assert.ok(events().some(e=>e.kind==='task.failed'&&e.text.includes('zaman aşımı')));
 const before=events();release();await wait(30);
 assert.equal(status(),'failed');assert.equal(calls,1);assert.deepEqual(events(),before);
 assert.equal(db.prepare("SELECT count(*) n FROM events WHERE job=? AND kind IN ('deliverable.ready','task.completed','output.version')").get(job.id).n,0);
 assert.equal(db.prepare('SELECT status,input_tokens,output_tokens FROM usage_log WHERE job=?').get(job.id).status,'failed');
});

test('F-019.3 abrupt application process loss interrupts persisted AQE work without a deliverable',async t=>{
 const dir=mkdtempSync(join(tmpdir(),'syntagma-f019-crash-')),file=join(dir,'office.sqlite');let child;
 t.after(()=>{if(child&&!child.killed)child.kill('SIGKILL');rmSync(dir,{recursive:true,force:true});});
 const dbUrl=new URL('../src/v2/db.mjs',import.meta.url).href,wfUrl=new URL('../src/v2/workforce.mjs',import.meta.url).href,opsUrl=new URL('../src/v2/operations.mjs',import.meta.url).href;
 const script=`import {openDb} from ${JSON.stringify(dbUrl)}; import {createWorkforce} from ${JSON.stringify(wfUrl)}; import {createOperations} from ${JSON.stringify(opsUrl)}; const db=openDb(process.argv[1]); db.exec("UPDATE agents SET provider='fixture'"); const providers={ready:()=>true,run:async()=>{process.stdout.write('INFLIGHT\\n');await new Promise(()=>{});}}; const wf=createWorkforce(db,providers,{delay:0,operations:createOperations(db)});wf.submit({title:'Kesinti',agents:['atlas','nova','iris'],mode:'autonomous',confirmLive:true},{id:'owner',role:'ADMIN'});`;
 child=spawn(process.execPath,['--input-type=module','-e',script,file],{stdio:['ignore','pipe','pipe']});let stderr='';child.stderr.on('data',c=>{stderr+=c.toString().slice(0,1000);});
 await new Promise((resolve,reject)=>{let output='';const timer=setTimeout(()=>reject(Error('İş başlamadı: '+stderr)),5000);child.stdout.on('data',c=>{output+=c;if(output.includes('INFLIGHT')){clearTimeout(timer);resolve();}});child.once('exit',()=>{clearTimeout(timer);reject(Error('Alt süreç erken sonlandı: '+stderr));});});
 child.kill('SIGKILL');await once(child,'exit');const db=openDb(file);try{assert.equal(db.prepare('SELECT status FROM jobs').get().status,'interrupted');assert.equal(db.prepare('SELECT status FROM usage_log').get().status,'interrupted');assert.equal(db.prepare("SELECT count(*) n FROM events WHERE kind='deliverable.ready'").get().n,0);}finally{db.close();}
});
