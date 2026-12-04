import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {buildV2} from '../src/v2/server.mjs';
import {DatabaseSync} from 'node:sqlite';

const password='fixture-only-plat-int-password-123';
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const envelope=(id,content)=>JSON.stringify({deliverables:[{id,content}]});
const validSql='CREATE TABLE clients (id INTEGER PRIMARY KEY, full_name VARCHAR(120) NOT NULL, signup_date DATE, active BOOLEAN); CREATE TABLE invoices (id INTEGER PRIMARY KEY, client_id INTEGER REFERENCES clients(id));';

function makeHarness(t,providers,enableLive='1'){
 const dir=mkdtempSync(join(tmpdir(),'syntagma-plat-int-'));
 const file=join(dir,'platform.sqlite');
 let server=null,url='';
 const stop=async()=>{if(server?.listening){server.closeAllConnections?.();await new Promise(r=>server.close(r));}server=null;};
 t.after(async()=>{await stop();rmSync(dir,{recursive:true,force:true});});
 async function start(){
  server=buildV2({file,env:{SYNTAGMA_ADMIN_PASSWORD:password,ENABLE_LIVE:enableLive},providers,delay:0});
  await new Promise(r=>server.listen(0,'127.0.0.1',r));
  url='http://127.0.0.1:'+server.address().port;
 }
 async function req(path,method='GET',body,cookie=''){
  const res=await fetch(url+'/api/'+path,{
   method,
   headers:{...(cookie?{Cookie:cookie}:{}),...(method==='GET'?{}:{'Content-Type':'application/json','X-Syntagma-Request':'1'})},
   ...(method==='GET'?{}:{body:JSON.stringify(body??{})})
  });
  let data=null;
  const text=await res.text();
  try{data=JSON.parse(text);}catch{data=text;}
  return {status:res.status,data,text,cookie:res.headers.get('set-cookie')?.split(';')[0]||''};
 }
 async function login(name){
  const r=await req('login','POST',{name,password});
  assert.equal(r.status,200);
  return r.cookie;
 }
 async function waitJob(id,officeId,cookie){
  for(let i=0;i<150;i++){
   const r=await req(`jobs/${id}?officeId=${officeId}`,'GET',undefined,cookie);
   if(r.status===200&&!['queued','running'].includes(r.data.job.status))return r.data;
   await wait(15);
  }
  throw Error('Job wait timeout: '+id);
 }
 return {file,start,stop,req,login,waitJob,asset:path=>fetch(url+path)};
}

