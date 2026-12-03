import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync,readFileSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {createHash} from 'node:crypto';
import {DatabaseSync} from 'node:sqlite';
import {openDb} from '../src/v2/db.mjs';
import {DEFAULT_OFFICE_ID,migrateOfficeRegistry,verifyOfficeRegistry} from '../src/v2/office-migration.mjs';
import {verifyBackup} from '../tools/backup.mjs';
import {migrateOfficeFile} from '../tools/migrate-office.mjs';

const mapped=['rooms','objects','agents','companies','projects','jobs','memories'];
const tables=['users','sessions','agents','research_grants','objects','rooms','companies','company_members','jobs','job_contracts','projects','project_tasks','project_runs','project_docs','artifacts','memories','mcp_registry','mcp_presets','mcp_runs','execution_presets','execution_runs','events','usage_log','audit','meta'];
const hash=path=>createHash('sha256').update(readFileSync(path)).digest('hex');
const rows=db=>Object.fromEntries(tables.map(t=>[t,db.prepare(`SELECT * FROM "${t}" ORDER BY rowid`).all().map(r=>({...r}))]));
const integrity=db=>{assert.deepEqual(db.prepare('PRAGMA integrity_check').all().map(r=>r.integrity_check),['ok']);assert.equal(db.prepare('PRAGMA foreign_key_check').get(),undefined);};
function legacy(t){
 const dir=mkdtempSync(join(tmpdir(),'syntagma-mo01-')),file=join(dir,'office.sqlite');
 t.after(()=>rmSync(dir,{recursive:true,force:true}));
 let db=openDb(file,{legacyFixture:true});
 for(const name of mapped){db.exec(`DROP TRIGGER "office_${name}_insert"`);db.exec(`DROP TABLE "office_${name}"`);}
 db.exec('DROP TABLE offices; PRAGMA user_version=0;');
 return {dir,file,db};
}
function synthetic(db){
 db.prepare('INSERT INTO rooms VALUES(?,?,?,?,?,?,?,?)').run('r1','Studio',0,4,4,4,'south',0);
 db.prepare('INSERT INTO companies VALUES(?,?,?,?)').run('c1','Fixture','software',100);
 db.prepare('INSERT INTO company_members VALUES(?,?,?,?,?)').run('c1','atlas','CEO','Eski brief',0);
 db.prepare('INSERT INTO jobs VALUES(?,?,?,?,?)').run('j1','Fixture görevi','completed',101,'owner');
 db.prepare('INSERT INTO job_contracts VALUES(?,?)').run('j1',JSON.stringify({purpose:'Korunan sözleşme',requiredExperts:['nova']}));
 db.prepare('INSERT INTO events(job,kind,actor,target,text,created) VALUES(?,?,?,?,?,?)').run('j1','output.version','nova',null,'{"version":1}',102);
 db.prepare('INSERT INTO usage_log(id,job,agent,provider,live,status,input_tokens,output_tokens,created,finished) VALUES(?,?,?,?,?,?,?,?,?,?)').run('u1','j1','nova','demo',0,'completed',7,11,103,104);
 const content=Buffer.from('sentetik teslimat');db.prepare('INSERT INTO artifacts VALUES(?,?,?,?,?,?,?)').run('a1','j1','fixture.txt',content,content.length,createHash('sha256').update(content).digest('hex'),105);
 db.prepare('INSERT INTO projects VALUES(?,?,?,?,?,?)').run('p1','Proje','','',JSON.stringify(['atlas','nova']),106);
 db.prepare('INSERT INTO project_tasks VALUES(?,?,?,?,?,?,?,?,?,?)').run('t1','p1','Görev','','',JSON.stringify([]),'j1','owner',107,108);
 db.prepare('INSERT INTO project_runs(task_id,job_id,demo) VALUES(?,?,?)').run('t1','j1',1);
 db.prepare('INSERT INTO project_docs VALUES(?,?,?,?,?,?)').run('doc1','p1','plan.md','Eski metin',1,109);
 db.prepare('INSERT INTO memories VALUES(?,?,?,?,?,?,?,?)').run('m1','Hafıza','agent','nova','Eski bilgi','j1',1,110);
 db.prepare('INSERT INTO research_grants VALUES(?,?,?,?)').run('nova','owner/repo','README.md','main');
 db.prepare('INSERT INTO mcp_registry VALUES(?,?,?)').run('server','http://127.0.0.1:9','[]');
 db.prepare('INSERT INTO mcp_presets VALUES(?,?,?,?,?,?,?,?,?)').run('preset','server','http://127.0.0.1:9','read','sha','{}','["nova"]',0,111);
 db.prepare('INSERT INTO mcp_runs VALUES(?,?,?,?,?,?)').run('j1','preset','server','read','completed',112);
 db.prepare('INSERT INTO execution_presets VALUES(?,?,?,?,?,?,?,?)').run('code','Fixture','return 1','sha','["nova"]','local',0,113);
 db.prepare('INSERT INTO execution_runs VALUES(?,?,?,?,?,?,?,?,?,?)').run('j1','code','sha','container','completed',0,'ok','',114,115);
 db.prepare('INSERT INTO audit(actor,action,created) VALUES(?,?,?)').run('owner','fixture',116);
}

