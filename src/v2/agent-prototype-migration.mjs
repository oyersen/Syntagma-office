import {createHash} from 'node:crypto';
import {verifyOfficeScope} from './office-scope-migration.mjs';

export const PROTOTYPE_SCHEMA_VERSION=3;
export const legacyPrototypeId=agentId=>'agent:'+agentId;
const q=s=>'"'+s+'"';
const digest=(db,table,columns)=>createHash('sha256').update(JSON.stringify(db.prepare(`SELECT ${columns.map(q).join(',')} FROM ${q(table)} ORDER BY rowid`).all())).digest('hex');

export function verifyAgentPrototypes(db,{expectedVersion=PROTOTYPE_SCHEMA_VERSION}={}){
 verifyOfficeScope(db,{expectedVersion});
 if(db.prepare('PRAGMA integrity_check').get()?.integrity_check!=='ok'||db.prepare('PRAGMA foreign_key_check').get())throw Error('Agent Prototype: SQLite integrity/FK geçersiz.');
 for(const name of ['agent_prototypes','agent_prototype_versions','agent_prototype_bindings'])if(!db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name=?").get(name))throw Error('Agent Prototype: kayıt tablosu eksik.');
 for(const name of ['prototype_version_immutable_update','prototype_version_immutable_delete','prototype_version_next','prototype_identity_immutable','prototype_no_delete','prototype_current_guard','prototype_archive_guard','prototype_agent_legacy_insert','prototype_agent_link_update','prototype_agent_link_insert',...(expectedVersion===PROTOTYPE_SCHEMA_VERSION?['prototype_agent_pinned']:[])])if(!db.prepare("SELECT 1 FROM sqlite_master WHERE type='trigger' AND name=?").get(name))throw Error('Agent Prototype: koruma trigger eksik.');
 if(db.prepare(`SELECT 1 FROM agents a LEFT JOIN agent_prototype_bindings b ON b.agent_id=a.id AND b.prototype_id=a.prototype_id AND b.version=a.prototype_version WHERE b.agent_id IS NULL LIMIT 1`).get())throw Error('Agent Prototype: ajan referansı eksik.');
 if(db.prepare('SELECT 1 FROM agent_prototype_bindings b LEFT JOIN agents a ON a.id=b.agent_id WHERE a.id IS NULL LIMIT 1').get())throw Error('Agent Prototype: artık bağ kaydı.');
 if(db.prepare('SELECT 1 FROM agent_prototypes p LEFT JOIN agent_prototype_versions v ON v.prototype_id=p.id AND v.version=p.current_version WHERE v.prototype_id IS NULL LIMIT 1').get())throw Error('Agent Prototype: geçerli sürüm eksik.');
 if(db.prepare('SELECT 1 FROM agent_prototypes p JOIN agent_prototype_versions v ON v.prototype_id=p.id WHERE v.version>p.current_version LIMIT 1').get())throw Error('Agent Prototype: yayınlanmamış üst sürüm.');
 if(db.prepare('SELECT 1 FROM agent_prototypes p JOIN agent_prototype_versions v ON v.prototype_id=p.id GROUP BY p.id HAVING count(*)<>p.current_version OR min(v.version)<>1 OR max(v.version)<>p.current_version LIMIT 1').get())throw Error('Agent Prototype: sürüm zinciri eksik.');
}

// Runs only on a new database or a verified backup restored to a separate target.
export function migrateAgentPrototypes(db,{beforeCommit}={}){
 const version=db.prepare('PRAGMA user_version').get().user_version;
 if(version===PROTOTYPE_SCHEMA_VERSION){verifyAgentPrototypes(db);return false;}
 if(version!==2)throw Error('Agent Prototype: yalnız Office Scope sürüm 2 kaynak desteklenir.');
 verifyOfficeScope(db);
 if(db.prepare("SELECT 1 FROM sqlite_master WHERE name GLOB 'agent_prototype*' OR name GLOB 'prototype_*' LIMIT 1").get())throw Error('Agent Prototype: sürümsüz kısmi şema.');
 const protectedTables=['agents','jobs','events','usage_log','artifacts','job_contracts','company_members','memories','audit'];
 const columns=Object.fromEntries(protectedTables.map(t=>[t,db.prepare(`PRAGMA table_info(${q(t)})`).all().map(c=>c.name)]));
 const before=Object.fromEntries(protectedTables.map(t=>[t,digest(db,t,columns[t])]));
 db.exec('BEGIN IMMEDIATE');
 try{
  db.exec(`CREATE TABLE agent_prototypes(id TEXT PRIMARY KEY,current_version INTEGER NOT NULL CHECK(current_version>=1),status TEXT NOT NULL CHECK(status IN ('active','archived')),created_at INTEGER NOT NULL,archived_at INTEGER,CHECK((status='active' AND archived_at IS NULL) OR (status='archived' AND archived_at IS NOT NULL)));
   CREATE TABLE agent_prototype_versions(prototype_id TEXT NOT NULL REFERENCES agent_prototypes(id) ON DELETE RESTRICT,version INTEGER NOT NULL CHECK(version>=1),name TEXT NOT NULL,default_role TEXT NOT NULL,default_provider TEXT NOT NULL,default_department TEXT NOT NULL,instructions TEXT NOT NULL,created_at INTEGER NOT NULL,PRIMARY KEY(prototype_id,version));
   CREATE TABLE agent_prototype_bindings(agent_id TEXT PRIMARY KEY REFERENCES agents(id) ON DELETE CASCADE,prototype_id TEXT NOT NULL,version INTEGER NOT NULL,FOREIGN KEY(prototype_id,version) REFERENCES agent_prototype_versions(prototype_id,version) ON DELETE RESTRICT);
   ALTER TABLE agents ADD COLUMN prototype_id TEXT REFERENCES agent_prototypes(id);
   ALTER TABLE agents ADD COLUMN prototype_version INTEGER;`);
  const add=db.prepare('INSERT INTO agent_prototypes(id,current_version,status,created_at,archived_at) VALUES(?,1,\'active\',?,NULL)');
  const versionRow=db.prepare('INSERT INTO agent_prototype_versions(prototype_id,version,name,default_role,default_provider,default_department,instructions,created_at) VALUES(?,1,?,?,?,?,\'\',?)');
  const link=db.prepare('UPDATE agents SET prototype_id=?,prototype_version=1 WHERE id=?');
  const binding=db.prepare('INSERT INTO agent_prototype_bindings(agent_id,prototype_id,version) VALUES(?,?,1)');
  for(const agent of db.prepare('SELECT id,name,role,provider,department FROM agents ORDER BY id').all()){
   const id=legacyPrototypeId(agent.id),now=Date.now();add.run(id,now);versionRow.run(id,agent.name,agent.role,agent.provider,agent.department,now);link.run(id,agent.id);binding.run(agent.id,id);
  }
  db.exec(`CREATE TRIGGER prototype_version_immutable_update BEFORE UPDATE ON agent_prototype_versions BEGIN SELECT RAISE(ABORT,'Prototip sürümü değiştirilemez.'); END;
   CREATE TRIGGER prototype_version_immutable_delete BEFORE DELETE ON agent_prototype_versions BEGIN SELECT RAISE(ABORT,'Prototip sürümü silinemez.'); END;
   CREATE TRIGGER prototype_version_next BEFORE INSERT ON agent_prototype_versions WHEN NEW.version<>(SELECT COALESCE(MAX(version),0)+1 FROM agent_prototype_versions WHERE prototype_id=NEW.prototype_id) OR (SELECT status FROM agent_prototypes WHERE id=NEW.prototype_id)<>'active' BEGIN SELECT RAISE(ABORT,'Geçersiz prototip sürümü.'); END;
   CREATE TRIGGER prototype_identity_immutable BEFORE UPDATE OF id,created_at ON agent_prototypes BEGIN SELECT RAISE(ABORT,'Prototip kimliği değiştirilemez.'); END;
   CREATE TRIGGER prototype_no_delete BEFORE DELETE ON agent_prototypes BEGIN SELECT RAISE(ABORT,'Prototip geçmişi silinemez.'); END;
   CREATE TRIGGER prototype_current_guard BEFORE UPDATE OF current_version ON agent_prototypes WHEN NEW.current_version<>OLD.current_version+1 OR NOT EXISTS(SELECT 1 FROM agent_prototype_versions WHERE prototype_id=OLD.id AND version=NEW.current_version) BEGIN SELECT RAISE(ABORT,'Geçersiz geçerli prototip sürümü.'); END;
   CREATE TRIGGER prototype_archive_guard BEFORE UPDATE OF status,archived_at ON agent_prototypes WHEN (OLD.status='archived' AND NEW.status<>'archived') OR (OLD.status='active' AND NEW.status='archived' AND NEW.archived_at IS NULL) BEGIN SELECT RAISE(ABORT,'Prototip arşivi geri alınamaz.'); END;
   CREATE TRIGGER prototype_agent_pinned BEFORE UPDATE OF prototype_id,prototype_version ON agents WHEN OLD.prototype_id IS NOT NULL AND (NEW.prototype_id<>OLD.prototype_id OR NEW.prototype_version<>OLD.prototype_version) BEGIN SELECT RAISE(ABORT,'Ajan prototip sürümü MO-04 öncesi sabittir.'); END;
   CREATE TRIGGER prototype_agent_link_update AFTER UPDATE OF prototype_id,prototype_version ON agents WHEN NEW.prototype_id IS NOT NULL BEGIN INSERT INTO agent_prototype_bindings(agent_id,prototype_id,version) VALUES(NEW.id,NEW.prototype_id,NEW.prototype_version) ON CONFLICT(agent_id) DO UPDATE SET prototype_id=excluded.prototype_id,version=excluded.version; END;
   CREATE TRIGGER prototype_agent_link_insert AFTER INSERT ON agents WHEN NEW.prototype_id IS NOT NULL BEGIN INSERT INTO agent_prototype_bindings(agent_id,prototype_id,version) VALUES(NEW.id,NEW.prototype_id,NEW.prototype_version); END;
   CREATE TRIGGER prototype_agent_legacy_insert AFTER INSERT ON agents WHEN NEW.prototype_id IS NULL BEGIN
    INSERT INTO agent_prototypes(id,current_version,status,created_at,archived_at) VALUES('agent:'||NEW.id,1,'active',CAST(strftime('%s','now') AS INTEGER)*1000,NULL);
    INSERT INTO agent_prototype_versions(prototype_id,version,name,default_role,default_provider,default_department,instructions,created_at) VALUES('agent:'||NEW.id,1,NEW.name,NEW.role,NEW.provider,NEW.department,'',CAST(strftime('%s','now') AS INTEGER)*1000);
    UPDATE agents SET prototype_id='agent:'||NEW.id,prototype_version=1 WHERE id=NEW.id;
   END;`);
  db.exec('PRAGMA user_version=3');
  for(const table of protectedTables)if(digest(db,table,columns[table])!==before[table])throw Error('Agent Prototype: '+table+' eski kayıtları değişti.');
  beforeCommit?.();verifyAgentPrototypes(db);db.exec('COMMIT');return true;
 }catch(e){db.exec('ROLLBACK');throw e;}
}
