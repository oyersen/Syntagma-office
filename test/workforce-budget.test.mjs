import test from 'node:test';
import assert from 'node:assert/strict';
import {openDb} from '../src/v2/db.mjs';
import {createOperations} from '../src/v2/operations.mjs';
import {createWorkforce} from '../src/v2/workforce.mjs';
import {runAutonomous} from '../src/v2/autonomous.mjs';
import {createCallBudget,minimumCalls} from '../src/v2/workforce-budget.mjs';
import {buildV2} from '../src/v2/server.mjs';

const user={id:'owner',role:'ADMIN'};
const team=n=>[{id:'ceo',role:'planner',provider:'fixture'},...Array.from({length:n-2},(_,i)=>({id:'w'+i,role:'maker',provider:'fixture',department:'Test'})),{id:'qa',role:'reviewer',provider:'fixture'}];
const plan=agents=>JSON.stringify({steps:agents.slice(1,-1).map(a=>({agentId:a.id,task:'Üretim'}))});
async function flow(n,budget){const agents=team(n),calls=[],events=[];const result=await runAutonomous({title:'Bütçe',agents,budget,pause:async()=>{},event:(...e)=>events.push(e),invoke:async(a,task,context,suffix)=>{calls.push({id:a.id,suffix});return suffix==='ceo-plan'?plan(agents):suffix==='review-1'?JSON.stringify({decision:'revise',feedback:'İlk teslimi yenile',agentId:'w0'}):suffix==='review-2'?JSON.stringify({decision:'approve',feedback:'Uygun'}):'somut '+a.id+' '+suffix;}});return {result,calls,events};}

