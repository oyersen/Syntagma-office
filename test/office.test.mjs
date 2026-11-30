import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createStore} from '../src/store.mjs';
import {createOffice} from '../src/office.mjs';
import {createProviders} from '../src/providers.mjs';
import {buildServer} from '../src/server.mjs';
function temp(t){const d=mkdtempSync(join(tmpdir(),'syntagma-'));t.after(()=>rmSync(d,{recursive:true,force:true}));return join(d,'tasks.json');}
test('demo completes all roles and persists, no network',async t=>{
 const f=temp(t);const office=createOffice(createStore(f),createProviders({},()=>{throw Error('unexpected network');}));
 const {job,done}=office.submit({task:'Lansman planı'});await done;
 assert.equal(job.status,'completed');assert.equal(job.steps.length,3);
 assert.ok(job.steps.every(s=>s.status==='completed'&&s.output.includes('SİMÜLASYON')));
 assert.equal(createStore(f).tasks[0].id,job.id);
});
test('validation rejects empty, oversized, disabled and unconfirmed live',t=>{
 const office=createOffice(createStore(temp(t)),createProviders({ENABLE_LIVE:'1',GEMINI_API_KEY:'fake',GEMINI_MODEL:'test'}));
 assert.throws(()=>office.submit({task:''}),{status:400});
 assert.throws(()=>office.submit({task:'x'.repeat(4001)}),{status:400});
 assert.throws(()=>office.submit({task:'x',providers:{planner:'codex'}}),{status:400});
 assert.throws(()=>office.submit({task:'x',providers:{planner:'gemini'}}),{status:400});
 assert.throws(()=>office.submit({task:'x',providers:{planner:'gemini'},confirmLive:true}),{status:400});
});
test('single active task and provider failure stops workflow',async t=>{
 let release;const waiting=new Promise(r=>release=r);let count=0;
 const providers={ready:()=>true,list:()=>[],run:async()=>{count++;await waiting;throw Error('network');}};
 const office=createOffice(createStore(temp(t)),providers);
 const {job,done}=office.submit({task:'test'});
 assert.throws(()=>office.submit({task:'second'}),{status:409});
 release();await done;assert.equal(job.status,'failed');assert.equal(count,1);assert.equal(job.steps[1].status,'skipped');assert.equal(office.snapshot().active,false);
});
test('restart marks in-flight interrupted',t=>{
 const file=temp(t);writeFileSync(file,JSON.stringify([{status:'running',steps:[{status:'running'},{status:'queued'}]}]));
 assert.equal(createStore(file).tasks[0].status,'interrupted');assert.equal(createStore(file).tasks[0].steps[1].status,'interrupted');
});
test('gateway codex/claude/gemini, Gemini API and Claude API request contract (mock)',async()=>{
 const calls=[];const fake=async(url,opts)=>{calls.push({url,opts,body:JSON.parse(opts.body)});return {ok:true,json:async()=>url.includes('googleapis')?{candidates:[{content:{parts:[{text:'gemini ok'}]}}]}:url.includes('anthropic')?{content:[{type:'text',text:'claude ok'}]}:{choices:[{message:{content:'gateway ok'}}]}};};
 const p=createProviders({ENABLE_LIVE:'1',OPENCLAW_TOKEN:'dummy',OPENCLAW_CODEX_AGENT:'codex-test',OPENCLAW_CLAUDE_AGENT:'claude-test',OPENCLAW_GEMINI_AGENT:'gemini-test',GEMINI_API_KEY:'dummy',GEMINI_MODEL:'gemini-test',ANTHROPIC_API_KEY:'dummy',ANTHROPIC_MODEL:'claude-test'},fake);
 for(const id of ['codex','claude','geminiGateway','gemini','anthropic'])assert.match(await p.run(id,{role:'planner',task:'x',context:[],session:'test'}),/ok$/);
 assert.equal(calls[0].body.model,'openclaw/codex-test');assert.equal(calls[1].body.model,'openclaw/claude-test');assert.equal(calls[2].body.model,'openclaw/gemini-test');assert.equal(calls[3].opts.headers['x-goog-api-key'],'dummy');assert.equal(calls[4].body.model,'claude-test');
 assert.ok(!JSON.stringify(p.list()).includes('dummy'));
});
test('HTTP smoke: UI, CSS, JS, validation, forbidden origin, persistence',async t=>{
 const file=temp(t);const server=buildServer({file,providers:createProviders({})});
 await new Promise((r,j)=>{server.once('error',j);server.listen(0,'127.0.0.1',r);});t.after(()=>new Promise(r=>server.close(r)));
 const base='http://127.0.0.1:'+server.address().port;
 for(const path of ['/','/app.js','/style.css','/health','/api/state'])assert.equal((await fetch(base+path)).status,200);
 assert.equal((await fetch(base+'/api/state',{headers:{Origin:'https://evil.example'}})).status,403);
 const post=body=>fetch(base+'/api/tasks',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
 assert.equal((await post({task:''})).status,400);
 assert.equal((await post({task:'Test görevi'})).status,202);
 let state;
 for(let i=0;i<50;i++){state=await (await fetch(base+'/api/state')).json();if(!state.active)break;await new Promise(r=>setTimeout(r,10));}
 assert.equal(state.tasks[0].status,'completed');
 assert.equal(createStore(file).tasks[0].task,'Test görevi');
 assert.equal((await fetch(base+'/.env')).status,404);
});
