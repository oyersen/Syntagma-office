import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync,readFileSync,copyFileSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {createHash} from 'node:crypto';
import {DatabaseSync} from 'node:sqlite';
import {openDb} from '../src/v2/db.mjs';
import {buildV2} from '../src/v2/server.mjs';
import {createProviders} from '../src/providers.mjs';
import {DEFAULT_OFFICE_ID} from '../src/v2/office-migration.mjs';
import {createOffice} from '../src/v2/office-scope.mjs';
import {saveObject,saveAgent} from '../src/v2/registry.mjs';
import {createOperations} from '../src/v2/operations.mjs';
import {createWorkforce} from '../src/v2/workforce.mjs';
import {OFFICE_WORKFORCE_VERSION,migrateOfficeWorkforceScope,verifyOfficeWorkforceScope} from '../src/v2/office-workforce-migration.mjs';
import {migrateOfficeWorkforceFile} from '../tools/migrate-office-workforce.mjs';
import {verifyBackup} from '../tools/backup.mjs';

const sha=p=>createHash('sha256').update(readFileSync(p)).digest('hex');
const admin={id:'admin',role:'ADMIN'};
const preserved=['offices','users','sessions','meta','mcp_registry','agent_prototypes','agent_prototype_versions','agent_prototype_bindings','objects','rooms','agents','companies','company_members','projects','project_tasks','project_docs','memories','artifacts','research_grants','mcp_presets','mcp_runs','execution_presets','execution_runs','jobs','job_contracts','project_runs','events','usage_log','audit','job_agent_snapshots','project_agents','task_dependencies'];
const rows=(db,t)=>db.prepare(`SELECT * FROM "${t}" ORDER BY rowid`).all().map(r=>({...r}));

function seedV6Fixture(db){
 const other='55555555-5555-4555-8555-555555555555';
 db.prepare("INSERT INTO offices(id,name,status,created_at,archived_at) VALUES(?,?,?,1,NULL)").run(other,'Şube','active');
 db.prepare("INSERT INTO users(id,name,password,role) VALUES('u-admin','admin','hash','ADMIN')").run();
 db.prepare("INSERT INTO sessions(id,user_id,expires) VALUES('s1','u-admin',9999999999999)").run();
 db.prepare("INSERT INTO jobs(id,title,status,created,owner,office_id) VALUES('j1','Tarihsel','completed',10,'u-admin','default')").run();
 db.prepare("INSERT INTO job_contracts(job,contract,office_id) VALUES('j1','{}','default')").run();
 db.prepare("INSERT INTO events(job,kind,actor,target,text,created,office_id) VALUES('j1','task.completed','atlas',NULL,'Tamam',11,'default')").run();
 db.prepare("INSERT INTO usage_log(id,job,agent,provider,live,status,input_tokens,output_tokens,created,finished,office_id) VALUES('ul1','j1','atlas','demo',0,'completed',0,0,11,12,'default')").run();
 const bytes=Buffer.from('çıktı');
 db.prepare("INSERT INTO artifacts(id,job,filename,content,bytes,sha256,created,office_id) VALUES('a1','j1','out.txt',?,5,?,12,'default')").run(bytes,createHash('sha256').update(bytes).digest('hex'));
 db.prepare("INSERT INTO projects(id,name,description,repo,agents,created,office_id) VALUES('p1','Proje','','','[\"atlas\",\"nova\"]',10,'default')").run();
 db.prepare("INSERT INTO project_agents(project_id,agent_id,office_id,position) VALUES('p1','atlas','default',0),('p1','nova','default',1)").run();
 db.prepare("INSERT INTO project_tasks(id,project_id,title,description,milestone,depends,accepted_job,accepted_by,accepted_at,created,office_id) VALUES('t1','p1','Görev 1','','','[]','j1','u-admin',13,10,'default'),('t2','p1','Görev 2','','','[\"t1\"]',NULL,NULL,NULL,11,'default')").run();
 db.prepare("INSERT INTO task_dependencies(task_id,depends_on,project_id,office_id,position) VALUES('t2','t1','p1','default',0)").run();
 db.prepare("INSERT INTO project_runs(task_id,job_id,demo,office_id) VALUES('t1','j1',1,'default')").run();
 db.prepare("INSERT INTO memories(id,title,scope,scope_id,content,source_job,version,updated,office_id) VALUES('m1','Not','workspace',NULL,'Bilgi','j1',1,14,'default')").run();
 db.prepare("INSERT INTO audit(actor,action,created,office_id) VALUES('u-admin','seed',10,'default')").run();
 return other;
}

