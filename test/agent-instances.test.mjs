import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync,readFileSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {createHash,randomUUID} from 'node:crypto';
import {openDb} from '../src/v2/db.mjs';
import {migrateAgentInstances,verifyAgentInstances} from '../src/v2/agent-instance-migration.mjs';
import {migrateAgentInstanceFile} from '../tools/migrate-agent-instances.mjs';
import {createAgentInstances} from '../src/v2/agent-instances.mjs';
import {createAgentPrototypes} from '../src/v2/agent-prototypes.mjs';
import {createWorkforce} from '../src/v2/workforce.mjs';
import {buildV2} from '../src/v2/server.mjs';

const admin={id:'admin',role:'ADMIN'},viewer={id:'viewer',role:'VIEWER'};
const providers={list:()=>[{id:'demo'}],ready:()=>true,run:async()=>{throw Error('model çağrısı yok');}};
const sha=file=>createHash('sha256').update(readFileSync(file)).digest('hex');
const rows=(db,table)=>db.prepare(`SELECT * FROM ${table} ORDER BY rowid`).all().map(r=>({...r}));

test('MO-04 v3 backup to separate v4 target preserves records, rollback and idempotency',async t=>{
 const dir=mkdtempSync(join(tmpdir(),'syntagma-mo04-migration-')),file=join(dir,'source.sqlite');t.after(()=>rmSync(dir,{recursive:true,force:true}));
 const source=openDb(file,{prototypeFixture:true});source.prepare('INSERT INTO jobs(id,title,status,created,owner) VALUES(?,?,?,?,?)').run('old','Tarihsel','completed',1,'owner');source.prepare('INSERT INTO events(job,kind,text,created) VALUES(?,?,?,?)').run('old','agent.output','Geçmiş çıktı',2);
 source.prepare('INSERT INTO job_contracts(job,contract) VALUES(?,?)').run('old','{"requiredExperts":["nova"]}');
 source.prepare('INSERT INTO usage_log(id,job,agent,provider,live,status,input_tokens,output_tokens,created) VALUES(?,?,?,?,?,?,?,?,?)').run('usage','old','nova','demo',0,'completed',3,5,3);
 const bytes=Buffer.from('sentetik geçmiş');source.prepare('INSERT INTO artifacts(id,job,filename,content,bytes,sha256,created) VALUES(?,?,?,?,?,?,?)').run('artifact','old','old.txt',bytes,bytes.length,createHash('sha256').update(bytes).digest('hex'),4);
 source.prepare('INSERT INTO companies(id,name,template_id,created) VALUES(?,?,?,?)').run('company','Şirket','software',5);
 source.prepare('INSERT INTO company_members(company_id,agent_id,title,brief,position) VALUES(?,?,?,?,?)').run('company','atlas','CEO','Tarihsel şirket brief',0);
 const before=Object.fromEntries(['agents','jobs','events','job_contracts','usage_log','artifacts','agent_prototypes','agent_prototype_versions','agent_prototype_bindings','company_members','audit'].map(x=>[x,rows(source,x)]));
 assert.throws(()=>migrateAgentInstances(source,{beforeCommit:()=>{throw Error('sentetik kesinti');}}),/sentetik kesinti/);
 assert.equal(source.prepare('PRAGMA user_version').get().user_version,3);assert.equal(source.prepare("SELECT 1 FROM sqlite_master WHERE name='job_agent_snapshots'").get(),undefined);
 source.exec('CREATE TABLE job_agent_snapshots(id TEXT)');assert.throws(()=>migrateAgentInstances(source),/kısmi şema/);source.exec('DROP TABLE job_agent_snapshots');source.close();const hash=sha(file);
 assert.throws(()=>openDb(file),/ayrı hedefe Agent Instance migration/);
 const result=await migrateAgentInstanceFile(file,join(dir,'backup'),join(dir,'target'));assert.equal(sha(file),hash);
 let db=openDb(result.destination,{instanceFixture:true});verifyAgentInstances(db);for(const [table,expected] of Object.entries(before))assert.deepEqual(rows(db,table).map(r=>Object.fromEntries(Object.entries(r).filter(([k])=>Object.keys(expected[0]??{}).includes(k)))),expected);
 assert.equal(rows(db,'job_agent_snapshots').length,0);assert.equal(migrateAgentInstances(db),false);db.close();db=openDb(result.destination,{instanceFixture:true});verifyAgentInstances(db);assert.equal(db.prepare('PRAGMA foreign_key_check').get(),undefined);db.close();
});

