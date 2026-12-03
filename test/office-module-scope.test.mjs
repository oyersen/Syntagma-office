import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync,readFileSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {createHash} from 'node:crypto';
import {createServer as createHttpServer} from 'node:http';
import {DatabaseSync} from 'node:sqlite';
import {openDb} from '../src/v2/db.mjs';
import {DEFAULT_OFFICE_ID} from '../src/v2/office-migration.mjs';
import {createOffice} from '../src/v2/office-scope.mjs';
import {migrateOfficeModuleScope,verifyOfficeModuleScope,OFFICE_MODULE_VERSION} from '../src/v2/office-module-migration.mjs';
import {migrateOfficeModuleFile} from '../tools/migrate-office-modules.mjs';
import {verifyBackup} from '../tools/backup.mjs';
import {saveObject,saveAgent,remove} from '../src/v2/registry.mjs';
import {previewCompany,installCompany} from '../src/v2/company.mjs';
import {createProjects} from '../src/v2/projects.mjs';
import {createMemory} from '../src/v2/memory.mjs';
import {createIntegrations} from '../src/v2/integrations.mjs';
import {createResearch} from '../src/v2/github-research.mjs';
import {createMcp} from '../src/v2/mcp.mjs';
import {createExecution} from '../src/v2/execution.mjs';
import {createWorkforce} from '../src/v2/workforce.mjs';
import {dashboard} from '../src/v2/dashboard.mjs';
import {buildV2} from '../src/v2/server.mjs';

const admin={id:'admin',role:'ADMIN'};
const providers={list:()=>[{id:'demo'}],ready:()=>true,run:async()=>'[SİMÜLASYON] Tamamlandı'};
const sha=file=>createHash('sha256').update(readFileSync(file)).digest('hex');
const rows=(db,table)=>db.prepare(`SELECT * FROM ${table} ORDER BY rowid`).all().map(r=>({...r}));
const sourceSpec={repo:'owner/repo',path:'README.md',ref:'a'.repeat(40)};

