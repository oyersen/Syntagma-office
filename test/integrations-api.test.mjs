import test from 'node:test';import assert from 'node:assert/strict';import {createHash} from 'node:crypto';
import {buildV2} from '../src/v2/server.mjs';import {mkdtempSync,rmSync} from 'node:fs';import {tmpdir} from 'node:os';import {join} from 'node:path';
const password='test-only-workspace-password-123';
test('HTTP workspace policy, authenticated download and persistence across restart',async t=>{
 const dir=mkdtempSync(join(tmpdir(),'syntagma-workspace-')),file=join(dir,'office.sqlite');let server,url;
 const close=async()=>{if(server?.listening)await new Promise(r=>server.close(r));};t.after(async()=>{await close();rmSync(dir,{recursive:true,force:true});});
 async function start(){server=buildV2({file,env:{SYNTAGMA_ADMIN_PASSWORD:password,ENABLE_LIVE:'0'},delay:1});await new Promise(r=>server.listen(0,'127.0.0.1',r));url='http://127.0.0.1:'+server.address().port;}
 const req=(path,method='GET',data={},cookie='')=>fetch(url+'/api/'+path,{method,headers:{...(cookie?{Cookie:cookie}:{}),...(method==='GET'?{}:{'Content-Type':'application/json','X-Syntagma-Request':'1'})},...(method==='GET'?{}:{body:JSON.stringify(data)})});
 const login=async name=>{const r=await req('login','POST',{name,password});assert.equal(r.status,200);return r.headers.get('set-cookie').split(';')[0];};
 await start();assert.equal((await req('artifacts')).status,401);let admin=await login('admin');
 for(const name of ['owner','other'])assert.equal((await req('admin/users','POST',{name,role:'OPERATOR',password},admin)).status,200);
 let owner=await login('owner');const other=await login('other'),body={title:'Türkçe rapor',agents:['atlas','nova','iris'],mode:'autonomous',exportFile:true};
 assert.equal((await req('admin/integrations','PUT',{enabled:true},owner)).status,403);assert.equal((await req('jobs','POST',body,owner)).status,403);
 assert.equal((await req('admin/integrations','PUT',{enabled:true},admin)).status,200);assert.equal((await req('jobs','POST',body,owner)).status,202);
 let rows=[];for(let i=0;i<200&&!rows.length;i++){rows=await (await req('artifacts','GET',{},owner)).json();if(!rows.length)await new Promise(r=>setTimeout(r,10));}assert.equal(rows.length,1);const a=rows[0];
 assert.equal((await req('artifacts/'+a.id)).status,401);assert.equal((await req('artifacts/'+a.id,'GET',{},other)).status,404);assert.deepEqual(await (await req('artifacts','GET',{},other)).json(),[]);
 const download=await req('artifacts/'+a.id,'GET',{},owner);assert.equal(download.status,200);assert.match(download.headers.get('content-disposition'),/^attachment; filename="syntagma-[a-f0-9-]+\.txt"$/);assert.equal(download.headers.get('content-type'),'application/octet-stream');assert.equal(download.headers.get('x-content-type-options'),'nosniff');const bytes=Buffer.from(await download.arrayBuffer());assert.equal(bytes.length,a.bytes);assert.equal(createHash('sha256').update(bytes).digest('hex'),a.sha256);assert.match(bytes.toString(),/SİMÜLASYON/);
 assert.equal((await req('admin/integrations','PUT',{enabled:false},admin)).status,200);assert.equal((await req('artifacts/'+a.id,'GET',{},owner)).status,200);await close();await start();owner=await login('owner');admin=await login('admin');assert.equal((await req('artifacts/'+a.id,'GET',{},owner)).headers.get('x-artifact-sha256'),a.sha256);assert.equal((await (await req('state','GET',{},admin)).json()).tools[0].enabled,false);
});
