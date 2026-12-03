import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync,readFileSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {createHash,randomUUID} from 'node:crypto';
import {DatabaseSync} from 'node:sqlite';
import {openDb} from '../src/v2/db.mjs';
import {DEFAULT_OFFICE_ID} from '../src/v2/office-migration.mjs';
import {createOffice} from '../src/v2/office-scope.mjs';
import {migrateOfficeSceneScope,verifyOfficeSceneScope,OFFICE_SCENE_VERSION} from '../src/v2/office-scene-migration.mjs';
import {migrateOfficeSceneFile} from '../tools/migrate-office-scene.mjs';
import {verifyBackup} from '../tools/backup.mjs';
import {saveObject,saveRoom,saveAgent,remove} from '../src/v2/registry.mjs';
import {previewCompany,installCompany} from '../src/v2/company.mjs';
import {createAgentPrototypes} from '../src/v2/agent-prototypes.mjs';
import {createAgentInstances} from '../src/v2/agent-instances.mjs';
import {createWorkforce} from '../src/v2/workforce.mjs';
import {createProjects} from '../src/v2/projects.mjs';
import {createMemory} from '../src/v2/memory.mjs';
import {createResearch} from '../src/v2/github-research.mjs';
import {createMcp} from '../src/v2/mcp.mjs';
import {createExecution} from '../src/v2/execution.mjs';
import {dashboard} from '../src/v2/dashboard.mjs';
import {buildV2} from '../src/v2/server.mjs';

const admin={id:'admin',role:'ADMIN'};
const providers={list:()=>[{id:'demo'}],ready:()=>true,run:async()=>{throw Error('model çağrısı yok');}};
const sha=file=>createHash('sha256').update(readFileSync(file)).digest('hex');
const rows=(db,table)=>db.prepare(`SELECT * FROM ${table} ORDER BY rowid`).all().map(r=>({...r}));

