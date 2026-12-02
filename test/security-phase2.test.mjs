import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {buildV2} from '../src/v2/server.mjs';

const password='phase-two-local-fixture-password';

async function office(t){
 const dir=mkdtempSync(join(tmpdir(),'syntagma-security-'));
 const server=buildV2({file:join(dir,'office.sqlite'),env:{SYNTAGMA_ADMIN_PASSWORD:password,ENABLE_LIVE:'0'},delay:1});
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 t.after(async()=>{await new Promise(resolve=>server.close(resolve));rmSync(dir,{recursive:true,force:true});});
 const base='http://127.0.0.1:'+server.address().port;
 async function request(path,method='GET',body,cookie='',headers={}){
  return fetch(base+path,{method,headers:{...(cookie?{Cookie:cookie}:{}),...(method==='GET'?{}:{'Content-Type':'application/json','X-Syntagma-Request':'1'}),...headers},...(method==='GET'?{}:{body:JSON.stringify(body??{})})});
 }
 async function login(name='admin',pass=password){
  const result=await request('/api/login','POST',{name,password:pass});
  assert.equal(result.status,200,`login ${name}`);
  return result.headers.get('set-cookie').split(';')[0];
 }
 return {request,login,base};
}

test('HTTP role matrix denies anonymous and viewer mutations, reserves administration',async t=>{
 const {request,login}=await office(t);
 const admin=await login();
 for(const role of ['OPERATOR','VIEWER'])assert.equal((await request('/api/admin/users','POST',{name:role.toLowerCase(),password,role},admin)).status,200);
 const operator=await login('operator'),viewer=await login('viewer');
 const cases=[
  ['/api/state','GET',undefined,200,200,200],
  ['/api/jobs','POST',{title:'Fixture demo',agents:['atlas']},202,202,403],
  ['/api/projects','GET',undefined,200,200,200],
  ['/api/projects','POST',{name:'Test',agents:['atlas']},201,403,403],
  ['/api/admin/users','GET',undefined,200,403,403],
  ['/api/admin/audit','GET',undefined,200,403,403],
  ['/api/admin/provider-health','GET',undefined,200,403,403],
  ['/api/admin/memory','GET',undefined,200,403,403]
 ];
 for(const [path,method,body,a,o,v] of cases){
  assert.equal((await request(path,method,body)).status,401,`anonymous ${method} ${path}`);
  for(const [cookie,expected,role] of [[admin,a,'admin'],[operator,o,'operator'],[viewer,v,'viewer']]){
   assert.equal((await request(path,method,body,cookie)).status,expected,`${role} ${method} ${path}`);
  }
 }
});

test('HTTP user rename, role change, password reset and deletion revoke every session',async t=>{
 const {request,login}=await office(t),admin=await login();
 const created=await request('/api/admin/users','POST',{name:'member',role:'VIEWER',password},admin);
 assert.equal(created.status,200);const {id}=await created.json();
 const old1=await login('member'),old2=await login('member');
 assert.equal((await request('/api/admin/users/'+id,'PUT',{name:'renamed',role:'VIEWER'},admin)).status,200);
 for(const cookie of [old1,old2])assert.equal((await request('/api/me','GET',undefined,cookie)).status,401,'rename must revoke old sessions');
 const renamed=await login('renamed');
 assert.equal((await request('/api/admin/users/'+id,'PUT',{name:'renamed',role:'OPERATOR'},admin)).status,200);
 assert.equal((await request('/api/me','GET',undefined,renamed)).status,401);
 const operator=await login('renamed');
 const submitted=await request('/api/jobs','POST',{title:'Demo',agents:['atlas']},operator);
 assert.equal(submitted.status,202);const jobId=(await submitted.json()).id;
 let finished=false;
 for(let i=0;i<100;i++){
  const detail=await (await request('/api/jobs/'+jobId,'GET',undefined,operator)).json();
  if(detail.job.status==='completed'){finished=true;break;}
  await new Promise(resolve=>setTimeout(resolve,20));
 }
 assert.equal(finished,true,'demo job must complete before user configuration changes');
 assert.equal((await request('/api/admin/users/'+id,'PUT',{name:'renamed',role:'OPERATOR',password:'new-local-fixture-password'},admin)).status,200);
 assert.equal((await request('/api/me','GET',undefined,operator)).status,401);
 assert.equal((await request('/api/login','POST',{name:'renamed',password})).status,401);
 const reset=await login('renamed','new-local-fixture-password');
 assert.equal((await request('/api/admin/users/'+id,'DELETE',{},admin)).status,200);
 assert.equal((await request('/api/me','GET',undefined,reset)).status,401);
 assert.equal((await request('/api/login','POST',{name:'renamed',password:'new-local-fixture-password'})).status,401);
 const adminId=(await (await request('/api/me','GET',undefined,admin)).json()).id;
 assert.equal((await request('/api/admin/users/'+adminId,'DELETE',{},admin)).status,409);
 assert.equal((await request('/api/me','GET',undefined,admin)).status,200);
 assert.equal((await request('/api/admin/users/'+adminId,'PUT',{name:'admin',role:'ADMIN',password:'new-admin-fixture-password'},admin)).status,200);
 assert.equal((await request('/api/me','GET',undefined,admin)).status,401,'self password reset revokes current session');
 assert.equal((await request('/api/login','POST',{name:'admin',password})).status,401);
 const nextAdmin=await login('admin','new-admin-fixture-password');
 assert.equal((await request('/api/admin/users','GET',undefined,nextAdmin)).status,200);
});

test('shared workspace permits authenticated reads while preserving admin write boundary',async t=>{
 const {request,login}=await office(t),admin=await login();
 assert.equal((await request('/api/admin/users','POST',{name:'reader',role:'VIEWER',password},admin)).status,200);
 const viewer=await login('reader');
 const create=await request('/api/projects','POST',{name:'Shared fixture',agents:['atlas']},admin);
 assert.equal(create.status,201);const {id}=await create.json();
 const document=await request('/api/projects/'+id+'/documents','POST',{path:'notes.md',content:'Shared fixture content'},admin);
 assert.equal(document.status,201);const docId=(await document.json()).id;
 const list=await (await request('/api/projects','GET',undefined,viewer)).json();
 assert.ok(list.some(p=>p.id===id),'viewer sees shared project');
 assert.equal((await request('/api/project-documents/'+docId,'GET',undefined,viewer)).status,200);
 assert.equal((await request('/api/projects/'+id+'/documents','POST',{path:'other.md',content:'x'},viewer)).status,403);
 assert.equal((await request('/api/project-documents/'+docId,'GET')).status,401);
 assert.equal((await request('/api/admin/users','GET',undefined,viewer)).status,403);
});
