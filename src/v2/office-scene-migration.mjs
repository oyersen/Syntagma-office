import {createHash} from 'node:crypto';
import {verifyAgentInstances} from './agent-instance-migration.mjs';

export const OFFICE_SCENE_VERSION=5;
const unlocked=['objects','rooms','agents','companies','company_members'],mo06Unlocked=new Set(['projects','project_tasks','project_docs','memories','artifacts','research_grants','mcp_presets','mcp_runs','execution_presets','execution_runs']),mo07Unlocked=new Set(['jobs','job_contracts','project_runs','events','usage_log']);
const locked=['jobs','projects','memories','research_grants','job_contracts','project_tasks','project_runs','project_docs','artifacts','mcp_presets','mcp_runs','execution_presets','execution_runs','events','usage_log'];
const historical=['offices','users','sessions','meta','mcp_registry','agent_prototypes','agent_prototype_versions','agent_prototype_bindings',...unlocked,...locked,'audit','job_agent_snapshots'];
const q=s=>'"'+s+'"';
const digest=(db,table,cols)=>createHash('sha256').update(JSON.stringify(db.prepare(`SELECT ${cols.map(q).join(',')} FROM ${q(table)} ORDER BY rowid`).all())).digest('hex');

function hasUniqueIndex(db,table,cols){
 for(const idx of db.prepare(`PRAGMA index_list(${q(table)})`).all()){
  if(!idx.unique)continue;
  const names=db.prepare(`PRAGMA index_info(${q(idx.name)})`).all().sort((a,b)=>a.seqno-b.seqno).map(c=>c.name);
  if(names.length===cols.length&&names.every((n,i)=>n===cols[i]))return true;
 }
 return false;
}

export function verifyOfficeSceneScope(db,{expectedVersion=OFFICE_SCENE_VERSION}={}){
 verifyAgentInstances(db,{expectedVersion});
 if(db.prepare('PRAGMA integrity_check').get()?.integrity_check!=='ok'||db.prepare('PRAGMA foreign_key_check').get())throw Error('Office Scene Scope: SQLite integrity/FK geçersiz.');
 for(const t of unlocked){
  if(db.prepare("SELECT 1 FROM sqlite_master WHERE type='trigger' AND name=?").get('mo02_'+t+'_blocked_insert'))throw Error('Office Scene Scope: '+t+' yazma kilidi açık kaldı.');
  if(!db.prepare("SELECT 1 FROM sqlite_master WHERE type='trigger' AND name=?").get('mo02_'+t+'_blocked_update'))throw Error('Office Scene Scope: '+t+' taşıma koruması eksik.');
 }
 for(const t of locked){
  if((expectedVersion>=6&&mo06Unlocked.has(t))||(expectedVersion>=7&&mo07Unlocked.has(t))){
   if(!db.prepare("SELECT 1 FROM sqlite_master WHERE type='trigger' AND name=?").get('mo02_'+t+'_blocked_update'))throw Error('Office Scene Scope: '+t+' taşıma koruması eksik.');
   continue;
  }
  if(!db.prepare("SELECT 1 FROM sqlite_master WHERE type='trigger' AND name=?").get('mo02_'+t+'_blocked_insert'))throw Error('Office Scene Scope: '+t+' kilidi eksik.');
  if(db.prepare(`SELECT 1 FROM ${q(t)} WHERE office_id<>'default' LIMIT 1`).get())throw Error('Office Scene Scope: '+t+' içinde ikinci ofis kaydı bulundu.');
 }
 if(!db.prepare('PRAGMA table_info(companies)').all().some(c=>c.name==='name_key'))throw Error('Office Scene Scope: şirket name_key sütunu eksik.');
 if(db.prepare('SELECT 1 FROM companies WHERE name_key IS NULL LIMIT 1').get())throw Error('Office Scene Scope: şirket name_key boş.');
 if(!hasUniqueIndex(db,'companies',['office_id','name_key'])||hasUniqueIndex(db,'companies',['name']))throw Error('Office Scene Scope: şirket ofis ad benzersizliği geçersiz.');
 if(!hasUniqueIndex(db,'agents',['office_id','desk'])||hasUniqueIndex(db,'agents',['desk']))throw Error('Office Scene Scope: ajan ofis masa benzersizliği geçersiz.');
 for(const trigger of ['mo05_companies_name_key_insert','mo05_companies_name_key_update'])if(!db.prepare("SELECT 1 FROM sqlite_master WHERE type='trigger' AND name=?").get(trigger))throw Error('Office Scene Scope: şirket ad anahtarı trigger eksik.');
}

