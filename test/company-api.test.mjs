import test from 'node:test';import assert from 'node:assert/strict';
import {buildV2} from '../src/v2/server.mjs';import {mkdtempSync,rmSync} from 'node:fs';import {tmpdir} from 'node:os';import {join} from 'node:path';
const password='test-only-company-password-123';
test('company API admin authorization, explicit confirmation, installation and restart',async t=>{
 const dir=mkdtempSync(join(tmpdir(),'syntagma-company-')),file=join(dir,'office.sqlite');let server,url;
 const close=async()=>{if(server?.listening)await new Promise(r=>server.close(r));};
 t.after(async()=>{await close();rmSync(dir,{recursive:true,force:true});});
 async function start(){server=buildV2({file,env:{SYNTAGMA_ADMIN_PASSWORD:password,ENABLE_LIVE:'0'},delay:1});await new Promise(r=>server.listen(0,'127.0.0.1',r));url='http://127.0.0.1:'+server.address().port;}
 const req=(path,method='GET',data={},cookie='')=>fetch(url+'/api/'+path,{method,headers:{...(cookie?{Cookie:cookie}:{}),...(method==='GET'?{}:{'Content-Type':'application/json','X-Syntagma-Request':'1'})},...(method==='GET'?{}:{body:JSON.stringify(data)})});
 const login=async name=>{const r=await req('login','POST',{name,password});assert.equal(r.status,200);return r.headers.get('set-cookie').split(';')[0];};
 await start();const input={name:'Studio',templateId:'content'};
 assert.equal((await req('admin/company/templates')).status,401);
 let admin=await login('admin');assert.equal((await (await req('admin/company/templates','GET',{},admin)).json()).length,6);
 assert.equal((await req('admin/users','POST',{name:'operator',role:'OPERATOR',password},admin)).status,200);
 const operator=await login('operator');assert.equal((await req('admin/company/preview','POST',input,operator)).status,403);
 const preview=await req('admin/company/preview','POST',input,admin);assert.equal(preview.status,200);const p=await preview.json();
 assert.equal((await req('admin/company/install','POST',p,admin)).status,400);
 const result=await req('admin/company/install','POST',{...p,confirm:true},admin);assert.equal(result.status,201);const {id}=await result.json();
 let state=await (await req('state','GET',{},operator)).json();assert.equal(state.companies[0].id,id);assert.equal(state.agents.length,7);assert.equal(state.jobs.length,0);
 await close();await start();admin=await login('admin');state=await (await req('state','GET',{},admin)).json();assert.equal(state.companies[0].members.length,4);assert.equal(state.companies[0].id,id);
 const audit=await (await req('admin/audit','GET',{},admin)).json();assert.ok(audit.some(a=>a.action==='company.install:'+id));
});
