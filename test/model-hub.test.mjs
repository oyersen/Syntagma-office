import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {buildV2} from '../src/v2/server.mjs';
import {openDb} from '../src/v2/db.mjs';
import {renderModelHubPanel,formatScoreCell} from '../public/v2/model-hub-panel.js';

class NodeEl extends EventTarget{
 constructor(doc,tag='div'){
  super();
  this.ownerDocument=doc;this.tagName=tag.toUpperCase();
  this.children=[];this.parentNode=null;this.dataset={};this.attrs=new Map();
  this.hidden=false;this.disabled=false;this.checked=false;this.type='';this.textContent='';this.className='';
 }
 get childNodes(){return this.children;}
 get firstChild(){return this.children[0]??null;}
 append(...nodes){for(const n of nodes){if(typeof n==='string')continue;n.parentNode=this;this.children.push(n);}}
 prepend(...nodes){for(const n of [...nodes].reverse()){if(typeof n==='string')continue;n.parentNode=this;this.children.unshift(n);}}
 replaceChildren(...nodes){for(const c of this.children)c.parentNode=null;this.children=[];this.append(...nodes);}
 setAttribute(k,v){this.attrs.set(k,String(v));}
 getAttribute(k){return this.attrs.get(k)??null;}
 querySelector(sel){
  const cls=sel.startsWith('.')?sel.slice(1):null;
  for(const c of this.children){
   if(cls&&c.className.split(/\s+/).includes(cls))return c;
   if(!cls&&c.tagName.toLowerCase()===sel.toLowerCase())return c;
   const found=c.querySelector(sel);if(found)return found;
  }
  return null;
 }
 querySelectorAll(sel){
  const out=[];const cls=sel.startsWith('.')?sel.slice(1):null;
  for(const c of this.children){
   if(cls&&c.className.split(/\s+/).includes(cls))out.push(c);
   else if(!cls&&c.tagName.toLowerCase()===sel.toLowerCase())out.push(c);
   out.push(...c.querySelectorAll(sel));
  }
  return out;
 }
}

function makeDoc(){
 const doc={body:null,createElement:tag=>new NodeEl(doc,tag)};
 doc.body=new NodeEl(doc,'body');
 globalThis.document=doc;
 return doc;
}