test('PLAT-INT-01 cross-office live quota reservation, activeOffice isolation, cancellation release and pump limit check',async t=>{
 let calls=0,hold=null,entered=null;
 const providers={
  list:()=>[{id:'demo'},{id:'fixture'}],
  ready:id=>['demo','fixture'].includes(id),
  run:async(_id,req)=>{
   calls++;
   req.onUsage({input:6,output:4});
   if(entered){const notify=entered;entered=null;notify();}
   if(hold)await hold;
   if(req.session.endsWith('ceo-plan'))return JSON.stringify({steps:[{agentId:'nova',task:'Taslak'}]});
   if(req.session.includes('review-'))return JSON.stringify({decision:'approve',feedback:'Uygun'});
   return 'Somut teslimat';
  }
 };
 const h=makeHarness(t,providers,'1');
 await h.start();
 const admin=await h.login('admin');
 assert.equal((await h.req('admin/users','POST',{name:'operator',role:'OPERATOR',password},admin)).status,200);
 const operator=await h.login('operator');

 // Set shared UTC live limit to 4 and create officeB with 2 live agents.
 assert.equal((await h.req('admin/usage','PUT',{dailyLiveLimit:4},admin)).status,200);
 const officeB=(await h.req('admin/offices','POST',{name:'Şube Kota'},admin)).data.id;
 const deskB1=(await h.req('admin/objects?officeId='+officeB,'POST',{type:'desk',name:'KB1',x:-8,z:-6,rotation:0},admin)).data.id;
 const deskB2=(await h.req('admin/objects?officeId='+officeB,'POST',{type:'desk',name:'KB2',x:8,z:-6,rotation:0},admin)).data.id;
 const agB1=(await h.req('admin/agents?officeId='+officeB,'POST',{name:'B Plan',role:'planner',provider:'fixture',desk:deskB1,department:'Strateji'},admin)).data.id;
 const agB2=(await h.req('admin/agents?officeId='+officeB,'POST',{name:'B Yap',role:'maker',provider:'fixture',desk:deskB2,department:'Üretim'},admin)).data.id;
 const stateDef=(await h.req('state?officeId=default','GET',undefined,admin)).data;
 for(const a of stateDef.agents){
  assert.equal((await h.req('admin/agents/'+a.id+'?officeId=default','PUT',{...a,provider:'fixture'},admin)).status,200);
 }

 // Start 3-agent autonomous live job in default (minCalls=3); hold during 1st call (attempted=1 -> pending=2, remaining=3).
 let release;
 hold=new Promise(r=>release=r);
 const started=new Promise(r=>entered=r);
 const jobDef=await h.req('jobs?officeId=default','POST',{title:'Def Otonom',agents:['atlas','nova','iris'],mode:'autonomous',confirmLive:true},operator);
 assert.equal(jobDef.status,202);
 const jobDefId=jobDef.data.id;
 await started;

 // activeOffice masking: default sees active job, officeB sees active=null while queued is shared.
 const stDef=await h.req('state?officeId=default','GET',undefined,admin);
 const stB=await h.req('state?officeId='+officeB,'GET',undefined,admin);
 assert.equal(stDef.data.active,jobDefId);
 assert.equal(stB.data.active,null);

 // Negative: officeB 2-agent submit (minCalls=2) exceeds shared remaining(3) - pending(2) -> 429, zero jobs inserted in officeB.
 const overB=await h.req('jobs?officeId='+officeB,'POST',{title:'B Taşan',agents:[agB1,agB2],confirmLive:true},operator);
 assert.equal(overB.status,429);
 {
  const checkDb=new DatabaseSync(h.file,{readOnly:true});
 assert.equal(checkDb.prepare('SELECT count(*) n FROM jobs WHERE office_id=?').get(officeB).n,0);
 checkDb.close();
 }

 // Positive: officeB 1-agent submit (minCalls=1) fits within pending(2)+1<=3 -> 202 queued; next 1-agent default submit -> 429.
 const okB=await h.req('jobs?officeId='+officeB,'POST',{title:'B Uygun',agents:[agB1],confirmLive:true},operator);
 assert.equal(okB.status,202);
 const overDef=await h.req('jobs?officeId=default','POST',{title:'Def Taşan',agents:['atlas'],confirmLive:true},operator);
 assert.equal(overDef.status,429);

 // Negative: cross-office cancel fails closed with 404.
 assert.equal((await h.req(`jobs/${jobDefId}/cancel?officeId=${officeB}`,'POST',{},admin)).status,404);

 // Cancel active job in default -> releases its remaining reservation; release hold so queued officeB job completes.
 assert.equal((await h.req(`jobs/${jobDefId}/cancel?officeId=default`,'POST',{},operator)).status,200);
 hold=null;release();
 const resDef=await h.waitJob(jobDefId,'default',admin);
 const resB=await h.waitJob(okB.data.id,officeB,admin);
 assert.equal(resDef.job.status,'cancelled');
 assert.equal(resB.job.status,'completed');
 assert.equal(calls,2);

 // Remaining shared limit = 4 - 2 = 2. Lower limit to 2 -> next live submit in either office rejected with 429; pump-start test via limit drop.
 assert.equal((await h.req('admin/usage','PUT',{dailyLiveLimit:5},admin)).status,200);
 hold=new Promise(r=>release=r);
 const started2=new Promise(r=>entered=r);
 const jobA2=await h.req('jobs?officeId=default','POST',{title:'Def Tut',agents:['atlas','nova'],confirmLive:true},operator);
 assert.equal(jobA2.status,202);
 await started2;
 const jobB2=await h.req('jobs?officeId='+officeB,'POST',{title:'B Pompa Ret',agents:[agB1],confirmLive:true},operator);
 assert.equal(jobB2.status,202);
 // Drop limit to 4 (so jobA2 completes 2nd call, then jobB2 fails minCalls=1 at pump start).
 assert.equal((await h.req('admin/usage','PUT',{dailyLiveLimit:4},admin)).status,200);
 hold=null;release();
 const resA2=await h.waitJob(jobA2.data.id,'default',admin);
 const resB2=await h.waitJob(jobB2.data.id,officeB,admin);
 assert.equal(resA2.job.status,'completed');
 assert.equal(resB2.job.status,'failed');
 assert.ok(resB2.events.some(e=>e.kind==='task.failed'&&e.office_id===officeB&&/sınırı/.test(e.text)));
 const afterStateB=await h.req('state?officeId='+officeB,'GET',undefined,admin);
 assert.equal(afterStateB.data.active,null);
 assert.equal(afterStateB.data.queued,0);
 assert.equal((await h.req('jobs?officeId='+officeB,'POST',{title:'Kota Dolu',agents:[agB1],confirmLive:true},operator)).status,429);
});

