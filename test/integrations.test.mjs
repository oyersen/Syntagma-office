import test from 'node:test';import assert from 'node:assert/strict';import {createHash} from 'node:crypto';
import {openDb} from '../src/v2/db.mjs';import {createIntegrations} from '../src/v2/integrations.mjs';import {createWorkforce} from '../src/v2/workforce.mjs';import {createOperations} from '../src/v2/operations.mjs';
const admin={id:'admin',role:'ADMIN'},owner={id:'owner',role:'OPERATOR'},other={id:'other',role:'OPERATOR'};
const body={title:'Türkçe çıktı',agents:['atlas','nova','iris'],exportFile:true};
function setup(t,run=async()=> '[SİMÜLASYON] İçerik <script>veri</script>'){
 const db=openDb(':memory:');t.after(()=>db.close());const integrations=createIntegrations(db),ops=createOperations(db),wf=createWorkforce(db,{ready:()=>true,run},{delay:0,operations:ops,integrations});return {db,integrations,ops,wf};
}
test('default deny, admin policy, explicit opt-in, no implicit export',async t=>{
 const {integrations,wf}=setup(t);assert.equal(integrations.catalog()[0].enabled,false);assert.throws(()=>integrations.setEnabled(true,owner),{status:403});assert.throws(()=>wf.submit(body,owner),{status:403});integrations.setEnabled(true,admin);assert.throws(()=>wf.submit({...body,exportFile:'true'},owner),{status:400});const j=wf.submit({...body,exportFile:false},owner);await j.done;assert.equal(integrations.list(admin).length,0);
});
test('manual artifact byte integrity, permissions and idempotence',async t=>{
 const {integrations,wf,ops,db}=setup(t);integrations.setEnabled(true,admin);const j=wf.submit(body,owner);await j.done;const [a]=integrations.list(owner);assert.equal(a.job,j.id);assert.equal(integrations.list(other).length,0);assert.throws(()=>integrations.download(a.id,other),{status:404});const d=integrations.download(a.id,admin);assert.equal(d.content.length,a.bytes);assert.equal(createHash('sha256').update(d.content).digest('hex'),a.sha256);assert.match(d.content.toString(),/SİMÜLASYON.*\n[\s\S]*Türkçe|Türkçe[\s\S]*SİMÜLASYON/);assert.match(d.content.toString(),/<script>veri<\/script>/);assert.equal(integrations.publish(j.id,{demo:true,autonomous:false}).id,a.id);assert.equal(ops.summary().liveCallsToday,0);assert.ok(db.prepare("SELECT 1 FROM events WHERE job=? AND kind='artifact.created'").get(j.id));
});
test('autonomous approved export, demo marker, no extra inference',async t=>{
 let calls=0;const {integrations,wf,ops}=setup(t,async()=>{calls++;return '[SİMÜLASYON] taslak';});integrations.setEnabled(true,admin);const j=wf.submit({...body,mode:'autonomous'},owner);await j.done;assert.equal(calls,5);const [a]=integrations.list(owner);assert.match(integrations.download(a.id,owner).content.toString(),/Denetçi onayı/);assert.equal(ops.summary().liveCallsToday,0);
});
test('revoking policy during job prevents export; completed work preserved',async t=>{
 let release,entered;const hold=new Promise(r=>release=r),started=new Promise(r=>entered=r);const {db,wf,integrations}=setup(t,async()=>{entered();await hold;return 'done';});integrations.setEnabled(true,admin);const j=wf.submit(body,owner);await started;integrations.setEnabled(false,admin);release();await j.done;assert.equal(db.prepare('SELECT status FROM jobs WHERE id=?').get(j.id).status,'completed');assert.equal(integrations.list(owner).length,0);assert.ok(db.prepare("SELECT 1 FROM events WHERE job=? AND kind='artifact.failed'").get(j.id));
});
test('failed jobs never publish',async t=>{
 const {db,wf,integrations}=setup(t,async()=>{throw Error('network');});integrations.setEnabled(true,admin);const j=wf.submit(body,owner);await j.done;assert.equal(integrations.list(owner).length,0);assert.throws(()=>integrations.publish(j.id,{demo:true}),{status:409});assert.equal(db.prepare('SELECT status FROM jobs WHERE id=?').get(j.id).status,'failed');
});
test('cancelled jobs and unresolved reviews do not publish',async t=>{
 let release,entered;const hold=new Promise(r=>release=r),started=new Promise(r=>entered=r);const h=setup(t,async()=>{entered();await hold;return 'done';});h.integrations.setEnabled(true,admin);const j=h.wf.submit(body,owner);await started;h.wf.cancel(j.id,owner);release();await j.done;assert.equal(h.db.prepare('SELECT status FROM jobs WHERE id=?').get(j.id).status,'cancelled');assert.equal(h.integrations.list(owner).length,0);
 const k=setup(t,async(id,r)=>r.session.endsWith('ceo-plan')?JSON.stringify({steps:[{agentId:'nova',task:'Taslak'}]}):r.session.includes('-review-')?JSON.stringify({decision:'revise',feedback:'Eksik',agentId:'nova'}):'Taslak');k.db.exec("UPDATE agents SET provider='codex'");k.integrations.setEnabled(true,admin);const review=k.wf.submit({...body,mode:'autonomous',confirmLive:true},owner);await review.done;assert.equal(k.db.prepare('SELECT status FROM jobs WHERE id=?').get(review.id).status,'needs_review');assert.equal(k.integrations.list(owner).length,0);
});
test('oversized artifact is rejected without failing the underlying workflow',async t=>{
 const {db,wf,integrations}=setup(t,async()=> 'ğ'.repeat(70000));integrations.setEnabled(true,admin);const j=wf.submit({...body,agents:['atlas']},owner);await j.done;assert.equal(db.prepare('SELECT status FROM jobs WHERE id=?').get(j.id).status,'completed');assert.equal(integrations.list(owner).length,0);assert.match(db.prepare("SELECT text FROM events WHERE job=? AND kind='artifact.failed'").get(j.id).text,/boyutu/);
});