test('F-024 Model Hub backend enforces zero-cost, cloud consent, SSRF/secret rejection, RBAC and evidence scoring',async t=>{
 const dir=mkdtempSync(join(tmpdir(),'syntagma-mh-api-'));
 const file=join(dir,'v2.sqlite');
 const server=buildV2({file,env:{SYNTAGMA_ADMIN_PASSWORD:'admin-pass-1234',ENABLE_LIVE:'0'},delay:1});
 t.after(async()=>{server.closeAllConnections?.();await new Promise(r=>server.close(r));rmSync(dir,{recursive:true,force:true});});
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const {port}=server.address();
 const base=`http://127.0.0.1:${port}`;

 const req=(path,method='GET',body,cookie)=>{
  const headers={Host:`127.0.0.1:${port}`};
  if(cookie)headers.Cookie=cookie;
  if(method!=='GET'){headers['Content-Type']='application/json';headers['X-Syntagma-Request']='1';}
  return fetch(`${base}/api/${path}`,{method,headers,body:method==='GET'?undefined:JSON.stringify(body||{})});
 };
 const login=async(name,password)=>{
  const r=await req('login','POST',{name,password});
  assert.equal(r.status,200);
  return r.headers.get('set-cookie').split(';')[0];
 };

 const admin=await login('admin','admin-pass-1234');
 assert.equal((await req('admin/users','POST',{name:'operator',password:'oper-pass-1234',role:'OPERATOR'},admin)).status,200);
 assert.equal((await req('admin/users','POST',{name:'viewer',password:'view-pass-1234',role:'VIEWER'},admin)).status,200);
 const [operator,viewer]=await Promise.all([login('operator','oper-pass-1234'),login('viewer','view-pass-1234')]);

 // 1. Catalog defaults: free_cloud disabled, unmeasured scores null, allowPaid/autoFallback false.
 const catRes=await req('models/catalog','GET',{},viewer);
 assert.equal(catRes.status,200);
 const cat=await catRes.json();
 assert.equal(cat.policy.allowPaid,false);
 assert.equal(cat.policy.autoFallback,false);
 assert.equal(cat.quota.liveCallsToday,0);
 assert.equal(cat.quota.dailyLiveLimit,20);
 const openrouter=cat.models.find(m=>m.id==='openrouter:free');
 assert.ok(openrouter);
 assert.equal(openrouter.enabled,false);
 assert.equal(openrouter.requiresConsent,true);
 assert.equal(openrouter.scores.planner,null);
 assert.equal(formatScoreCell(openrouter.scores.planner),'Ölçülmedi');

 // 2. Negative: non-ADMIN policy/benchmark mutations return 403.
 assert.equal((await req('admin/models/policy','PUT',{modelId:'ollama',enabled:true},operator)).status,403);
 assert.equal((await req('admin/models/policy','PUT',{modelId:'ollama',enabled:true},viewer)).status,403);
 assert.equal((await req('admin/models/benchmarks','POST',{modelId:'ollama',role:'planner',passed:true},operator)).status,403);

 // 3. Negative: SSRF / free URL / secret keys rejected with 400.
 assert.equal((await req('admin/models/policy','PUT',{modelId:'ollama',enabled:true,url:'http://169.254.169.254'},admin)).status,400);
 assert.equal((await req('admin/models/policy','PUT',{modelId:'ollama',enabled:true,endpoint:'https://evil.example'},admin)).status,400);
 assert.equal((await req('admin/models/policy','PUT',{modelId:'ollama',enabled:true,apiKey:'sk-secret-123'},admin)).status,400);

 // 4. Negative: paid/unknown models rejected with 404.
 assert.equal((await req('admin/models/policy','PUT',{modelId:'gemini',enabled:true},admin)).status,404);
 assert.equal((await req('admin/models/policy','PUT',{modelId:'anthropic',enabled:true},admin)).status,404);

 // 5. Negative: free_cloud requires explicit cloudConsent AND dataWarningAck.
 assert.equal((await req('admin/models/policy','PUT',{modelId:'openrouter:free',enabled:true,cloudConsent:false,dataWarningAck:true},admin)).status,400);
 assert.equal((await req('admin/models/policy','PUT',{modelId:'openrouter:free',enabled:true,cloudConsent:true,dataWarningAck:false},admin)).status,400);

 // 6. Positive: free_cloud enabled with explicit consent + dataWarningAck.
 const okCloud=await req('admin/models/policy','PUT',{modelId:'openrouter:free',enabled:true,cloudConsent:true,dataWarningAck:true},admin);
 assert.equal(okCloud.status,200);
 assert.equal((await okCloud.json()).enabled,true);

 // 7. Evidence-based scoring: 3 passed + 1 failed = 75 (n=4).
 for(const passed of [true,true,true,false]){
  const b=await req('admin/models/benchmarks','POST',{modelId:'ollama',role:'planner',passed,source:'aqe-test'},admin);
  assert.equal(b.status,201);
 }
 const afterCat=await (await req('models/catalog','GET',{},admin)).json();
 const ollama=afterCat.models.find(m=>m.id==='ollama');
 assert.deepEqual(ollama.scores.planner,{score:75,sampleCount:4,measuredAt:ollama.scores.planner.measuredAt});
 assert.equal(formatScoreCell(ollama.scores.planner),'75 (n=4)');
 assert.equal(ollama.scores.maker,null);

 // 8. Static asset served with CSP.
 const asset=await fetch(base+'/v2/model-hub-panel.js',{headers:{Host:`127.0.0.1:${port}`}});
 assert.equal(asset.status,200);
 assert.match(asset.headers.get('content-security-policy'),/default-src 'self'/);
});

test('F-024 existing SQLite data and Model Hub records are preserved across reopen (D-MO-06)',()=>{
 const dir=mkdtempSync(join(tmpdir(),'syntagma-mh-persist-'));
 const file=join(dir,'v2.sqlite');
 try{
  const db1=openDb(file);
  db1.prepare("INSERT INTO model_hub_policies(id,access_type,enabled,cloud_consent,data_warning_ack,updated_by,updated_at) VALUES('ollama','local',1,0,0,'admin',1000)").run();
  const agentCountBefore=db1.prepare('SELECT count(*) AS n FROM agents').get().n;
  db1.close();

  const db2=openDb(file);
  assert.equal(db2.prepare('SELECT count(*) AS n FROM agents').get().n,agentCountBefore);
  assert.equal(db2.prepare("SELECT enabled FROM model_hub_policies WHERE id='ollama'").get()?.enabled,1);
  db2.close();
 }finally{rmSync(dir,{recursive:true,force:true});}
});

