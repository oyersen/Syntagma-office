import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {mkdtempSync,readFileSync,writeFileSync,rmSync,mkdirSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {DatabaseSync} from 'node:sqlite';
import {openDb} from '../src/v2/db.mjs';
import {OFFICE_WORKFORCE_VERSION,verifyOfficeWorkforceScope} from '../src/v2/office-workforce-migration.mjs';
import {createBackup,verifyBackup,restoreBackup} from './backup.mjs';

const root=mkdtempSync(join(tmpdir(),'syntagma-recovery-drill-'));
const source=join(root,'source.sqlite'),bundle=join(root,'backup'),existing=join(root,'existing'),restored=join(root,'restored');
const secondOffice='22222222-2222-4222-8222-222222222222';
const sha=path=>createHash('sha256').update(readFileSync(path)).digest('hex');
function inspect(path){const db=new DatabaseSync(path,{readOnly:true});try{verifyOfficeWorkforceScope(db);return {
 version:db.prepare('PRAGMA user_version').get().user_version,
 jobs:db.prepare("SELECT status FROM jobs WHERE id='synthetic-job'").get()?.status,
 secondOfficeJobs:db.prepare("SELECT status FROM jobs WHERE id='synthetic-job-b' AND office_id=?").get(secondOffice)?.status,
 usageStatus:db.prepare("SELECT status FROM usage_log WHERE id='synthetic-usage-b' AND office_id=?").get(secondOffice)?.status,
 sessions:db.prepare('SELECT count(*) n FROM sessions').get().n,
 integrity:db.prepare('PRAGMA integrity_check').get().integrity_check
};}finally{db.close();}}
try{
 const db=openDb(source);
 try{
  db.prepare('INSERT INTO offices(id,name,status,created_at,archived_at) VALUES(?,?,?,?,NULL)').run(secondOffice,'Synthetic Branch','active',1);
  db.exec(`INSERT INTO users(id,name,password,role) VALUES('synthetic-user','synthetic-admin','synthetic-hash','ADMIN');
   INSERT INTO sessions(id,user_id,expires) VALUES('synthetic-session','synthetic-user',9999999999999);
   INSERT INTO jobs(id,title,status,created,owner,office_id) VALUES('synthetic-job','Synthetic drill only','running',1,'synthetic-user','default');
   INSERT INTO jobs(id,title,status,created,owner,office_id) VALUES('synthetic-job-b','Synthetic branch drill','queued',2,'synthetic-user','${secondOffice}');
   INSERT INTO usage_log(id,job,agent,provider,live,status,created,office_id) VALUES('synthetic-usage-b','synthetic-job-b','synthetic-agent','demo',0,'started',2,'${secondOffice}');`);
 }finally{db.close();}
 const beforeHash=sha(source),before=inspect(source);
 const manifest=await createBackup(source,bundle);
 assert.deepEqual(await verifyBackup(bundle),manifest);
 mkdirSync(existing);writeFileSync(join(existing,'sentinel'),'preserve');
 await assert.rejects(restoreBackup(bundle,existing),{code:'EEXIST'});
 assert.equal(readFileSync(join(existing,'sentinel'),'utf8'),'preserve');
 const result=await restoreBackup(bundle,restored);
 const after=inspect(source),backup=inspect(join(bundle,'workspace.sqlite')),recovered=inspect(result.file);
 assert.equal(sha(source),beforeHash);
 assert.deepEqual(after,before);
 assert.equal(before.version,OFFICE_WORKFORCE_VERSION);
 assert.equal(before.jobs,'running');assert.equal(before.secondOfficeJobs,'queued');assert.equal(before.usageStatus,'started');assert.equal(before.sessions,1);
 assert.deepEqual(backup,before);
 assert.equal(recovered.version,OFFICE_WORKFORCE_VERSION);
 assert.equal(recovered.jobs,'interrupted');assert.equal(recovered.secondOfficeJobs,'interrupted');assert.equal(recovered.usageStatus,'interrupted');assert.equal(recovered.sessions,0);assert.equal(recovered.integrity,'ok');
 const reopened=openDb(result.file);
 try{verifyOfficeWorkforceScope(reopened);}finally{reopened.close();}
 console.log(JSON.stringify({passed:true,schemaVersion:recovered.version,sourceUnchanged:true,existingDestinationPreserved:true,backupVerified:true,restoredSessionsCleared:true,restoredJobInterrupted:true,multiOfficeInterrupted:true,workforceVerified:true,sqliteIntegrity:'ok',data:'synthetic',platform:process.platform,node:process.version}));
}finally{rmSync(root,{recursive:true,force:true});}
