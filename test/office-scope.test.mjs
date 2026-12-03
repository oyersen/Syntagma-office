import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync,readFileSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {createHash} from 'node:crypto';
import {DatabaseSync} from 'node:sqlite';
import {openDb} from '../src/v2/db.mjs';
import {buildV2} from '../src/v2/server.mjs';
import {migrateOfficeScope,verifyOfficeScope} from '../src/v2/office-scope-migration.mjs';
import {migrateOfficeScopeFile} from '../tools/migrate-office-scope.mjs';
import {migrateOfficeFile} from '../tools/migrate-office.mjs';
import {verifyBackup} from '../tools/backup.mjs';

const digest=path=>createHash('sha256').update(readFileSync(path)).digest('hex');
const count=(db,table)=>db.prepare(`SELECT count(*) n FROM ${table}`).get().n;
const check=db=>{assert.equal(db.prepare('PRAGMA integrity_check').get().integrity_check,'ok');assert.equal(db.prepare('PRAGMA foreign_key_check').get(),undefined);};
const legacyTables=['users','sessions','agents','research_grants','objects','rooms','companies','company_members','jobs','job_contracts','projects','project_tasks','project_runs','project_docs','artifacts','memories','mcp_registry','mcp_presets','mcp_runs','execution_presets','execution_runs','events','usage_log','audit','meta','offices'];
const columns=db=>Object.fromEntries(legacyTables.map(t=>[t,db.prepare(`PRAGMA table_info("${t}")`).all().map(c=>c.name)]));
const rows=(db,cols)=>Object.fromEntries(legacyTables.map(t=>[t,db.prepare(`SELECT ${cols[t].map(c=>'"'+c+'"').join(',')} FROM "${t}" ORDER BY rowid`).all().map(r=>({...r}))]));
function fixture(t){const dir=mkdtempSync(join(tmpdir(),'syntagma-mo02-')),file=join(dir,'office.sqlite');t.after(()=>rmSync(dir,{recursive:true,force:true}));const db=openDb(file,{legacyFixture:true});return {dir,file,db};}
function records(db){
 db.prepare('INSERT INTO jobs(id,title,status,created,owner) VALUES(?,?,?,?,?)').run('job','Tarihsel görev','completed',1,'owner');
 db.prepare('INSERT INTO job_contracts(job,contract) VALUES(?,?)').run('job','{"requiredExperts":["nova"]}');
 db.prepare('INSERT INTO events(job,kind,text,created) VALUES(?,?,?,?)').run('job','output.version','v1',2);
 db.prepare('INSERT INTO usage_log(id,job,agent,provider,live,status,input_tokens,output_tokens,created) VALUES(?,?,?,?,?,?,?,?,?)').run('usage','job','nova','demo',0,'completed',7,9,3);
 const content=Buffer.from('sentetik teslimat');db.prepare('INSERT INTO artifacts(id,job,filename,content,bytes,sha256,created) VALUES(?,?,?,?,?,?,?)').run('artifact','job','result.txt',content,content.length,createHash('sha256').update(content).digest('hex'),4);
 db.prepare('INSERT INTO projects(id,name,description,repo,agents,created) VALUES(?,?,?,?,?,?)').run('project','Proje','','','["atlas","nova"]',5);
 db.prepare('INSERT INTO project_tasks(id,project_id,title,description,milestone,depends,created) VALUES(?,?,?,?,?,?,?)').run('task','project','İş','','','[]',6);
 db.prepare('INSERT INTO project_runs(task_id,job_id,demo) VALUES(?,?,?)').run('task','job',1);
 db.prepare('INSERT INTO memories(id,title,scope,scope_id,content,source_job,version,updated) VALUES(?,?,?,?,?,?,?,?)').run('memory','Not','agent','nova','İçerik','job',1,7);
}
test('MO-02 v1 backup and separate v2 migration preserve history, restart, FK and idempotency',async t=>{
 const f=fixture(t);records(f.db);const originalColumns=columns(f.db),oldRows=rows(f.db,originalColumns);f.db.close();const sourceHash=digest(f.file);
 assert.throws(()=>openDb(f.file),/ayrı hedefe Agent Prototype migration/);
 const r=await migrateOfficeScopeFile(f.file,join(f.dir,'backup'),join(f.dir,'recovered'));
 assert.equal((await verifyBackup(r.bundle)).sha256,r.backupSha256);
 const db=openDb(r.destination,{scopeFixture:true});verifyOfficeScope(db);check(db);
 assert.deepEqual(rows(db,originalColumns),oldRows);
 assert.equal(db.prepare('PRAGMA user_version').get().user_version,2);
 for(const table of ['jobs','job_contracts','events','usage_log','artifacts','projects','project_tasks','project_runs','memories'])assert.equal(count(db,table),1);
 assert.equal(db.prepare("SELECT contract FROM job_contracts WHERE job='job'").get().contract,'{"requiredExperts":["nova"]}');
 assert.equal(db.prepare("SELECT input_tokens,output_tokens FROM usage_log WHERE id='usage'").get().output_tokens,9);
 assert.equal(db.prepare("SELECT text FROM events WHERE job='job'").get().text,'v1');
 assert.deepEqual(Buffer.from(db.prepare("SELECT content FROM artifacts WHERE id='artifact'").get().content),Buffer.from('sentetik teslimat'));
 assert.equal(migrateOfficeScope(db),false);
 db.close();assert.equal(digest(f.file),sourceHash);
 const legacy=new DatabaseSync(f.file,{readOnly:true});assert.equal(legacy.prepare('PRAGMA user_version').get().user_version,1);legacy.close();
 const reopened=openDb(r.destination,{scopeFixture:true});verifyOfficeScope(reopened);check(reopened);reopened.close();
});
test('MO-02 v0 source passes through separate v1 and v2 targets without source overwrite',async t=>{
 const f=fixture(t);records(f.db);
 for(const table of ['objects','rooms','agents','companies','jobs','projects','memories'])f.db.exec(`DROP TRIGGER office_${table}_insert; DROP TABLE office_${table}`);
 f.db.exec('DROP TABLE offices; PRAGMA user_version=0');f.db.close();const original=digest(f.file);
 const first=await migrateOfficeFile(f.file,join(f.dir,'backup-v0'),join(f.dir,'v1'));
 const second=await migrateOfficeScopeFile(first.destination,join(f.dir,'backup-v1'),join(f.dir,'v2'));
 assert.equal(digest(f.file),original);
 const a=new DatabaseSync(f.file,{readOnly:true}),b=new DatabaseSync(first.destination,{readOnly:true});
 assert.equal(a.prepare('PRAGMA user_version').get().user_version,0);assert.equal(b.prepare('PRAGMA user_version').get().user_version,1);a.close();b.close();
 const target=openDb(second.destination,{scopeFixture:true});verifyOfficeScope(target);assert.equal(target.prepare("SELECT text FROM events WHERE job='job'").get().text,'v1');check(target);target.close();
});
test('MO-02 rollback and corrupt project links leave v1 unchanged',t=>{
 const f=fixture(t);records(f.db);const before=count(f.db,'events');
 assert.throws(()=>migrateOfficeScope(f.db,{beforeCommit:()=>{throw Error('sentetik kesinti');}}),/sentetik kesinti/);
 assert.equal(f.db.prepare('PRAGMA user_version').get().user_version,1);assert.equal(count(f.db,'events'),before);assert.equal(f.db.prepare('PRAGMA table_info(jobs)').all().some(c=>c.name==='office_id'),false);check(f.db);
 f.db.prepare("UPDATE projects SET agents='[\"missing\"]'").run();
 assert.throws(()=>migrateOfficeScope(f.db),/çözülemeyen proje ajanı/);assert.equal(f.db.prepare('PRAGMA user_version').get().user_version,1);
 f.db.prepare("UPDATE projects SET agents='[\"atlas\",\"nova\"]'").run();assert.equal(migrateOfficeScope(f.db),true);check(f.db);f.db.close();
});
test('MO-02 partial v1 schema is rejected without accepting a half migration',t=>{
 const f=fixture(t);f.db.exec("ALTER TABLE jobs ADD COLUMN office_id TEXT DEFAULT 'default'");
 assert.throws(()=>migrateOfficeScope(f.db),/kısmi jobs şeması/);
 assert.equal(f.db.prepare('PRAGMA user_version').get().user_version,1);
 assert.equal(f.db.prepare("SELECT name FROM sqlite_master WHERE name='__mo02_agents'").get(),undefined);
 check(f.db);f.db.close();
});
test('MO-02 two-office FK rejects cross-office links; unsupported second-office data stays blocked',t=>{
 const db=openDb(':memory:');t.after(()=>db.close());
 const other='11111111-1111-4111-8111-111111111111';
 db.prepare('INSERT INTO offices(id,name,status,created_at,archived_at) VALUES(?,?,?,?,?)').run(other,'İkinci','active',1,null);
 assert.throws(()=>db.prepare('INSERT INTO jobs(id,title,status,created,owner,office_id) VALUES(?,?,?,?,?,?)').run('other-job','B','completed',1,'x',other),/İkinci ofis veri yolu/);
 assert.equal(count(db,'jobs'),0);
 db.exec('DROP TRIGGER mo02_jobs_blocked_insert');
 db.prepare('INSERT INTO jobs(id,title,status,created,owner,office_id) VALUES(?,?,?,?,?,?)').run('other-job','B','completed',1,'x',other);
 assert.throws(()=>db.prepare('INSERT INTO artifacts(id,job,filename,content,bytes,sha256,created) VALUES(?,?,?,?,?,?,?)').run('cross','other-job','x',Buffer.from('x'),1,'a',1),/FOREIGN KEY/);
 assert.equal(count(db,'artifacts'),0);
 db.exec('DROP TRIGGER mo02_projects_blocked_insert');
 db.prepare('INSERT INTO projects(id,name,description,repo,agents,created,office_id) VALUES(?,?,?,?,?,?,?)').run('other-project','B','','','[]',1,other);
 assert.throws(()=>db.prepare('INSERT INTO project_tasks(id,project_id,title,description,milestone,depends,created) VALUES(?,?,?,?,?,?,?)').run('wrong','other-project','x','','','[]',1),/FOREIGN KEY/);
 assert.equal(count(db,'project_tasks'),0);
});
test('MO-02 authenticated API rejects second-office data, conflicts and archived writes before model calls',async t=>{
 const dir=mkdtempSync(join(tmpdir(),'syntagma-mo02-http-')),file=join(dir,'office.sqlite'),password='test-only-office-password-123';let calls=0;
 const providers={list:()=>[],ready:()=>true,run:async()=>{calls++;return 'unexpected';}};
 let server,url;
 const start=async()=>{server=buildV2({file,env:{SYNTAGMA_ADMIN_PASSWORD:password,ENABLE_LIVE:'0'},providers,delay:1});await new Promise(r=>server.listen(0,'127.0.0.1',r));url='http://127.0.0.1:'+server.address().port;};
 const stop=async()=>{if(server?.listening)await new Promise(r=>server.close(r));};
 await start();t.after(async()=>{await stop();rmSync(dir,{recursive:true,force:true});});
 const req=(path,method='GET',body={},cookie='')=>fetch(url+'/api/'+path,{method,headers:{...(cookie?{Cookie:cookie}:{}),...(method==='GET'?{}:{'Content-Type':'application/json','X-Syntagma-Request':'1'})},...(method==='GET'?{}:{body:JSON.stringify(body)})});
 const login=async name=>{const r=await req('login','POST',{name,password});assert.equal(r.status,200);return r.headers.get('set-cookie').split(';')[0];};
 assert.equal((await req('login','POST',{name:'admin',password,officeId:'bad'})).status,400);
 const admin=await login('admin');assert.equal((await req('state','GET',{},admin)).status,200);
 assert.equal((await req('me?officeId=bad','GET',{},admin)).status,400);
 assert.equal((await req('logout','POST',{officeId:'bad'},admin)).status,400);
 assert.equal((await req('state','GET',{},admin)).status,200);
 assert.equal((await req('admin/users','POST',{name:'operator',role:'OPERATOR',password},admin)).status,200);const operator=await login('operator');
 const created=await req('admin/offices','POST',{name:'İkinci Ofis'},admin);assert.equal(created.status,201);const {id}=await created.json();
 assert.equal((await req('offices/'+id,'GET',{},operator)).status,200);
 const closed=[
  ['state','GET'],['projects','GET'],['projects','POST'],['projects/00000000-0000-0000-0000-000000000000/tasks','POST'],
  ['project-tasks/00000000-0000-0000-0000-000000000000/run','POST'],['project-tasks/00000000-0000-0000-0000-000000000000/accept','POST'],
  ['project-documents/00000000-0000-0000-0000-000000000000','GET'],['jobs','POST'],['jobs/missing','GET'],['jobs/missing/cancel','POST'],
  ['artifacts','GET'],['artifacts/00000000-0000-0000-0000-000000000000','GET'],['admin/dashboard','GET'],
  ['admin/agents','POST'],['admin/objects','POST'],['admin/rooms','POST'],['admin/company/preview','POST'],['admin/company/install','POST'],
  ['admin/memory','GET'],['admin/memory','POST'],['admin/research','PUT'],['admin/mcp','GET'],['admin/mcp/discover','POST'],['admin/mcp/presets','POST'],
  ['admin/execution','GET'],['admin/execution/presets','POST'],['admin/integrations','PUT'],['admin/usage','GET'],['admin/usage','PUT']
 ];
 for(const [route,method] of closed){const r=await req(route+'?officeId='+id,method,{},admin);assert.equal(r.status,409,route+' '+method);}
 assert.equal((await req('jobs','POST',{title:'Engellenen',agents:['atlas'],officeId:id},operator)).status,409);
 assert.equal((await req('jobs','POST',{title:'Çelişki',agents:['atlas'],officeId:id},operator)).status,409);
 assert.equal((await req('jobs?officeId=default','POST',{title:'Çelişki',agents:['atlas'],officeId:id},operator)).status,400);
 assert.equal((await req('state?officeId=bad','GET',{},operator)).status,400);
 assert.equal((await req('state?officeId=default&officeId='+id,'GET',{},operator)).status,400);
 assert.equal((await req('admin/offices','POST',{name:'İzinsiz'},operator)).status,403);
 assert.equal((await req('admin/offices/'+id,'PUT',{status:'archived'},admin)).status,200);
 assert.equal((await (await req('offices/'+id,'GET',{},operator)).json()).status,'archived');
 assert.equal((await req('jobs','POST',{title:'Arşiv',agents:['atlas'],officeId:id},operator)).status,409);
 assert.equal((await req('admin/offices/'+id,'PUT',{status:'active',officeId:id},admin)).status,200);
 assert.equal((await req('admin/offices/default','PUT',{status:'archived'},admin)).status,409);
 assert.equal((await req('state?officeId=default','GET',{},operator)).status,200);
 assert.equal((await (await req('state','GET',{},operator)).json()).agents.length,(await (await req('state?officeId=default','GET',{},operator)).json()).agents.length);
 assert.equal((await req('offices/'+id+'?officeId=default','GET',{},admin)).status,400);
 assert.equal(calls,0);
 await stop();await start();const afterRestart=await login('admin');
 assert.equal((await (await req('offices/'+id,'GET',{},afterRestart)).json()).status,'active');
 assert.equal((await req('state','GET',{},afterRestart)).status,200);
 let db=new DatabaseSync(file,{readOnly:true});assert.equal(count(db,'jobs'),0);assert.equal(count(db,'artifacts'),0);assert.deepEqual(db.prepare('SELECT action FROM audit WHERE office_id=? ORDER BY seq').all(id).map(x=>x.action),['office.create:'+id,'office.archived:'+id,'office.active:'+id]);check(db);db.close();
 // Even a locally injected, unsupported second-office row cannot enter legacy lists or ID reads.
 db=new DatabaseSync(file);db.exec('PRAGMA foreign_keys=ON; DROP TRIGGER mo02_jobs_blocked_insert');
 db.prepare('INSERT INTO jobs(id,title,status,created,owner,office_id) VALUES(?,?,?,?,?,?)').run('foreign-job','B','running',1,'owner',id);db.close();
 assert.equal((await req('admin/offices/'+id,'PUT',{status:'archived'},afterRestart)).status,409);
 assert.equal((await req('state','GET',{},afterRestart)).status,409);
 assert.equal((await req('jobs/foreign-job','GET',{},afterRestart)).status,409);
 assert.equal(calls,0);
});