test('MO-01 legacy records migrate losslessly, repeat safely, and keep old writes mapped',t=>{
 const h=legacy(t);synthetic(h.db);const before=rows(h.db);h.db.close();
 assert.throws(()=>openDb(h.file),/doğrulanmış yedek/);
 let db=new DatabaseSync(h.file);assert.equal(migrateOfficeRegistry(db),true);db.close();db=openDb(h.file,{legacyFixture:true});assert.equal(db.prepare('PRAGMA user_version').get().user_version,1);assert.deepEqual(rows(db),before);integrity(db);verifyOfficeRegistry(db);
 assert.equal(db.prepare('SELECT id,status FROM offices').get().id,DEFAULT_OFFICE_ID);
 for(const name of mapped)assert.equal(db.prepare(`SELECT count(*) n FROM "office_${name}"`).get().n,db.prepare(`SELECT count(*) n FROM "${name}"`).get().n);
 assert.equal(migrateOfficeRegistry(db),false);
 db.prepare('INSERT INTO jobs VALUES(?,?,?,?,?)').run('j2','Yeni eski API işi','completed',111,'owner');
 assert.equal(db.prepare("SELECT office_id FROM office_jobs WHERE entity_id='j2'").get().office_id,DEFAULT_OFFICE_ID);
 assert.throws(()=>db.exec("INSERT INTO office_jobs VALUES('missing','default')"),/FOREIGN KEY/);
 assert.throws(()=>db.exec("INSERT INTO offices VALUES('other','Other','active',1,NULL)"),/İkinci ofis/);
 assert.throws(()=>db.exec("UPDATE offices SET status='archived',archived_at=1"),/arşivlenemez/);
 assert.throws(()=>db.exec('DELETE FROM offices'),/silinemez/);
 db.close();db=openDb(h.file,{legacyFixture:true});verifyOfficeRegistry(db);assert.equal(db.prepare("SELECT status FROM jobs WHERE id='j1'").get().status,'completed');db.close();
});

test('MO-01 interrupted migration rolls back schema and can retry',t=>{
 const h=legacy(t);synthetic(h.db);const before=rows(h.db);
 assert.throws(()=>migrateOfficeRegistry(h.db,{beforeCommit:()=>{throw Error('fixture interruption');}}),/fixture interruption/);
 assert.equal(h.db.prepare('PRAGMA user_version').get().user_version,0);
 assert.equal(h.db.prepare("SELECT name FROM sqlite_master WHERE name='offices'").get(),undefined);
 assert.deepEqual(rows(h.db),before);integrity(h.db);
 assert.equal(migrateOfficeRegistry(h.db),true);verifyOfficeRegistry(h.db);assert.deepEqual(rows(h.db),before);h.db.close();
});

