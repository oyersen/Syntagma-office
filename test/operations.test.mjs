import test from 'node:test';
import assert from 'node:assert/strict';
import {openDb} from '../src/v2/db.mjs';
import {createWorkforce} from '../src/v2/workforce.mjs';
import {createOperations} from '../src/v2/operations.mjs';
import {createProviders} from '../src/providers.mjs';
const user={id:'owner',role:'OPERATOR'};
const config=(agents,title='test')=>({title,agents,confirmLive:true});
function setup(t,run){
 const db=openDb(':memory:');t.after(()=>db.close());
 db.exec("UPDATE agents SET provider='codex'");
 const ops=createOperations(db),wf=createWorkforce(db,{ready:()=>true,run},{delay:0,operations:ops});
 const status=id=>db.prepare('SELECT status FROM jobs WHERE id=?').get(id).status;
 return {db,ops,wf,status};
}
test('queue, permission and cooperative cancellation prevent subsequent model calls',async t=>{
 let release,entered;const started=new Promise(r=>entered=r),hold=new Promise(r=>release=r);let calls=0;
 const {ops,wf,status}=setup(t,async(id,r)=>{calls++;entered();await hold;r.onUsage({input:12,output:4});return 'done';});
 const a=wf.submit(config(['atlas','nova']),user);await started;
 const b=wf.submit(config(['iris']),user);const c=wf.submit(config(['nova']),user);
 assert.equal(wf.queued,2);assert.equal(status(b.id),'queued');
 assert.throws(()=>wf.cancel(a.id,{id:'other',role:'OPERATOR'}),{status:403});
 assert.equal(wf.cancel(b.id,user),'cancelled');await b.done;assert.equal(status(b.id),'cancelled');
 assert.equal(wf.cancel(a.id,user),'cancelling');assert.equal(wf.cancelling,a.id);release();
 await a.done;await c.done;
 assert.equal(status(a.id),'cancelled');assert.equal(status(c.id),'completed');assert.equal(calls,2);
 assert.equal(ops.summary().liveCallsToday,2);assert.equal(ops.summary().providers[0].input_tokens,24);
});
test('daily limit stops before provider request and counts failure',async t=>{
 let calls=0;const {ops,wf,status,db}=setup(t,async()=>{calls++;throw Error('network');});
 ops.setLimit(1);const a=wf.submit(config(['atlas']),user);await a.done;
 assert.equal(status(a.id),'failed');assert.equal(calls,1);
 const b=wf.submit(config(['nova']),user);await b.done;assert.equal(status(b.id),'failed');assert.equal(calls,1);
 assert.equal(ops.summary().liveCallsToday,1);assert.equal(ops.summary().providers[0].input_tokens,null);
 assert.match(db.prepare("SELECT text FROM events WHERE job=? AND kind='task.failed'").get(b.id).text,/sınırı/);
 ops.setLimit(0);assert.equal(ops.summary().dailyLiveLimit,0);
 assert.throws(()=>ops.setLimit(-1),{status:400});
});
test('provider reported usage is propagated without breaking string output contract',async()=>{
 const p=createProviders({ENABLE_LIVE:'1',OPENCLAW_TOKEN:'fake',OPENCLAW_CODEX_AGENT:'codex',GEMINI_API_KEY:'fake',GEMINI_MODEL:'test',ANTHROPIC_API_KEY:'fake',ANTHROPIC_MODEL:'test'},async url=>({ok:true,json:async()=>url.includes('googleapis')?{candidates:[{content:{parts:[{text:'ok'}]}}],usageMetadata:{promptTokenCount:7,candidatesTokenCount:8}}:url.includes('anthropic')?{content:[{type:'text',text:'ok'}],usage:{input_tokens:9,output_tokens:10}}:{choices:[{message:{content:'ok'}}],usage:{prompt_tokens:5,completion_tokens:6}}}));
 for(const [id,input,output] of [['codex',5,6],['gemini',7,8],['anthropic',9,10]]){let usage;assert.equal(await p.run(id,{role:'planner',task:'test',context:[],session:'test',onUsage:u=>usage=u}),'ok');assert.deepEqual(usage,{input,output});}
});
test('demo usage is not a live attempt',async t=>{
 const db=openDb(':memory:');t.after(()=>db.close());const ops=createOperations(db);ops.setLimit(0);const wf=createWorkforce(db,createProviders({}),{delay:0,operations:ops});const a=wf.submit({title:'demo',agents:['atlas']},user);await a.done;assert.equal(ops.summary().liveCallsToday,0);assert.equal(ops.summary().providers[0].calls,1);
});
