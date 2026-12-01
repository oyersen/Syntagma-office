// Fresh isolated QA checkout only. Never run against an existing workspace.
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {spawn} from 'node:child_process';
import {acceptBeta} from './beta-acceptance.mjs';
const root=fileURLToPath(new URL('../',import.meta.url));
const file=fileURLToPath(new URL('../data/beta.sqlite',import.meta.url));
if(process.env.CI!=='true'||['','-wal','-shm','-journal'].some(s=>existsSync(file+s)))throw Error('Fresh QA checkout required for beta smoke.');
process.loadEnvFile(fileURLToPath(new URL('../.env',import.meta.url)));
const password=process.env.SYNTAGMA_ADMIN_PASSWORD;assert.ok(typeof password==='string'&&password.length>=12);
const base='http://127.0.0.1:4191';
const child=spawn(process.execPath,['--env-file-if-exists=.env','tools/start-beta.mjs'],{cwd:root,env:{...process.env,V2_PORT:'4191',ENABLE_LIVE:'1',SYNTAGMA_EXEC_ENABLED:'1',SYNTAGMA_MCP_ENDPOINTS:'invalid',SYNTAGMA_MODEL_PROFILES:'invalid',SYNTAGMA_NATIVE_CODEX_ENABLED:'1',SYNTAGMA_NATIVE_CLAUDE_ENABLED:'1',SYNTAGMA_NATIVE_TOKEN:'invalid'},stdio:['ignore','pipe','inherit'],windowsHide:true});
let exited=false;const closed=new Promise(resolve=>{child.once('close',()=>{exited=true;resolve();});child.once('error',()=>{exited=true;resolve();});});
let timer;
try{
 // Require this child to announce its own successful bind, not an unrelated /health response.
 await Promise.race([new Promise((resolve,reject)=>{let text='';child.stdout.on('data',chunk=>{text=(text+chunk.toString()).slice(-4096);if(text.includes('SYNTAGMA v1.0 Beta candidate · demo · '+base))resolve();});timer=setTimeout(()=>reject(Error('Beta startup timeout')),15000);}),closed.then(()=>{throw Error('Beta child exited before readiness');})]);
 clearTimeout(timer);assert.ok(!exited);
 const gates=await acceptBeta(base,password);assert.ok(!exited);console.log('Beta startup acceptance: '+gates.join(', '));
}finally{clearTimeout(timer);if(!exited)child.kill('SIGTERM');const force=setTimeout(()=>{if(!exited)child.kill('SIGKILL');},2000);await closed;clearTimeout(force);}
