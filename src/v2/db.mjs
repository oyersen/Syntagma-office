import {DatabaseSync} from 'node:sqlite';
import {existsSync,mkdirSync} from 'node:fs';
import {dirname} from 'node:path';
import {migrateOfficeRegistry,verifyOfficeRegistry,DEFAULT_OFFICE_ID} from './office-migration.mjs';
import {migrateOfficeScope,verifyOfficeScope} from './office-scope-migration.mjs';
import {migrateAgentPrototypes,verifyAgentPrototypes} from './agent-prototype-migration.mjs';
import {migrateAgentInstances,verifyAgentInstances} from './agent-instance-migration.mjs';
import {migrateOfficeSceneScope,verifyOfficeSceneScope} from './office-scene-migration.mjs';
import {migrateOfficeModuleScope,verifyOfficeModuleScope} from './office-module-migration.mjs';
import {migrateOfficeWorkforceScope,verifyOfficeWorkforceScope} from './office-workforce-migration.mjs';
export function openDb(path,{legacyFixture=false,scopeFixture=false,prototypeFixture=false,instanceFixture=false,sceneFixture=false,moduleFixture=false}={}){
 const existing=path!==':memory:'&&existsSync(path);
 if(path!==':memory:')mkdirSync(dirname(path),{recursive:true,mode:0o700});
 const db=new DatabaseSync(path);
 if(existing){try{if(legacyFixture)verifyOfficeRegistry(db);else if(scopeFixture)verifyOfficeScope(db);else if(prototypeFixture)verifyAgentPrototypes(db);else if(instanceFixture)verifyAgentInstances(db);else if(sceneFixture)verifyOfficeSceneScope(db);else if(moduleFixture)verifyOfficeModuleScope(db);else verifyOfficeWorkforceScope(db);}catch(e){db.close();throw Error('Mevcut SQLite dosyası açılamadı: doğrulanmış yedek ve ayrı hedefe Agent Instance migration / Office Scene Scope / Office Module Scope / Office Workforce Scope geçişi veya onarım gerekli. '+e.message);}}
 db.exec(`PRAGMA foreign_keys=ON; PRAGMA journal_mode=WAL;
 CREATE TABLE IF NOT EXISTS users(id TEXT PRIMARY KEY, name TEXT UNIQUE NOT NULL COLLATE NOCASE, password TEXT NOT NULL, role TEXT NOT NULL CHECK(role IN ('ADMIN','OPERATOR','VIEWER')));
 CREATE TABLE IF NOT EXISTS sessions(id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, expires INTEGER NOT NULL);
 CREATE TABLE IF NOT EXISTS agents(id TEXT PRIMARY KEY, name TEXT NOT NULL, role TEXT NOT NULL, provider TEXT NOT NULL, desk TEXT NOT NULL UNIQUE, department TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS research_grants(agent_id TEXT PRIMARY KEY REFERENCES agents(id) ON DELETE CASCADE,repo TEXT NOT NULL,path TEXT NOT NULL,ref TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS objects(id TEXT PRIMARY KEY, type TEXT NOT NULL, name TEXT NOT NULL, x INTEGER NOT NULL,z INTEGER NOT NULL,rotation INTEGER NOT NULL);
 CREATE TABLE IF NOT EXISTS rooms(id TEXT PRIMARY KEY,name TEXT NOT NULL,x INTEGER NOT NULL,z INTEGER NOT NULL,width INTEGER NOT NULL,depth INTEGER NOT NULL,doorSide TEXT NOT NULL,doorOffset INTEGER NOT NULL);
 CREATE TABLE IF NOT EXISTS companies(id TEXT PRIMARY KEY,name TEXT NOT NULL UNIQUE,template_id TEXT NOT NULL,created INTEGER NOT NULL);
 CREATE TABLE IF NOT EXISTS company_members(company_id TEXT NOT NULL REFERENCES companies(id),agent_id TEXT PRIMARY KEY REFERENCES agents(id) ON DELETE CASCADE,title TEXT NOT NULL,brief TEXT NOT NULL,position INTEGER NOT NULL);
 CREATE TABLE IF NOT EXISTS jobs(id TEXT PRIMARY KEY, title TEXT NOT NULL,status TEXT NOT NULL,created INTEGER NOT NULL,owner TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS job_contracts(job TEXT PRIMARY KEY REFERENCES jobs(id) ON DELETE CASCADE, contract TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS projects(id TEXT PRIMARY KEY,name TEXT NOT NULL,description TEXT NOT NULL,repo TEXT NOT NULL,agents TEXT NOT NULL,created INTEGER NOT NULL);
 CREATE TABLE IF NOT EXISTS project_tasks(id TEXT PRIMARY KEY,project_id TEXT NOT NULL REFERENCES projects(id),title TEXT NOT NULL,description TEXT NOT NULL,milestone TEXT NOT NULL,depends TEXT NOT NULL,accepted_job TEXT REFERENCES jobs(id),accepted_by TEXT,accepted_at INTEGER,created INTEGER NOT NULL);
 CREATE TABLE IF NOT EXISTS project_runs(seq INTEGER PRIMARY KEY AUTOINCREMENT,task_id TEXT NOT NULL REFERENCES project_tasks(id),job_id TEXT NOT NULL UNIQUE REFERENCES jobs(id),demo INTEGER NOT NULL CHECK(demo IN(0,1)));
 CREATE INDEX IF NOT EXISTS project_runs_task ON project_runs(task_id,seq);
 CREATE TABLE IF NOT EXISTS project_docs(id TEXT PRIMARY KEY,project_id TEXT NOT NULL REFERENCES projects(id),path TEXT NOT NULL,content TEXT NOT NULL,version INTEGER NOT NULL,updated INTEGER NOT NULL,UNIQUE(project_id,path));
 CREATE TABLE IF NOT EXISTS artifacts(id TEXT PRIMARY KEY,job TEXT NOT NULL UNIQUE REFERENCES jobs(id),filename TEXT NOT NULL,content BLOB NOT NULL,bytes INTEGER NOT NULL,sha256 TEXT NOT NULL,created INTEGER NOT NULL);
 CREATE TABLE IF NOT EXISTS memories(id TEXT PRIMARY KEY,title TEXT NOT NULL,scope TEXT NOT NULL CHECK(scope IN ('workspace','agent','company')),scope_id TEXT,content TEXT NOT NULL,source_job TEXT REFERENCES jobs(id),version INTEGER NOT NULL,updated INTEGER NOT NULL);
 CREATE TABLE IF NOT EXISTS mcp_registry(server_id TEXT PRIMARY KEY,endpoint TEXT NOT NULL,tools TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS mcp_presets(id TEXT PRIMARY KEY,server_id TEXT NOT NULL,endpoint TEXT NOT NULL,tool TEXT NOT NULL,fingerprint TEXT NOT NULL,args TEXT NOT NULL,agents TEXT NOT NULL,enabled INTEGER NOT NULL CHECK(enabled IN (0,1)),created INTEGER NOT NULL);
 CREATE TABLE IF NOT EXISTS mcp_runs(job TEXT PRIMARY KEY REFERENCES jobs(id),preset TEXT NOT NULL REFERENCES mcp_presets(id),server_id TEXT NOT NULL,tool TEXT NOT NULL,status TEXT NOT NULL,created INTEGER NOT NULL);
 CREATE INDEX IF NOT EXISTS mcp_run_date ON mcp_runs(created);
 CREATE TABLE IF NOT EXISTS execution_presets(id TEXT PRIMARY KEY,title TEXT NOT NULL,code TEXT NOT NULL,sha TEXT NOT NULL,agents TEXT NOT NULL,image TEXT NOT NULL,enabled INTEGER NOT NULL CHECK(enabled IN(0,1)),created INTEGER NOT NULL);
 CREATE TABLE IF NOT EXISTS execution_runs(job TEXT PRIMARY KEY REFERENCES jobs(id),preset TEXT NOT NULL REFERENCES execution_presets(id),sha TEXT NOT NULL,container TEXT NOT NULL,status TEXT NOT NULL,exit_code INTEGER,stdout TEXT NOT NULL,stderr TEXT NOT NULL,created INTEGER NOT NULL,finished INTEGER);
 CREATE INDEX IF NOT EXISTS execution_run_date ON execution_runs(created);
 CREATE TABLE IF NOT EXISTS events(seq INTEGER PRIMARY KEY AUTOINCREMENT, job TEXT NOT NULL, kind TEXT NOT NULL, actor TEXT, target TEXT, text TEXT NOT NULL, created INTEGER NOT NULL);
 CREATE TABLE IF NOT EXISTS model_hub_policies(id TEXT PRIMARY KEY, access_type TEXT NOT NULL CHECK(access_type IN ('local','free_cloud','demo')), enabled INTEGER NOT NULL CHECK(enabled IN (0,1)), cloud_consent INTEGER NOT NULL CHECK(cloud_consent IN (0,1)), data_warning_ack INTEGER NOT NULL CHECK(data_warning_ack IN (0,1)), updated_by TEXT, updated_at INTEGER NOT NULL);
 CREATE TABLE IF NOT EXISTS model_hub_benchmarks(id TEXT PRIMARY KEY, model_id TEXT NOT NULL, role TEXT NOT NULL CHECK(role IN ('planner','maker','reviewer')), passed INTEGER NOT NULL CHECK(passed IN (0,1)), latency_ms INTEGER, input_tokens INTEGER, output_tokens INTEGER, source TEXT NOT NULL, recorded_at INTEGER NOT NULL);
 CREATE TABLE IF NOT EXISTS workflows(id TEXT PRIMARY KEY, office_id TEXT NOT NULL REFERENCES offices(id), name TEXT NOT NULL, nodes_json TEXT NOT NULL, created_by TEXT, created_at TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS job_memories(id TEXT PRIMARY KEY, job_id TEXT NOT NULL REFERENCES jobs(id) ON DELETE CASCADE, office_id TEXT NOT NULL REFERENCES offices(id), title TEXT NOT NULL, content TEXT NOT NULL, created_by TEXT, created INTEGER NOT NULL);
 CREATE TABLE IF NOT EXISTS audit(seq INTEGER PRIMARY KEY AUTOINCREMENT, actor TEXT NOT NULL, action TEXT NOT NULL, created INTEGER NOT NULL);
 CREATE TABLE IF NOT EXISTS usage_log(id TEXT PRIMARY KEY, job TEXT NOT NULL, agent TEXT NOT NULL, provider TEXT NOT NULL, live INTEGER NOT NULL, status TEXT NOT NULL, input_tokens INTEGER, output_tokens INTEGER, created INTEGER NOT NULL, finished INTEGER);
 CREATE INDEX IF NOT EXISTS usage_date ON usage_log(created,live);
 CREATE INDEX IF NOT EXISTS jobs_created ON jobs(created);
 CREATE INDEX IF NOT EXISTS usage_agent_created ON usage_log(agent,created);
 CREATE INDEX IF NOT EXISTS artifacts_created ON artifacts(created);
 CREATE INDEX IF NOT EXISTS project_tasks_project ON project_tasks(project_id);
 CREATE INDEX IF NOT EXISTS events_job ON events(job,seq);
 CREATE TABLE IF NOT EXISTS meta(key TEXT PRIMARY KEY,value TEXT NOT NULL);`);
 if(!db.prepare("SELECT 1 FROM meta WHERE key='seeded'").get()){
  db.exec('BEGIN');
  try{
   const object=db.prepare('INSERT INTO objects(id,type,name,x,z,rotation) VALUES(?,?,?,?,?,?)');
   for(const row of [['d1','desk','Atlas',-6,-3,0],['d2','desk','Nova',0,-3,0],['d3','desk','Iris',6,-3,0],['m1','meeting','Toplantı',0,6,0],['p1','plant','Bitki',-8,6,0]])object.run(...row);
   const agent=db.prepare('INSERT INTO agents(id,name,role,provider,desk,department) VALUES(?,?,?,?,?,?)');
   for(const row of [['atlas','Atlas','planner','demo','d1','Strateji'],['nova','Nova','maker','demo','d2','Üretim'],['iris','Iris','reviewer','demo','d3','Kalite']])agent.run(...row);
   db.prepare("INSERT INTO meta VALUES('seeded','1')").run();db.exec('COMMIT');
  }catch(e){db.exec('ROLLBACK');throw e;}
 }
 if(!existing)try{migrateOfficeRegistry(db);if(!legacyFixture){migrateOfficeScope(db);if(!scopeFixture){migrateAgentPrototypes(db);if(!prototypeFixture){migrateAgentInstances(db);if(!instanceFixture){migrateOfficeSceneScope(db);if(!sceneFixture){migrateOfficeModuleScope(db);if(!moduleFixture)migrateOfficeWorkforceScope(db);}}}}}}catch(e){db.close();throw e;}
 db.prepare("UPDATE jobs SET status='interrupted' WHERE status IN ('running','queued')").run();
 db.prepare("UPDATE usage_log SET status='interrupted' WHERE status='started'").run();
 db.prepare("UPDATE mcp_runs SET status='interrupted' WHERE status='started'").run();
 db.prepare("UPDATE execution_runs SET status='interrupted' WHERE status='started'").run();
 return db;
}
export function snapshot(db,officeId=DEFAULT_OFFICE_ID){return {
 agents:db.prepare('SELECT id,name,role,provider,desk,department,office_id,prototype_id,prototype_version,room_id,profile_revision FROM agents WHERE office_id=? ORDER BY rowid').all(officeId),
 objects:db.prepare('SELECT * FROM objects WHERE office_id=? ORDER BY rowid').all(officeId),
 rooms:db.prepare('SELECT * FROM rooms WHERE office_id=? ORDER BY rowid').all(officeId),
 jobs:db.prepare('SELECT * FROM jobs WHERE office_id=? ORDER BY created DESC LIMIT 50').all(officeId),
 events:db.prepare('SELECT * FROM (SELECT * FROM events WHERE office_id=? ORDER BY seq DESC LIMIT 300) ORDER BY seq').all(officeId)
};}
export function audit(db,user,action,officeId=null){db.prepare('INSERT INTO audit(actor,action,created,office_id) VALUES(?,?,?,?)').run(user,action,Date.now(),officeId);}
