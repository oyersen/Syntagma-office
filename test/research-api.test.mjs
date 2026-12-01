import test from 'node:test';import assert from 'node:assert/strict';import {createHash} from 'node:crypto';
import {buildV2} from '../src/v2/server.mjs';import {openDb} from '../src/v2/db.mjs';import {createResearch} from '../src/v2/github-research.mjs';import {createWorkforce} from '../src/v2/workforce.mjs';
const source={repo:'owner/repo',path:'README.md',ref:'b'.repeat(40)},bytes=Buffer.from('Research evidence: Türkçe.');const blob=createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');
const response=()=>new Response(JSON.stringify({type:'file',path:source.path,encoding:'base64',size:bytes.length,sha:blob,content:bytes.toString('base64')}));
const admin={id:'admin',role:'ADMIN'},operator={id:'operator',role:'OPERATOR'};
const body={title:'Kaynağı incele',agents:['atlas','nova'],research:{source,confirm:true}};
test('workforce reads once, injects evidence into selected model contexts, and records provenance',async t=>{
 const db=openDb(':memory:');t.after(()=>db.close());db.exec("UPDATE agents SET provider='codex'");let requests=0;const calls=[];const research=createResearch(db,async()=>{requests++;return response();});const wf=createWorkforce(db,{ready:()=>true,run:async(id,r)=>{calls.push(r);return 'Çıktı';}},{delay:0,research});
 for(const agentId of body.agents)research.setGrant({agentId,enabled:true,source},admin);
 const job=wf.submit({...body,confirmLive:true},operator);await job.done;assert.equal(requests,1);assert.equal(calls.length,2);for(const c of calls){const evidence=JSON.parse(c.context[0].output);assert.equal(c.context[0].role,'source');assert.equal(evidence.content,bytes.toString());assert.equal(evidence.blob,blob);}
 const event=db.prepare("SELECT text FROM events WHERE job=? AND kind='research.completed'").get(job.id);assert.match(event.text,new RegExp(blob));assert.equal(db.prepare('SELECT status FROM jobs WHERE id=?').get(job.id).status,'completed');
});
test('revoked source blocks later calls without invalidating already transmitted request',async t=>{
 const db=openDb(':memory:');t.after(()=>db.close());db.exec("UPDATE agents SET provider='codex'");let calls=0;const research=createResearch(db,async()=>response());for(const agentId of body.agents)research.setGrant({agentId,enabled:true,source},admin);
 const wf=createWorkforce(db,{ready:()=>true,run:async()=>{calls++;research.setGrant({agentId:'nova',enabled:false},admin);return 'Çıktı';}},{delay:0,research});const job=wf.submit({...body,confirmLive:true},operator);await job.done;assert.equal(calls,1);assert.equal(db.prepare('SELECT status FROM jobs WHERE id=?').get(job.id).status,'failed');
});
test('HTTP grant RBAC and explicit source approval with demo provider',async t=>{
 let requests=0;const password='test-only-research-password-123';const server=buildV2({file:':memory:',env:{SYNTAGMA_ADMIN_PASSWORD:password,ENABLE_LIVE:'0'},delay:1,researchRequest:async()=>{requests++;return response();}});await new Promise(r=>server.listen(0,'127.0.0.1',r));t.after(()=>new Promise(r=>server.close(r)));const url='http://127.0.0.1:'+server.address().port;
 const req=(path,method='GET',data={},cookie='')=>fetch(url+'/api/'+path,{method,headers:{...(cookie?{Cookie:cookie}:{}),...(method==='GET'?{}:{'Content-Type':'application/json','X-Syntagma-Request':'1'})},...(method==='GET'?{}:{body:JSON.stringify(data)})});
 const login=async name=>{const r=await req('login','POST',{name,password});assert.equal(r.status,200);return r.headers.get('set-cookie').split(';')[0];};
 const a=await login('admin');assert.equal((await req('admin/users','POST',{name:'operator',role:'OPERATOR',password},a)).status,200);const o=await login('operator');
 assert.equal((await req('admin/research','PUT',{agentId:'atlas',enabled:true,source},o)).status,403);assert.equal((await req('jobs','POST',body,o)).status,403);
 for(const agentId of body.agents)assert.equal((await req('admin/research','PUT',{agentId,enabled:true,source},a)).status,200);
 assert.equal((await req('jobs','POST',{...body,research:{source}},o)).status,400);assert.equal(requests,0);
 const job=await req('jobs','POST',body,o);assert.equal(job.status,202);const {id}=await job.json();let detail;for(let i=0;i<100;i++){detail=await (await req('jobs/'+id,'GET',{},o)).json();if(detail.job.status==='completed')break;await new Promise(r=>setTimeout(r,15));}
 assert.equal(detail.job.status,'completed');assert.equal(requests,1);assert.match(detail.events.find(e=>e.kind==='research.completed').text,/Demo model kaynak analizi yapmaz/);assert.equal((await (await req('state','GET',{},o)).json()).researchGrants.length,2);
});
