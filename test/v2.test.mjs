import test from 'node:test';
import assert from 'node:assert/strict';
import {buildV2} from '../src/v2/server.mjs';
import {mkdtempSync,rmSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
const adminPassword='local-test-only-1234';
async function setup(t,opts={}){
 const dir=mkdtempSync(join(tmpdir(),'syntagma-v2-'));
 const server=buildV2({file:join(dir,'office.sqlite'),env:{SYNTAGMA_ADMIN_PASSWORD:adminPassword},delay:1,...opts});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));t.after(async()=>{await new Promise(r=>server.close(r));rmSync(dir,{recursive:true,force:true});});
 const url='http://127.0.0.1:'+server.address().port;
 const req=(path,method='GET',body={},cookie='',extra={})=>fetch(url+'/api/'+path,{method,headers:{...(cookie?{Cookie:cookie}:{}),...(method==='GET'?{}:{'Content-Type':'application/json','X-Syntagma-Request':'1'}),...extra},...(method==='GET'?{}:{body:JSON.stringify(body)})});
 const login=async(name='admin',password=adminPassword)=>{const r=await req('login','POST',{name,password});assert.equal(r.status,200);assert.match(r.headers.get('set-cookie'),/HttpOnly; SameSite=Strict/);return r.headers.get('set-cookie').split(';')[0];};
 return {req,login,url};
}
test('auth, CSRF, user roles, credential redaction and logout revocation',async t=>{
 const {req,login}=await setup(t);
 assert.equal((await req('state')).status,401);
 assert.equal((await req('login','POST',{name:'admin',password:adminPassword},'',{Origin:'https://other.example'})).status,403);
 assert.equal((await req('login','POST',{name:'admin',password:adminPassword},'',{'X-Syntagma-Request':'0'})).status,403);
 assert.equal((await req('login','POST',{name:'admin',password:'wrong'})).status,401);
 const cookie=await login();
 for(const role of ['VIEWER','OPERATOR'])assert.equal((await req('admin/users','POST',{name:role,password:adminPassword,role},cookie)).status,200);
 const viewer=await login('VIEWER'),operator=await login('OPERATOR');
 assert.equal((await req('state','GET',{},viewer)).status,200);
 assert.equal((await req('jobs','POST',{title:'x',agents:['atlas']},viewer)).status,403);
 assert.equal((await req('admin/users','GET',{},operator)).status,403);
 const list=await (await req('admin/users','GET',{},cookie)).json();
 assert.equal(list.length,3);assert.ok(list.every(u=>!('password'in u)));
 const viewerUser=list.find(u=>u.role==='VIEWER');assert.equal((await req('admin/users/'+viewerUser.id,'PUT',{name:'viewer2',role:'OPERATOR',password:'new-test-password-1234'},cookie)).status,200);
 assert.equal((await req('state','GET',{},viewer)).status,401);
 const updated=await login('viewer2','new-test-password-1234');assert.equal((await req('jobs','POST',{title:'x',agents:['atlas']},updated)).status,202);
 let done;for(let i=0;i<50;i++){done=await (await req('state','GET',{},updated)).json();if(!done.active)break;await new Promise(r=>setTimeout(r,10));}
 assert.equal(done.jobs[0].status,'completed');
 assert.equal((await req('logout','POST',{},cookie)).status,200);
 assert.equal((await req('state','GET',{},cookie)).status,401);
});
test('office editing, collision, agents and persisted communication events',async t=>{
 const {req,login}=await setup(t);const cookie=await login();
 const post=(path,b)=>req(path,'POST',b,cookie);
 const obj=await post('admin/objects',{name:'Yeni masa',type:'desk',x:-5,z:4,rotation:0});assert.equal(obj.status,200);const desk=(await obj.json()).id;
 assert.equal((await post('admin/objects',{name:'Çakışma',type:'desk',x:-5,z:4,rotation:0})).status,400);
 assert.equal((await post('admin/objects',{name:'Koridor',type:'desk',x:0,z:0,rotation:0})).status,400);
 const a=await post('admin/agents',{name:'Orion',role:'maker',provider:'demo',desk,department:'Ar-Ge'});assert.equal(a.status,200);const agent=(await a.json()).id;
 assert.equal((await req('admin/objects/'+desk,'DELETE',{},cookie)).status,409);
 assert.equal((await req('admin/objects/'+desk,'PUT',{name:'Yeni masa',type:'desk',x:-6,z:4,rotation:90},cookie)).status,200);
 const job=await post('jobs',{title:'Türkçe görev',agents:['atlas',agent,'iris'],allowConsult:true});assert.equal(job.status,202);
 let state;for(let i=0;i<100;i++){state=await (await req('state','GET',{},cookie)).json();if(!state.active)break;await new Promise(r=>setTimeout(r,15));}
 assert.equal(state.jobs[0].status,'completed');assert.equal(state.agents.length,4);assert.equal(state.objects.find(o=>o.id===desk).rotation,90);
 for(const kind of ['handoff.requested','message.sent','message.received','meeting.started','meeting.ended','consult.requested','consult.response','consult.resumed','task.completed'])assert.ok(state.events.some(e=>e.kind===kind),kind);
 assert.ok(state.events.filter(e=>e.kind==='message.sent').every(e=>e.text.includes('SİMÜLASYON')));
 assert.equal((await req('admin/audit','GET',{},cookie)).status,200);
});
test('startup has no default credential',()=>assert.throws(()=>buildV2({file:':memory:',env:{}}),/SYNTAGMA_ADMIN_PASSWORD/));

test('model-initiated consultation uses allowlisted agent and bounded calls',async t=>{
 const calls=[];
 const providers={list:()=>[{id:'codex',label:'Mock',configured:true}],ready:id=>id==='codex',run:async(id,request)=>{calls.push(request);if(request.session.endsWith('-main')&&request.role==='planner')return 'Hangi riskler var?\\n[[CONSULT:nova]]';if(request.session.endsWith('-consult'))return 'Risk yanıtı';return 'Sonuç';}};
 const {req,login}=await setup(t,{providers});const cookie=await login();
 const state=await (await req('state','GET',{},cookie)).json();
 for(const a of state.agents)assert.equal((await req('admin/agents/'+a.id,'PUT',{...a,provider:'codex'},cookie)).status,200);
 const body={title:'Danışma testi',agents:['atlas','nova','iris'],allowConsult:true};
 assert.equal((await req('jobs','POST',body,cookie)).status,400);
 assert.equal(calls.length,0);
 const response=await req('jobs','POST',{...body,confirmLive:true},cookie);assert.equal(response.status,202);
 const {id}=await response.json();let final;
 for(let i=0;i<100;i++){final=await (await req('state','GET',{},cookie)).json();if(!final.active)break;await new Promise(r=>setTimeout(r,15));}
 assert.equal(final.jobs[0].status,'completed');assert.equal(calls.length,5);
 assert.equal(calls[1].role,'maker');assert.ok(calls[2].context.some(c=>c.output==='Risk yanıtı'));
 const detail=await (await req('jobs/'+id,'GET',{},cookie)).json();assert.ok(detail.events.some(e=>e.kind==='consult.response'&&e.actor==='nova'&&e.target==='atlas'));
});