test('AQE-11 autonomous 2N-1 cap completes revision, stale refresh and second review for 4 and 8 agents',async()=>{
 for(const n of [4,8]){const budget=createCallBudget(n,'autonomous'),h=await flow(n,budget);assert.equal(budget.max,2*n-1);assert.equal(h.result.status,'completed');assert.equal(h.calls.length,2*n-1);assert.equal(h.calls.filter(x=>x.suffix==='dependency-revision').length,n-3);assert.equal(h.calls.filter(x=>x.suffix==='review-2').length,1);assert.equal(budget.used,budget.max);}
 assert.equal(createCallBudget(4,'manual').max,6);assert.equal(minimumCalls(4,'autonomous'),4);
});
test('AQE-11 insufficient reserve leaves stale output for review without wasteful regeneration',async()=>{
 const budget=createCallBudget(4,'autonomous');budget.take();const h=await flow(4,budget);
 assert.equal(h.result.status,'needs_review');assert.equal(h.calls.filter(x=>x.suffix==='dependency-revision').length,0);assert.equal(h.calls.filter(x=>x.suffix==='review-2').length,0);assert.equal(h.calls.length,5);assert.ok(h.events.some(e=>e[0]==='output.stale'));assert.ok(!h.events.some(e=>e[0]==='deliverable.ready'));
});
test('AQE-11 queue reservation rejects overcommit and cancellation releases minimum live calls',async t=>{
 const db=openDb(':memory:');t.after(()=>db.close());db.exec("UPDATE agents SET provider='fixture'");const ops=createOperations(db);ops.setLimit(2);
 let release,entered;const started=new Promise(r=>entered=r),hold=new Promise(r=>release=r),calls=[];
 const wf=createWorkforce(db,{ready:()=>true,run:async(_,request)=>{calls.push(request.session);entered();await hold;return 'done';}},{delay:0,operations:ops});
 const a=wf.submit({title:'A',agents:['atlas'],confirmLive:true},user);await started;
 const b=wf.submit({title:'B',agents:['nova'],confirmLive:true},user);
 assert.throws(()=>wf.submit({title:'C',agents:['iris'],confirmLive:true},user),{status:429});
 assert.equal(wf.cancel(b.id,user),'cancelled');await b.done;
 const c=wf.submit({title:'C',agents:['iris'],confirmLive:true},user);release();await a.done;await c.done;
 assert.equal(db.prepare('SELECT status FROM jobs WHERE id=?').get(c.id).status,'completed');assert.equal(calls.length,2);
});
test('AQE-11 active cancellation, UTC rollover and changed limit preserve three quota gates',async t=>{
 let now=Date.UTC(2026,11,3,23,59,59);const db=openDb(':memory:');t.after(()=>db.close());db.exec("UPDATE agents SET provider='fixture'");db.prepare("INSERT INTO jobs(id,title,status,created,owner,office_id) VALUES('old','Old','running',?,'owner','default'),('new','New','running',?,'owner','default')").run(now,now);const ops=createOperations(db,{now:()=>now});ops.setLimit(1);
 const first=ops.begin('old','atlas','fixture');assert.throws(()=>ops.begin('blocked','nova','fixture'),{status:429});ops.finish(first,'completed');
 now+=2000;assert.equal(ops.summary().liveCallsToday,0);const next=ops.begin('new','nova','fixture');ops.finish(next,'completed');
 ops.setLimit(0);assert.throws(()=>ops.begin('blocked2','iris','fixture'),{status:429});ops.setLimit(2);assert.equal(ops.summary().dailyLiveLimit,2);
});
test('AQE-11 active cancellation releases reservation and lowered limit rejects at pump start',async t=>{
 const db=openDb(':memory:');t.after(()=>db.close());db.exec("UPDATE agents SET provider='fixture'");const ops=createOperations(db);ops.setLimit(3);
 let release,entered;const started=new Promise(r=>entered=r),hold=new Promise(r=>release=r),calls=[];
 const wf=createWorkforce(db,{ready:()=>true,run:async(_,r)=>{calls.push(r.session);if(calls.length===1){entered();await hold;}return 'done';}},{delay:0,operations:ops});
 const first=wf.submit({title:'first',agents:['atlas','nova'],confirmLive:true},user);await started;
 const queued=wf.submit({title:'queued',agents:['iris'],confirmLive:true},user);
 assert.throws(()=>wf.submit({title:'over',agents:['nova'],confirmLive:true},user),{status:429});
 assert.equal(wf.cancel(first.id,user),'cancelling');
 const released=wf.submit({title:'released',agents:['nova'],confirmLive:true},user);
 ops.setLimit(1);release();await first.done;await queued.done;await released.done;
 assert.equal(db.prepare('SELECT status FROM jobs WHERE id=?').get(first.id).status,'cancelled');
 assert.equal(db.prepare('SELECT status FROM jobs WHERE id=?').get(queued.id).status,'failed');
 assert.equal(db.prepare('SELECT status FROM jobs WHERE id=?').get(released.id).status,'failed');
 assert.equal(calls.length,1);assert.equal(db.prepare('SELECT count(*) n FROM usage_log').get().n,1);
 assert.ok(db.prepare("SELECT 1 FROM events WHERE job=? AND kind='task.failed'").get(queued.id));
 ops.setLimit(2);const after=wf.submit({title:'after',agents:['nova'],confirmLive:true},user);await after.done;
 assert.equal(db.prepare('SELECT status FROM jobs WHERE id=?').get(after.id).status,'completed');
});
test('AQE-11 ADMIN usage route changes quota for subsequent live submissions',async t=>{
 const password='fixture-only-budget-password-123';const server=buildV2({file:':memory:',env:{SYNTAGMA_ADMIN_PASSWORD:password,ENABLE_LIVE:'1'},providers:{list:()=>[{id:'demo'},{id:'fixture'}],ready:()=>true,run:async()=>{throw Error('unexpected model call');}},delay:0});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));t.after(()=>new Promise(r=>server.close(r)));
 const base='http://127.0.0.1:'+server.address().port,headers={'Content-Type':'application/json','X-Syntagma-Request':'1'};
 const login=await fetch(base+'/api/login',{method:'POST',headers,body:JSON.stringify({name:'admin',password})});assert.equal(login.status,200);const auth={...headers,Cookie:login.headers.get('set-cookie').split(';')[0]};
 const update=async limit=>fetch(base+'/api/admin/usage',{method:'PUT',headers:auth,body:JSON.stringify({dailyLiveLimit:limit})});
 let r=await update(0);assert.equal(r.status,200);assert.equal((await r.json()).dailyLiveLimit,0);
 r=await update(2);assert.equal(r.status,200);assert.equal((await r.json()).dailyLiveLimit,2);
});