test('MO-05 v4 backup to separate v5 target preserves records, rollback, duplicate guard and idempotency',async t=>{
 const dir=mkdtempSync(join(tmpdir(),'syntagma-mo05-mig-')),file=join(dir,'v4.sqlite');
 t.after(()=>rmSync(dir,{recursive:true,force:true}));
 const source=openDb(file,{instanceFixture:true});
 const other=createOffice(source,{name:'İkinci'},admin).id;
 source.prepare('INSERT INTO jobs(id,title,status,created,owner) VALUES(?,?,?,?,?)').run('old','Tarihsel İş','completed',1,'owner');
 source.prepare('INSERT INTO events(job,kind,text,created) VALUES(?,?,?,?)').run('old','agent.output','Çıktı',2);
 source.prepare('INSERT INTO job_contracts(job,contract) VALUES(?,?)').run('old','{"requiredExperts":["nova"]}');
 source.prepare('INSERT INTO usage_log(id,job,agent,provider,live,status,input_tokens,output_tokens,created) VALUES(?,?,?,?,?,?,?,?,?)').run('u1','old','nova','demo',0,'completed',2,3,3);
 const bytes=Buffer.from('tarihsel artifact');
 source.prepare('INSERT INTO artifacts(id,job,filename,content,bytes,sha256,created) VALUES(?,?,?,?,?,?,?)').run('a1','old','out.txt',bytes,bytes.length,createHash('sha256').update(bytes).digest('hex'),4);
 source.prepare('INSERT INTO companies(id,name,template_id,created) VALUES(?,?,?,?)').run('c1','Teknoloji A.Ş.','software',5);
 source.prepare('INSERT INTO company_members(company_id,agent_id,title,brief,position) VALUES(?,?,?,?,?)').run('c1','atlas','CEO','Eski brief',0);
 source.prepare('INSERT INTO memories(id,title,scope,scope_id,content,source_job,version,updated) VALUES(?,?,?,?,?,?,?,?)').run('m-co','Şirket Notu','company','c1','Kayıt','old',1,6);
 const preservedTables=['offices','objects','rooms','agents','companies','company_members','jobs','job_contracts','events','usage_log','artifacts','memories','agent_prototypes','agent_prototype_versions','agent_prototype_bindings','job_agent_snapshots','audit'];
 const before=Object.fromEntries(preservedTables.map(x=>[x,rows(source,x)]));

 assert.throws(()=>migrateOfficeSceneScope(source,{beforeCommit:()=>{throw Error('sentetik kesinti');}}),/sentetik kesinti/);
 assert.equal(source.prepare('PRAGMA user_version').get().user_version,4);
 assert.equal(source.prepare("SELECT 1 FROM sqlite_master WHERE name GLOB 'mo05_*' LIMIT 1").get(),undefined);

 source.exec("CREATE TRIGGER mo05_partial BEFORE INSERT ON objects BEGIN SELECT 1; END");
 assert.throws(()=>migrateOfficeSceneScope(source),/kısmi şema/);
 source.exec("DROP TRIGGER mo05_partial");
 source.close();

 const hash=sha(file);
 assert.throws(()=>openDb(file),/Office Scene Scope/);
 const result=await migrateOfficeSceneFile(file,join(dir,'backup'),join(dir,'target'));
 assert.equal((await verifyBackup(result.bundle)).sha256,result.backupSha256);
 assert.equal(sha(file),hash);
 assert.notEqual(result.destination,file);

 let db=openDb(result.destination,{sceneFixture:true});
 assert.equal(db.prepare('PRAGMA user_version').get().user_version,OFFICE_SCENE_VERSION);
 verifyOfficeSceneScope(db);
 for(const table of preservedTables){
  assert.deepEqual(rows(db,table).map(r=>Object.fromEntries(Object.entries(r).filter(([k])=>Object.keys(before[table][0]??{}).includes(k)))),before[table]);
 }
 assert.equal(db.prepare("SELECT name_key FROM companies WHERE id='c1'").get().name_key,'teknoloji a.ş.');
 assert.equal(migrateOfficeSceneScope(db),false);
 // Ensure raw SQL triggers keep enforcing composite office constraints and MO-06/07 locks on v5.
 assert.throws(()=>db.prepare("INSERT INTO jobs(id,title,status,created,owner,office_id) VALUES('j2','B','queued',1,'o',?)").run(other),/MO-03–07/);
 db.prepare('INSERT INTO rooms(id,name,x,z,width,depth,doorSide,doorOffset,office_id) VALUES(?,?,?,?,?,?,?,?,?)').run('r-other','Oda',-5,-5,4,4,'south',0,other);
 db.prepare('INSERT INTO objects(id,type,name,x,z,rotation,office_id) VALUES(?,?,?,?,?,?,?)').run('d-other','desk','Masa',-5,-5,0,other);
 assert.throws(()=>db.prepare('INSERT INTO agents(id,name,role,provider,desk,department,office_id,room_id) VALUES(?,?,?,?,?,?,?,?)').run('a-cross','X','maker','demo','d-other','Üretim',DEFAULT_OFFICE_ID,'r-other'),/oda bağı geçersiz|SQLITE_CONSTRAINT/);
 assert.throws(()=>db.prepare('INSERT INTO agents(id,name,role,provider,desk,department,office_id,room_id) VALUES(?,?,?,?,?,?,?,?)').run('a-cross2','X','maker','demo','d-other','Üretim',DEFAULT_OFFICE_ID,null),/aynı ofiste|SQLITE_CONSTRAINT/);
 db.prepare('INSERT INTO companies(id,name,template_id,created,office_id) VALUES(?,?,?,?,?)').run('c-other','Teknoloji A.Ş.','software',7,other);
 assert.equal(db.prepare("SELECT count(*) AS n FROM companies").get().n,2);
 db.close();

 // Verify Turkish case collision in same v4 office blocks migration cleanly.
 const dupFile=join(dir,'dup.sqlite'),dup=openDb(dupFile,{instanceFixture:true});
 dup.prepare('INSERT INTO companies(id,name,template_id,created) VALUES(?,?,?,?)').run('d1','İstanbul','software',1);
 dup.prepare('INSERT INTO companies(id,name,template_id,created) VALUES(?,?,?,?)').run('d2','istanbul','software',2);
 assert.throws(()=>migrateOfficeSceneScope(dup),/çakışan şirket adı/);
 dup.close();
});