test('MO-04 independent instances, explicit apply, profile revision, archived prototype and office relations',t=>{
 const db=openDb(':memory:',{instanceFixture:true});t.after(()=>db.close());const instances=createAgentInstances(db,providers),prototypes=createAgentPrototypes(db,providers);
 const proto=prototypes.create({name:'Mimar',role:'planner',provider:'demo',department:'Plan',instructions:'Genel plan hazırla.'},admin).id;
 db.prepare("INSERT INTO objects(id,type,name,x,z,rotation) VALUES('d4','desk','D4',9,0,0)").run();
 db.prepare("INSERT INTO objects(id,type,name,x,z,rotation) VALUES('d5','desk','D5',-9,0,0)").run();
 const a=instances.create({prototypeId:proto,prototypeVersion:1,desk:'d4'},admin).id,b=instances.create({prototypeId:proto,prototypeVersion:1,desk:'d5'},admin).id;
 assert.notEqual(a,b);assert.equal(instances.detail(a,admin).instructions,'Genel plan hazırla.');assert.throws(()=>instances.list(viewer),{status:403});
 prototypes.revise(proto,{name:'Baş Mimar',role:'planner',provider:'demo',department:'Plan',instructions:'Yeni talimat',expectedVersion:1},admin);
 assert.equal(instances.detail(a,admin).prototype_version,1);assert.equal(instances.detail(a,admin).name,'Mimar');
 assert.throws(()=>instances.apply(a,{expectedRevision:0,expectedPrototypeVersion:1,targetVersion:2},admin),{status:409});
 assert.deepEqual(instances.apply(a,{expectedRevision:1,expectedPrototypeVersion:1,targetVersion:2},admin),{id:a,prototypeVersion:2,profileRevision:2});
 assert.equal(instances.detail(a,admin).instructions,'Yeni talimat');assert.equal(instances.detail(b,admin).prototype_version,1);
 assert.throws(()=>instances.apply(a,{expectedRevision:1,expectedPrototypeVersion:1,targetVersion:2},admin),{status:409});
 assert.throws(()=>instances.edit(a,{expectedRevision:1,name:'Eski'},admin),{status:409});
 assert.equal(instances.edit(a,{expectedRevision:2,name:'Özel Mimar'},admin).profileRevision,3);
 assert.equal(instances.detail(a,admin).name,'Özel Mimar');assert.equal(instances.detail(b,admin).name,'Mimar');
 prototypes.archive(proto,admin);assert.throws(()=>instances.create({prototypeId:proto,prototypeVersion:2,desk:'d1'},admin),{status:409});
 assert.equal(instances.detail(a,admin).prototype_version,2);assert.equal(db.prepare('SELECT count(*) n FROM audit WHERE action LIKE ?').get('instance.%').n,4);
 verifyAgentInstances(db);
});

