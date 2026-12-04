import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {openDb} from '../src/v2/db.mjs';
import {OFFICE_SCHEMA,officeCatalog,officeSchema} from '../src/v2/office-scope.mjs';
import {buildV2} from '../src/v2/server.mjs';

const EXPECTED_SCHEMA={
 bounds:{width:20,depth:16,minX:-10,maxX:10,minZ:-8,maxZ:8},
 corridor:{axis:'z',min:-1,max:1},
 capacity:{maxObjects:40,maxRooms:8,maxAgents:12}
};

test('AD-UI-02 officeSchema exposes frozen read-only schema only for active offices',()=>{
 assert.deepEqual(OFFICE_SCHEMA,EXPECTED_SCHEMA);
 assert.equal(Object.isFrozen(OFFICE_SCHEMA),true);
 assert.equal(Object.isFrozen(OFFICE_SCHEMA.bounds),true);
 assert.equal(Object.isFrozen(OFFICE_SCHEMA.corridor),true);
 assert.equal(Object.isFrozen(OFFICE_SCHEMA.capacity),true);
 assert.equal(officeSchema({status:'active'}),OFFICE_SCHEMA);
 assert.equal(officeSchema({status:'archived'}),null);
 assert.equal(officeSchema(null),null);
 assert.equal(officeSchema(undefined),null);

 const dir=mkdtempSync(join(tmpdir(),'syntagma-schema-unit-'));
 try{
  const db=openDb(join(dir,'v2.sqlite'));
  db.prepare('INSERT INTO offices(id,name,status,created_at,archived_at) VALUES(?,?,?,?,?)').run('00000000-0000-4000-8000-000000000099','Arşiv Ofis','archived',1,2);
  const catalog=officeCatalog(db);
  assert.deepEqual(catalog.find(o=>o.id==='default')?.schema,EXPECTED_SCHEMA);
  assert.equal(catalog.find(o=>o.id==='00000000-0000-4000-8000-000000000099')?.schema,null);
  db.close();
 }finally{rmSync(dir,{recursive:true,force:true});}
});

test('AD-UI-02 /api/state and /api/offices expose read-only schema with multi-office isolation and RBAC',async t=>{
 const dir=mkdtempSync(join(tmpdir(),'syntagma-schema-api-'));
 const file=join(dir,'v2.sqlite');
 let calls=0;
 const server=buildV2({
  file,
  env:{SYNTAGMA_ADMIN_PASSWORD:'admin-pass-1234',ENABLE_LIVE:'0'},
  providers:{list:()=>[{id:'demo',label:'Demo',configured:true}],run:async()=>{calls++;return {text:'ok'};}},
  delay:1
 });
 t.after(async()=>{server.closeAllConnections?.();await new Promise(r=>server.close(r));rmSync(dir,{recursive:true,force:true});});
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const {port}=server.address();
 const base=`http://127.0.0.1:${port}`;

 const req=(path,method='GET',body,cookie)=>{
  const headers={Host:`127.0.0.1:${port}`};
  if(cookie)headers.Cookie=cookie;
  if(method!=='GET'){headers['Content-Type']='application/json';headers['X-Syntagma-Request']='1';}
  return fetch(`${base}/api/${path}`,{method,headers,body:method==='GET'?undefined:JSON.stringify(body||{})});
 };
 const login=async(name,password)=>{
  const r=await req('login','POST',{name,password});
  assert.equal(r.status,200);
  return r.headers.get('set-cookie').split(';')[0];
 };

 const admin=await login('admin','admin-pass-1234');
 assert.equal((await req('admin/users','POST',{name:'operator',password:'oper-pass-1234',role:'OPERATOR'},admin)).status,200);
 assert.equal((await req('admin/users','POST',{name:'viewer',password:'view-pass-1234',role:'VIEWER'},admin)).status,200);
 const [operator,viewer]=await Promise.all([
  login('operator','oper-pass-1234'),
  login('viewer','view-pass-1234')
 ]);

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

 // Active second office has read-only canonical schema in /api/offices and /api/state.
 const catalogWithTwo=await (await req('offices','GET',{},operator)).json();
 assert.equal(catalogWithTwo.length,2);
 assert.deepEqual(catalogWithTwo.find(o=>o.id===otherId)?.schema,EXPECTED_SCHEMA);
 assert.deepEqual((await (await req('offices/'+otherId,'GET',{},operator)).json()).schema,EXPECTED_SCHEMA);
 const otherState=await req('state?officeId='+otherId,'GET',{},operator);
 assert.equal(otherState.status,200);
 assert.deepEqual((await otherState.json()).schema,EXPECTED_SCHEMA);

 // Archiving second office removes active schema in /api/offices & /api/state and blocks writes with 409.
 assert.equal((await req('admin/offices/'+otherId,'PUT',{status:'archived'},admin)).status,200);
 const archivedEntry=await (await req('offices/'+otherId,'GET',{},viewer)).json();
 assert.equal(archivedEntry.status,'archived');
 assert.equal(archivedEntry.schema,null);
 const catalogArchived=await (await req('offices','GET',{},viewer)).json();
 assert.equal(catalogArchived.find(o=>o.id===otherId)?.schema,null);
 assert.deepEqual(catalogArchived.find(o=>o.id==='default')?.schema,EXPECTED_SCHEMA);
 assert.equal((await (await req('state?officeId='+otherId,'GET',{},admin)).json()).schema,null);
 assert.equal((await req('admin/objects?officeId='+otherId,'POST',{name:'Kapalı',type:'plant',x:8,z:6,rotation:0},admin)).status,409);

 // Restoring second office restores active schema metadata while preserving officeId validation.
 assert.equal((await req('admin/offices/'+otherId,'PUT',{status:'active'},admin)).status,200);
 assert.deepEqual((await (await req('offices/'+otherId,'GET',{},operator)).json()).schema,EXPECTED_SCHEMA);
 assert.equal((await req('state?officeId=bad','GET',{},admin)).status,400);
 assert.equal((await req('offices?officeId=bad','GET',{},admin)).status,400);
 assert.equal((await req('offices?officeId=default&officeId='+otherId,'GET',{},admin)).status,400);
 assert.equal((await req('offices?officeId=00000000-0000-0000-0000-000000000000','GET',{},admin)).status,404);
 assert.equal((await req('offices/'+otherId+'?officeId=default','GET',{},admin)).status,400);
 assert.equal(calls,0);
});
