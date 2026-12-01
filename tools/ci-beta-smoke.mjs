// CI-only startup acceptance. Never alter or delete an existing local database.
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {spawn} from 'node:child_process';
import {setTimeout as sleep} from 'node:timers/promises';
const root=fileURLToPath(new URL('../',import.meta.url));
if(process.env.CI!=='true'||existsSync(fileURLToPath(new URL('../data/beta.sqlite',import.meta.url))))throw Error('Fresh CI checkout required for beta smoke.');
process.loadEnvFile(fileURLToPath(new URL('../.env',import.meta.url)));
const password=process.env.SYNTAGMA_ADMIN_PASSWORD;assert.ok(typeof password==='string'&&password.length>=12);
const base='http://127.0.0.1:4191';
const child=spawn(process.execPath,['--env-file-if-exists=.env','tools/start-beta.mjs'],{cwd:root,env:{...process.env,V2_PORT:'4191',ENABLE_LIVE:'1',SYNTAGMA_EXEC_ENABLED:'1',SYNTAGMA_MCP_ENDPOINTS:'invalid'},stdio:['ignore','ignore','inherit'],windowsHide:true});
let exited=false;const closed=new Promise(resolve=>{child.once('close',()=>{exited=true;resolve();});child.once('error',()=>{exited=true;resolve();});});
try{
 let ready=false;for(let i=0;i<100&&!exited;i++){try{const r=await fetch(base+'/health',{signal:AbortSignal.timeout(500)});if(r.ok){ready=true;break;}}catch{}await sleep(100);}assert.ok(ready&&!exited,'Beta startup failed');
 const login=await fetch(base+'/api/login',{method:'POST',headers:{'Content-Type':'application/json','X-Syntagma-Request':'1'},body:JSON.stringify({name:'admin',password}),signal:AbortSignal.timeout(3000)});assert.equal(login.status,200);
 const cookie=login.headers.get('set-cookie').split(';')[0];const response=await fetch(base+'/api/state',{headers:{Cookie:cookie},signal:AbortSignal.timeout(3000)});assert.equal(response.status,200);const state=await response.json();
 assert.equal(state.agents.length,3);assert.deepEqual(state.providers.filter(p=>p.configured).map(p=>p.id),['demo']);assert.deepEqual(state.mcpChoices,[]);assert.deepEqual(state.executionChoices,[]);
 const page=await fetch(base+'/',{signal:AbortSignal.timeout(3000)});assert.equal(page.status,200);assert.match(await page.text(),/BETA CANDIDATE/);
 const vendor=await fetch(base+'/vendor/three.module.js',{signal:AbortSignal.timeout(3000)});assert.equal(vendor.status,200);assert.match(vendor.headers.get('content-type'),/javascript/);assert.ok((await vendor.arrayBuffer()).byteLength>1000);
 console.log('Beta startup smoke: real process, login, demo-only providers, local page and Three.js asset OK.');
}finally{if(!exited)child.kill('SIGTERM');const force=setTimeout(()=>{if(!exited)child.kill('SIGKILL');},2000);await closed;clearTimeout(force);}