test('MO-07 v6 backup to separate v7 target migrates workforce triggers, preserves all 32 tables, rolls back cleanly, enforces cross-office FKs and is idempotent',async t=>{
 const dir=mkdtempSync(join(tmpdir(),'syntagma-mo07-mig-'));
 let db=null;
 t.after(()=>{try{db?.close();}catch{}rmSync(dir,{recursive:true,force:true});});
 const file=join(dir,'v6.sqlite');
 const source=openDb(file,{moduleFixture:true});
 const other=seedV6Fixture(source);
 const before=Object.fromEntries(preserved.map(tbl=>[tbl,rows(source,tbl)]));
 source.close();

 const origHash=sha(file);
 assert.throws(()=>openDb(file),/Office Workforce Scope/);
 assert.equal(sha(file),origHash);

 // Rollback verification on a separate v6 copy.
 const rollbackCopy=join(dir,'rollback.sqlite');
 copyFileSync(file,rollbackCopy);
 const rdb=openDb(rollbackCopy,{moduleFixture:true});
 assert.throws(()=>migrateOfficeWorkforceScope(rdb,{beforeCommit:()=>{throw Error('abort');}}),/abort/);
 assert.equal(rdb.prepare('PRAGMA user_version').get().user_version,6);
 assert.ok(rdb.prepare("SELECT 1 FROM sqlite_master WHERE type='trigger' AND name='mo02_jobs_blocked_insert'").get());
 rdb.close();

 // Separate verified migration v6 -> v7.
 const result=await migrateOfficeWorkforceFile(file,join(dir,'backup'),join(dir,'target'));
 assert.equal((await verifyBackup(result.bundle)).sha256,result.backupSha256);
 assert.equal(sha(file),origHash);
 assert.notEqual(result.destination,file);

 db=openDb(result.destination);
 assert.equal(db.prepare('PRAGMA user_version').get().user_version,OFFICE_WORKFORCE_VERSION);
 verifyOfficeWorkforceScope(db);
 assert.equal(result.sessionsCleared,true);
 assert.deepEqual(rows(db,'sessions'),[]);
 for(const tbl of preserved.filter(t=>t!=='sessions'))assert.deepEqual(rows(db,tbl),before[tbl]);
 assert.equal(migrateOfficeWorkforceScope(db),false);

 // Unlocked tables accept second-office inserts; update-guard triggers and cross-office integrity remain enforced.
 db.prepare("INSERT INTO objects(id,type,name,x,z,rotation,office_id) VALUES('d-b','desk','B',-8,-6,0,?)").run(other);
 db.prepare("INSERT INTO agents(id,name,role,provider,desk,department,office_id) VALUES('ag-b','Ajan B','maker','demo','d-b','Üretim',?)").run(other);
 db.prepare("INSERT INTO jobs(id,title,status,created,owner,office_id) VALUES('jb','B İşi','queued',20,'u-admin',?)").run(other);
 db.prepare("INSERT INTO job_contracts(job,contract,office_id) VALUES('jb','{}',?)").run(other);
 db.prepare("INSERT INTO events(job,kind,actor,target,text,created,office_id) VALUES('jb','task.created',NULL,'ag-b','B',21,?)").run(other);
 db.prepare("INSERT INTO usage_log(id,job,agent,provider,live,status,created,office_id) VALUES('ulb','jb','ag-b','demo',0,'completed',21,?)").run(other);
 db.prepare("INSERT INTO projects(id,name,description,repo,agents,created,office_id) VALUES('pb','PB','','','[\"ag-b\"]',20,?)").run(other);
 db.prepare("INSERT INTO project_tasks(id,project_id,title,description,milestone,depends,created,office_id) VALUES('tb','pb','TB','','','[]',20,?)").run(other);
 db.prepare("INSERT INTO project_runs(task_id,job_id,demo,office_id) VALUES('tb','jb',1,?)").run(other);

 for(const tbl of ['jobs','job_contracts','project_runs','events','usage_log']){
  assert.throws(()=>db.prepare(`UPDATE "${tbl}" SET office_id=?`).run(other),/taşıma/);
 }
 db.prepare("INSERT INTO jobs(id,title,status,created,owner,office_id) VALUES('jb2','B İşi 2','queued',21,'u-admin',?)").run(other);
 assert.throws(()=>db.prepare("INSERT INTO project_runs(task_id,job_id,demo,office_id) VALUES('t2','jb2',1,?)").run(other),/FOREIGN KEY|ofis/);
 assert.throws(()=>db.prepare("INSERT INTO events(job,kind,text,created,office_id) VALUES('j1','x','x',22,?)").run(other),/FOREIGN KEY|ofis/);
});

