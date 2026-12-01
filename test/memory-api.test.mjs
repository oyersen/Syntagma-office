import test from 'node:test';import assert from 'node:assert/strict';
import {openDb} from '../src/v2/db.mjs';import {createMemory} from '../src/v2/memory.mjs';import {createWorkforce} from '../src/v2/workforce.mjs';import {buildV2} from '../src/v2/server.mjs';
import {mkdtempSync,rmSync} from 'node:fs';import {tmpdir} from 'node:os';import {join} from 'node:path';
const admin={id:'admin',role:'ADMIN'},operator={id:'operator',role:'OPERATOR'};
const note={title:'Prosedür',scope:'workspace',content:'Kabul ölçütü: kontrol listesi.',shared:true};
function setup(t,run){const db=openDb(':memory:');t.after(()=>db.close());db.exec("UPDATE agents SET provider='codex'");const memory=createMemory(db);const {id}=memory.save(note,admin);const wf=createWorkforce(db,{ready:()=>true,run},{delay:0,memory});const body={title:'İncele',agents:['atlas','nova'],confirmLive:true,memory:{items:[{id,version:1}],confirm:true}};return {db,memory,id,wf,body};}
test('selected memory is supplied to every authorized model call; no implicit recall or extra calls',async t=>{
 const calls=[];const h=setup(t,async(id,r)=>{calls.push(r);return 'Taslak';});
 const job=h.wf.submit(h.body,operator);await job.done;assert.equal(calls.length,2);for(const c of calls){const m=c.context.find(x=>x.role==='memory');assert.equal(JSON.parse(m.output).content,note.content);assert.equal(JSON.parse(m.output).version,1);}
 assert.ok(h.db.prepare("SELECT 1 FROM events WHERE job=? AND kind='memory.selected'").get(job.id));assert.equal(h.db.prepare('SELECT status FROM jobs WHERE id=?').get(job.id).status,'completed');
 const plain=h.wf.submit({...h.body,memory:null},operator);await plain.done;assert.equal(calls.length,4);assert.ok(calls.slice(2).every(c=>!c.context.some(x=>x.role==='memory')));
});
test('changed record stops subsequent calls, stale selection rejected',async t=>{
 let calls=0,h;h=setup(t,async()=>{calls++;h.memory.save({...note,content:'Değişti',version:1},admin,h.id);return 'Taslak';});
 const job=h.wf.submit(h.body,operator);await job.done;assert.equal(calls,1);assert.equal(h.db.prepare('SELECT status FROM jobs WHERE id=?').get(job.id).status,'failed');assert.throws(()=>h.wf.submit(h.body,operator),{status:403});
});
test('HTTP admin memory CRUD, operator metadata and task consent, restart persistence',async t=>{
 const dir=mkdtempSync(join(tmpdir(),'syntagma-memory-')),file=join(dir,'office.sqlite'),password='test-only-memory-password-123';let server,url;
 const close=async()=>{if(server?.listening)await new Promise(r=>server.close(r));};t.after(async()=>{await close();rmSync(dir,{recursive:true,force:true});});
 async function start(){server=buildV2({file,env:{SYNTAGMA_ADMIN_PASSWORD:password,ENABLE_LIVE:'0'},delay:1});await new Promise(r=>server.listen(0,'127.0.0.1',r));url='http://127.0.0.1:'+server.address().port;}
 const req=(path,method='GET',data={},cookie='')=>fetch(url+'/api/'+path,{method,headers:{...(cookie?{Cookie:cookie}:{}),...(method==='GET'?{}:{'Content-Type':'application/json','X-Syntagma-Request':'1'})},...(method==='GET'?{}:{body:JSON.stringify(data)})});
 const login=async name=>{const r=await req('login','POST',{name,password});assert.equal(r.status,200);return r.headers.get('set-cookie').split(';')[0];};
 await start();assert.equal((await req('admin/memory')).status,401);let a=await login('admin');assert.equal((await req('admin/users','POST',{name:'operator',role:'OPERATOR',password},a)).status,200);let o=await login('operator');
 assert.equal((await req('admin/memory','POST',note,o)).status,403);assert.equal((await req('admin/memory','GET',{},o)).status,403);const create=await req('admin/memory','POST',note,a);assert.equal(create.status,201);const {id}=await create.json();
 const state=await (await req('state','GET',{},o)).json();assert.equal(state.memories[0].id,id);assert.equal(state.memories[0].content,undefined);
 const body={title:'Hafıza denemesi',agents:['atlas'],memory:{items:[{id,version:1}]}};
 assert.equal((await req('jobs','POST',body,o)).status,400);body.memory.confirm=true;
 const job=await req('jobs','POST',body,o);assert.equal(job.status,202);const j=await job.json();let detail;for(let i=0;i<100;i++){detail=await (await req('jobs/'+j.id,'GET',{},o)).json();if(detail.job.status==='completed')break;await new Promise(r=>setTimeout(r,15));}
 assert.equal(detail.job.status,'completed');assert.ok(detail.events.some(e=>e.kind==='memory.selected'));
 await close();await start();a=await login('admin');const records=await (await req('admin/memory?q='+encodeURIComponent('kontrol'),'GET',{},a)).json();assert.equal(records[0].content,note.content);assert.equal(records[0].id,id);
 assert.equal((await req('admin/memory/'+id,'PUT',{...note,version:1,content:'Yeni'},a)).status,200);
 assert.equal((await req('admin/memory/'+id,'DELETE',{version:1},a)).status,409);assert.equal((await req('admin/memory/'+id,'DELETE',{version:2},a)).status,200);
});
