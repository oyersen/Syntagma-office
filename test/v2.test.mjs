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
