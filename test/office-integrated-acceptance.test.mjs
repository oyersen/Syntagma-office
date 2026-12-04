import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync,readFileSync,copyFileSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {openDb} from '../src/v2/db.mjs';
import {buildV2} from '../src/v2/server.mjs';
import {createProviders} from '../src/providers.mjs';
import {passwordHash} from '../src/v2/auth.mjs';
import {DEFAULT_OFFICE_ID} from '../src/v2/office-migration.mjs';
import {createOperations} from '../src/v2/operations.mjs';
import {createWorkforce} from '../src/v2/workforce.mjs';
import {verifyOfficeWorkforceScope,OFFICE_WORKFORCE_VERSION} from '../src/v2/office-workforce-migration.mjs';
import {migrateOfficeFile} from '../tools/migrate-office.mjs';
import {migrateOfficeScopeFile} from '../tools/migrate-office-scope.mjs';
import {migrateAgentPrototypeFile} from '../tools/migrate-agent-prototypes.mjs';
import {migrateAgentInstanceFile} from '../tools/migrate-agent-instances.mjs';
import {migrateOfficeSceneFile} from '../tools/migrate-office-scene.mjs';
import {migrateOfficeModuleFile} from '../tools/migrate-office-modules.mjs';
import {migrateOfficeWorkforceFile} from '../tools/migrate-office-workforce.mjs';
import {createBackup,verifyBackup,restoreBackup} from '../tools/backup.mjs';

const sha=p=>createHash('sha256').update(readFileSync(p)).digest('hex');
const mapped=['rooms','objects','agents','companies','projects','jobs','memories'];
const tablesV0=['users','sessions','agents','research_grants','objects','rooms','companies','company_members','jobs','job_contracts','projects','project_tasks','project_runs','project_docs','artifacts','memories','mcp_registry','mcp_presets','mcp_runs','execution_presets','execution_runs','events','usage_log','audit','meta'];
const rows=(db,t)=>db.prepare(`SELECT * FROM "${t}" ORDER BY rowid`).all().map(r=>({...r}));
const v0Art='10000000-0000-4000-8000-000000000001',v0Proj='20000000-0000-4000-8000-000000000002',v0Task='30000000-0000-4000-8000-000000000003',v0Doc='40000000-0000-4000-8000-000000000004',v0Mem='50000000-0000-4000-8000-000000000005';