test('MO-06 v5 backup to separate v6 target migrates canonical relations, rollback, corrupt ref guard and idempotency',async t=>{
 const dir=mkdtempSync(join(tmpdir(),'syntagma-mo06-mig-')),file=join(dir,'v5.sqlite');
 t.after(()=>rmSync(dir,{recursive:true,force:true}));
 const source=openDb(file,{sceneFixture:true});
 const other=createOffice(source,{name:'İkinci'},admin).id;
 source.prepare('INSERT INTO jobs(id,title,status,created,owner) VALUES(?,?,?,?,?)').run('j1','Tarihsel','completed',1,'owner');
 source.prepare('INSERT INTO events(job,kind,text,created) VALUES(?,?,?,?)').run('j1','deliverable.ready','Onaylı teslim',2);
 source.prepare('INSERT INTO job_contracts(job,contract) VALUES(?,?)').run('j1','{"requiredExperts":["nova"]}');
 source.prepare('INSERT INTO usage_log(id,job,agent,provider,live,status,input_tokens,output_tokens,created) VALUES(?,?,?,?,?,?,?,?,?)').run('u1','j1','nova','demo',0,'completed',2,3,3);
 const bytes=Buffer.from('tarihsel artifact');
 source.prepare('INSERT INTO artifacts(id,job,filename,content,bytes,sha256,created) VALUES(?,?,?,?,?,?,?)').run('a1','j1','out.txt',bytes,bytes.length,createHash('sha256').update(bytes).digest('hex'),4);
 source.prepare('INSERT INTO companies(id,name,name_key,template_id,created,office_id) VALUES(?,?,?,?,?,?)').run('c1','Merkez A.Ş.','merkez a.ş.','software',5,DEFAULT_OFFICE_ID);
 source.prepare('INSERT INTO company_members(company_id,agent_id,title,brief,position,office_id) VALUES(?,?,?,?,?,?)').run('c1','atlas','CEO','Brief',0,DEFAULT_OFFICE_ID);
 source.prepare('INSERT INTO projects(id,name,description,repo,agents,created) VALUES(?,?,?,?,?,?)').run('p1','Eski Proje','','owner/repo',JSON.stringify(['atlas','nova']),6);
 source.prepare('INSERT INTO project_tasks(id,project_id,title,description,milestone,depends,accepted_job,accepted_by,accepted_at,created) VALUES(?,?,?,?,?,?,?,?,?,?)').run('t1','p1','Faz 1','','','[]','j1','owner',7,7);
 source.prepare('INSERT INTO project_tasks(id,project_id,title,description,milestone,depends,created) VALUES(?,?,?,?,?,?,?)').run('t2','p1','Faz 2','','',JSON.stringify(['t1']),8);
 source.prepare('INSERT INTO project_runs(task_id,job_id,demo) VALUES(?,?,?)').run('t1','j1',1);
 source.prepare('INSERT INTO project_docs(id,project_id,path,content,version,updated) VALUES(?,?,?,?,?,?)').run('d1','p1','README.md','Doküman',1,9);
 source.prepare('INSERT INTO memories(id,title,scope,scope_id,content,source_job,version,updated) VALUES(?,?,?,?,?,?,?,?)').run('m1','Ortak','workspace',null,'Workspace not','j1',1,10);
 source.prepare('INSERT INTO research_grants(agent_id,repo,path,ref) VALUES(?,?,?,?)').run('nova',sourceSpec.repo,sourceSpec.path,sourceSpec.ref);
 source.prepare('INSERT INTO mcp_presets(id,server_id,endpoint,tool,fingerprint,args,agents,enabled,created) VALUES(?,?,?,?,?,?,?,?,?)').run('mp1','local','http://127.0.0.1:9000/mcp','lookup','fp','{}','["nova"]',1,11);
 source.prepare('INSERT INTO mcp_runs(job,preset,server_id,tool,status,created) VALUES(?,?,?,?,?,?)').run('j1','mp1','local','lookup','completed',12);
 source.prepare('INSERT INTO execution_presets(id,title,code,sha,agents,image,enabled,created) VALUES(?,?,?,?,?,?,?,?)').run('ep1','Kod','return 1','sha','["nova"]','img',1,13);
 source.prepare('INSERT INTO execution_runs(job,preset,sha,container,status,exit_code,stdout,stderr,created,finished) VALUES(?,?,?,?,?,?,?,?,?,?)').run('j1','ep1','sha','c','completed',0,'ok','',14,15);
 const preserved=['offices','objects','rooms','agents','companies','company_members','projects','project_tasks','project_docs','memories','artifacts','research_grants','mcp_presets','mcp_runs','execution_presets','execution_runs','jobs','job_contracts','project_runs','events','usage_log','audit','job_agent_snapshots'];
 const before=Object.fromEntries(preserved.map(x=>[x,rows(source,x)]));

 assert.throws(()=>migrateOfficeModuleScope(source,{beforeCommit:()=>{throw Error('sentetik kesinti');}}),/sentetik kesinti/);
 assert.equal(source.prepare('PRAGMA user_version').get().user_version,5);
 assert.equal(source.prepare("SELECT 1 FROM sqlite_master WHERE name IN ('project_agents','task_dependencies') OR name GLOB 'mo06_*' LIMIT 1").get(),undefined);

 source.exec('CREATE TABLE project_agents(id TEXT)');
 assert.throws(()=>migrateOfficeModuleScope(source),/kısmi şema/);
 source.exec('DROP TABLE project_agents');

 source.prepare("UPDATE projects SET agents='[\"missing\"]' WHERE id='p1'").run();
 assert.throws(()=>migrateOfficeModuleScope(source),/çözülemeyen veya çapraz ofis proje ajanı/);
 source.prepare("UPDATE projects SET agents=? WHERE id='p1'").run(JSON.stringify(['atlas','nova']));

 source.prepare("UPDATE project_tasks SET depends='[\"missing\"]' WHERE id='t2'").run();
 assert.throws(()=>migrateOfficeModuleScope(source),/çözülemeyen veya çapraz ofis görev bağımlılığı/);
 source.prepare("UPDATE project_tasks SET depends=? WHERE id='t2'").run(JSON.stringify(['t1']));
 source.close();

 const hash=sha(file);
 assert.throws(()=>openDb(file),/Office Module Scope/);
 const result=await migrateOfficeModuleFile(file,join(dir,'backup'),join(dir,'target'));
 assert.equal((await verifyBackup(result.bundle)).sha256,result.backupSha256);
 assert.equal(sha(file),hash);
 assert.notEqual(result.destination,file);

 let db=openDb(result.destination);
 assert.equal(db.prepare('PRAGMA user_version').get().user_version,OFFICE_MODULE_VERSION);
 verifyOfficeModuleScope(db);
 for(const table of preserved){
  assert.deepEqual(rows(db,table).map(r=>Object.fromEntries(Object.entries(r).filter(([k])=>Object.keys(before[table][0]??{}).includes(k)))),before[table]);
 }
 assert.deepEqual(db.prepare('SELECT agent_id,office_id,position FROM project_agents WHERE project_id=? ORDER BY position').all('p1').map(r=>({...r})),[{agent_id:'atlas',office_id:'default',position:0},{agent_id:'nova',office_id:'default',position:1}]);
 assert.deepEqual(db.prepare('SELECT task_id,depends_on,office_id FROM task_dependencies WHERE project_id=?').all('p1').map(r=>({...r})),[{task_id:'t2',depends_on:'t1',office_id:'default'}]);
 assert.equal(migrateOfficeModuleScope(db),false);

 // Cross-office project_agents & task_dependencies & MO-07 triggers stay enforced in SQLite.
 db.prepare("INSERT INTO objects(id,type,name,x,z,rotation,office_id) VALUES('db-other','desk','B',-8,-6,0,?)").run(other);
 db.prepare("INSERT INTO agents(id,name,role,provider,desk,department,office_id) VALUES('agent-other','B','maker','demo','db-other','Üretim',?)").run(other);
 assert.throws(()=>db.prepare('INSERT INTO project_agents(project_id,agent_id,office_id,position) VALUES(?,?,?,?)').run('p1','agent-other',DEFAULT_OFFICE_ID,2),/FOREIGN KEY/);
 db.prepare('INSERT INTO projects(id,name,description,repo,agents,created,office_id) VALUES(?,?,?,?,?,?,?)').run('p-other','P2','','','[]',1,other);
 db.prepare('INSERT INTO project_tasks(id,project_id,title,description,milestone,depends,created,office_id) VALUES(?,?,?,?,?,?,?,?)').run('t-other','p-other','T','','','[]',1,other);
 assert.throws(()=>db.prepare('INSERT INTO task_dependencies(task_id,depends_on,project_id,office_id,position) VALUES(?,?,?,?,?)').run('t-other','t1','p-other',other,0),/FOREIGN KEY|aynı proje ve ofiste/);
 for(const t of ['jobs','job_contracts','project_runs','events','usage_log']){
  assert.ok(db.prepare("SELECT 1 FROM sqlite_master WHERE type='trigger' AND name=?").get('mo02_'+t+'_blocked_insert'),t+' lock missing');
 }
 assert.throws(()=>db.prepare("INSERT INTO jobs(id,title,status,created,owner,office_id) VALUES('jb','B','queued',1,'o',?)").run(other),/MO-03–07/);
 db.close();
});

