import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createProviders} from '../src/providers.mjs';
import {buildServer} from '../src/server.mjs';
async function listen(t,server){
 await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve);});
 t.after(()=>new Promise(resolve=>server.close(resolve)));
 return server.address().port;
}
test('actual loopback HTTP through the office and three gateway routes, no live model',async t=>{
 const calls=[];let throttle=false;
 const gateway=createServer(async(req,res)=>{
  const chunks=[];for await(const chunk of req)chunks.push(chunk);
  const body=JSON.parse(Buffer.concat(chunks));
  calls.push({path:req.url,auth:req.headers.authorization,body});
  res.setHeader('Content-Type','application/json');
  if(throttle){res.statusCode=429;return res.end(JSON.stringify({error:'quota'}));}
  res.end(JSON.stringify({choices:[{message:{content:'output '+calls.length}}]}));
 });
 const port=await listen(t,gateway);
 const dir=mkdtempSync(join(tmpdir(),'syntagma-gateway-'));t.after(()=>rmSync(dir,{recursive:true,force:true}));
 const p=createProviders({ENABLE_LIVE:'1',OPENCLAW_PORT:String(port),OPENCLAW_TOKEN:'local-test-token',OPENCLAW_CODEX_AGENT:'codex',OPENCLAW_CLAUDE_AGENT:'claude',OPENCLAW_GEMINI_AGENT:'gemini'});
 const appPort=await listen(t,buildServer({file:join(dir,'tasks.json'),providers:p}));
 const url='http://127.0.0.1:'+appPort;
 const task={task:'Üç ajanlı deneme',providers:{planner:'codex',maker:'claude',reviewer:'geminiGateway'}};
 const post=body=>fetch(url+'/api/tasks',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
 const state=async()=>{for(let i=0;i<100;i++){const data=await (await fetch(url+'/api/state')).json();if(!data.active)return data;await new Promise(r=>setTimeout(r,20));}throw Error('workflow timeout');};
 assert.equal((await post(task)).status,400);assert.equal(calls.length,0);
 assert.equal((await post({...task,confirmLive:true})).status,202);
 const result=await state();assert.equal(result.tasks[0].status,'completed');
 assert.deepEqual(calls.map(c=>c.body.model),['openclaw/codex','openclaw/claude','openclaw/gemini']);
 assert.ok(calls.every(c=>c.path==='/v1/chat/completions'&&c.auth==='Bearer local-test-token'));
 assert.match(calls[1].body.messages[0].content,/output 1/);
 assert.match(calls[2].body.messages[0].content,/output 2/);
 assert.equal(new Set(calls.map(c=>c.body.user)).size,3);
 assert.ok(!JSON.stringify(result).includes('local-test-token'));
 throttle=true;
 assert.equal((await post({...task,confirmLive:true})).status,202);
 const failed=await state();assert.equal(failed.tasks[0].status,'failed');assert.equal(failed.tasks[0].steps[1].status,'skipped');
 assert.match(failed.tasks[0].error,/429/);assert.equal(calls.length,4);
});
