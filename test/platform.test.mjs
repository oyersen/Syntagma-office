import test from 'node:test';import assert from 'node:assert/strict';import {buildV2} from '../src/v2/server.mjs';
import {betaEnv,denyNetwork} from '../tools/release-config.mjs';
import {createProviders} from '../src/providers.mjs';
import {mkdtempSync,rmSync} from 'node:fs';import {tmpdir} from 'node:os';import {join} from 'node:path';
test('cumulative demo acceptance: company, memory, file delivery, project dependencies and restart',async t=>{
 const dir=mkdtempSync(join(tmpdir(),'syntagma-platform-')),file=join(dir,'beta.sqlite'),password='test-only-platform-password-123';let server,url;
 const close=async()=>{if(server?.listening)await new Promise(r=>server.close(r));};t.after(async()=>{await close();rmSync(dir,{recursive:true,force:true});});
 async function start(){const env=betaEnv({SYNTAGMA_ADMIN_PASSWORD:password,ENABLE_LIVE:'1',SYNTAGMA_EXEC_ENABLED:'1',SYNTAGMA_MCP_ENDPOINTS:'invalid'});server=buildV2({file,env,providers:createProviders(env,denyNetwork),researchRequest:denyNetwork,mcpRequest:denyNetwork,executionRunner:denyNetwork,delay:0});await new Promise(r=>server.listen(0,'127.0.0.1',r));url='http://127.0.0.1:'+server.address().port;}
 let cookie='';async function req(path,method='GET',body={},expected=200){const r=await fetch(url+'/api/'+path,{method,headers:{...(cookie?{Cookie:cookie}:{}),...(method==='GET'?{}:{'Content-Type':'application/json','X-Syntagma-Request':'1'})},...(method==='GET'?{}:{body:JSON.stringify(body)})});assert.equal(r.status,expected,path);if(path==='login')cookie=r.headers.get('set-cookie').split(';')[0];return r.json();}
 async function completed(id){for(let i=0;i<300;i++){const r=await req('jobs/'+id);if(['completed','failed','needs_review','cancelled'].includes(r.job.status)){assert.equal(r.job.status,'completed');return r;}await new Promise(r=>setTimeout(r,10));}throw Error('Workflow timeout');}
 await start();await req('login','POST',{name:'admin',password});
 const initial=await req('state');assert.equal(initial.agents.length,3);assert.equal(initial.providers.filter(p=>p.configured).length,1);assert.deepEqual(initial.mcpChoices,[]);assert.deepEqual(initial.executionChoices,[]);
 const input={name:'Beta Studio',templateId:'software'},preview=await req('admin/company/preview','POST',input);
 const company=await req('admin/company/install','POST',{...input,fingerprint:preview.fingerprint,confirm:true},201);
 const state=await req('state'),team=state.companies.find(c=>c.id===company.id).members.map(m=>m.agent_id);assert.equal(team.length,4);assert.equal(state.agents.length,7);
 const note=await req('admin/memory','POST',{title:'Quality',scope:'company',scopeId:company.id,content:'Review the acceptance criteria.',shared:true},201);
 await req('admin/integrations','PUT',{enabled:true});const job=await req('jobs','POST',{title:'Demo delivery',agents:team,mode:'autonomous',memory:{items:[{id:note.id,version:1}],confirm:true},exportFile:true},202);const detail=await completed(job.id);assert.ok(detail.events.some(e=>e.kind==='memory.selected'));assert.ok(detail.events.some(e=>e.kind==='deliverable.ready'));assert.ok(detail.events.some(e=>e.kind==='artifact.created'));
 const artifacts=await req('artifacts');assert.equal(artifacts.length,1);
 const p=await req('projects','POST',{name:'Beta project',agents:team},201),a=await req('projects/'+p.id+'/tasks','POST',{title:'Design'},201),b=await req('projects/'+p.id+'/tasks','POST',{title:'Build',depends:[a.id]},201);
 await req('project-tasks/'+b.id+'/run','POST',{expectedJob:null},409);
 const run=await req('project-tasks/'+a.id+'/run','POST',{expectedJob:null,mode:'autonomous'},202);await completed(run.id);await req('project-tasks/'+a.id+'/accept','POST',{job:run.id,confirm:true,confirmDemo:true});
 const usage=await req('admin/usage');assert.equal(usage.liveCallsToday,0);
 await close();await start();await req('login','POST',{name:'admin',password});const [project]=await req('projects');assert.equal(project.tasks.find(t=>t.id===b.id).status,'ready');assert.equal((await req('artifacts'))[0].id,artifacts[0].id);assert.equal((await req('state')).companies.length,1);
});
