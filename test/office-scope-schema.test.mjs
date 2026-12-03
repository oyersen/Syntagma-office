import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {DatabaseSync} from 'node:sqlite';
import {openDb} from '../src/v2/db.mjs';
import {OFFICE_SCHEMA,officeCatalog,officeSchema} from '../src/v2/office-scope.mjs';
import {buildV2} from '../src/v2/server.mjs';

const EXPECTED_SCHEMA={
 bounds:{width:20,depth:16,minX:-10,maxX:10,minZ:-8,maxZ:8},
 corridor:{axis:'z',min:-1,max:1},
 capacity:{maxObjects:40,maxRooms:8,maxAgents:12}
};

test('AD-UI-02 officeSchema returns deeply frozen read-only schema only for active offices',t=>{
 const db=openDb(':memory:');
 t.after(()=>db.close());
 assert.deepEqual(OFFICE_SCHEMA,EXPECTED_SCHEMA);
 assert.deepEqual(officeSchema({status:'active'}),EXPECTED_SCHEMA);
 assert.equal(Object.isFrozen(OFFICE_SCHEMA),true);
 assert.equal(Object.isFrozen(OFFICE_SCHEMA.bounds),true);
 assert.equal(Object.isFrozen(OFFICE_SCHEMA.corridor),true);
 assert.equal(Object.isFrozen(OFFICE_SCHEMA.capacity),true);
 assert.throws(()=>{OFFICE_SCHEMA.bounds.width=99;},TypeError);
 assert.throws(()=>{OFFICE_SCHEMA.corridor.min=-5;},TypeError);
 assert.throws(()=>{OFFICE_SCHEMA.capacity.maxAgents=99;},TypeError);
 assert.throws(()=>{OFFICE_SCHEMA.extra=true;},TypeError);

 for(const inactive of [{status:'archived'},{status:'unknown'},{},null,undefined]){
  assert.equal(officeSchema(inactive),null);
 }

 const archivedId='22222222-2222-4222-8222-222222222222';
 db.prepare('INSERT INTO offices(id,name,status,created_at,archived_at) VALUES(?,?,?,?,?)').run(archivedId,'Arşivli','archived',2,3);
 const catalog=officeCatalog(db);
 assert.deepEqual(catalog.find(o=>o.id==='default')?.schema,EXPECTED_SCHEMA);
 assert.equal(catalog.find(o=>o.id===archivedId)?.schema,null);
});