test('MO-01 orphan and partial legacy schema are rejected without data loss',t=>{
 const a=legacy(t);a.db.prepare('INSERT INTO events(job,kind,actor,target,text,created) VALUES(?,?,?,?,?,?)').run('missing','task.created',null,null,'bozuk',1);
 assert.throws(()=>migrateOfficeRegistry(a.db),/events kaydı olmayan/);assert.equal(a.db.prepare('PRAGMA user_version').get().user_version,0);assert.equal(a.db.prepare("SELECT name FROM sqlite_master WHERE name='offices'").get(),undefined);a.db.close();
 const b=legacy(t);b.db.exec('CREATE TABLE offices(id TEXT)');assert.throws(()=>migrateOfficeRegistry(b.db),/kısmi şema/);assert.equal(b.db.prepare('PRAGMA user_version').get().user_version,0);b.db.close();
});

test('MO-01 backup, migrate and restore into a separate target retain synthetic AQE history',async t=>{
 const h=legacy(t);synthetic(h.db);const before=rows(h.db);h.db.close();
 const bundle=join(h.dir,'bundle'),target=join(h.dir,'restored');
 const migrated=await migrateOfficeFile(h.file,bundle,target);const manifest=await verifyBackup(bundle),backupHash=hash(join(bundle,'workspace.sqlite'));
 assert.equal(migrated.backupSha256,manifest.sha256);assert.notEqual(migrated.destination,h.file);
 let db=openDb(migrated.destination,{legacyFixture:true});assert.deepEqual(rows(db),before);verifyOfficeRegistry(db);integrity(db);db.close();
 assert.equal(hash(join(bundle,'workspace.sqlite')),backupHash);assert.equal((await verifyBackup(bundle)).sha256,manifest.sha256);
 db=new DatabaseSync(h.file,{readOnly:true});assert.equal(db.prepare('PRAGMA user_version').get().user_version,0);assert.deepEqual(rows(db),before);db.close();
 await assert.rejects(migrateOfficeFile(h.file,bundle,join(h.dir,'again')),/EEXIST/);
});

test('MO-01 separate recovery interrupts unfinished work and clears sessions only in destination',async t=>{
 const h=legacy(t);
 h.db.prepare('INSERT INTO users VALUES(?,?,?,?)').run('owner','fixture','hash','ADMIN');
 h.db.prepare('INSERT INTO sessions VALUES(?,?,?)').run('session','owner',Date.now()+100000);
 h.db.prepare('INSERT INTO jobs VALUES(?,?,?,?,?)').run('inflight','Fixture','running',1,'owner');
 h.db.prepare('INSERT INTO usage_log(id,job,agent,provider,live,status,created) VALUES(?,?,?,?,?,?,?)').run('call','inflight','atlas','demo',0,'started',2);
 h.db.close();
 const migrated=await migrateOfficeFile(h.file,join(h.dir,'bundle'),join(h.dir,'restored'));
 let db=openDb(migrated.destination,{legacyFixture:true});assert.equal(db.prepare("SELECT status FROM jobs WHERE id='inflight'").get().status,'interrupted');assert.equal(db.prepare("SELECT status FROM usage_log WHERE id='call'").get().status,'interrupted');assert.equal(db.prepare('SELECT count(*) n FROM sessions').get().n,0);verifyOfficeRegistry(db);db.close();
 db=new DatabaseSync(h.file,{readOnly:true});assert.equal(db.prepare("SELECT status FROM jobs WHERE id='inflight'").get().status,'running');assert.equal(db.prepare("SELECT status FROM usage_log WHERE id='call'").get().status,'started');assert.equal(db.prepare('SELECT count(*) n FROM sessions').get().n,1);db.close();
});