test('MO-05 per-office capacity (40/8/12), coordinates, Turkish company uniqueness, fingerprint and MO-06/07 cross-office safety',t=>{
 const db=openDb(':memory:');t.after(()=>db.close());
 const officeB=createOffice(db,{name:'Ofis B'},admin).id;
 const officeC=createOffice(db,{name:'Ofis C'},admin).id;

 // Capacity: objects <= 40 scoped by officeId; officeB hitting 40 leaves default and officeC open.
 for(let i=0;i<40;i++){
  const col=i%10,row=Math.floor(i/10),x=-9+col*2,z=[-6,-4,2,4][row];
  saveObject(db,{type:'plant',name:'Bitki '+i,x,z,rotation:0},undefined,officeB);
 }
 assert.throws(()=>saveObject(db,{type:'plant',name:'Taşan',x:-9,z:6,rotation:0},undefined,officeB),{status:409});
 const defPlant=saveObject(db,{type:'plant',name:'Varsayılan Bitki',x:9,z:6,rotation:0},undefined,DEFAULT_OFFICE_ID);
 assert.ok(defPlant);
 // Same coordinate (-9, 6) succeeds in officeC too (MO-P2 identical coordinates across offices).
 const plantC=saveObject(db,{type:'plant',name:'Ofis C Bitki',x:-9,z:6,rotation:0},undefined,officeC);
 assert.ok(plantC);

 // Capacity: agents <= 12 & identical desk coordinates across offices.
 db.prepare('DELETE FROM objects WHERE office_id=?').run(officeB);
 const desksB=[];
 for(let i=0;i<12;i++){
  const col=i%6,row=Math.floor(i/6),x=-8+col*3,z=row===0?-6:5;
  const dId=saveObject(db,{type:'desk',name:'B-Masa-'+i,x,z,rotation:0},undefined,officeB);
  desksB.push(dId);
  saveAgent(db,{name:'B-Ajan-'+i,role:'maker',provider:'demo',desk:dId,department:'Üretim'},undefined,providers,officeB);
 }
 const extraDeskB=saveObject(db,{type:'desk',name:'B-Masa-12',x:-8,z:-2,rotation:0},undefined,officeB);
 assert.throws(()=>saveAgent(db,{name:'Taşan Ajan',role:'maker',provider:'demo',desk:extraDeskB,department:'Üretim'},undefined,providers,officeB),{status:409});
 // Default still has only 3 agents and can add a 4th at the same (-8, -5) coordinate.
 const defDesk=saveObject(db,{type:'desk',name:'Default Yeni',x:-8,z:-6,rotation:0},undefined,DEFAULT_OFFICE_ID);
 const defAgent=saveAgent(db,{name:'Default Ek',role:'maker',provider:'demo',desk:defDesk,department:'Üretim'},undefined,providers,DEFAULT_OFFICE_ID);
 assert.ok(defAgent);
 assert.throws(()=>remove(db,'objects',defDesk,'admin',DEFAULT_OFFICE_ID),{status:409});

 // Capacity: rooms <= 8 per office.
 for(let i=0;i<8;i++){
  db.prepare('INSERT INTO rooms(id,name,x,z,width,depth,doorSide,doorOffset,office_id) VALUES(?,?,?,?,?,?,?,?,?)').run('rb-'+i,'Oda '+i,-5,-5,4,4,'south',0,officeB);
 }
 assert.throws(()=>saveRoom(db,{name:'Dokuzuncu',x:4,z:5,width:4,depth:4,doorSide:'north',doorOffset:0},undefined,officeB),{status:409});
 const defRoom=saveRoom(db,{name:'Merkez Oda',x:-5,z:5,width:4,depth:4,doorSide:'north',doorOffset:0},undefined,DEFAULT_OFFICE_ID);
 assert.ok(defRoom);
 // Cross-office object/room edit fails with 404.
 assert.throws(()=>saveObject(db,{type:'plant',name:'Cross',x:9,z:-6,rotation:0},plantC,DEFAULT_OFFICE_ID),{status:404});
 assert.throws(()=>remove(db,'rooms',defRoom,'admin',officeB),{status:404});

 // Company install & duplicate Turkish name + office-bound fingerprint.
 db.exec('DELETE FROM objects WHERE office_id=\''+officeC+'\'');
 const meetC=saveObject(db,{type:'meeting',name:'Toplantı C',x:0,z:6,rotation:0},undefined,officeC);
 assert.ok(meetC);
 const planDefault=previewCompany(db,{name:'İstanbul Yazılım',templateId:'software'},DEFAULT_OFFICE_ID);
 installCompany(db,{name:'İstanbul Yazılım',templateId:'software',fingerprint:planDefault.fingerprint,confirm:true},providers,'admin',DEFAULT_OFFICE_ID);
 // Identical company name in officeC succeeds!
 const planC=previewCompany(db,{name:'İstanbul Yazılım',templateId:'software'},officeC);
 // Cross-office fingerprint rejected (MO-N1/N3).
 assert.throws(()=>installCompany(db,{name:'İstanbul Yazılım',templateId:'software',fingerprint:planDefault.fingerprint,confirm:true},providers,'admin',officeC),{status:409});
 const installedC=installCompany(db,{name:'İstanbul Yazılım',templateId:'software',fingerprint:planC.fingerprint,confirm:true},providers,'admin',officeC);
 assert.ok(installedC.id);
 // Same-office Turkish case collision rejected cleanly with 409.
 assert.throws(()=>previewCompany(db,{name:'İSTANBUL YAZILIM',templateId:'software'},officeC),{status:409});
 assert.throws(()=>previewCompany(db,{name:'istanbul yazılım',templateId:'software'},officeC),{status:409});

 // Cross-office instance links and in-use room deletion guard.
 const prototypes=createAgentPrototypes(db,providers),instances=createAgentInstances(db,providers);
 const proto=prototypes.create({name:'Uzman',role:'planner',provider:'demo',department:'Plan',instructions:'Kısa.'},admin).id;
 const deskC2=saveObject(db,{type:'desk',name:'C Masa',x:-8,z:-5,rotation:0},undefined,officeC);
 const roomC2=db.prepare('SELECT id FROM rooms WHERE office_id=?').get(officeC).id;
 assert.throws(()=>instances.create({prototypeId:proto,prototypeVersion:1,desk:deskC2,roomId:defRoom},admin,officeC),{status:400});
 const instC=instances.create({prototypeId:proto,prototypeVersion:1,desk:deskC2,roomId:roomC2,companyId:installedC.id,companyTitle:'Lead'},admin,officeC).id;
 assert.throws(()=>remove(db,'rooms',roomC2,'admin',officeC),{status:409});

 // Default-office MO-06/07 services reject officeC agents/companies and never leak officeB/officeC into dashboard.
 const wf=createWorkforce(db,providers,{delay:0}),projects=createProjects(db),memory=createMemory(db),research=createResearch(db),mcp=createMcp(db,{SYNTAGMA_MCP_ENDPOINTS:JSON.stringify([{id:'docs',url:'http://127.0.0.1:4100/mcp',tools:['search']}])});
 db.prepare('INSERT INTO mcp_registry(server_id,endpoint,tools) VALUES(?,?,?)').run('docs','http://127.0.0.1:4100/mcp',JSON.stringify([{name:'search',fingerprint:'fp1',inputSchema:{type:'object',properties:{},required:[],additionalProperties:false}}]));
 assert.throws(()=>wf.submit({title:'Cross',agents:[instC]},admin),{status:400});
 assert.throws(()=>projects.create({name:'Cross Proje',description:'Açıklama',repo:'org/repo',agents:[instC]},admin),{status:400});
 assert.throws(()=>memory.save({title:'Cross Mem',scope:'agent',scopeId:instC,content:'Gizli'},admin),{status:400});
 assert.throws(()=>memory.save({title:'Cross Co',scope:'company',scopeId:installedC.id,content:'Gizli'},admin),{status:400});
 assert.throws(()=>research.setGrant({agentId:instC,enabled:true,source:{repo:'org/repo',path:'README.md',ref:'main'}},admin),{status:400});
 assert.throws(()=>mcp.createPreset({confirm:true,serverId:'docs',tool:'search',fingerprint:'fp1',args:{},agents:[instC]},admin),{status:400});
 if(process.platform==='linux'){
  const execSvc=createExecution(db,{SYNTAGMA_EXEC_ENABLED:'1',SYNTAGMA_EXEC_IMAGE:'sha256:'+'a'.repeat(64)});
  assert.throws(()=>execSvc.create({title:'Cross',code:'return 1',agents:[instC],confirm:true},admin),{status:400});
 }
 const summary=dashboard(db,7,Date.now(),DEFAULT_OFFICE_ID);
 assert.equal(summary.agents.some(a=>a.id===instC||a.name.startsWith('B-Ajan-')),false);
});