test('AD-UI-02 /api/state and /api/offices expose read-only schema and preserve MO-02 409 lock, RBAC and office_id boundaries',async t=>{
 const dir=mkdtempSync(join(tmpdir(),'syntagma-adui02-'));
 const file=join(dir,'office.sqlite');
 const password='test-only-schema-password-123';
 let calls=0;
 const providers={list:()=>[{id:'demo',label:'Demo',configured:true}],ready:()=>true,run:async()=>{calls++;return 'unexpected';}};
 const server=buildV2({file,env:{SYNTAGMA_ADMIN_PASSWORD:password,ENABLE_LIVE:'0'},providers,delay:1});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 t.after(async()=>{
  if(server.listening)await new Promise(r=>server.close(r));
  rmSync(dir,{recursive:true,force:true});
 });
 const url='http://127.0.0.1:'+server.address().port;
 const req=(path,method='GET',body={},cookie='')=>fetch(url+'/api/'+path,{
  method,
  headers:{...(cookie?{Cookie:cookie}:{}),...(method==='GET'?{}:{'Content-Type':'application/json','X-Syntagma-Request':'1'})},
  ...(method==='GET'?{}:{body:JSON.stringify(body)})
 });
 const login=async name=>{
  const r=await req('login','POST',{name,password});
  assert.equal(r.status,200);
  return r.headers.get('set-cookie').split(';')[0];
 };

 // Unauthenticated access must fail closed.
 for(const endpoint of ['state','offices','offices/default']){
  assert.equal((await req(endpoint)).status,401);
 }

 const admin=await login('admin');
 assert.equal((await req('admin/users','POST',{name:'operator',role:'OPERATOR',password},admin)).status,200);
 assert.equal((await req('admin/users','POST',{name:'viewer',role:'VIEWER',password},admin)).status,200);
 const operator=await login('operator');
 const viewer=await login('viewer');

 // Active default office exposes schema across authenticated roles.
 for(const cookie of [admin,operator,viewer]){
  const stateRes=await req('state','GET',{},cookie);
  assert.equal(stateRes.status,200);
  assert.deepEqual((await stateRes.json()).schema,EXPECTED_SCHEMA);

  const explicitStateRes=await req('state?officeId=default','GET',{},cookie);
  assert.equal(explicitStateRes.status,200);
  assert.deepEqual((await explicitStateRes.json()).schema,EXPECTED_SCHEMA);

  const officesRes=await req('offices','GET',{},cookie);
  assert.equal(officesRes.status,200);
  const offices=await officesRes.json();
  assert.equal(offices.length,1);
  assert.deepEqual(offices[0].schema,EXPECTED_SCHEMA);

  const singleOfficeRes=await req('offices/default','GET',{},cookie);
  assert.equal(singleOfficeRes.status,200);
  assert.deepEqual((await singleOfficeRes.json()).schema,EXPECTED_SCHEMA);
 }

 // Geometry bounds/corridor enforced consistently with schema; RBAC preserved.
 assert.equal((await req('admin/objects','POST',{name:'Köşe bitki',type:'plant',x:9,z:7,rotation:0},admin)).status,200);
 assert.equal((await req('admin/objects','POST',{name:'Sınır dışı',type:'desk',x:10,z:4,rotation:0},admin)).status,400);
 assert.equal((await req('admin/objects','POST',{name:'Koridor',type:'desk',x:0,z:0,rotation:0},admin)).status,400);
 assert.equal((await req('admin/objects','POST',{name:'Yetkisiz',type:'plant',x:8,z:6,rotation:0},viewer)).status,403);
 assert.equal((await req('admin/offices','POST',{name:'İzinsiz'},operator)).status,403);
 assert.equal((await req('admin/offices','POST',{name:'İzinsiz'},viewer)).status,403);
 assert.equal((await req('admin/offices/default','PUT',{status:'archived'},operator)).status,403);

 // Read-only schema cannot be overridden via client input or missing write endpoints.
 assert.equal((await req('state','PUT',{schema:{bounds:{width:999}}},admin)).status,404);
 assert.equal((await req('offices','POST',{schema:{bounds:{width:999}}},admin)).status,404);
 assert.equal((await req('offices/default/schema','PUT',{bounds:{width:999}},admin)).status,404);
 const created=await req('admin/offices','POST',{name:'Şube Ofis',schema:{bounds:{width:999},capacity:{maxAgents:99}}},admin);
 assert.equal(created.status,201);
 const {id:otherId}=await created.json();

 // Active second office has read-only canonical schema in /api/offices, while /api/state stays locked with 409 (MO-02).
 const catalogWithTwo=await (await req('offices','GET',{},operator)).json();
 assert.equal(catalogWithTwo.length,2);
 assert.deepEqual(catalogWithTwo.find(o=>o.id===otherId)?.schema,EXPECTED_SCHEMA);
 assert.deepEqual((await (await req('offices/'+otherId,'GET',{},operator)).json()).schema,EXPECTED_SCHEMA);
 assert.equal((await req('state?officeId='+otherId,'GET',{},admin)).status,409);
 assert.equal((await req('state?officeId='+otherId,'GET',{},operator)).status,409);
 assert.equal((await req('admin/objects?officeId='+otherId,'POST',{name:'Kapalı',type:'plant',x:8,z:6,rotation:0},admin)).status,409);

 // Archiving second office removes active schema in /api/offices and keeps /api/state locked.
 assert.equal((await req('admin/offices/'+otherId,'PUT',{status:'archived'},admin)).status,200);
 const archivedEntry=await (await req('offices/'+otherId,'GET',{},viewer)).json();
 assert.equal(archivedEntry.status,'archived');
 assert.equal(archivedEntry.schema,null);
 const catalogArchived=await (await req('offices','GET',{},viewer)).json();
 assert.equal(catalogArchived.find(o=>o.id===otherId)?.schema,null);
 assert.deepEqual(catalogArchived.find(o=>o.id==='default')?.schema,EXPECTED_SCHEMA);
 assert.equal((await req('state?officeId='+otherId,'GET',{},admin)).status,409);

 // Restoring second office restores active schema metadata while preserving officeId validation and 409 lock.
 assert.equal((await req('admin/offices/'+otherId,'PUT',{status:'active'},admin)).status,200);
 assert.deepEqual((await (await req('offices/'+otherId,'GET',{},operator)).json()).schema,EXPECTED_SCHEMA);
 assert.equal((await req('state?officeId=bad','GET',{},admin)).status,400);
 assert.equal((await req('offices?officeId=bad','GET',{},admin)).status,400);
 assert.equal((await req('offices?officeId=default&officeId='+otherId,'GET',{},admin)).status,400);
 assert.equal((await req('offices?officeId=00000000-0000-0000-0000-000000000000','GET',{},admin)).status,404);
 assert.equal((await req('offices/'+otherId+'?officeId=default','GET',{},admin)).status,400);

 // Foreign office_id row in SQLite still triggers 409 fail-closed boundary on /api/state.
 const raw=new DatabaseSync(file);
 raw.exec('PRAGMA foreign_keys=ON; DROP TRIGGER mo02_jobs_blocked_insert');
 raw.prepare('INSERT INTO jobs(id,title,status,created,owner,office_id) VALUES(?,?,?,?,?,?)').run('foreign-schema-job','B','queued',1,'owner',otherId);
 raw.close();
 assert.equal((await req('state','GET',{},admin)).status,409);
 assert.equal(calls,0);
});