test('MO-04 two-office isolated fixture rejects cross-office desk, room and company; HTTP lock remains',t=>{
 const db=openDb(':memory:',{instanceFixture:true});t.after(()=>db.close());const instances=createAgentInstances(db,providers),prototypes=createAgentPrototypes(db,providers);
 const proto=prototypes.create({name:'Analist',role:'maker',provider:'demo',department:'Üretim',instructions:''},admin).id;
 const other=randomUUID();db.prepare("INSERT INTO offices(id,name,status,created_at) VALUES(?,?,'active',1)").run(other,'Other');
 for(const table of ['objects','rooms','companies','agents','company_members'])db.exec(`DROP TRIGGER mo02_${table}_blocked_insert`);
 db.prepare('INSERT INTO objects(id,type,name,x,z,rotation,office_id) VALUES(?,?,?,?,?,?,?)').run('other-desk','desk','Other',0,0,0,other);
 db.prepare('INSERT INTO rooms(id,name,x,z,width,depth,doorSide,doorOffset,office_id) VALUES(?,?,?,?,?,?,?,?,?)').run('other-room','Other',0,0,5,5,'N',0,other);
 db.prepare('INSERT INTO companies(id,name,template_id,created,office_id) VALUES(?,?,?,?,?)').run('other-company','Other','software',1,other);
 assert.throws(()=>instances.create({prototypeId:proto,prototypeVersion:1,desk:'d1',roomId:'other-room'},admin,other),{status:400});
 assert.throws(()=>instances.create({prototypeId:proto,prototypeVersion:1,desk:'other-desk'},admin),{status:400});
 db.prepare("INSERT INTO objects(id,type,name,x,z,rotation) VALUES('d4','desk','D4',9,0,0)").run();
 assert.throws(()=>instances.create({prototypeId:proto,prototypeVersion:1,desk:'d4',companyId:'other-company',companyTitle:'A'},admin),{status:400});
 const id=instances.create({prototypeId:proto,prototypeVersion:1,desk:'other-desk',roomId:'other-room',companyId:'other-company',companyTitle:'A',companyBrief:'İzole brief'},admin,other).id;
 db.prepare('INSERT INTO companies(id,name,template_id,created) VALUES(?,?,?,?)').run('default-company','Default','software',2);
 assert.throws(()=>instances.edit(id,{expectedRevision:1,companyId:'default-company',companyTitle:'B'},admin,other),{status:400});
 assert.throws(()=>instances.edit(id,{expectedRevision:1,roomId:'default-room'},admin,other),{status:400});
 assert.equal(instances.list(admin,'default').some(a=>a.id===id),false);assert.equal(instances.detail(id,admin,other).company.brief,'İzole brief');
 assert.throws(()=>instances.detail(id,admin,'default'),{status:404});
 assert.equal(db.prepare('PRAGMA foreign_key_check').get(),undefined);
});

test('MO-04 task profile snapshot is immutable across apply, restart and busy work',async t=>{
 const dir=mkdtempSync(join(tmpdir(),'syntagma-mo04-job-')),file=join(dir,'db.sqlite');t.after(()=>rmSync(dir,{recursive:true,force:true}));
 let db=openDb(file,{instanceFixture:true});const instances=createAgentInstances(db,providers),prototypes=createAgentPrototypes(db,providers);
 const proto=prototypes.create({name:'Mimar',role:'planner',provider:'demo',department:'Plan',instructions:'İlk talimat'},admin).id;
 db.prepare("INSERT INTO objects(id,type,name,x,z,rotation) VALUES('d4','desk','D4',9,0,0)").run();const agent=instances.create({prototypeId:proto,prototypeVersion:1,desk:'d4'},admin).id;
 let release;const run=()=>new Promise(r=>{release=r;});const wf=createWorkforce(db,{ready:()=>true,run:async()=>{await run();return '[SİMÜLASYON] çıktı';}},{delay:0});
 const job=wf.submit({title:'Sentetik',agents:[agent]},admin);await new Promise(r=>setTimeout(r,15));
 assert.throws(()=>instances.edit(agent,{expectedRevision:1,name:'Yeni'},admin),{status:409});
 assert.throws(()=>instances.apply(agent,{expectedRevision:1,expectedPrototypeVersion:1,targetVersion:2},admin),{status:409});
 const first={...db.prepare('SELECT * FROM job_agent_snapshots WHERE job=?').get(job.id)};assert.equal(first.instructions,'İlk talimat');
 release();await job.done;
 prototypes.revise(proto,{name:'Yeni Mimar',role:'planner',provider:'demo',department:'Plan',instructions:'Sonraki talimat',expectedVersion:1},admin);
 instances.apply(agent,{expectedRevision:1,expectedPrototypeVersion:1,targetVersion:2},admin);
 assert.deepEqual({...db.prepare('SELECT * FROM job_agent_snapshots WHERE job=?').get(job.id)},first);
 assert.throws(()=>db.prepare('UPDATE job_agent_snapshots SET name=? WHERE job=?').run('Bozuk',job.id),/değiştirilemez/);
 db.close();db=openDb(file,{instanceFixture:true});assert.deepEqual({...db.prepare('SELECT * FROM job_agent_snapshots WHERE job=?').get(job.id)},first);verifyAgentInstances(db);db.close();
});