test('MO-P4, MO-N1/N2/N3, RBAC and restart persistence across two offices with zero live calls',async t=>{
 const dir=mkdtempSync(join(tmpdir(),'syntagma-mo07-http-'));
 const file=join(dir,'v2.sqlite'),password='TestPass!12345';
 let liveCalls=0,demoHold=null,onEnter=null,releaseHold=null;
 const baseProviders=createProviders({ENABLE_LIVE:'0'});
 const spyProviders={
  list:()=>baseProviders.list(),
  ready:id=>baseProviders.ready(id),
  run:async(id,opts)=>{
   if(id!=='demo'){liveCalls++;throw Error('unexpected live call: '+id);}
   if(onEnter){const notify=onEnter;onEnter=null;notify();}
   if(demoHold)await demoHold;
   return baseProviders.run(id,opts);
  }
 };

 let server,base;
 const start=async()=>{
  server=buildV2({file,env:{SYNTAGMA_ADMIN_PASSWORD:password,ENABLE_LIVE:'0'},providers:spyProviders,delay:0});
  await new Promise(r=>server.listen(0,'127.0.0.1',r));
  base='http://127.0.0.1:'+server.address().port;
 };
 const stop=async()=>{if(server?.listening){server.closeAllConnections?.();await new Promise(r=>server.close(r));}server=null;};
 t.after(async()=>{demoHold=null;releaseHold?.();await stop();rmSync(dir,{recursive:true,force:true});});await start();

 const req=(path,method='GET',body={},cookie='')=>fetch(base+'/api/'+path,{method,headers:{...(cookie?{Cookie:cookie}:{}),...(method==='GET'?{}:{'Content-Type':'application/json','X-Syntagma-Request':'1'})},...(method==='GET'?{}:{body:JSON.stringify(body)})});
 const login=async name=>{const r=await req('login','POST',{name,password});assert.equal(r.status,200);return r.headers.get('set-cookie').split(';')[0];};
 const waitJob=async(jobId,officeId,auth)=>{
  for(let i=0;i<100;i++){
   const res=await req(`jobs/${jobId}?officeId=${officeId}`,'GET',undefined,auth);
   const data=await res.json();
   if(['completed','failed','cancelled','needs_review'].includes(data.job?.status))return data;
   await new Promise(r=>setTimeout(r,20));
  }
  throw Error('Job wait timeout: '+jobId);
 };

 const adminCookie=await login('admin');
 assert.equal((await req('admin/users','POST',{name:'operator',role:'OPERATOR',password},adminCookie)).status,200);
 assert.equal((await req('admin/users','POST',{name:'viewer',role:'VIEWER',password},adminCookie)).status,200);
 const opCookie=await login('operator'),viewCookie=await login('viewer');

 // Create second & third office, install software template in officeB.
 const officeB=(await (await req('admin/offices','POST',{name:'Şube B'},adminCookie)).json()).id;
 const officeC=(await (await req('admin/offices','POST',{name:'Şube C'},adminCookie)).json()).id;
 assert.equal((await req('admin/objects?officeId='+officeB,'POST',{type:'meeting',name:'Toplantı B',x:0,z:6,rotation:0},adminCookie)).status,200);
 const previewRes=await req('admin/company/preview?officeId='+officeB,'POST',{name:'Şube Teknoloji',templateId:'software'},adminCookie);
 assert.equal(previewRes.status,200);
 const preview=await previewRes.json();
 assert.equal((await req('admin/company/install?officeId='+officeB,'POST',{name:'Şube Teknoloji',templateId:'software',fingerprint:preview.fingerprint,confirm:true},adminCookie)).status,201);
 assert.equal((await req('admin/integrations?officeId='+officeB,'PUT',{enabled:true},adminCookie)).status,200);
 assert.equal((await (await req('state?officeId=default','GET',undefined,adminCookie)).json()).tools.find(x=>x.id==='workspace.export').enabled,false);

 const agentsB=(await (await req('state?officeId='+officeB,'GET',undefined,adminCookie)).json()).agents;
 assert.equal(agentsB.length,4);
 const plannerB=agentsB.find(a=>a.role==='planner').id;
 const makersB=agentsB.filter(a=>a.role==='maker').map(a=>a.id);
 const reviewerB=agentsB.find(a=>a.role==='reviewer').id;

 // Projects + dependencies in both offices.
 const projDef=(await (await req('projects?officeId=default','POST',{name:'Merkez Proje',agents:['atlas','nova','iris']},adminCookie)).json()).id;
 const taskDef=(await (await req('projects/'+projDef+'/tasks?officeId=default','POST',{title:'Merkez Görevi'},adminCookie)).json()).id;
 const projB=(await (await req('projects?officeId='+officeB,'POST',{name:'Şube Proje',agents:[plannerB,...makersB,reviewerB]},adminCookie)).json()).id;
 const taskB1=(await (await req('projects/'+projB+'/tasks?officeId='+officeB,'POST',{title:'Aşama 1'},adminCookie)).json()).id;
 const taskB2=(await (await req('projects/'+projB+'/tasks?officeId='+officeB,'POST',{title:'Aşama 2',depends:[taskB1]},adminCookie)).json()).id;

 // Blocked dependent task rejects run with 409.
 assert.equal((await req(`project-tasks/${taskB2}/run?officeId=${officeB}`,'POST',{expectedJob:null,mode:'autonomous'},adminCookie)).status,409);

 // Cross-office requiredExperts (referencing default 'nova' inside officeB) rejected before submit.
 const badContract={purpose:'Test',requirements:['R1'],acceptanceCriteria:['C1'],requiredExperts:['nova'],deliverables:[{id:'d1',agentId:'nova',format:'markdown',maxBytes:2048}]};
 assert.equal((await req(`project-tasks/${taskB1}/run?officeId=${officeB}`,'POST',{expectedJob:null,mode:'autonomous',contract:badContract},adminCookie)).status,422);

 // Valid autonomous AQE project task run in officeB (demo completes -> Inspector -> accept unlocks taskB2).
 const runB1=await req(`project-tasks/${taskB1}/run?officeId=${officeB}`,'POST',{expectedJob:null,mode:'autonomous'},adminCookie);
 assert.equal(runB1.status,202);
 const jobB1Id=(await runB1.json()).id;
 const inspectB1=await waitJob(jobB1Id,officeB,adminCookie);
 assert.equal(inspectB1.job.status,'completed');
 assert.equal(inspectB1.job.office_id,officeB);
 assert.equal(inspectB1.contract.explicit,false);
 assert.ok(inspectB1.events.some(e=>e.kind==='plan.created'&&e.office_id===officeB));
 assert.ok(inspectB1.events.some(e=>e.kind==='contract.created'&&e.office_id===officeB));
 assert.ok(inspectB1.events.some(e=>e.kind==='review.decision'&&e.office_id===officeB));
 assert.ok(inspectB1.events.some(e=>e.kind==='deliverable.ready'&&e.office_id===officeB));
 assert.ok(inspectB1.usage.length>=4);
 assert.ok(inspectB1.usage.every(u=>agentsB.some(a=>a.id===u.agent)&&u.provider==='demo'));
 assert.ok(inspectB1.profiles.every(p=>p.office_id===officeB));

 // Standalone exported job in officeB + memory transfer + task acceptance unlocking taskB2.
 const expRes=await req('jobs?officeId='+officeB,'POST',{title:'İhracat İşi',agents:[plannerB,makersB[0],reviewerB],mode:'autonomous',exportFile:true},opCookie);
 assert.equal(expRes.status,202);
 const expJobId=(await expRes.json()).id;
 const expInspect=await waitJob(expJobId,officeB,adminCookie);
 assert.equal(expInspect.job.status,'completed');
 assert.ok(expInspect.events.some(e=>e.kind==='artifact.created'));
 assert.equal((await (await req('artifacts?officeId='+officeB,'GET',undefined,adminCookie)).json()).length,1);
 assert.equal((await (await req('artifacts?officeId=default','GET',undefined,adminCookie)).json()).length,0);
 assert.equal((await req('admin/memory?officeId='+officeB,'POST',{title:'Şube Özeti',scope:'workspace',shared:true,sourceJob:jobB1Id},adminCookie)).status,201);

 // Non-admin cannot accept project task (403); admin accept unlocks taskB2.
 assert.equal((await req(`project-tasks/${taskB1}/accept?officeId=${officeB}`,'POST',{job:jobB1Id,confirm:true,confirmDemo:true},opCookie)).status,403);
 assert.equal((await req(`project-tasks/${taskB1}/accept?officeId=${officeB}`,'POST',{job:jobB1Id,confirm:true,confirmDemo:true},adminCookie)).status,200);
 const projsB=await (await req('projects?officeId='+officeB,'GET',undefined,adminCookie)).json();
 assert.equal(projsB[0].tasks.find(x=>x.id===taskB1).status,'done');
 assert.equal(projsB[0].tasks.find(x=>x.id===taskB2).status,'ready');

 // Run default-office job and verify /api/state and /api/admin/dashboard isolation.
 const defRun=await req('jobs?officeId=default','POST',{title:'Merkez İşi',agents:['atlas','nova']},adminCookie);
 assert.equal(defRun.status,202);
 const jobDefId=(await defRun.json()).id;
 await waitJob(jobDefId,'default',adminCookie);

 const stateDef=await (await req('state?officeId=default','GET',undefined,adminCookie)).json();
 const stateB=await (await req('state?officeId='+officeB,'GET',undefined,adminCookie)).json();
 assert.equal(stateDef.jobs.some(j=>j.id===jobDefId),true);
 assert.equal(stateDef.jobs.some(j=>j.id===jobB1Id||j.id===expJobId),false);
 assert.equal(stateB.jobs.some(j=>j.id===jobB1Id),true);
 assert.equal(stateB.jobs.some(j=>j.id===jobDefId),false);
 assert.ok(stateDef.events.every(e=>e.office_id==='default'));
 assert.ok(stateB.events.every(e=>e.office_id===officeB));

 const dashDef=await (await req('admin/dashboard?days=7&officeId=default','GET',undefined,adminCookie)).json();
 const dashB=await (await req('admin/dashboard?days=7&officeId='+officeB,'GET',undefined,adminCookie)).json();
 assert.equal(dashDef.agents.length,3);
 assert.equal(dashB.agents.length,4);
 assert.equal(dashDef.artifacts,0);
 assert.equal(dashB.artifacts,1);
 assert.deepEqual(dashDef.projects.map(p=>p.id),[projDef]);
 assert.deepEqual(dashB.projects.map(p=>p.id),[projB]);

 // Global admin usage remains 409 with explicit officeB, but aggregates workspace usage cleanly on default.
 assert.equal((await req('admin/usage?officeId='+officeB,'GET',undefined,adminCookie)).status,409);
 assert.equal((await (await req('admin/usage','GET',undefined,adminCookie)).json()).liveCallsToday,0);

 // MO-N1 / MO-N2 cross-office & RBAC protections.
 assert.equal((await req(`jobs/${jobDefId}?officeId=${officeB}`,'GET',undefined,adminCookie)).status,404);
 assert.equal((await req(`jobs/${jobB1Id}?officeId=default`,'GET',undefined,adminCookie)).status,404);
 assert.equal((await req(`jobs/${jobDefId}/cancel?officeId=${officeB}`,'POST',{},adminCookie)).status,404);
 assert.equal((await req(`project-tasks/${taskDef}/run?officeId=${officeB}`,'POST',{expectedJob:null},adminCookie)).status,404);
 assert.equal((await req(`project-tasks/${taskDef}/accept?officeId=${officeB}`,'POST',{job:jobDefId,confirm:true,confirmDemo:true},adminCookie)).status,404);
 assert.equal((await req('jobs?officeId='+officeB,'POST',{title:'Yanlış Ofis Ajanı',agents:['atlas']},adminCookie)).status,400);
 assert.equal((await req('admin/memory?officeId='+officeB,'POST',{title:'Çapraz',scope:'workspace',shared:true,sourceJob:jobDefId},adminCookie)).status,400);
 assert.equal((await req('admin/dashboard?officeId='+officeB,'GET',undefined,opCookie)).status,403);
 assert.equal((await req('admin/dashboard?officeId='+officeB,'GET',undefined,viewCookie)).status,403);
 assert.equal((await req('jobs?officeId='+officeB,'POST',{title:'İzinsiz',agents:[plannerB]},viewCookie)).status,403);
 assert.equal((await req(`jobs/${jobB1Id}/cancel?officeId=${officeB}`,'POST',{},viewCookie)).status,403);
 assert.equal((await req(`project-tasks/${taskB2}/run?officeId=${officeB}`,'POST',{expectedJob:null},viewCookie)).status,403);

 // Active execution: officeB hidden from default /api/state, queue budget shared (10), archive blocked while active/queued.
 demoHold=new Promise(r=>releaseHold=r);
 const entered=new Promise(r=>onEnter=r);
 const activeRes=await req('jobs?officeId='+officeB,'POST',{title:'Bekleyen İş',agents:[plannerB]},adminCookie);
 assert.equal(activeRes.status,202);
 const activeJobId=(await activeRes.json()).id;
 await entered;

 const midDef=await (await req('state?officeId=default','GET',undefined,adminCookie)).json();
 const midB=await (await req('state?officeId='+officeB,'GET',undefined,adminCookie)).json();
 assert.equal(midDef.active,null);
 assert.equal(midB.active,activeJobId);
 assert.equal((await req('admin/offices/'+officeB,'PUT',{status:'archived'},adminCookie)).status,409);

 // Fill shared 10-slot queue across both offices, verify 11th rejected with 409 and operator cannot cancel admin's job.
 const queuedIds=[];
 for(let i=0;i<10;i++){
  const oid=i%2===0?'default':officeB;
  const ag=oid==='default'?['atlas']:[plannerB];
  const r=await req('jobs?officeId='+oid,'POST',{title:'Kuyruk '+i,agents:ag},adminCookie);
  assert.equal(r.status,202);
  queuedIds.push([oid,(await r.json()).id]);
 }
 assert.equal((await req('jobs?officeId='+officeB,'POST',{title:'Taşan',agents:[plannerB]},adminCookie)).status,409);
 assert.equal((await req(`jobs/${activeJobId}/cancel?officeId=${officeB}`,'POST',{},opCookie)).status,403);
 assert.equal((await req(`jobs/${activeJobId}/cancel?officeId=${officeB}`,'POST',{},adminCookie)).status,200);
 const midCancelDef=await (await req('state?officeId=default','GET',undefined,adminCookie)).json();
 const midCancelB=await (await req('state?officeId='+officeB,'GET',undefined,adminCookie)).json();
 assert.equal(midCancelDef.cancelling,null);
 assert.equal(midCancelB.cancelling,activeJobId);
 for(const [oid,qid] of queuedIds)assert.equal((await req(`jobs/${qid}/cancel?officeId=${oid}`,'POST',{},adminCookie)).status,200);
 demoHold=null;releaseHold();
 await waitJob(activeJobId,officeB,adminCookie);

 // Idle officeC can be archived, archived officeB blocks job & task writes with 409.
 assert.equal((await req('admin/offices/'+officeC,'PUT',{status:'archived'},adminCookie)).status,200);
 assert.equal((await req('admin/offices/'+officeB,'PUT',{status:'archived'},adminCookie)).status,200);
 assert.equal((await req('jobs?officeId='+officeB,'POST',{title:'Arşivli',agents:[plannerB]},adminCookie)).status,409);
 assert.equal((await req(`project-tasks/${taskB2}/run?officeId=${officeB}`,'POST',{expectedJob:null},adminCookie)).status,409);
 assert.equal((await req(`project-tasks/${taskB2}/accept?officeId=${officeB}`,'POST',{job:jobB1Id,confirm:true,confirmDemo:true},adminCookie)).status,409);
 assert.equal((await req('admin/offices/'+officeB,'PUT',{status:'active'},adminCookie)).status,200);

 // Restart persistence check & zero live calls.
 await stop();await start();const adminAfter=await login('admin');
 const reloadedDashB=await (await req('admin/dashboard?days=7&officeId='+officeB,'GET',undefined,adminAfter)).json();
 assert.equal(reloadedDashB.agents.length,4);
 assert.equal(reloadedDashB.artifacts,1);
 const reloadedInspect=await (await req(`jobs/${jobB1Id}?officeId=${officeB}`,'GET',undefined,adminAfter)).json();
 assert.equal(reloadedInspect.job.status,'completed');
 assert.equal(liveCalls,0);
});

