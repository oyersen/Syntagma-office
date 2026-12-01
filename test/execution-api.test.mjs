import test from 'node:test';import assert from 'node:assert/strict';
import {openDb} from '../src/v2/db.mjs';import {createExecution} from '../src/v2/execution.mjs';import {createWorkforce} from '../src/v2/workforce.mjs';import {buildV2} from '../src/v2/server.mjs';
const linux={skip:process.platform!=='linux'},env={SYNTAGMA_EXEC_ENABLED:'1',SYNTAGMA_EXEC_IMAGE:'sha256:'+'a'.repeat(64)},admin={id:'admin',role:'ADMIN'},operator={id:'operator',role:'OPERATOR'};
const code={title:'Test',code:'console.log("ok")',agents:['atlas','nova'],confirm:true};
test('approved execution passes exact code once, provides result, and failed execution prevents inference',linux,async t=>{
 const db=openDb(':memory:');t.after(()=>db.close());db.exec("UPDATE agents SET provider='codex'");let runs=0,pass=true;const calls=[];
 const execution=createExecution(db,env,async(c,s)=>{assert.equal(s,code.code);runs++;return {status:pass?'passed':'failed',code:pass?0:1,stdout:'fixture output',stderr:''};});
 const {id}=execution.create(code,admin),sha=execution.choices()[0].sha;
 const wf=createWorkforce(db,{ready:()=>true,run:async(p,r)=>{calls.push(r);return 'draft';}},{delay:0,execution});
 const body={title:'Test',agents:['atlas','nova'],confirmLive:true,execution:{id,sha,confirm:true}};
 const job=wf.submit(body,operator);await job.done;assert.equal(runs,1);assert.equal(calls.length,2);assert.ok(calls.every(c=>JSON.parse(c.context.find(x=>x.role==='tool').output).stdout==='fixture output'));assert.equal(db.prepare('SELECT status FROM jobs WHERE id=?').get(job.id).status,'completed');
 pass=false;const second=wf.submit(body,operator);await second.done;assert.equal(runs,2);assert.equal(calls.length,2);assert.equal(db.prepare('SELECT status FROM jobs WHERE id=?').get(second.id).status,'failed');
});
test('HTTP admin RBAC, exact hash consent, audit and demo task',linux,async t=>{
 const password='test-only-execution-password-123';let runs=0;
 const server=buildV2({file:':memory:',env:{...env,SYNTAGMA_ADMIN_PASSWORD:password,ENABLE_LIVE:'0'},delay:1,executionRunner:async()=>{runs++;return {status:'passed',code:0,stdout:'fixture',stderr:''};}});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));t.after(()=>new Promise(r=>server.close(r)));const url='http://127.0.0.1:'+server.address().port;
 const req=(path,method='GET',data={},cookie='')=>fetch(url+'/api/'+path,{method,headers:{...(cookie?{Cookie:cookie}:{}),...(method==='GET'?{}:{'Content-Type':'application/json','X-Syntagma-Request':'1'})},...(method==='GET'?{}:{body:JSON.stringify(data)})});
 const login=async name=>{const r=await req('login','POST',{name,password});assert.equal(r.status,200);return r.headers.get('set-cookie').split(';')[0];};
 const a=await login('admin');assert.equal((await req('admin/users','POST',{name:'operator',role:'OPERATOR',password},a)).status,200);const o=await login('operator');
 assert.equal((await req('admin/execution','GET',{},o)).status,403);assert.equal((await req('admin/execution/presets','POST',code,o)).status,403);
 const create=await req('admin/execution/presets','POST',code,a);assert.equal(create.status,201);const {id}=await create.json();
 const state=await (await req('state','GET',{},o)).json(),sha=state.executionChoices.find(p=>p.id===id).sha;
 const body={title:'Execution demo',agents:['atlas'],execution:{id,sha,confirm:false}};assert.equal((await req('jobs','POST',body,o)).status,400);body.execution.confirm=true;
 const start=await req('jobs','POST',body,o);assert.equal(start.status,202);const j=await start.json();let detail;for(let i=0;i<100;i++){detail=await (await req('jobs/'+j.id,'GET',{},o)).json();if(detail.job.status==='completed')break;await new Promise(r=>setTimeout(r,15));}
 assert.equal(detail.job.status,'completed');assert.equal(runs,1);assert.ok(detail.events.some(e=>e.kind==='execution.completed'));assert.equal((await req('admin/execution/presets/'+id,'DELETE',{},a)).status,200);assert.equal((await req('jobs','POST',body,o)).status,403);
});
