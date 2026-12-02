import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {mkdtempSync,readFileSync,writeFileSync,rmSync,mkdirSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {DatabaseSync} from 'node:sqlite';
import {openDb} from '../src/v2/db.mjs';
import {createBackup,verifyBackup,restoreBackup} from './backup.mjs';

const root=mkdtempSync(join(tmpdir(),'syntagma-recovery-drill-'));
const source=join(root,'source.sqlite'),bundle=join(root,'backup'),existing=join(root,'existing'),restored=join(root,'restored');
const sha=path=>createHash('sha256').update(readFileSync(path)).digest('hex');
function inspect(path){const db=new DatabaseSync(path,{readOnly:true});try{return {
 jobs:db.prepare("SELECT status FROM jobs WHERE id='synthetic-job'").get()?.status,
 sessions:db.prepare('SELECT count(*) n FROM sessions').get().n,
 integrity:db.prepare('PRAGMA integrity_check').get().integrity_check
};}finally{db.close();}}
try{
 const db=openDb(source);
 try{db.exec("INSERT INTO users VALUES('synthetic-user','synthetic-admin','synthetic-hash','ADMIN'); INSERT INTO sessions VALUES('synthetic-session','synthetic-user',9999999999999); INSERT INTO jobs VALUES('synthetic-job','Synthetic drill only','running',1,'synthetic-user')");}
 finally{db.close();}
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
 assert.equal(before.jobs,'running');assert.equal(before.sessions,1);
 assert.deepEqual(backup,before);
 assert.equal(recovered.jobs,'interrupted');assert.equal(recovered.sessions,0);assert.equal(recovered.integrity,'ok');
 console.log(JSON.stringify({passed:true,sourceUnchanged:true,existingDestinationPreserved:true,backupVerified:true,restoredSessionsCleared:true,restoredJobInterrupted:true,sqliteIntegrity:'ok',data:'synthetic',platform:process.platform,node:process.version}));
}finally{rmSync(root,{recursive:true,force:true});}
