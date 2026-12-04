import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createProviders} from '../src/providers.mjs';
import {createNativeWorker,nativeConfig} from '../src/native-runtime.mjs';
import {openDb} from '../src/v2/db.mjs';
import {createOperations} from '../src/v2/operations.mjs';
import {createWorkforce} from '../src/v2/workforce.mjs';

const owner={id:'fixture-owner',role:'OPERATOR'},team=['atlas','nova','iris'];
const config={ENABLE_LIVE:'1',SYNTAGMA_NATIVE_CODEX_ENABLED:'1',SYNTAGMA_NATIVE_CODEX_MODEL:'fixture-model',SYNTAGMA_NATIVE_TOKEN:'fixture-only-token-'.padEnd(40,'x')};
const job=(title,agents=team)=>({title,agents,confirmLive:true});
const status=(db,id)=>db.prepare('SELECT status FROM jobs WHERE id=?').get(id).status;
const events=(db,id)=>db.prepare('SELECT kind,text FROM events WHERE job=? ORDER BY seq').all(id);
const ledger=(db,id)=>db.prepare('SELECT agent,provider,live,status,input_tokens,output_tokens FROM usage_log WHERE job=? ORDER BY rowid').all(id);
const latch=()=>{let resolve;const promise=new Promise(r=>resolve=r);return {promise,resolve};};
async function fixture(t,run){
 const db=openDb(':memory:');const operations=createOperations(db);let calls=0;
 const worker=createNativeWorker({...nativeConfig(config),run:async(d,o)=>{calls++;assert.equal(d.engine,'codex');assert.equal(d.model,'fixture-model');return run(d,o);}});
 await new Promise(r=>worker.listen(0,'127.0.0.1',r));const port=worker.address().port;
 t.after(async()=>{worker.closeAllConnections();await new Promise(r=>worker.close(r));db.close();});
 const providers=createProviders({...config,SYNTAGMA_NATIVE_PORT:String(port)},(url,opts)=>{assert.ok(url.startsWith('http://127.0.0.1:'+port+'/v1/native/'));return fetch(url,opts);});
 assert.equal(providers.ready('native-claude'),false);
 const workforce=createWorkforce(db,providers,{delay:0,operations});
 const assign=(...ids)=>{for(const id of ids)db.prepare("UPDATE agents SET provider='native-codex' WHERE id=?").run(id);};
 return {db,operations,workforce,assign,calls:()=>calls};
}
test('Codex-only autonomous workflow through actual worker HTTP, one revision, persisted usage and deliverable',{timeout:10000},async t=>{
 let review=0;const f=await fixture(t,async d=>{
  const task=JSON.parse(d.prompt.split('\n').at(-1)).task;let output;
  if(task.startsWith('CEO görevi:'))output=JSON.stringify({steps:[{agentId:'nova',task:'Test taslağı'}]});
  else if(task.includes('Teslimleri kalite'))output=JSON.stringify(++review===1?{decision:'revise',feedback:'Fixture revision',agentId:'nova'}:{decision:'approve',feedback:'Fixture approval'});
  else output=task.includes('Denetim geri bildirimi:')?'Fixture revised output':'Fixture draft';
  return {output,usage:{input:10,output:3}};
 });f.assign(...team);
 const j=f.workforce.submit({...job('Native acceptance fixture'),mode:'autonomous'},owner);await j.done;
 assert.equal(status(f.db,j.id),'completed');assert.equal(f.calls(),5);assert.equal(review,2);
 const rows=ledger(f.db,j.id);assert.deepEqual(rows.map(x=>x.agent),['atlas','nova','iris','nova','iris']);assert.ok(rows.every(x=>x.provider==='native-codex'&&x.live===1&&x.status==='completed'&&x.input_tokens===10&&x.output_tokens===3));
 const ev=events(f.db,j.id);assert.ok(ev.some(x=>x.kind==='revision.requested'));assert.ok(ev.some(x=>x.kind==='deliverable.ready'&&x.text.includes('Fixture revised output')));assert.equal(ev.at(-1).kind,'task.completed');
 const usage=f.operations.summary();assert.equal(usage.liveCallsToday,5);assert.equal(usage.providers[0].input_tokens,50);assert.equal(usage.providers[0].output_tokens,15);
});
test('live consent, mixed team and zero quota block worker execution; failed calls are counted without retry',{timeout:10000},async t=>{
 const f=await fixture(t,async()=>{throw Error('upstream fixture secret');});f.assign('atlas');
 assert.throws(()=>f.workforce.submit({title:'No consent',agents:['atlas']},owner),{status:400});
 assert.throws(()=>f.workforce.submit(job('Mixed',['atlas','nova']),owner),{status:400});assert.equal(f.calls(),0);
 f.operations.setLimit(0);assert.throws(()=>f.workforce.submit(job('No quota',['atlas']),owner),{status:429});assert.equal(f.db.prepare('SELECT count(*) n FROM jobs').get().n,0);assert.equal(f.calls(),0);
 f.operations.setLimit(1);const j=f.workforce.submit(job('Failed attempt',['atlas']),owner);await j.done;assert.equal(status(f.db,j.id),'failed');assert.equal(f.calls(),1);const rows=ledger(f.db,j.id);assert.equal(rows.length,1);assert.equal(rows[0].status,'failed');assert.equal(rows[0].input_tokens,null);assert.ok(!JSON.stringify(events(f.db,j.id)).includes('upstream fixture secret'));
 assert.throws(()=>f.workforce.submit(job('Exhausted',['atlas']),owner),{status:429});assert.equal(f.db.prepare('SELECT count(*) n FROM jobs').get().n,1);assert.equal(f.calls(),1);assert.equal(f.operations.summary().liveCallsToday,1);
});
test('queued cancellation and active HTTP abort preserve usage; no subsequent agent or automatic retry',{timeout:10000},async t=>{
 const started=latch(),stopped=latch();const f=await fixture(t,async(d,{signal})=>{started.resolve();await new Promise(r=>{if(signal.aborted)r();else signal.addEventListener('abort',r,{once:true});});stopped.resolve();throw Error('fixture stopped');});f.assign(...team);
 const active=f.workforce.submit(job('Cancel active'),owner);await started.promise;
 const queued=f.workforce.submit(job('Cancel queued',['atlas']),owner);assert.throws(()=>f.workforce.cancel(active.id,{id:'other',role:'OPERATOR'}),{status:403});
 assert.equal(f.workforce.cancel(queued.id,owner),'cancelled');await queued.done;assert.equal(ledger(f.db,queued.id).length,0);
 assert.equal(f.workforce.cancel(active.id,owner),'cancelling');await Promise.all([active.done,stopped.promise]);
 assert.equal(status(f.db,active.id),'cancelled');assert.equal(status(f.db,queued.id),'cancelled');assert.equal(f.calls(),1);assert.equal(f.workforce.active,null);assert.equal(f.workforce.queued,0);assert.equal(ledger(f.db,active.id).length,1);assert.equal(ledger(f.db,active.id)[0].status,'failed');assert.ok(events(f.db,active.id).some(x=>x.kind==='task.cancelled'));
});
test('restart keeps persisted quota and marks unfinished jobs and calls interrupted; no auto-resume',t=>{
 const dir=mkdtempSync(join(tmpdir(),'syntagma-native-acceptance-')),file=join(dir,'test.sqlite');let db=openDb(file);t.after(()=>{db.close();rmSync(dir,{recursive:true,force:true});});
 const ops=createOperations(db);ops.setLimit(1);db.prepare('INSERT INTO jobs(id,title,status,created,owner) VALUES(?,?,?,?,?)').run('unfinished','Fixture','running',Date.now(),owner.id);ops.begin('unfinished','atlas','native-codex');db.close();db=openDb(file);
 assert.equal(status(db,'unfinished'),'interrupted');assert.equal(ledger(db,'unfinished')[0].status,'interrupted');const restored=createOperations(db);assert.equal(restored.summary().dailyLiveLimit,1);assert.equal(restored.summary().liveCallsToday,1);assert.throws(()=>restored.begin('next','atlas','native-codex'),{status:429});
 const p=createProviders(config,()=>{throw Error('Unexpected request');});const w=createWorkforce(db,p,{delay:0,operations:restored});assert.equal(w.active,null);assert.equal(w.queued,0);
});