test('MO-06 service isolation across offices: projects, memory (D-MO-05), artifacts, research, mcp, dashboard and workforce defense',async t=>{
 const db=openDb(':memory:');t.after(()=>db.close());
 const officeB=createOffice(db,{name:'Ofis B'},admin).id;
 const deskB=saveObject(db,{type:'desk',name:'Masa B',x:-8,z:-6,rotation:0},undefined,officeB);
 const agentB=saveAgent(db,{name:'B Ajan',role:'maker',provider:'demo',desk:deskB,department:'Üretim'},undefined,providers,officeB);
 saveObject(db,{type:'meeting',name:'Toplantı B',x:0,z:6,rotation:0},undefined,officeB);
 const planB=previewCompany(db,{name:'Şirket B',templateId:'software'},officeB);
 const compB=installCompany(db,{name:'Şirket B',templateId:'software',fingerprint:planB.fingerprint,confirm:true},providers,'admin',officeB).id;

 const projects=createProjects(db),memory=createMemory(db),integrations=createIntegrations(db),research=createResearch(db);
 const mcpTool={name:'lookup',description:'Read',annotations:{readOnlyHint:true},inputSchema:{type:'object',properties:{q:{type:'string'}},required:['q'],additionalProperties:false}};
 const mcp=createMcp(db,{SYNTAGMA_MCP_ENDPOINTS:JSON.stringify([{id:'local',url:'http://127.0.0.1:9000/mcp',tools:['lookup']}])},async(u,o)=>new Response(JSON.stringify({jsonrpc:'2.0',id:JSON.parse(o.body).id,result:{resultType:'complete',tools:[mcpTool]}}),{headers:{'Content-Type':'application/json'}}));
 await mcp.discover('local',admin,officeB);
 const wf=createWorkforce(db,providers,{delay:0,integrations,research,memory,mcp});

 // Create a completed job & exported artifact in default office to verify zero leakage to officeB.
 integrations.setEnabled(true,admin,DEFAULT_OFFICE_ID);
 assert.equal(integrations.catalog(officeB).find(x=>x.id==='workspace.export').enabled,false);
 const jobDef=wf.submit({title:'Merkez İş',agents:['atlas'],exportFile:true},admin,null,DEFAULT_OFFICE_ID);
 await jobDef.done;
 const defArts=integrations.list(admin,DEFAULT_OFFICE_ID);
 assert.equal(defArts.length,1);
 assert.deepEqual(integrations.list(admin,officeB),[]);
 assert.throws(()=>integrations.download(defArts[0].id,admin,officeB),{status:404});
 assert.throws(()=>integrations.validateChoice(true,officeB),{status:403});
 integrations.setEnabled(true,admin,officeB);
 integrations.setEnabled(false,admin,DEFAULT_OFFICE_ID);
 assert.equal(integrations.catalog(DEFAULT_OFFICE_ID).find(x=>x.id==='workspace.export').enabled,false);
 assert.equal(integrations.catalog(officeB).find(x=>x.id==='workspace.export').enabled,true);

 // Projects + project_agents + task_dependencies + docs isolation.
 assert.throws(()=>projects.create({name:'Cross',agents:[agentB]},admin,DEFAULT_OFFICE_ID),{status:400});
 assert.throws(()=>projects.create({name:'Cross',agents:['atlas']},admin,officeB),{status:400});
 const projDef=projects.create({name:'Merkez Proje',agents:['atlas']},admin,DEFAULT_OFFICE_ID).id;
 const taskDef=projects.addTask(projDef,{title:'Merkez Görev'},admin,DEFAULT_OFFICE_ID).id;
 const projB=projects.create({name:'Ofis B Proje',agents:[agentB]},admin,officeB).id;
 const taskB1=projects.addTask(projB,{title:'B Görev 1'},admin,officeB).id;
 const taskB2=projects.addTask(projB,{title:'B Görev 2',depends:[taskB1]},admin,officeB).id;
 assert.throws(()=>remove(db,'agents',agentB,'admin',officeB),{status:409});
 assert.throws(()=>projects.addTask(projB,{title:'Cross Dep',depends:[taskDef]},admin,officeB),{status:400});
 assert.throws(()=>projects.addTask(projB,{title:'Cross',depends:[]},admin,DEFAULT_OFFICE_ID),{status:404});
 assert.throws(()=>projects.prepare(taskB1,{expectedJob:null},admin,DEFAULT_OFFICE_ID),{status:404});
 assert.throws(()=>projects.document(projB,{path:'spec.md',content:'B Gizli'},admin,DEFAULT_OFFICE_ID),{status:404});
 const docB=projects.document(projB,{path:'spec.md',content:'B Gizli'},admin,officeB).id;
 assert.throws(()=>projects.readDoc(docB,DEFAULT_OFFICE_ID),{status:404});
 assert.equal(projects.readDoc(docB,officeB).content,'B Gizli');
 assert.equal(projects.list(DEFAULT_OFFICE_ID).some(p=>p.id===projB),false);
 assert.equal(projects.list(officeB).length,1);
 assert.equal(projects.list(officeB)[0].tasks.find(x=>x.id===taskB2).depends[0],taskB1);
 assert.equal(dashboard(db,7,Date.now(),DEFAULT_OFFICE_ID).projects.some(p=>p.id===projB),false);

 // Memory D-MO-05 workspace/agent/company/sourceJob isolation.
 const memDefWs=memory.save({title:'Merkez Ortak',scope:'workspace',content:'A bilgi',shared:true},admin,undefined,DEFAULT_OFFICE_ID).id;
 const memBWs=memory.save({title:'B Ortak',scope:'workspace',content:'B bilgi',shared:true},admin,undefined,officeB).id;
 const memBCo=memory.save({title:'B Şirket',scope:'company',scopeId:compB,content:'B şirket not',shared:true},admin,undefined,officeB).id;
 assert.throws(()=>memory.save({title:'Cross Agent',scope:'agent',scopeId:agentB,content:'x',shared:true},admin,undefined,DEFAULT_OFFICE_ID),{status:400});
 assert.throws(()=>memory.save({title:'Cross Co',scope:'company',scopeId:compB,content:'x',shared:true},admin,undefined,DEFAULT_OFFICE_ID),{status:400});
 assert.throws(()=>memory.save({title:'Cross Job',scope:'workspace',sourceJob:jobDef.id,shared:true},admin,undefined,officeB),{status:400});
 assert.throws(()=>memory.save({title:'Cross Edit',scope:'workspace',content:'x',shared:true,version:1},admin,memBWs,DEFAULT_OFFICE_ID),{status:404});
 assert.throws(()=>memory.remove(memBWs,1,admin,DEFAULT_OFFICE_ID),{status:409});
 assert.equal(memory.list(admin,'',DEFAULT_OFFICE_ID).some(m=>m.id===memBWs||m.id===memBCo),false);
 assert.equal(memory.list(admin,'',officeB).some(m=>m.id===memDefWs),false);
 assert.throws(()=>memory.resolve([{id:memDefWs,version:1}],[{id:agentB,office_id:officeB}],officeB),{status:403});
 assert.throws(()=>memory.resolve([{id:memBWs,version:1}],[{id:'atlas',office_id:DEFAULT_OFFICE_ID}],DEFAULT_OFFICE_ID),{status:403});
 assert.throws(()=>wf.submit({title:'Cross Memory Inject',agents:['atlas'],memory:{items:[{id:memBWs,version:1}],confirm:true}},admin,null,DEFAULT_OFFICE_ID),{status:403});

 // Research grants & MCP presets isolation.
 research.setGrant({agentId:agentB,enabled:true,source:sourceSpec},admin,officeB);
 assert.throws(()=>research.setGrant({agentId:agentB,enabled:true,source:sourceSpec},admin,DEFAULT_OFFICE_ID),{status:400});
 assert.equal(research.list(DEFAULT_OFFICE_ID).length,0);
 assert.equal(research.list(officeB).length,1);
 assert.throws(()=>research.authorize(sourceSpec,[{id:'atlas',office_id:DEFAULT_OFFICE_ID}],DEFAULT_OFFICE_ID),{status:403});
 assert.throws(()=>research.authorize(sourceSpec,[{id:agentB,office_id:officeB}],DEFAULT_OFFICE_ID),{status:403});

 const fp=mcp.registry(admin,officeB).servers[0].discovered[0].fingerprint;
 assert.throws(()=>mcp.createPreset({serverId:'local',tool:'lookup',fingerprint:fp,args:{q:'a'},agents:[agentB],confirm:true},admin,DEFAULT_OFFICE_ID),{status:400});
 const presetB=mcp.createPreset({serverId:'local',tool:'lookup',fingerprint:fp,args:{q:'b'},agents:[agentB],confirm:true},admin,officeB).id;
 assert.equal(mcp.registry(admin,DEFAULT_OFFICE_ID).presets.length,0);
 assert.equal(mcp.choices(DEFAULT_OFFICE_ID).length,0);
 assert.equal(mcp.choices(officeB).length,1);
 assert.throws(()=>mcp.revoke(presetB,admin,DEFAULT_OFFICE_ID),{status:404});
 assert.throws(()=>mcp.authorize(presetB,[{id:agentB,office_id:officeB}],DEFAULT_OFFICE_ID),{status:403});
 assert.throws(()=>wf.submit({title:'Cross MCP',agents:['atlas'],mcp:{id:presetB,confirm:true}},admin,null,DEFAULT_OFFICE_ID),{status:403});

 if(process.platform==='linux'){
  const execSvc=createExecution(db,{SYNTAGMA_EXEC_ENABLED:'1',SYNTAGMA_EXEC_IMAGE:'sha256:'+'a'.repeat(64)});
  assert.throws(()=>execSvc.create({title:'Cross',code:'return 1',agents:[agentB],confirm:true},admin,DEFAULT_OFFICE_ID),{status:400});
  const exB=execSvc.create({title:'B Exec',code:'return 2',agents:[agentB],confirm:true},admin,officeB).id;
  assert.equal(execSvc.choices(DEFAULT_OFFICE_ID).length,0);
  assert.equal(execSvc.choices(officeB).length,1);
  assert.throws(()=>execSvc.revoke(exB,admin,DEFAULT_OFFICE_ID),{status:404});
 }
});