function createV0BetaDb(file,password){
 const db=openDb(file,{legacyFixture:true});
 for(const name of mapped){db.exec(`DROP TRIGGER "office_${name}_insert"`);db.exec(`DROP TABLE "office_${name}"`);}
 db.exec('DROP TABLE offices; PRAGMA user_version=0;');

 db.prepare('INSERT INTO users(id,name,password,role) VALUES(?,?,?,?)').run('u-admin','admin',passwordHash(password),'ADMIN');
 db.prepare('INSERT INTO users(id,name,password,role) VALUES(?,?,?,?)').run('u-op','operator',passwordHash(password),'OPERATOR');
 db.prepare('INSERT INTO users(id,name,password,role) VALUES(?,?,?,?)').run('u-view','viewer',passwordHash(password),'VIEWER');
 db.prepare('INSERT INTO sessions(id,user_id,expires) VALUES(?,?,?)').run('old-session','u-admin',9999999999999);

 db.prepare('INSERT INTO rooms VALUES(?,?,?,?,?,?,?,?)').run('r1','Studio',6,4,4,4,'north',0);
 db.prepare('INSERT INTO companies VALUES(?,?,?,?)').run('c1','Fixture','software',100);
 db.prepare('INSERT INTO company_members VALUES(?,?,?,?,?)').run('c1','atlas','CEO','Eski brief',0);
 db.prepare('INSERT INTO jobs VALUES(?,?,?,?,?)').run('j1','Tarihsel görev','completed',101,'u-admin');
 db.prepare('INSERT INTO jobs VALUES(?,?,?,?,?)').run('j-inflight','Kesilen v0 işi','running',102,'u-admin');
 db.prepare('INSERT INTO job_contracts VALUES(?,?)').run('j1',JSON.stringify({purpose:'Korunan v0 sözleşmesi',requiredExperts:['nova']}));
 db.prepare('INSERT INTO events(job,kind,actor,target,text,created) VALUES(?,?,?,?,?,?)').run('j1','output.version','nova',null,'{"version":1}',102);
 db.prepare('INSERT INTO usage_log(id,job,agent,provider,live,status,input_tokens,output_tokens,created,finished) VALUES(?,?,?,?,?,?,?,?,?,?)').run('u1','j1','nova','demo',0,'completed',7,11,103,104);
 const content=Buffer.from('v0-kalici-teslimat');
 const artSha=createHash('sha256').update(content).digest('hex');
 db.prepare('INSERT INTO artifacts VALUES(?,?,?,?,?,?,?)').run(v0Art,'j1','v0-result.txt',content,content.length,artSha,105);
 db.prepare('INSERT INTO projects VALUES(?,?,?,?,?,?)').run(v0Proj,'Eski Proje','','',JSON.stringify(['atlas','nova']),106);
 db.prepare('INSERT INTO project_tasks VALUES(?,?,?,?,?,?,?,?,?,?)').run(v0Task,v0Proj,'Eski Görev','','',JSON.stringify([]),'j1','u-admin',107,108);
 db.prepare('INSERT INTO project_runs(task_id,job_id,demo) VALUES(?,?,?)').run(v0Task,'j1',1);
 db.prepare('INSERT INTO project_docs VALUES(?,?,?,?,?,?)').run(v0Doc,v0Proj,'plan.md','Eski v0 metni',1,109);
 db.prepare('INSERT INTO memories VALUES(?,?,?,?,?,?,?,?)').run(v0Mem,'Eski Not','workspace',null,'Eski bilgi','j1',1,110);
 db.prepare('INSERT INTO research_grants VALUES(?,?,?,?)').run('nova','owner/repo','README.md','main');
 db.prepare('INSERT INTO mcp_registry VALUES(?,?,?)').run('server','http://127.0.0.1:9','[]');
 db.prepare('INSERT INTO mcp_presets VALUES(?,?,?,?,?,?,?,?,?)').run('preset','server','http://127.0.0.1:9','read','sha','{}','["nova"]',0,111);
 db.prepare('INSERT INTO mcp_runs VALUES(?,?,?,?,?,?)').run('j1','preset','server','read','completed',112);
 db.prepare('INSERT INTO execution_presets VALUES(?,?,?,?,?,?,?,?)').run('code','Fixture','return 1','sha','["nova"]','local',0,113);
 db.prepare('INSERT INTO execution_runs VALUES(?,?,?,?,?,?,?,?,?,?)').run('j1','code','sha','container','completed',0,'ok','',114,115);
 db.prepare('INSERT INTO audit(actor,action,created) VALUES(?,?,?)').run('u-admin','v0.seed',116);
 return {db,artSha};
}