test('F-024 Model Hub UI enforces filters, unmeasured badge, cloud consent gate and XSS textContent',async()=>{
 const doc=makeDoc();
 const root=doc.createElement('div');
 const xssLabel='Ollama <img src=x onerror=alert(1)>';
 const calls=[];

 renderModelHubPanel({
  root,
  user:{role:'ADMIN'},
  data:{
   quota:{liveCallsToday:3,dailyLiveLimit:20},
   models:[
    {id:'ollama',provider:'ollama',label:xssLabel,modelName:'qwen2.5',accessType:'local',costLabel:'0₺ · Yerel',configured:true,enabled:true,requiresConsent:false,measuredCount:1,scores:{planner:{score:84,sampleCount:9},maker:null,reviewer:null},usage:{calls:2,measured:2,inputTokens:100,outputTokens:50}},
    {id:'openrouter:free',provider:'openrouter',label:'OpenRouter (:free)',modelName:null,accessType:'free_cloud',costLabel:'Ücretsiz Bulut',configured:false,enabled:false,requiresConsent:true,cloudConsent:false,dataWarningAck:false,dataWarning:'Görev bağlamı harici sağlayıcıya gönderilir.',measuredCount:0,scores:{planner:null,maker:null,reviewer:null},usage:{calls:0,measured:0,inputTokens:null,outputTokens:null}}
   ]
  },
  api:async(p,m,b)=>{calls.push({p,m,b});return {};}
 });

 assert.equal(root.querySelector('.mh-quota').textContent,'Günlük UTC Kota: 3 / 20 Canlı Çağrı');
 assert.equal(root.querySelector('img'),null); // XSS safe

 // Unmeasured vs measured score display.
 const rows=root.querySelector('tbody').querySelectorAll('tr');
 assert.equal(rows.length,2);
 assert.equal(rows[0].children[2].textContent,'84 (n=9)');
 assert.equal(rows[0].children[3].textContent,'Ölçülmedi');
 assert.equal(rows[1].children[2].textContent,'Ölçülmedi');

 // Cloud consent gate: button starts disabled until both checkboxes are checked.
 const cloudCard=root.querySelectorAll('.mh-policy-card')[1];
 const cloudBtn=cloudCard.querySelector('button');
 assert.equal(cloudBtn.disabled,true);
 cloudBtn.dispatchEvent(new Event('click'));
 assert.equal(calls.length,0);

 // Filter: "Ücretsiz Bulut" shows only 1 row.
 const filterBtns=root.querySelector('.mh-filters').querySelectorAll('button');
 filterBtns[2].dispatchEvent(new Event('click'));
 assert.equal(root.querySelector('tbody').querySelectorAll('tr').length,1);
});