test('workspace-global daily_live_limit (UTC) enforces combined live call quota across offices',async t=>{
 const db=openDb(':memory:');
 t.after(()=>db.close());
 db.exec("UPDATE agents SET provider='codex' WHERE id IN ('atlas','nova') AND office_id='default'");
 const officeB=createOffice(db,{name:'Şube Limit'},admin).id;
 const deskB1=saveObject(db,{type:'desk',name:'L1',x:-8,z:-6,rotation:0},undefined,officeB);
 const deskB2=saveObject(db,{type:'desk',name:'L2',x:8,z:-6,rotation:0},undefined,officeB);
 const mockMeta={list:()=>[{id:'codex'},{id:'demo'}],ready:()=>true};
 const agB1=saveAgent(db,{name:'L1 Ajan',role:'planner',provider:'codex',desk:deskB1,department:'Strateji'},undefined,mockMeta,officeB);
 const agB2=saveAgent(db,{name:'L2 Ajan',role:'reviewer',provider:'codex',desk:deskB2,department:'Kalite'},undefined,mockMeta,officeB);

 const ops=createOperations(db);
 ops.setLimit(3);
 let calls=0;
 const wf=createWorkforce(db,{ready:()=>true,run:async(_id,req)=>{calls++;req.onUsage({input:5,output:3});return 'tamam';}},{delay:0,operations:ops});

 const jDef=wf.submit({title:'Def Live',agents:['atlas','nova'],confirmLive:true},admin,null,DEFAULT_OFFICE_ID);
 await jDef.done;
 assert.equal(db.prepare('SELECT status FROM jobs WHERE id=?').get(jDef.id).status,'completed');
 assert.equal(ops.summary().liveCallsToday,2);

 // AQE-11 submit-time reservation rejects 2-agent live submit when only 1 shared UTC call remains.
 assert.throws(()=>wf.submit({title:'OfficeB Live Over',agents:[agB1,agB2],confirmLive:true},admin,null,officeB),{status:429});
 assert.equal(db.prepare('SELECT count(*) n FROM jobs WHERE office_id=?').get(officeB).n,0);
 assert.equal(calls,2);

 const jB=wf.submit({title:'OfficeB Live 1',agents:[agB1],confirmLive:true},admin,null,officeB);
 await jB.done;
 assert.equal(calls,3);
 assert.equal(db.prepare('SELECT status FROM jobs WHERE id=?').get(jB.id).status,'completed');
 assert.equal(ops.summary().liveCallsToday,3);
 assert.throws(()=>wf.submit({title:'OfficeB Exhausted',agents:[agB2],confirmLive:true},admin,null,officeB),{status:429});
 assert.equal(db.prepare('SELECT count(*) n FROM jobs WHERE office_id=?').get(officeB).n,1);
});