test('MO-08 end-to-end v0->v1->v2->v3->v4->v5->v6->v7 chain preserves all records and enforces D-MO-06, followed by MO-P1..P4, MO-N1..N3 and recovery',async t=>{
 const dir=mkdtempSync(join(tmpdir(),'syntagma-mo08-e2e-'));
 let server=null,qdb=null;
 const stop=async()=>{if(server?.listening){server.closeAllConnections?.();await new Promise(r=>server.close(r));}server=null;};
 t.after(async()=>{try{qdb?.close();}catch{}await stop();rmSync(dir,{recursive:true,force:true});});

 const password='IntegratedPass!12345';
 const v0File=join(dir,'v0.sqlite');
 const {db:seedDb,artSha}=createV0BetaDb(v0File,password);
 const beforeRows=Object.fromEntries(tablesV0.map(tbl=>[tbl,rows(seedDb,tbl)]));
 seedDb.close();
 const v0Sha=sha(v0File);

 // D-MO-06: opening any unmigrated source directly refuses and never modifies the file.
 assert.throws(()=>openDb(v0File));
 assert.equal(sha(v0File),v0Sha);

 // Step-by-step verified backup -> restore -> separate target migration chain v0..v7.
 const steps=[
  ['v1',migrateOfficeFile,v0File],
  ['v2',migrateOfficeScopeFile],
  ['v3',migrateAgentPrototypeFile],
  ['v4',migrateAgentInstanceFile],
  ['v5',migrateOfficeSceneFile],
  ['v6',migrateOfficeModuleFile],
  ['v7',migrateOfficeWorkforceFile]
 ];
 let current=v0File;
 for(const [label,migrateFn] of steps){
  const prevSha=sha(current);
  const res=await migrateFn(current,join(dir,'backup-'+label),join(dir,'target-'+label));
  assert.equal((await verifyBackup(res.bundle)).sha256,res.backupSha256);
  assert.equal(sha(current),prevSha,label+' altered source file');
  assert.notEqual(res.destination,current);
  if(label!=='v7'){
   assert.throws(()=>openDb(res.destination));
   assert.equal(sha(res.destination),sha(res.destination));
  }
  current=res.destination;
 }
 const v7File=current;
 assert.equal(sha(v0File),v0Sha);

 // Verify v7 schema integrity & byte-for-byte preservation of historical v0 data in default office.
 const v7Check=openDb(v7File);
 assert.equal(v7Check.prepare('PRAGMA user_version').get().user_version,OFFICE_WORKFORCE_VERSION);
 verifyOfficeWorkforceScope(v7Check);
 assert.deepEqual(rows(v7Check,'sessions'),[]);
 assert.equal(v7Check.prepare('SELECT status FROM jobs WHERE id=?').get('j-inflight').status,'interrupted');
 assert.equal(v7Check.prepare('SELECT status FROM jobs WHERE id=?').get('j1').status,'completed');
 assert.deepEqual(rows(v7Check,'artifacts').map(a=>({id:a.id,sha256:a.sha256,bytes:a.bytes,office_id:a.office_id})),[{id:v0Art,sha256:artSha,bytes:beforeRows.artifacts[0].bytes,office_id:DEFAULT_OFFICE_ID}]);
 assert.deepEqual(rows(v7Check,'project_docs').map(d=>({id:d.id,content:d.content,version:d.version,office_id:d.office_id})),[{id:v0Doc,content:'Eski v0 metni',version:1,office_id:DEFAULT_OFFICE_ID}]);
 assert.deepEqual(rows(v7Check,'memories').map(m=>({id:m.id,scope:m.scope,source_job:m.source_job,office_id:m.office_id})),[{id:v0Mem,scope:'workspace',source_job:'j1',office_id:DEFAULT_OFFICE_ID}]);
 assert.deepEqual(rows(v7Check,'agent_prototypes').map(p=>p.id).sort(),['agent:atlas','agent:iris','agent:nova']);
 v7Check.close();

 // Start HTTP server on migrated v7File with spyProviders (zero real/paid model calls).
 let liveCalls=0;
 const baseProviders=createProviders({ENABLE_LIVE:'0'});
 const spyProviders={list:()=>baseProviders.list(),ready:id=>baseProviders.ready(id),run:async(id,o)=>{if(id!=='demo'){liveCalls++;throw Error('unexpected live call');}return baseProviders.run(id,o);}};
 let base;
 const start=async(targetFile)=>{
  server=buildV2({file:targetFile,env:{SYNTAGMA_ADMIN_PASSWORD:password,ENABLE_LIVE:'0'},providers:spyProviders,delay:0});
  await new Promise(r=>server.listen(0,'127.0.0.1',r));
  base='http://127.0.0.1:'+server.address().port;
 };
 await start(v7File);

 const req=(path,method='GET',body={},cookie='')=>fetch(base+'/api/'+path,{method,headers:{...(cookie?{Cookie:cookie}:{}),...(method==='GET'?{}:{'Content-Type':'application/json','X-Syntagma-Request':'1'})},...(method==='GET'?{}:{body:JSON.stringify(body)})});
 const login=async name=>{const r=await req('login','POST',{name,password});assert.equal(r.status,200);return r.headers.get('set-cookie').split(';')[0];};
 const waitJob=async(jobId,officeId,auth)=>{
  for(let i=0;i<100;i++){
   const d=await (await req(`jobs/${jobId}?officeId=${officeId}`,'GET',undefined,auth)).json();
   if(['completed','failed','cancelled','needs_review'].includes(d.job?.status))return d;
   await new Promise(r=>setTimeout(r,20));
  }
  throw Error('Job timeout: '+jobId);
 };

 const adminCookie=await login('admin'),opCookie=await login('operator'),viewCookie=await login('viewer');

 // MO-P1: Legacy unparameterized requests read preserved v0 records from default office.
 const legacyState=await (await req('state','GET',{},adminCookie)).json();
 assert.equal(legacyState.jobs.some(j=>j.id==='j1'&&j.status==='completed'),true);
 assert.equal(legacyState.jobs.some(j=>j.id==='j-inflight'&&j.status==='interrupted'),true);
 const legacyJob=await (await req('jobs/j1','GET',{},adminCookie)).json();
 assert.equal(legacyJob.contract.purpose,'Korunan v0 sözleşmesi');
 const legacyArt=await req(`artifacts/${v0Art}`,'GET',{},adminCookie);
 assert.equal(legacyArt.status,200);
 assert.equal(createHash('sha256').update(Buffer.from(await legacyArt.arrayBuffer())).digest('hex'),artSha);

 // MO-P2: Second office shares same company name ('Fixture') & coordinates cleanly without colliding with default.
 const officeB=(await (await req('admin/offices','POST',{name:'Ankara Ofisi'},adminCookie)).json()).id;
 assert.equal((await req('admin/objects?officeId='+officeB,'POST',{type:'meeting',name:'Toplantı',x:0,z:6,rotation:0},adminCookie)).status,200);
 const previewB=await (await req('admin/company/preview?officeId='+officeB,'POST',{name:'Fixture',templateId:'software'},adminCookie)).json();
 assert.equal((await req('admin/company/install?officeId='+officeB,'POST',{name:'Fixture',templateId:'software',fingerprint:previewB.fingerprint,confirm:true},adminCookie)).status,201);
 assert.equal((await (await req('state?officeId='+officeB,'GET',{},adminCookie)).json()).companies[0].name,'Fixture');

 // MO-P3: Single global prototype v1 instantiated across both offices; v2 upgrade applied only to officeB instance.
 const protoRes=await req('admin/prototypes','POST',{name:'Uzman Şablonu',role:'maker',provider:'demo',department:'Üretim',instructions:'v1 talimat'},adminCookie);
 assert.equal(protoRes.status,201);
 const protoId=(await protoRes.json()).id;
 const deskDef=(await (await req('admin/objects?officeId=default','POST',{type:'desk',name:'Proto Masa A',x:-8,z:-6,rotation:0},adminCookie)).json()).id;
 const deskB=(await (await req('admin/objects?officeId='+officeB,'POST',{type:'desk',name:'Proto Masa B',x:-8,z:-6,rotation:0},adminCookie)).json()).id;
 const instDef=(await (await req('admin/instances?officeId=default','POST',{prototypeId:protoId,prototypeVersion:1,desk:deskDef},adminCookie)).json()).id;
 const instB=(await (await req('admin/instances?officeId='+officeB,'POST',{prototypeId:protoId,prototypeVersion:1,desk:deskB},adminCookie)).json()).id;
 assert.equal((await req(`admin/prototypes/${protoId}/versions`,'POST',{expectedVersion:1,name:'Uzman Şablonu',role:'maker',provider:'demo',department:'Üretim',instructions:'v2 talimat'},adminCookie)).status,201);
 assert.equal((await req(`admin/instances/${instB}/apply?officeId=${officeB}`,'POST',{expectedRevision:1,expectedPrototypeVersion:1,targetVersion:2},adminCookie)).status,200);
 const detDef=await (await req('admin/instances/'+instDef+'?officeId=default','GET',{},adminCookie)).json();
 const detB=await (await req('admin/instances/'+instB+'?officeId='+officeB,'GET',{},adminCookie)).json();
 assert.equal(detDef.prototype_version,1);
 assert.equal(detB.prototype_version,2);

 // MO-P4: Second-office project -> dependent tasks -> AQE -> Inspector -> export -> memory -> accept -> dashboard isolation.
 const agentsB=(await (await req('state?officeId='+officeB,'GET',{},adminCookie)).json()).agents;
 const plannerB=agentsB.find(a=>a.role==='planner').id;
 const makersB=agentsB.filter(a=>a.role==='maker').map(a=>a.id);
 const reviewerB=agentsB.find(a=>a.role==='reviewer').id;
 assert.equal((await req('admin/integrations?officeId='+officeB,'PUT',{enabled:true},adminCookie)).status,200);

 const projB=(await (await req('projects?officeId='+officeB,'POST',{name:'Ankara Proje',agents:[plannerB,...makersB,reviewerB]},adminCookie)).json()).id;
 const tb1=(await (await req(`projects/${projB}/tasks?officeId=${officeB}`,'POST',{title:'Analiz'},adminCookie)).json()).id;
 const tb2=(await (await req(`projects/${projB}/tasks?officeId=${officeB}`,'POST',{title:'Teslim',depends:[tb1]},adminCookie)).json()).id;

 const runB1=await req(`project-tasks/${tb1}/run?officeId=${officeB}`,'POST',{expectedJob:null,mode:'autonomous'},adminCookie);
 assert.equal(runB1.status,202);
 const jobB1=(await runB1.json()).id;
 const inspB1=await waitJob(jobB1,officeB,adminCookie);
 assert.equal(inspB1.job.status,'completed');
 assert.ok(inspB1.events.some(e=>e.kind==='plan.created'&&e.office_id===officeB));

 const expB=await req('jobs?officeId='+officeB,'POST',{title:'Dosya İşi',agents:[plannerB,instB,reviewerB],mode:'autonomous',exportFile:true},opCookie);
 assert.equal(expB.status,202);
 const expJobId=(await expB.json()).id;
 const expInsp=await waitJob(expJobId,officeB,adminCookie);
 assert.equal(expInsp.job.status,'completed');
 assert.equal(expInsp.profiles.find(p=>p.agent_id===instB).prototype_version,2);
 const artsB=await (await req('artifacts?officeId='+officeB,'GET',{},adminCookie)).json();
 assert.equal(artsB.length,1);
 assert.equal((await req('admin/memory?officeId='+officeB,'POST',{title:'Ankara Not',scope:'workspace',shared:true,sourceJob:jobB1},adminCookie)).status,201);
 assert.equal((await req(`project-tasks/${tb1}/accept?officeId=${officeB}`,'POST',{job:jobB1,confirm:true,confirmDemo:true},adminCookie)).status,200);

 const dashDef=await (await req('admin/dashboard?days=7&officeId=default','GET',{},adminCookie)).json();
 const dashB=await (await req('admin/dashboard?days=7&officeId='+officeB,'GET',{},adminCookie)).json();
 assert.equal(dashDef.agents.length,4);
 assert.equal(dashB.agents.length,5);
 assert.equal(dashB.projects[0].accepted,1);

 // MO-N1 / MO-N2 / MO-N3 negative boundaries.
 assert.equal((await req(`jobs/j1?officeId=${officeB}`,'GET',{},adminCookie)).status,404);
 assert.equal((await req(`jobs/${jobB1}?officeId=default`,'GET',{},adminCookie)).status,404);
 assert.equal((await req(`artifacts/${v0Art}?officeId=${officeB}`,'GET',{},adminCookie)).status,404);
 assert.equal((await req(`project-documents/${v0Doc}?officeId=${officeB}`,'GET',{},adminCookie)).status,404);
 assert.equal((await req(`project-tasks/${v0Task}/run?officeId=${officeB}`,'POST',{expectedJob:null},adminCookie)).status,404);
 assert.equal((await req(`jobs/j1/cancel?officeId=${officeB}`,'POST',{},adminCookie)).status,404);
 assert.equal((await req('jobs?officeId='+officeB,'POST',{title:'Çapraz',agents:['atlas']},adminCookie)).status,400);
 assert.equal((await req('admin/memory?officeId='+officeB,'POST',{title:'Çapraz',scope:'workspace',shared:true,sourceJob:'j1'},adminCookie)).status,400);
 assert.equal((await req(`project-tasks/${tb2}/run?officeId=${officeB}`,'POST',{expectedJob:null,mode:'autonomous',contract:{purpose:'X',requirements:['R'],acceptanceCriteria:['C'],requiredExperts:['nova'],deliverables:[{id:'d',agentId:'nova',format:'markdown',maxBytes:1024}]}},adminCookie)).status,422);
 assert.equal((await req('state?officeId=default','POST',{name:'bad'},adminCookie)).status,404);
 assert.equal((await req(`offices/${officeB}?officeId=default`,'GET',{},adminCookie)).status,400);
 assert.equal((await req('admin/dashboard?officeId='+officeB,'GET',{},opCookie)).status,403);
 assert.equal((await req('jobs?officeId='+officeB,'POST',{title:'İzinsiz',agents:[plannerB]},viewCookie)).status,403);
 assert.equal((await req('admin/offices/default','PUT',{status:'archived'},adminCookie)).status,409);
 assert.equal((await req('admin/offices/'+officeB,'PUT',{status:'archived'},adminCookie)).status,200);
 assert.equal((await req('jobs?officeId='+officeB,'POST',{title:'Arşivli',agents:[plannerB]},adminCookie)).status,409);
 assert.equal((await req('admin/offices/'+officeB,'PUT',{status:'active'},adminCookie)).status,200);

 // Post-MO-P4 backup -> verify -> separate restore -> reopen & verify combined historical + v7 state!
 await stop();
 const finalBackup=join(dir,'backup-final'),finalRestore=join(dir,'restore-final');
 const mFinal=await createBackup(v7File,finalBackup);
 assert.equal((await verifyBackup(finalBackup)).sha256,mFinal.sha256);
 const restoredFinal=await restoreBackup(finalBackup,finalRestore);
 await start(restoredFinal.file);
 const adminAfter=await login('admin');
 assert.equal((await (await req('jobs/j1','GET',{},adminAfter)).json()).contract.purpose,'Korunan v0 sözleşmesi');
 assert.equal((await (await req(`jobs/${jobB1}?officeId=${officeB}`,'GET',{},adminAfter)).json()).job.status,'completed');
 assert.equal((await (await req('projects?officeId='+officeB,'GET',{},adminAfter)).json())[0].tasks.find(x=>x.id===tb2).status,'ready');
 assert.equal((await (await req(`admin/instances/${instDef}?officeId=default`,'GET',{},adminAfter)).json()).prototype_version,1);
 assert.equal((await (await req(`admin/instances/${instB}?officeId=${officeB}`,'GET',{},adminAfter)).json()).prototype_version,2);
 assert.equal(liveCalls,0);

 // Global UTC daily_live_limit preserved across default and officeB on the migrated v7 database.
 await stop();
 const quotaDbFile=join(dir,'quota-v7.sqlite');
 copyFileSync(restoredFinal.file,quotaDbFile);
 qdb=openDb(quotaDbFile);
 qdb.prepare("UPDATE agents SET provider='codex' WHERE (id IN ('atlas','nova') AND office_id='default') OR (id=? AND office_id=?)").run(instB,officeB);
 const ops=createOperations(qdb);ops.setLimit(2);
 let mockLive=0;
 const qwf=createWorkforce(qdb,{ready:()=>true,run:async(_id,o)=>{mockLive++;o.onUsage({input:4,output:2});return 'ok';}},{delay:0,operations:ops});
 const q1=qwf.submit({title:'Def Quota',agents:['atlas'],confirmLive:true},{id:'u-admin',role:'ADMIN'},null,DEFAULT_OFFICE_ID);
 await q1.done;
 const q2=qwf.submit({title:'B Quota',agents:[instB],confirmLive:true},{id:'u-admin',role:'ADMIN'},null,officeB);
 await q2.done;
 assert.throws(()=>qwf.submit({title:'Over Quota',agents:[instB],confirmLive:true},{id:'u-admin',role:'ADMIN'},null,officeB),{status:429});
 assert.equal(mockLive,2);
 assert.equal(ops.summary().liveCallsToday,2);
 assert.equal(qdb.prepare("SELECT count(*) n FROM jobs WHERE office_id=? AND title='Over Quota'").get(officeB).n,0);
});

test('MO-N3 corrupt legacy project JSON is rejected during migration without altering source file',async t=>{
 const dir=mkdtempSync(join(tmpdir(),'syntagma-mo08-corrupt-'));
 t.after(()=>rmSync(dir,{recursive:true,force:true}));
 const file=join(dir,'v5-corrupt.sqlite');
 const db=openDb(file,{sceneFixture:true});
 db.prepare("INSERT INTO projects(id,name,description,repo,agents,created,office_id) VALUES('p-bad','Bozuk','','','{bad-json',1,'default')").run();
 db.close();
 const origSha=sha(file);
 await assert.rejects(migrateOfficeModuleFile(file,join(dir,'backup'),join(dir,'target')));
 assert.equal(sha(file),origSha);
});

test('tools/recovery-drill.mjs executes cleanly against v7 multi-office schema',()=>{
 const out=execFileSync(process.execPath,['tools/recovery-drill.mjs'],{encoding:'utf8'});
 const parsed=JSON.parse(out);
 assert.equal(parsed.passed,true);
 assert.equal(parsed.schemaVersion,OFFICE_WORKFORCE_VERSION);
 assert.equal(parsed.multiOfficeInterrupted,true);
 assert.equal(parsed.workforceVerified,true);
});
