import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {createHash} from 'node:crypto';
import {acceptBeta} from '../tools/beta-acceptance.mjs';
const password='fixture-only-password',job='aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',artifact='bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb',session='syntagma_session='+'a'.repeat(64),content=Buffer.from('SİMÜLASYON — fixture'),sha256=createHash('sha256').update(content).digest('hex');
async function fixture(t,mode='ok'){
 let authenticated=false,created=0,logout=0;
 const server=createServer(async(req,res)=>{
  const send=(code,body,headers={})=>{res.writeHead(code,{'Content-Type':'application/json',...headers});res.end(JSON.stringify(body));};
  const path=req.url;
  if(path==='/health')return send(200,{ok:true});
  if(path==='/api/login'){if(req.headers.origin)return send(403,{});authenticated=true;return send(200,{role:'ADMIN'},{'Set-Cookie':session+'; HttpOnly; SameSite=Strict'});}
  if(path==='/')return send(200,'AI İŞ GÜCÜ SİSTEMİ / BETA');
  if(path.startsWith('/v2/')||path.startsWith('/vendor/')){if(mode==='missing-asset'&&path==='/v2/office-view.js')return send(404,{});res.writeHead(200,{'Content-Type':'text/javascript'});return res.end('x'.repeat(2000));}
  if(!authenticated||req.headers.cookie!==session)return send(401,{});
  if(path==='/api/logout'){authenticated=false;logout++;return send(200,{ok:true});}
  if(path==='/api/state')return send(200,{agents:['atlas','nova','iris'].map(id=>({id,provider:'demo'})),jobs:[],active:null,queued:0,providers:[{id:'demo',configured:true},{id:'native-codex',configured:mode==='live'}],mcpChoices:[],executionChoices:[]});
  if(path==='/api/admin/provider-health')return send(200,[]);
  if(path==='/api/admin/usage')return send(200,{liveCallsToday:0,providers:created?[{provider:'demo',calls:1}]:[]});
  if(path==='/api/admin/integrations')return send(200,[]);
  if(path==='/api/jobs'){created++;return send(202,{id:job});}
  if(path==='/api/jobs/'+job)return send(200,{job:{status:mode==='stalled'?'running':'completed'},events:[{kind:'agent.output',text:'SİMÜLASYON'},{kind:'artifact.created'}]});
  if(path==='/api/artifacts')return send(200,created?[{id:artifact,job,bytes:content.length,sha256}]:[]);
  if(path==='/api/artifacts/'+artifact){res.writeHead(200,{'X-Artifact-SHA256':sha256});return res.end(mode==='tampered'?Buffer.alloc(content.length):content);}
  if(path.startsWith('/api/admin/dashboard?days=')){const days=Number(path.split('=').at(-1));return send(200,{days,series:Array(days).fill({}),jobs:[{status:'completed',n:1}],calls:{attempts:1,demo:1,live:mode==='wrong-dashboard'?1:0},artifacts:1});}
  return send(404,{});
 });await new Promise(r=>server.listen(0,'127.0.0.1',r));t.after(()=>new Promise(r=>server.close(r)));return {base:'http://127.0.0.1:'+server.address().port,created:()=>created,logout:()=>logout};
}
test('acceptance harness exercises real loopback HTTP fixture and validates every gate',async t=>{const f=await fixture(t);assert.deepEqual(await acceptBeta(f.base,password),['authentication','fresh-demo-only','local-assets','demo-workflow','artifact-integrity','dashboard-and-usage','logout']);assert.equal(f.created(),1);assert.equal(f.logout(),1);});
test('unexpected live provider stops before any task or artifact is created',async t=>{const f=await fixture(t,'live');await assert.rejects(acceptBeta(f.base,password));assert.equal(f.created(),0);assert.equal(f.logout(),1);});
test('missing local scene module stops before creating task',async t=>{const f=await fixture(t,'missing-asset');await assert.rejects(acceptBeta(f.base,password),/office-view/);assert.equal(f.created(),0);assert.equal(f.logout(),1);});
test('tampered artifact or incorrect dashboard cannot pass acceptance',async t=>{for(const mode of ['tampered','wrong-dashboard']){const f=await fixture(t,mode);await assert.rejects(acceptBeta(f.base,password));assert.equal(f.created(),1);assert.equal(f.logout(),1);}});
test('unfinished job fails within bounded polling, and non-loopback address refused',async t=>{const f=await fixture(t,'stalled');await assert.rejects(acceptBeta(f.base,password,{waitMs:20,pollMs:5}),/Demo task must complete/);assert.equal(f.logout(),1);await assert.rejects(acceptBeta('https://example.invalid',password),/Loopback/);});