test('F-024 Phase 2 MH-03 sync and MH-06 smart router preserve ADR-010/015 and RBAC',async t=>{
 const dir=mkdtempSync(join(tmpdir(),'syntagma-mh-p2-'));
 const file=join(dir,'v2.sqlite');
 let syncPhase=0;
 const server=buildV2({
  file,
  env:{SYNTAGMA_ADMIN_PASSWORD:'admin-pass-1234',ENABLE_LIVE:'0'},
  delay:1,
  modelSync:async()=>{
   syncPhase++;
   if(syncPhase===1)return [{id:'demo',version:'v1',accessType:'demo',configured:true},{id:'ollama',version:'qwen2.5:7b',accessType:'local',configured:true}];
   return [{id:'demo',version:'v1',accessType:'demo',configured:true},{id:'ollama',version:'qwen2.5:14b',accessType:'local',configured:true},{id:'openrouter:free',version:'free-tier',accessType:'free_cloud',configured:false}];
  }
 });
 t.after(async()=>{server.closeAllConnections?.();await new Promise(r=>server.close(r));rmSync(dir,{recursive:true,force:true});});
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const {port}=server.address();
 const base=`http://127.0.0.1:${port}`;
 const req=(path,method='GET',body,cookie)=>{
  const headers={Host:`127.0.0.1:${port}`};
  if(cookie)headers.Cookie=cookie;
  if(method!=='GET'){headers['Content-Type']='application/json';headers['X-Syntagma-Request']='1';}
  return fetch(`${base}/api/${path}`,{method,headers,body:method==='GET'?undefined:JSON.stringify(body||{})});
 };
 const login=async(name,password)=>{
  const r=await req('login','POST',{name,password});
  assert.equal(r.status,200);
  return r.headers.get('set-cookie').split(';')[0];
 };

 const admin=await login('admin','admin-pass-1234');
 assert.equal((await req('admin/users','POST',{name:'operator',password:'oper-pass-1234',role:'OPERATOR'},admin)).status,200);
 const operator=await login('operator','oper-pass-1234');

 assert.equal((await req('models/sync','POST',{source:'local-catalog'},operator)).status,403);
 assert.equal((await req('models/sync','POST',{url:'http://169.254.169.254'},admin)).status,400);
 assert.equal((await req('models/sync','POST',{apiKey:'sk-secret'},admin)).status,400);

 const s1=await (await req('models/sync','POST',{source:'local-test'},admin)).json();
 assert.deepEqual(s1.added,['demo','ollama']);
 assert.deepEqual(s1.changed,[]);
 assert.equal(s1.inferenceStarted,false);
 const s2=await (await req('models/sync','POST',{source:'local-test'},admin)).json();
 assert.deepEqual(s2.added,['openrouter:free']);
 assert.deepEqual(s2.changed,['ollama']);

 assert.equal((await req('models/recommend?role=invalid','GET',{},operator)).status,400);
 const unmeasured=await (await req('models/recommend?role=maker','GET',{},operator)).json();
 assert.equal(unmeasured.recommended,null);
 assert.equal(unmeasured.autoFallback,false);
 assert.equal(unmeasured.preservesSnapshots,true);
 assert.match(unmeasured.reason,/puan uydurulmaz/);

 await req('admin/models/benchmarks','POST',{modelId:'openrouter:free',role:'planner',passed:true},admin);
 const stillNoCloud=await (await req('models/recommend?role=planner','GET',{},operator)).json();
 assert.equal(stillNoCloud.recommended,null);

 await req('admin/models/benchmarks','POST',{modelId:'ollama',role:'planner',passed:true},admin);
 const unconfiguredSkipped=await (await req('models/recommend?role=planner','GET',{},operator)).json();
 assert.equal(unconfiguredSkipped.recommended,null);

 await req('admin/models/benchmarks','POST',{modelId:'demo',role:'planner',passed:true},admin);
 const recLocal=await (await req('models/recommend?role=planner','GET',{},operator)).json();
 assert.equal(recLocal.recommended.id,'demo');
 assert.equal(recLocal.recommended.score,100);
 assert.equal(recLocal.recommended.sampleCount,1);
 assert.equal(recLocal.autoFallback,false);
 assert.equal(recLocal.preservesSnapshots,true);
});

test('F-024 Phase 2 UI renders Metadata Sync button and Smart Router role controls with textContent',async()=>{
 const doc=makeDoc();
 const root=doc.createElement('div');
 const calls=[];
 renderModelHubPanel({
  root,
  user:{role:'ADMIN'},
  data:{quota:{liveCallsToday:1,dailyLiveLimit:20},models:[{id:'ollama',provider:'ollama',label:'Ollama',accessType:'local',costLabel:'0₺ · Yerel',configured:true,enabled:true,requiresConsent:false,measuredCount:1,scores:{planner:{score:90,sampleCount:2},maker:null,reviewer:null},usage:{calls:0,measured:0,inputTokens:null,outputTokens:null}}]},
  api:async(p,m)=>{
   calls.push({p,m});
   if(p==='models/sync')return {added:['ollama'],changed:[],removed:[],source:'local-catalog'};
   if(p.startsWith('models/recommend'))return {recommended:{id:'ollama',label:'Ollama'},reason:'Ollama (planner skoru: 90/100, n=2)'};
   return {};
  }
 });

 root.querySelector('.mh-sync-btn').dispatchEvent(new Event('click'));
 await new Promise(r=>setTimeout(r,0));
 assert.match(root.querySelector('.mh-sync-status').textContent,/\+1 eklendi/);

 root.querySelector('.mh-router-roles').querySelector('button').dispatchEvent(new Event('click'));
 await new Promise(r=>setTimeout(r,0));
 assert.match(root.querySelector('.mh-router-result').textContent,/Önerilen \(Planlama\): Ollama/);
 assert.equal(calls.length,2);
});