// Existing v4 files are migrated only on a verified backup restored to a separate target.
export function migrateOfficeSceneScope(db,{beforeCommit}={}){
 const version=db.prepare('PRAGMA user_version').get().user_version;
 if(version===OFFICE_SCENE_VERSION){verifyOfficeSceneScope(db);return false;}
 if(version!==4)throw Error('Office Scene Scope: yalnız Agent Instance sürüm 4 kaynak desteklenir.');
 verifyAgentInstances(db);
 if(db.prepare("SELECT 1 FROM sqlite_master WHERE name GLOB 'mo05_*' LIMIT 1").get())throw Error('Office Scene Scope: sürümsüz kısmi şema.');
 const seenNames=new Set();
 for(const c of db.prepare('SELECT id,name,office_id FROM companies').all()){
  const key=c.office_id+'\0'+c.name.toLocaleLowerCase('tr');
  if(seenNames.has(key))throw Error('Office Scene Scope: aynı ofiste çakışan şirket adı.');
  seenNames.add(key);
 }
 const columns=Object.fromEntries(historical.map(t=>[t,db.prepare(`PRAGMA table_info(${q(t)})`).all().map(c=>c.name)]));
 const before=Object.fromEntries(historical.map(t=>[t,digest(db,t,columns[t])]));
 db.exec('PRAGMA foreign_keys=OFF');let begun=false;
 try{
  db.exec('BEGIN IMMEDIATE');begun=true;
  for(const t of unlocked)db.exec(`DROP TRIGGER IF EXISTS ${q('mo02_'+t+'_blocked_insert')}`);
  const externalTriggers=db.prepare("SELECT name,sql FROM sqlite_master WHERE type='trigger' AND tbl_name NOT IN ('companies','agents') AND sql IS NOT NULL").all().filter(t=>/\b(companies|agents)\b/i.test(t.sql));
  for(const t of externalTriggers)db.exec(`DROP TRIGGER IF EXISTS ${q(t.name)}`);
  db.exec(`CREATE TABLE "__mo05_companies"(id TEXT PRIMARY KEY,name TEXT NOT NULL,name_key TEXT,template_id TEXT NOT NULL,created INTEGER NOT NULL,office_id TEXT NOT NULL DEFAULT 'default' REFERENCES offices(id));`);
  const insertCompany=db.prepare('INSERT INTO "__mo05_companies"(id,name,name_key,template_id,created,office_id) VALUES(?,?,?,?,?,?)');
  for(const c of db.prepare('SELECT id,name,template_id,created,office_id FROM companies ORDER BY rowid').all())insertCompany.run(c.id,c.name,c.name.toLocaleLowerCase('tr'),c.template_id,c.created,c.office_id);
  db.exec(`DROP TABLE companies;
   ALTER TABLE "__mo05_companies" RENAME TO companies;
   CREATE UNIQUE INDEX mo02_companies_scope ON companies(id,office_id);
   CREATE UNIQUE INDEX mo05_companies_name_scope ON companies(office_id,name_key);
   CREATE TRIGGER mo02_companies_blocked_update BEFORE UPDATE OF office_id ON companies WHEN NEW.office_id<>OLD.office_id BEGIN SELECT RAISE(ABORT,'Ofisler arası taşıma kapalı.'); END;
   CREATE TRIGGER mo05_companies_name_key_insert AFTER INSERT ON companies WHEN NEW.name_key IS NULL BEGIN UPDATE companies SET name_key=lower(NEW.name) WHERE id=NEW.id; END;
   CREATE TRIGGER mo05_companies_name_key_update AFTER UPDATE OF name ON companies WHEN NEW.name_key=OLD.name_key BEGIN UPDATE companies SET name_key=lower(NEW.name) WHERE id=NEW.id; END;`);
  db.exec(`CREATE TABLE "__mo05_agents"(id TEXT PRIMARY KEY,name TEXT NOT NULL,role TEXT NOT NULL,provider TEXT NOT NULL,desk TEXT NOT NULL,department TEXT NOT NULL,office_id TEXT NOT NULL DEFAULT 'default' REFERENCES offices(id),prototype_id TEXT REFERENCES agent_prototypes(id),prototype_version INTEGER,room_id TEXT REFERENCES rooms(id),instructions TEXT NOT NULL DEFAULT '',profile_revision INTEGER NOT NULL DEFAULT 1 CHECK(profile_revision>=1),FOREIGN KEY(desk,office_id) REFERENCES objects(id,office_id),FOREIGN KEY(room_id,office_id) REFERENCES rooms(id,office_id));
   INSERT INTO "__mo05_agents"(id,name,role,provider,desk,department,office_id,prototype_id,prototype_version,room_id,instructions,profile_revision) SELECT id,name,role,provider,desk,department,office_id,prototype_id,prototype_version,room_id,instructions,profile_revision FROM agents ORDER BY rowid;
   DROP TABLE agents;
   ALTER TABLE "__mo05_agents" RENAME TO agents;
   CREATE UNIQUE INDEX mo02_agents_scope ON agents(id,office_id);
   CREATE UNIQUE INDEX mo05_agents_desk_scope ON agents(office_id,desk);
   CREATE TRIGGER mo02_agents_blocked_update BEFORE UPDATE OF office_id ON agents WHEN NEW.office_id<>OLD.office_id BEGIN SELECT RAISE(ABORT,'Ofisler arası taşıma kapalı.'); END;
   CREATE TRIGGER mo02_agent_desk_insert BEFORE INSERT ON agents WHEN NOT EXISTS(SELECT 1 FROM objects WHERE id=NEW.desk AND office_id=NEW.office_id AND type='desk') BEGIN SELECT RAISE(ABORT,'Ajan masası aynı ofiste olmalı.'); END;
   CREATE TRIGGER mo02_agent_desk_update BEFORE UPDATE OF desk,office_id ON agents WHEN NOT EXISTS(SELECT 1 FROM objects WHERE id=NEW.desk AND office_id=NEW.office_id AND type='desk') BEGIN SELECT RAISE(ABORT,'Ajan masası aynı ofiste olmalı.'); END;
   CREATE TRIGGER prototype_agent_link_update AFTER UPDATE OF prototype_id,prototype_version ON agents WHEN NEW.prototype_id IS NOT NULL BEGIN INSERT INTO agent_prototype_bindings(agent_id,prototype_id,version) VALUES(NEW.id,NEW.prototype_id,NEW.prototype_version) ON CONFLICT(agent_id) DO UPDATE SET prototype_id=excluded.prototype_id,version=excluded.version; END;
   CREATE TRIGGER prototype_agent_link_insert AFTER INSERT ON agents WHEN NEW.prototype_id IS NOT NULL BEGIN INSERT INTO agent_prototype_bindings(agent_id,prototype_id,version) VALUES(NEW.id,NEW.prototype_id,NEW.prototype_version); END;
   CREATE TRIGGER prototype_agent_legacy_insert AFTER INSERT ON agents WHEN NEW.prototype_id IS NULL BEGIN
    INSERT INTO agent_prototypes(id,current_version,status,created_at,archived_at) VALUES('agent:'||NEW.id,1,'active',CAST(strftime('%s','now') AS INTEGER)*1000,NULL);
    INSERT INTO agent_prototype_versions(prototype_id,version,name,default_role,default_provider,default_department,instructions,created_at) VALUES('agent:'||NEW.id,1,NEW.name,NEW.role,NEW.provider,NEW.department,'',CAST(strftime('%s','now') AS INTEGER)*1000);
    UPDATE agents SET prototype_id='agent:'||NEW.id,prototype_version=1 WHERE id=NEW.id;
   END;
   CREATE TRIGGER mo04_agent_insert_guard BEFORE INSERT ON agents WHEN (NEW.prototype_id IS NOT NULL AND (NEW.prototype_version IS NULL OR NOT EXISTS(SELECT 1 FROM agent_prototype_versions WHERE prototype_id=NEW.prototype_id AND version=NEW.prototype_version))) OR (NEW.room_id IS NOT NULL AND NOT EXISTS(SELECT 1 FROM rooms WHERE id=NEW.room_id AND office_id=NEW.office_id)) BEGIN SELECT RAISE(ABORT,'Instance prototip veya oda bağı geçersiz.'); END;
   CREATE TRIGGER mo04_agent_update_guard BEFORE UPDATE OF prototype_id,prototype_version,room_id ON agents WHEN NEW.prototype_id IS NULL OR NEW.prototype_version IS NULL OR (OLD.prototype_id IS NOT NULL AND (NEW.prototype_id<>OLD.prototype_id OR NEW.prototype_version<>OLD.prototype_version) AND NEW.profile_revision<>OLD.profile_revision+1) OR (NEW.room_id IS NOT NULL AND NOT EXISTS(SELECT 1 FROM rooms WHERE id=NEW.room_id AND office_id=NEW.office_id)) BEGIN SELECT RAISE(ABORT,'Instance profili veya oda bağı geçersiz.'); END;
   CREATE TRIGGER mo04_agent_revision AFTER UPDATE OF name,role,provider,department,desk,room_id,instructions ON agents WHEN NEW.profile_revision=OLD.profile_revision BEGIN UPDATE agents SET profile_revision=OLD.profile_revision+1 WHERE id=NEW.id; END;`);
  for(const t of externalTriggers)db.exec(t.sql);
  db.exec('PRAGMA user_version=5');
  for(const table of historical)if(digest(db,table,columns[table])!==before[table])throw Error('Office Scene Scope: '+table+' eski kayıtları değişti.');
  beforeCommit?.();verifyOfficeSceneScope(db);db.exec('COMMIT');begun=false;return true;
 }catch(e){if(begun)db.exec('ROLLBACK');throw e;}
 finally{db.exec('PRAGMA foreign_keys=ON');}
}