test('MO-05 HTTP scene CRUD, isolated /api/state, company install, archived writes 409, MO-06/07 409 locks and restart',async t=>{
 const dir=mkdtempSync(join(tmpdir(),'syntagma-mo05-http-')),file=join(dir,'app.sqlite'),password='mo05-test-only-password-123';
 let calls=0,server,base;
 const spyProviders={...providers,run:async()=>{calls++;throw Error('unexpected model call');}};
 const start=async()=>{server=buildV2({file,env:{SYNTAGMA_ADMIN_PASSWORD:password,ENABLE_LIVE:'0'},providers:spyProviders,delay:0});await new Promise(r=>server.listen(0,'127.0.0.1',r));base='http://127.0.0.1:'+server.address().port;};
 const stop=async()=>{if(server?.listening)await new Promise(r=>server.close(r));};
 await start();t.after(async()=>{await stop();rmSync(dir,{recursive:true,force:true});});
 const req=(path,method='GET',body={},cookie='')=>fetch(base+'/api/'+path,{method,headers:{...(cookie?{Cookie:cookie}:{}),...(method==='GET'?{}:{'Content-Type':'application/json','X-Syntagma-Request':'1'})},...(method==='GET'?{}:{body:JSON.stringify(body)})});
 const login=async name=>{const r=await req('login','POST',{name,password});assert.equal(r.status,200);return r.headers.get('set-cookie').split(';')[0];};

 const adminCookie=await login('admin');
 assert.equal((await req('admin/users','POST',{name:'viewer',role:'VIEWER',password},adminCookie)).status,200);
 assert.equal((await req('admin/users','POST',{name:'operator',role:'OPERATOR',password},adminCookie)).status,200);
 const viewerCookie=await login('viewer'),operatorCookie=await login('operator');

 const createdOffice=await req('admin/offices','POST',{name:'Ankara Ofisi'},adminCookie);
 assert.equal(createdOffice.status,201);
 const officeB=(await createdOffice.json()).id;

 // Second office starts clean in /api/state and viewer can inspect state read-only.
 const initBRes=await req('state?officeId='+officeB,'GET',{},viewerCookie);
 assert.equal(initBRes.status,200);
 const initB=await initBRes.json();
 assert.deepEqual(initB.objects,[]);assert.deepEqual(initB.rooms,[]);assert.deepEqual(initB.agents,[]);assert.deepEqual(initB.companies,[]);assert.deepEqual(initB.jobs,[]);assert.equal(initB.tools.find(t=>t.id==='workspace.export')?.enabled,false);assert.deepEqual(initB.memories,[]);assert.deepEqual(initB.mcpChoices,[]);assert.deepEqual(initB.executionChoices,[]);

 // RBAC: neither OPERATOR nor VIEWER may call /api/admin/company/* or /api/admin/(objects|rooms|agents|instances) on default or second office.
 for(const cookie of [operatorCookie,viewerCookie]){
  for(const officeParam of ['default',officeB]){
   for(const [route,method,body] of [
    ['admin/company/templates','GET',{}],
    ['admin/company/preview','POST',{name:'X',templateId:'software'}],
    ['admin/company/install','POST',{name:'X',templateId:'software',fingerprint:'bad',confirm:true}],
    ['admin/objects','POST',{type:'meeting',name:'M1',x:0,z:6,rotation:0}],
    ['admin/objects/d1','PUT',{type:'desk',name:'M1',x:0,z:6,rotation:0}],
    ['admin/objects/d1','DELETE',{}],
    ['admin/rooms','POST',{name:'R1',x:-5,z:5,width:4,depth:4,doorSide:'north',doorOffset:0}],
    ['admin/rooms/r1','PUT',{name:'R1',x:-5,z:5,width:4,depth:4,doorSide:'north',doorOffset:0}],
    ['admin/rooms/r1','DELETE',{}],
    ['admin/agents','POST',{name:'A1',role:'maker',provider:'demo',desk:'d1',department:'Üretim'}],
    ['admin/agents/atlas','PUT',{name:'A1',role:'maker',provider:'demo',desk:'d1',department:'Üretim'}],
    ['admin/agents/atlas','DELETE',{}],
    ['admin/instances','GET',{}],
    ['admin/instances','POST',{prototypeId:'agent:atlas',prototypeVersion:1,desk:'d1'}],
    ['admin/instances/atlas','GET',{}],
    ['admin/instances/atlas','PUT',{expectedRevision:1,name:'X'}],
    ['admin/instances/atlas/apply','POST',{expectedRevision:1,expectedPrototypeVersion:1,targetVersion:1}]
   ])assert.equal((await req(route+'?officeId='+officeParam,method,body,cookie)).status,403,method+' '+route+' '+officeParam);
  }
 }

 // Malformed / unknown / mismatched officeId handling.
 assert.equal((await req('state?officeId=bad','GET',{},adminCookie)).status,400);
 assert.equal((await req('state?officeId='+randomUUID(),'GET',{},adminCookie)).status,404);
 assert.equal((await req('admin/objects?officeId=default','POST',{type:'plant',name:'X',x:9,z:6,rotation:0,officeId:officeB},adminCookie)).status,400);

 // Company install requires meeting table in officeB first; succeeds after adding meeting table at same coords as default!
 assert.equal((await req('admin/company/preview?officeId='+officeB,'POST',{name:'Anadolu Teknoloji',templateId:'software'},adminCookie)).status,409);
 const meetB=await req('admin/objects?officeId='+officeB,'POST',{type:'meeting',name:'Toplantı',x:0,z:6,rotation:0},adminCookie);
 assert.equal(meetB.status,200);const meetBId=(await meetB.json()).id;
 const roomB=await req('admin/rooms?officeId='+officeB,'POST',{name:'Strateji',x:-5,z:-5,width:4,depth:4,doorSide:'south',doorOffset:0},adminCookie);
 assert.equal(roomB.status,200);const roomBId=(await roomB.json()).id;

 const previewDef=await (await req('admin/company/preview?officeId=default','POST',{name:'Anadolu Teknoloji',templateId:'software'},adminCookie)).json();
 assert.equal((await req('admin/company/install?officeId=default','POST',{name:'Anadolu Teknoloji',templateId:'software',fingerprint:previewDef.fingerprint,confirm:true},adminCookie)).status,201);
 const previewBRes=await req('admin/company/preview?officeId='+officeB,'POST',{name:'Anadolu Teknoloji',templateId:'software'},adminCookie);
 assert.equal(previewBRes.status,200);const previewB=await previewBRes.json();
 // Cross-office fingerprint rejected before modifying second office.
 assert.equal((await req('admin/company/install?officeId='+officeB,'POST',{name:'Anadolu Teknoloji',templateId:'software',fingerprint:previewDef.fingerprint,confirm:true},adminCookie)).status,409);
 assert.equal((await req('admin/company/install?officeId='+officeB,'POST',{name:'Anadolu Teknoloji',templateId:'software',fingerprint:previewB.fingerprint,confirm:true},adminCookie)).status,201);

 const stateDef=await (await req('state?officeId=default','GET',{},adminCookie)).json();
 const stateB=await (await req('state?officeId='+officeB,'GET',{},adminCookie)).json();
 assert.equal(stateB.companies.length,1);assert.equal(stateB.companies[0].name,'Anadolu Teknoloji');
 assert.equal(stateB.agents.some(a=>a.id==='atlas'),false);
 assert.equal(stateDef.rooms.some(r=>r.id===roomBId),false);

 // Cross-office update/delete returns 404.
 assert.equal((await req('admin/objects/'+meetBId+'?officeId=default','DELETE',{},adminCookie)).status,404);
 assert.equal((await req('admin/rooms/'+roomBId+'?officeId=default','DELETE',{},adminCookie)).status,404);

 // Archived second office blocks all MO-05 writes with 409.
 assert.equal((await req('admin/offices/'+officeB,'PUT',{status:'archived'},adminCookie)).status,200);
 for(const [route,method,body] of [
  ['admin/objects','POST',{type:'plant',name:'Engelli',x:9,z:6,rotation:0}],
  ['admin/rooms/'+roomBId,'DELETE',{}],
  ['admin/company/preview','POST',{name:'Engelli',templateId:'software'}],
  ['admin/instances','POST',{prototypeId:'agent:atlas',prototypeVersion:1,desk:meetBId}]
 ])assert.equal((await req(route+'?officeId='+officeB,method,body,adminCookie)).status,409,route);
 assert.equal((await req('admin/offices/'+officeB,'PUT',{status:'active'},adminCookie)).status,200);

 // MO-07 and global admin routes stay 409-locked for officeB.
 for(const [route,method] of [
  ['project-tasks/00000000-0000-0000-0000-000000000000/run','POST'],['project-tasks/00000000-0000-0000-0000-000000000000/accept','POST'],['jobs','POST'],['admin/dashboard','GET'],
  ['admin/usage','GET'],['admin/usage','PUT'],['admin/prototypes','GET'],['admin/prototypes','POST'],
  ['jobs/missing','GET'],['jobs/missing/cancel','POST'],
  ['admin/provider-health','POST'],['admin/users','GET'],['admin/audit','GET']
 ])assert.equal((await req(route+'?officeId='+officeB,method,{},adminCookie)).status,409,route+' '+method);

 // Restart persistence & audit check.
 await stop();await start();const adminAfter=await login('admin');
 const reloadedB=await (await req('state?officeId='+officeB,'GET',{},adminAfter)).json();
 assert.equal(reloadedB.companies.length,1);
 assert.equal(reloadedB.rooms.some(r=>r.id===roomBId),true);
 assert.equal(calls,0);
 const inspect=new DatabaseSync(file,{readOnly:true});
 assert.equal(inspect.prepare("SELECT count(*) AS n FROM audit WHERE office_id=? AND action LIKE 'company.install:%'").get(officeB).n,1);
 verifyOfficeSceneScope(inspect,{expectedVersion:6});
 inspect.close();
});
