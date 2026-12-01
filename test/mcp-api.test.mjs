import test from 'node:test';import assert from 'node:assert/strict';
import {openDb} from '../src/v2/db.mjs';import {createMcp} from '../src/v2/mcp.mjs';import {createWorkforce} from '../src/v2/workforce.mjs';import {buildV2} from '../src/v2/server.mjs';
const admin={id:'admin',role:'ADMIN'},operator={id:'operator',role:'OPERATOR'};
const env={SYNTAGMA_MCP_ENDPOINTS:JSON.stringify([{id:'fixture',url:'http://127.0.0.1:9000/mcp',tools:['lookup']}])};
const tool={name:'lookup',annotations:{readOnlyHint:true},inputSchema:{type:'object',properties:{q:{type:'string'}},required:['q'],additionalProperties:false}};
function fixture(){const calls=[];return {calls,request:async(u,o)=>{const b=JSON.parse(o.body);calls.push(b);return new Response(JSON.stringify({jsonrpc:'2.0',id:b.id,result:{resultType:'complete',...(b.method==='tools/list'?{tools:[tool]}:{content:[{type:'text',text:'Fixture tool result'}]})}}),{headers:{'Content-Type':'application/json'}});}};}
async function preset(m){const [d]=await m.discover('fixture',admin);return m.createPreset({serverId:'fixture',tool:d.name,fingerprint:d.fingerprint,args:{q:'fixed'},agents:['atlas','nova'],confirm:true},admin).id;}
test('workforce invokes one fixed MCP call, injects tool data into each model context',async t=>{
 const db=openDb(':memory:');t.after(()=>db.close());db.exec("UPDATE agents SET provider='codex'");const f=fixture(),mcp=createMcp(db,env,f.request),id=await preset(mcp),calls=[];
 const wf=createWorkforce(db,{ready:()=>true,run:async(p,r)=>{calls.push(r);return 'Draft';}},{delay:0,mcp});
 const body={title:'Review',agents:['atlas','nova'],confirmLive:true,mcp:{id,confirm:true}};
 assert.throws(()=>wf.submit({...body,agents:['iris']},operator),{status:403});assert.throws(()=>wf.submit({...body,mcp:{id}},operator),{status:400});
 const j=wf.submit(body,operator);await j.done;assert.equal(db.prepare('SELECT status FROM jobs WHERE id=?').get(j.id).status,'completed');assert.equal(f.calls.filter(b=>b.method==='tools/call').length,1);assert.equal(calls.length,2);
 assert.ok(calls.every(c=>JSON.parse(c.context.find(x=>x.role==='tool').output).content==='Fixture tool result'));assert.equal(db.prepare('SELECT status FROM mcp_runs WHERE job=?').get(j.id).status,'completed');
 const plain=wf.submit({...body,mcp:null},operator);await plain.done;assert.equal(f.calls.filter(b=>b.method==='tools/call').length,1);assert.ok(calls.slice(2).every(c=>!c.context.some(x=>x.role==='tool')));
});
test('revocation in first model call prevents further inference',async t=>{
 const db=openDb(':memory:');t.after(()=>db.close());db.exec("UPDATE agents SET provider='codex'");const f=fixture(),mcp=createMcp(db,env,f.request),id=await preset(mcp);let calls=0;
 const wf=createWorkforce(db,{ready:()=>true,run:async()=>{calls++;mcp.revoke(id,admin);return 'Draft';}},{delay:0,mcp});const j=wf.submit({title:'Review',agents:['atlas','nova'],confirmLive:true,mcp:{id,confirm:true}},operator);await j.done;
 assert.equal(calls,1);assert.equal(db.prepare('SELECT status FROM jobs WHERE id=?').get(j.id).status,'failed');assert.equal(f.calls.filter(b=>b.method==='tools/call').length,1);
});
test('HTTP admin registry and preset permissions; demo task requires explicit consent',async t=>{
 const f=fixture(),password='test-only-mcp-password-123';const server=buildV2({file:':memory:',env:{...env,SYNTAGMA_ADMIN_PASSWORD:password,ENABLE_LIVE:'0'},delay:1,mcpRequest:f.request});await new Promise(r=>server.listen(0,'127.0.0.1',r));t.after(()=>new Promise(r=>server.close(r)));const url='http://127.0.0.1:'+server.address().port;
 const req=(path,method='GET',data={},cookie='')=>fetch(url+'/api/'+path,{method,headers:{...(cookie?{Cookie:cookie}:{}),...(method==='GET'?{}:{'Content-Type':'application/json','X-Syntagma-Request':'1'})},...(method==='GET'?{}:{body:JSON.stringify(data)})});
 const login=async name=>{const r=await req('login','POST',{name,password});assert.equal(r.status,200);return r.headers.get('set-cookie').split(';')[0];};
 const a=await login('admin');assert.equal((await req('admin/users','POST',{name:'operator',role:'OPERATOR',password},a)).status,200);const o=await login('operator');
 assert.equal((await req('admin/mcp','GET',{},o)).status,403);assert.equal((await req('admin/mcp/discover','POST',{serverId:'fixture'},o)).status,403);
 const discovery=await req('admin/mcp/discover','POST',{serverId:'fixture'},a);assert.equal(discovery.status,200);const [d]=await discovery.json();
 const create=await req('admin/mcp/presets','POST',{serverId:'fixture',tool:d.name,fingerprint:d.fingerprint,args:{q:'fixed'},agents:['atlas'],confirm:true},a);assert.equal(create.status,201);const {id}=await create.json();
 const body={title:'MCP demo',agents:['atlas'],mcp:{id}};assert.equal((await req('jobs','POST',body,o)).status,400);body.mcp.confirm=true;
 const start=await req('jobs','POST',body,o);assert.equal(start.status,202);const j=await start.json();let detail;for(let i=0;i<100;i++){detail=await (await req('jobs/'+j.id,'GET',{},o)).json();if(detail.job.status==='completed')break;await new Promise(r=>setTimeout(r,15));}
 assert.equal(detail.job.status,'completed');assert.ok(detail.events.some(e=>e.kind==='mcp.completed'));assert.equal(f.calls.filter(b=>b.method==='tools/call').length,1);
 assert.equal((await req('admin/mcp/presets/'+id,'DELETE',{},a)).status,200);assert.equal((await req('jobs','POST',body,o)).status,403);
});