test('PLAT-INT-01 PW-01 + AQE-10 + UI-CORE-01 company overrides, memory, TXT export positive and cross-office/RBAC negative boundaries',async t=>{
 let calls=0;
 const providers={
  list:()=>[{id:'demo'},{id:'fixture'}],
  ready:id=>['demo','fixture'].includes(id),
  run:async(_id,req)=>{
   calls++;
   req.onUsage({input:8,output:5});
   if(req.session.endsWith('ceo-plan')){
    const mIds=req.context.length;
    assert.ok(req.context.some(c=>c.role==='memory'&&c.output.includes('B Ortak Bilgi')));
    assert.ok(req.context.some(c=>c.role==='memory'&&c.output.includes('B Şirket Bilgisi')));
    assert.ok(!req.context.some(c=>c.output.includes('Default Gizli')));
    assert.ok(mIds>=2);
    const contractLine=req.task.split('\n').find(l=>l.startsWith('Değişmez kullanıcı görev sözleşmesi: '));
    const parsedContract=JSON.parse(contractLine.slice('Değişmez kullanıcı görev sözleşmesi: '.length));
    return JSON.stringify({steps:parsedContract.requiredExperts.map(id=>({agentId:id,task:'Üret'}))});
   }
   if(req.session.includes('review-'))return JSON.stringify({decision:'approve',feedback:'Onaylandı'});
   if(req.task.includes('"sql"'))return envelope('db-schema',validSql);
   return envelope('api-handler','export function createClient(name){return {name};}');
  }
 };
 const h=makeHarness(t,providers,'1');
 await h.start();
 const admin=await h.login('admin');
 assert.equal((await h.req('admin/users','POST',{name:'operator',role:'OPERATOR',password},admin)).status,200);
 assert.equal((await h.req('admin/users','POST',{name:'viewer',role:'VIEWER',password},admin)).status,200);
 const operator=await h.login('operator'),viewer=await h.login('viewer');

 // Static asset checks for UI-CORE-01 + PW-01.
 for(const path of ['/v2/toast.js','/v2/wizard.js','/v2/project-panel.js','/v2/app.js','/v2/style.css']){
  const res=await h.asset(path);
  assert.equal(res.status,200,path);
 }
 const appCode=await (await h.asset('/v2/app.js')).text();
 assert.match(appCode,/kuyruğa alındı/);
 assert.match(appCode,/view==='projects'&&prev/);
 const cssCode=await (await h.asset('/v2/style.css')).text();
 assert.match(cssCode,/\.toast-stack/);
 assert.match(cssCode,/\.project-run-options/);

 // Create officeB and install software company via AD-UI-01 overrides + SHA-256 fingerprint.
 const officeB=(await h.req('admin/offices','POST',{name:'Şube PW01'},admin)).data.id;
 assert.equal((await h.req('admin/objects?officeId='+officeB,'POST',{type:'meeting',name:'Toplantı B',x:0,z:6,rotation:0},admin)).status,200);
 const overrides={desks:[{x:-8,z:-6,rotation:0},{x:-5,z:-6,rotation:0},{x:5,z:-6,rotation:0},{x:8,z:-6,rotation:0}]};
 const prevB=await h.req('admin/company/preview?officeId='+officeB,'POST',{name:'Entegre AŞ',templateId:'software',overrides},admin);
 assert.equal(prevB.status,200);
 const instB=await h.req('admin/company/install?officeId='+officeB,'POST',{name:'Entegre AŞ',templateId:'software',overrides,fingerprint:prevB.data.fingerprint,confirm:true},admin);
 assert.equal(instB.status,201);

 const stateB=(await h.req('state?officeId='+officeB,'GET',undefined,admin)).data;
 const membersB=stateB.companies[0].members.map(m=>m.agent_id);
 assert.equal(membersB.length,4);
 for(const id of membersB){
  const ag=stateB.agents.find(a=>a.id===id);
  assert.equal((await h.req(`admin/agents/${id}?officeId=${officeB}`,'PUT',{...ag,provider:'fixture'},admin)).status,200);
 }
 const stateDef=(await h.req('state?officeId=default','GET',undefined,admin)).data;
 for(const id of ['atlas','nova','iris']){
  const ag=stateDef.agents.find(a=>a.id===id);
  assert.equal((await h.req(`admin/agents/${id}?officeId=default`,'PUT',{...ag,provider:'fixture'},admin)).status,200);
 }

 // Memory isolation setup: noteDef in default, noteB (workspace) & noteCompB (company) in officeB.
 const noteDef=(await h.req('admin/memory?officeId=default','POST',{title:'Default Gizli',scope:'workspace',content:'Varsayılan ofis bilgisi',shared:true},admin)).data.id;
 const noteB=(await h.req('admin/memory?officeId='+officeB,'POST',{title:'B Ortak Bilgi',scope:'workspace',content:'Şube workspace bilgisi',shared:true},admin)).data.id;
 const noteCompB=(await h.req('admin/memory?officeId='+officeB,'POST',{title:'B Şirket Bilgisi',scope:'company',scopeId:stateB.companies[0].id,content:'Şube şirket bilgisi',shared:true},admin)).data.id;

 // Enable TXT export ONLY in officeB; default stays disabled.
 assert.equal((await h.req('admin/integrations?officeId='+officeB,'PUT',{enabled:true},admin)).status,200);
 assert.equal((await h.req('admin/integrations?officeId='+officeB,'PUT',{enabled:true},operator)).status,403);

 // Create project & dependent tasks in default and officeB.
 const projDef=(await h.req('projects?officeId=default','POST',{name:'Def Proje',agents:['atlas','nova','iris']},admin)).data.id;
 const defT1=(await h.req(`projects/${projDef}/tasks?officeId=default`,'POST',{title:'Def Görev'},admin)).data.id;
 const projB=(await h.req('projects?officeId='+officeB,'POST',{name:'B Proje',agents:membersB},admin)).data.id;
 const bT1=(await h.req(`projects/${projB}/tasks?officeId=${officeB}`,'POST',{title:'Şema ve API'},admin)).data.id;
 const bT2=(await h.req(`projects/${projB}/tasks?officeId=${officeB}`,'POST',{title:'Sonraki Adım',depends:[bT1]},admin)).data.id;

 const contract={
  purpose:'Çoklu ofis AQE-10 sözleşmesi',
  requirements:['Bounded SQL tipleri ve geçerli JS modülü'],
  acceptanceCriteria:['Tüm teslimat IDleri mevcut'],
  requiredExperts:[membersB[1],membersB[2]],
  deliverables:[
   {id:'db-schema',agentId:membersB[1],format:'sql',requiredTables:['clients','invoices']},
   {id:'api-handler',agentId:membersB[2],format:'javascript'}
  ]
 };
 const goodRun={
  expectedJob:null,
  mode:'autonomous',
  confirmLive:true,
  contract,
  memory:{items:[{id:noteB,version:1},{id:noteCompB,version:1}],confirm:true},
  exportFile:true
 };

 // Negative boundaries before any live call:
 assert.equal((await h.req(`project-tasks/${bT1}/run?officeId=${officeB}`,'POST',goodRun,viewer)).status,403);
 assert.equal((await h.req(`project-tasks/${bT1}/run?officeId=default`,'POST',goodRun,operator)).status,404);
 assert.equal((await h.req(`project-tasks/${bT1}/run?officeId=${officeB}`,'POST',{...goodRun,memory:{items:[{id:noteDef,version:1}],confirm:true}},operator)).status,403);
 assert.equal((await h.req(`project-tasks/${bT1}/run?officeId=${officeB}`,'POST',{...goodRun,memory:{items:[{id:noteB,version:1}],confirm:false}},operator)).status,400);
 assert.equal((await h.req(`project-tasks/${defT1}/run?officeId=default`,'POST',{expectedJob:null,mode:'manual',confirmLive:true,exportFile:true},operator)).status,403);
 assert.equal((await h.req(`project-tasks/${bT1}/run?officeId=${officeB}`,'POST',{...goodRun,confirmLive:false},operator)).status,400);
 assert.equal((await h.req(`project-tasks/${bT1}/run?officeId=${officeB}`,'POST',{...goodRun,contract:{...contract,deliverables:[contract.deliverables[0],contract.deliverables[0]]}},operator)).status,422);
 assert.equal(calls,0);
 {
  const checkDb=new DatabaseSync(h.file,{readOnly:true});
 assert.equal(checkDb.prepare('SELECT count(*) n FROM jobs WHERE office_id=?').get(officeB).n,0);
 assert.equal(checkDb.prepare('SELECT count(*) n FROM project_runs WHERE office_id=?').get(officeB).n,0);
 checkDb.close();
 }

 // Positive flow in officeB.
 const started=await h.req(`project-tasks/${bT1}/run?officeId=${officeB}`,'POST',goodRun,operator);
 assert.equal(started.status,202);
 const jobB=await h.waitJob(started.data.id,officeB,admin);
 assert.equal(jobB.job.status,'completed');
 assert.equal(jobB.contract.explicit,true);
 assert.equal(jobB.profiles.length,4);
 assert.ok(jobB.events.some(e=>e.kind==='contract.created'&&e.office_id===officeB));
 assert.ok(jobB.events.some(e=>e.kind==='memory.selected'&&e.office_id===officeB));
 assert.ok(jobB.events.some(e=>e.kind==='artifact.created'&&e.office_id===officeB));
 assert.ok(calls>=4&&calls<=7);

 // Artifact & cross-office isolation checks.
 assert.equal((await h.req('artifacts?officeId=default','GET',undefined,admin)).data.length,0);
 const artsB=(await h.req('artifacts?officeId='+officeB,'GET',undefined,operator)).data;
 assert.equal(artsB.length,1);
 assert.ok(artsB[0].filename.endsWith('.txt'));
 assert.equal((await h.req(`artifacts/${artsB[0].id}?officeId=default`,'GET',undefined,admin)).status,404);
 const dl=await h.req(`artifacts/${artsB[0].id}?officeId=${officeB}`,'GET',undefined,operator);
 assert.equal(dl.status,200);
 assert.match(dl.text,/VARCHAR\(120\)/);
 assert.match(dl.text,/createClient/);

 // Acceptance RBAC & cross-office boundaries.
 assert.equal((await h.req(`project-tasks/${bT1}/accept?officeId=${officeB}`,'POST',{job:started.data.id,confirm:true},operator)).status,403);
 assert.equal((await h.req(`project-tasks/${bT1}/accept?officeId=default`,'POST',{job:started.data.id,confirm:true},admin)).status,404);
 assert.equal((await h.req(`project-tasks/${bT1}/accept?officeId=${officeB}`,'POST',{job:started.data.id,confirm:true},admin)).status,200);

 const listB=(await h.req('projects?officeId='+officeB,'GET',undefined,admin)).data;
 assert.equal(listB[0].tasks.find(x=>x.id===bT1).status,'done');
 assert.equal(listB[0].tasks.find(x=>x.id===bT2).status,'ready');

 // Dashboard isolation.
 const dashDef=(await h.req('admin/dashboard?days=7&officeId=default','GET',undefined,admin)).data;
 const dashB=(await h.req('admin/dashboard?days=7&officeId='+officeB,'GET',undefined,admin)).data;
 assert.equal(dashDef.artifacts,0);
 assert.equal(dashDef.projects.find(p=>p.id===projDef).accepted,0);
 assert.equal(dashB.artifacts,1);
 assert.equal(dashB.projects.find(p=>p.id===projB).accepted,1);
});