test('MO-06 HTTP routes isolated by officeId, RBAC 403 enforced, archived 409, MO-07 409 kept, restart persistent',async t=>{
 const dir=mkdtempSync(join(tmpdir(),'syntagma-mo06-http-')),file=join(dir,'app.sqlite'),password='mo06-test-only-password-123';
 let calls=0,server,base;
 const mcpTool={name:'lookup',description:'Read',annotations:{readOnlyHint:true},inputSchema:{type:'object',properties:{q:{type:'string'}},required:['q'],additionalProperties:false}};
 const mcpHttp=createHttpServer(async(req,res)=>{
  const chunks=[];for await(const c of req)chunks.push(c);
  const b=JSON.parse(Buffer.concat(chunks));
  res.writeHead(200,{'Content-Type':'application/json'});
  res.end(JSON.stringify({jsonrpc:'2.0',id:b.id,result:{resultType:'complete',tools:[mcpTool]}}));
 });
 await new Promise(r=>mcpHttp.listen(0,'127.0.0.1',r));
 const mcpUrl='http://127.0.0.1:'+mcpHttp.address().port+'/mcp';
 const spyProviders={list:()=>[{id:'demo'}],ready:()=>true,run:async()=>{calls++;return '[SİMÜLASYON] Çıktı';}};
 const start=async()=>{server=buildV2({file,env:{SYNTAGMA_ADMIN_PASSWORD:password,ENABLE_LIVE:'0',SYNTAGMA_MCP_ENDPOINTS:JSON.stringify([{id:'local',url:mcpUrl,tools:['lookup']}])},providers:spyProviders,delay:0});await new Promise(r=>server.listen(0,'127.0.0.1',r));base='http://127.0.0.1:'+server.address().port;};
 const stop=async()=>{if(server?.listening)await new Promise(r=>server.close(r));};
 await start();t.after(async()=>{await stop();await new Promise(r=>mcpHttp.close(r));rmSync(dir,{recursive:true,force:true});});
 const req=(path,method='GET',body={},cookie='')=>fetch(base+'/api/'+path,{method,headers:{...(cookie?{Cookie:cookie}:{}),...(method==='GET'?{}:{'Content-Type':'application/json','X-Syntagma-Request':'1'})},...(method==='GET'?{}:{body:JSON.stringify(body)})});
 const login=async name=>{const r=await req('login','POST',{name,password});assert.equal(r.status,200);return r.headers.get('set-cookie').split(';')[0];};

 const adminCookie=await login('admin');
 assert.equal((await req('admin/users','POST',{name:'operator',role:'OPERATOR',password},adminCookie)).status,200);
 assert.equal((await req('admin/users','POST',{name:'viewer',role:'VIEWER',password},adminCookie)).status,200);
 const opCookie=await login('operator'),viewerCookie=await login('viewer');

 const officeB=(await (await req('admin/offices','POST',{name:'İzmir Ofisi'},adminCookie)).json()).id;
 const deskB=(await (await req('admin/objects?officeId='+officeB,'POST',{type:'desk',name:'Masa',x:-8,z:-6,rotation:0},adminCookie)).json()).id;
 const agentB=(await (await req('admin/agents?officeId='+officeB,'POST',{name:'İzmir Ajan',role:'maker',provider:'demo',desk:deskB,department:'Üretim'},adminCookie)).json()).id;

 // Default completed job + exported artifact to confirm officeB cannot list/download default artifacts.
 assert.equal((await req('admin/integrations','PUT',{enabled:true},adminCookie)).status,200);
 const jobDefRes=await req('jobs','POST',{title:'Merkez Teslim',agents:['atlas'],exportFile:true},adminCookie);
 assert.equal(jobDefRes.status,202);
 const jobDefId=(await jobDefRes.json()).id;
 let artDefId=null;
 for(let i=0;i<50;i++){const list=await (await req('artifacts','GET',{},adminCookie)).json();if(list.length){artDefId=list[0].id;break;}await new Promise(r=>setTimeout(r,20));}
 assert.ok(artDefId,'default artifact missing');
 assert.equal((await req('artifacts?officeId='+officeB,'GET',{},adminCookie).then(r=>r.json())).length,0);
 assert.equal((await req('artifacts/'+artDefId+'?officeId='+officeB,'GET',{},adminCookie)).status,404);

 // RBAC: OPERATOR and VIEWER get 403 across MO-06 admin routes & admin-only project mutations on BOTH offices.
 const fakeUuid='00000000-0000-4000-8000-000000000000';
 for(const cookie of [opCookie,viewerCookie]){
  for(const officeParam of ['default',officeB]){
   for(const [route,method,body] of [
    ['projects','POST',{name:'P',agents:['atlas']}],
    ['projects/'+fakeUuid+'/tasks','POST',{title:'T'}],
    ['projects/'+fakeUuid+'/documents','POST',{path:'a.md',content:'x'}],
    ['admin/memory','GET',{}],
    ['admin/memory','POST',{title:'M',scope:'workspace',content:'c',shared:true}],
    ['admin/memory/'+fakeUuid,'PUT',{title:'M',scope:'workspace',content:'c',shared:true,version:1}],
    ['admin/memory/'+fakeUuid,'DELETE',{version:1}],
    ['admin/research','PUT',{agentId:'atlas',enabled:false}],
    ['admin/integrations','PUT',{enabled:true}],
    ['admin/mcp','GET',{}],
    ['admin/mcp/discover','POST',{serverId:'local'}],
    ['admin/mcp/presets','POST',{serverId:'local',tool:'lookup',fingerprint:'x',args:{q:'1'},agents:['atlas'],confirm:true}],
    ['admin/mcp/presets/'+fakeUuid,'DELETE',{}],
    ['admin/execution','GET',{}],
    ['admin/execution/presets','POST',{title:'X',code:'1',agents:['atlas'],confirm:true}],
    ['admin/execution/presets/'+fakeUuid,'DELETE',{}]
   ])assert.equal((await req(route+'?officeId='+officeParam,method,body,cookie)).status,403,method+' '+route+' '+officeParam);
  }
 }
 // VIEWER and OPERATOR can read /api/projects and /api/artifacts in officeB.
 assert.equal((await req('projects?officeId='+officeB,'GET',{},viewerCookie)).status,200);
 assert.equal((await req('artifacts?officeId='+officeB,'GET',{},opCookie)).status,200);

 // Create scoped MO-06 entities in officeB.
 assert.equal((await req('projects?officeId='+officeB,'POST',{name:'Cross Team',agents:['atlas']},adminCookie)).status,400);
 const projB=(await (await req('projects?officeId='+officeB,'POST',{name:'İzmir Projesi',agents:[agentB],repo:'owner/repo'},adminCookie)).json()).id;
 const taskB=(await (await req('projects/'+projB+'/tasks?officeId='+officeB,'POST',{title:'İzmir Görevi'},adminCookie)).json()).id;
 const docB=(await (await req('projects/'+projB+'/documents?officeId='+officeB,'POST',{path:'plan.md',content:'İzmir Plan'},adminCookie)).json()).id;
 assert.equal((await req('project-documents/'+docB+'?officeId='+officeB,'GET',{},viewerCookie)).status,200);
 assert.equal((await req('project-documents/'+docB+'?officeId=default','GET',{},adminCookie)).status,404);

 const memB=(await (await req('admin/memory?officeId='+officeB,'POST',{title:'İzmir Not',scope:'agent',scopeId:agentB,content:'Kapsamlı not',shared:true},adminCookie)).json()).id;
 assert.equal((await req('admin/memory?officeId=default','GET',{},adminCookie).then(r=>r.json())).some(m=>m.id===memB),false);
 assert.equal((await req('admin/memory/'+memB+'?officeId=default','PUT',{title:'X',scope:'workspace',content:'x',shared:true,version:1},adminCookie)).status,404);
 assert.equal((await req('admin/memory/'+memB+'?officeId=default','DELETE',{version:1},adminCookie)).status,409);

 assert.equal((await req('admin/research?officeId='+officeB,'PUT',{agentId:'atlas',enabled:true,source:sourceSpec},adminCookie)).status,400);
 assert.equal((await req('admin/research?officeId='+officeB,'PUT',{agentId:agentB,enabled:true,source:sourceSpec},adminCookie)).status,200);

 assert.equal((await req('admin/integrations?officeId=default','PUT',{enabled:false},adminCookie)).status,200);
 assert.equal((await req('admin/integrations?officeId='+officeB,'PUT',{enabled:true},adminCookie)).status,200);
 const stDef=await (await req('state?officeId=default','GET',{},adminCookie)).json();
 const stB=await (await req('state?officeId='+officeB,'GET',{},adminCookie)).json();
 assert.equal(stDef.tools.find(t=>t.id==='workspace.export').enabled,false);
 assert.equal(stB.tools.find(t=>t.id==='workspace.export').enabled,true);
 assert.equal(stDef.memories.some(m=>m.id===memB),false);
 assert.equal(stB.researchGrants.some(g=>g.agent_id===agentB),true);
 assert.equal(stDef.researchGrants.length,0);

 const discB=await (await req('admin/mcp/discover?officeId='+officeB,'POST',{serverId:'local'},adminCookie)).json();
 const presetBRes=await req('admin/mcp/presets?officeId='+officeB,'POST',{serverId:'local',tool:'lookup',fingerprint:discB[0].fingerprint,args:{q:'izmir'},agents:[agentB],confirm:true},adminCookie);
 assert.equal(presetBRes.status,201);
 const presetB=(await presetBRes.json()).id;
 assert.equal((await req('admin/mcp?officeId=default','GET',{},adminCookie).then(r=>r.json())).presets.length,0);
 assert.equal((await req('admin/mcp/presets/'+presetB+'?officeId=default','DELETE',{},adminCookie)).status,404);
 assert.equal((await req('admin/execution?officeId='+officeB,'GET',{},adminCookie)).status,200);

 // MO-07 routes and dashboard isolation stay closed/409 in second office.
 for(const [route,method,body] of [
  ['project-tasks/'+taskB+'/run','POST',{expectedJob:null}],
  ['project-tasks/'+taskB+'/accept','POST',{job:jobDefId,confirm:true,confirmDemo:true}],
  ['jobs','POST',{title:'Kapalı',agents:[agentB]}],
  ['jobs/'+jobDefId,'GET',{}],
  ['jobs/'+jobDefId+'/cancel','POST',{}],
  ['admin/dashboard','GET',{}],
  ['admin/users','GET',{}],
  ['admin/audit','GET',{}],
  ['admin/usage','GET',{}]
 ])assert.equal((await req(route+'?officeId='+officeB,method,body,adminCookie)).status,409,method+' '+route);
 assert.equal((await req('admin/dashboard?officeId=default','GET',{},adminCookie).then(r=>r.json())).projects.some(p=>p.id===projB),false);

 // Archived second office blocks all MO-06 writes with 409.
 assert.equal((await req('admin/offices/'+officeB,'PUT',{status:'archived'},adminCookie)).status,200);
 for(const [route,method,body] of [
  ['projects','POST',{name:'Blocked',agents:[agentB]}],
  ['projects/'+projB+'/tasks','POST',{title:'Blocked'}],
  ['projects/'+projB+'/documents','POST',{path:'b.md',content:'x'}],
  ['admin/memory','POST',{title:'B',scope:'workspace',content:'x',shared:true}],
  ['admin/research','PUT',{agentId:agentB,enabled:false}],
  ['admin/integrations','PUT',{enabled:false}],
  ['admin/mcp/presets/'+presetB,'DELETE',{}]
 ])assert.equal((await req(route+'?officeId='+officeB,method,body,adminCookie)).status,409,route);
 assert.equal((await req('admin/offices/'+officeB,'PUT',{status:'active'},adminCookie)).status,200);

 // Restart persistence & schema verification.
 await stop();await start();const after=await login('admin');
 const reloadedProjects=await (await req('projects?officeId='+officeB,'GET',{},after)).json();
 assert.equal(reloadedProjects.length,1);
 assert.equal(reloadedProjects[0].tasks[0].id,taskB);
 assert.equal(calls,1); // ONLY the 1 default demo job ran! Zero calls on officeB!
 const inspect=new DatabaseSync(file,{readOnly:true});
 verifyOfficeModuleScope(inspect);
 assert.ok(inspect.prepare('SELECT count(*) AS n FROM audit WHERE office_id=?').get(officeB).n>=6);
 inspect.close();
});
