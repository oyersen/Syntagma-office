import test from 'node:test';import assert from 'node:assert/strict';
import {openDb} from '../src/v2/db.mjs';import {createProjects} from '../src/v2/projects.mjs';import {createWorkforce} from '../src/v2/workforce.mjs';import {buildV2} from '../src/v2/server.mjs';
import {mkdtempSync,rmSync} from 'node:fs';import {tmpdir} from 'node:os';import {join} from 'node:path';
const admin={id:'admin',role:'ADMIN'},op={id:'op',role:'OPERATOR'};
test('real workforce queue links project jobs atomically, and failed linking rolls back',async t=>{
 const db=openDb(':memory:');t.after(()=>db.close());const projects=createProjects(db),p=projects.create({name:'Test',agents:['atlas']},admin).id,id=projects.addTask(p,{title:'Implement'},admin).id;
 let calls=0;const wf=createWorkforce(db,{ready:()=>true,run:async()=>{calls++;return '[SİMÜLASYON] Teslim';}},{delay:0});
 const plan=projects.prepare(id,{expectedJob:null},op);
 assert.throws(()=>wf.submit(plan.body,op,{link(job){plan.link(job);throw Error('rollback fixture');}}),/rollback fixture/);
 for(const table of ['jobs','events','project_runs'])assert.equal(db.prepare('SELECT count(*) n FROM '+table).get().n,0);
 assert.equal(wf.active,null);assert.equal(calls,0);
 const j=wf.submit(plan.body,op,plan);assert.equal(projects.list()[0].tasks[0].status,'running');assert.throws(()=>projects.prepare(id,{expectedJob:null},op),{status:409});await j.done;
 const row=projects.list()[0].tasks[0];assert.equal(row.run.id,j.id);assert.equal(row.status,'review');assert.equal(calls,1);assert.throws(()=>projects.accept(id,{job:j.id,confirm:true},admin),{status:409});projects.accept(id,{job:j.id,confirm:true,confirmDemo:true},admin);assert.equal(projects.list()[0].tasks[0].status,'done');
 const manual=wf.submit({title:'Normal task',agents:['atlas']},op);await manual.done;assert.equal(db.prepare('SELECT count(*) n FROM project_runs').get().n,1);
});
test('HTTP project RBAC, dependency gates, document persistence and explicit acceptance',async t=>{
 const dir=mkdtempSync(join(tmpdir(),'syntagma-projects-')),file=join(dir,'office.sqlite'),password='test-only-project-password-123';let server,url;
 const close=async()=>{if(server?.listening)await new Promise(r=>server.close(r));};t.after(async()=>{await close();rmSync(dir,{recursive:true,force:true});});
 async function start(){server=buildV2({file,env:{SYNTAGMA_ADMIN_PASSWORD:password,ENABLE_LIVE:'0'},delay:1});await new Promise(r=>server.listen(0,'127.0.0.1',r));url='http://127.0.0.1:'+server.address().port;}
 const req=(path,method='GET',data={},cookie='')=>fetch(url+'/api/'+path,{method,headers:{...(cookie?{Cookie:cookie}:{}),...(method==='GET'?{}:{'Content-Type':'application/json','X-Syntagma-Request':'1'})},...(method==='GET'?{}:{body:JSON.stringify(data)})});
 const login=async name=>{const r=await req('login','POST',{name,password});assert.equal(r.status,200);return r.headers.get('set-cookie').split(';')[0];};
 await start();assert.equal((await req('projects')).status,401);let a=await login('admin');
 for(const [name,role] of [['operator','OPERATOR'],['viewer','VIEWER']])assert.equal((await req('admin/users','POST',{name,role,password},a)).status,200);
 const o=await login('operator'),v=await login('viewer'),body={name:'Test project',agents:['atlas'],repo:'owner/repo'};
 assert.equal((await req('projects','POST',body,o)).status,403);
 const create=await req('projects','POST',body,a);assert.equal(create.status,201);const {id}=await create.json();
 const add=async(title,depends=[])=>{const r=await req('projects/'+id+'/tasks','POST',{title,depends},a);assert.equal(r.status,201);return (await r.json()).id;};
 const first=await add('Design'),second=await add('Build',[first]);const run=task=>'project-tasks/'+task+'/run';
 assert.equal((await req(run(first),'POST',{expectedJob:null},v)).status,403);assert.equal((await req(run(second),'POST',{expectedJob:null},o)).status,409);
 const started=await req(run(first),'POST',{expectedJob:null},o);assert.equal(started.status,202);const job=(await started.json()).id;let task;
 for(let i=0;i<100;i++){const [p]=await (await req('projects','GET',{},v)).json();task=p.tasks.find(x=>x.id===first);if(task.status==='review')break;await new Promise(r=>setTimeout(r,15));}
 assert.equal(task.status,'review');assert.equal(task.run.id,job);
 const accept='project-tasks/'+first+'/accept',consent={job,confirm:true,confirmDemo:true};
 assert.equal((await req(accept,'POST',consent,o)).status,403);assert.equal((await req(accept,'POST',{job,confirm:true},a)).status,409);assert.equal((await req(accept,'POST',consent,a)).status,200);
 const doc=await req('projects/'+id+'/documents','POST',{path:'docs/README.md',content:'Project notes'},a);assert.equal(doc.status,201);const d=(await doc.json()).id;
 await close();await start();a=await login('admin');const [p]=await (await req('projects','GET',{},a)).json();assert.equal(p.tasks.find(t=>t.id===first).status,'done');assert.equal(p.tasks.find(t=>t.id===second).status,'ready');assert.equal((await (await req('project-documents/'+d,'GET',{},a)).json()).content,'Project notes');
});