test('MO-04 HTTP ADMIN lifecycle and second-office lock, without model calls',async t=>{
 const dir=mkdtempSync(join(tmpdir(),'syntagma-mo04-http-')),file=join(dir,'app.sqlite'),password='mo04-test-only-password-123';let calls=0;
 const server=buildV2({file,env:{SYNTAGMA_ADMIN_PASSWORD:password,ENABLE_LIVE:'0'},providers:{...providers,run:async()=>{calls++;throw Error('unexpected model');}},delay:0});await new Promise(r=>server.listen(0,'127.0.0.1',r));t.after(async()=>{await new Promise(r=>server.close(r));rmSync(dir,{recursive:true,force:true});});const base='http://127.0.0.1:'+server.address().port;
 const req=(path,method='GET',body={},cookie='')=>fetch(base+'/api/'+path,{method,headers:{...(cookie?{Cookie:cookie}:{}),...(method==='GET'?{}:{'Content-Type':'application/json','X-Syntagma-Request':'1'})},...(method==='GET'?{}:{body:JSON.stringify(body)})});
 const login=async name=>{const r=await req('login','POST',{name,password});assert.equal(r.status,200);return r.headers.get('set-cookie').split(';')[0];};
 assert.equal((await req('admin/instances')).status,401);const cookie=await login('admin');
 assert.equal((await req('admin/users','POST',{name:'viewer',role:'VIEWER',password},cookie)).status,200);const viewerCookie=await login('viewer');assert.equal((await req('admin/instances','GET',{},viewerCookie)).status,403);
 const office=await req('admin/offices','POST',{name:'Other'},cookie),other=(await office.json()).id;assert.deepEqual(await (await req('admin/instances?officeId='+other,'GET',{},cookie)).json(),[]);assert.equal((await req('admin/prototypes?officeId='+other,'GET',{},cookie)).status,409);
 assert.equal((await req('admin/instances','POST',{prototypeId:'agent:atlas',prototypeVersion:1,desk:'d1'},cookie)).status,409);
 const object=await req('admin/objects','POST',{type:'desk',name:'D4',x:6,z:5,rotation:0},cookie);assert.equal(object.status,200);const desk=(await object.json()).id;
 const createdPrototype=await req('admin/prototypes','POST',{name:'Planlayıcı',role:'planner',provider:'demo',department:'Plan',instructions:'İlk yönerge'},cookie);assert.equal(createdPrototype.status,201);const prototype=(await createdPrototype.json()).id;
 assert.equal((await req('admin/instances','POST',{prototypeId:prototype,prototypeVersion:1,desk},viewerCookie)).status,403);
 const created=await req('admin/instances','POST',{prototypeId:prototype,prototypeVersion:1,desk},cookie);assert.equal(created.status,201);const id=(await created.json()).id;
 assert.equal((await req('admin/instances/'+id,'GET',{},cookie)).status,200);
 assert.equal((await req('admin/instances/'+id,'PUT',{expectedRevision:0,name:'Eski'},cookie)).status,409);
 assert.equal((await req('admin/prototypes/'+prototype+'/versions','POST',{name:'Baş Planlayıcı',role:'planner',provider:'demo',department:'Plan',instructions:'Yeni yönerge',expectedVersion:1},cookie)).status,201);
 assert.equal((await (await req('admin/instances/'+id,'GET',{},cookie)).json()).prototype_version,1);
 assert.equal((await req('admin/instances/'+id+'/apply','POST',{expectedRevision:1,expectedPrototypeVersion:1,targetVersion:2},cookie)).status,200);
 assert.equal((await req('admin/instances/'+id+'/apply','POST',{expectedRevision:1,expectedPrototypeVersion:1,targetVersion:2},cookie)).status,409);
 assert.equal((await (await req('admin/instances/'+id,'GET',{},cookie)).json()).name,'Baş Planlayıcı');
 const list=await (await req('admin/instances','GET',{},cookie)).json();assert.equal(list.length,4);assert.equal(calls,0);
});