test('restart marks in-flight second-office jobs as interrupted without leaking across offices',t=>{
 const dir=mkdtempSync(join(tmpdir(),'syntagma-mo07-restart-'));
 let db=null;
 t.after(()=>{try{db?.close();}catch{}rmSync(dir,{recursive:true,force:true});});
 const file=join(dir,'restart.sqlite');
 db=openDb(file);
 const officeB=createOffice(db,{name:'Şube R'},admin).id;
 const d=saveObject(db,{type:'desk',name:'DR',x:-8,z:-6,rotation:0},undefined,officeB);
 const ag=saveAgent(db,{name:'AR',role:'maker',provider:'demo',desk:d,department:'Üretim'},undefined,{list:()=>[{id:'demo'}],ready:()=>true},officeB);
 db.prepare("INSERT INTO jobs(id,title,status,created,owner,office_id) VALUES('jb-run','Koşan','running',100,'admin',?)").run(officeB);
 db.prepare("INSERT INTO jobs(id,title,status,created,owner,office_id) VALUES('jb-q','Kuyruk','queued',101,'admin',?)").run(officeB);
 db.prepare("INSERT INTO usage_log(id,job,agent,provider,live,status,created,office_id) VALUES('u-run','jb-run',?,'demo',0,'started',100,?)").run(ag,officeB);
 db.close();

 db=openDb(file);
 assert.equal(db.prepare('SELECT status FROM jobs WHERE id=? AND office_id=?').get('jb-run',officeB).status,'interrupted');
 assert.equal(db.prepare('SELECT status FROM jobs WHERE id=? AND office_id=?').get('jb-q',officeB).status,'interrupted');
 assert.equal(db.prepare('SELECT status FROM usage_log WHERE id=? AND office_id=?').get('u-run',officeB).status,'interrupted');
 assert.equal(db.prepare('SELECT count(*) n FROM jobs WHERE office_id=?').get(DEFAULT_OFFICE_ID).n,0);
});
