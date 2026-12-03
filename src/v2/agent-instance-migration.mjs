import {createHash} from 'node:crypto';
import {verifyAgentPrototypes} from './agent-prototype-migration.mjs';

export const INSTANCE_SCHEMA_VERSION=4;
const historical=['agents','agent_prototypes','agent_prototype_versions','agent_prototype_bindings','jobs','events','usage_log','artifacts','job_contracts','company_members','memories','audit'];
const q=s=>'"'+s+'"';
const digest=(db,table,cols)=>createHash('sha256').update(JSON.stringify(db.prepare(`SELECT ${cols.map(q).join(',')} FROM ${q(table)} ORDER BY rowid`).all())).digest('hex');

export function verifyAgentInstances(db,{expectedVersion=INSTANCE_SCHEMA_VERSION}={}){verifyAgentPrototypes(db,{expectedVersion});

 if(db.prepare('PRAGMA integrity_check').get()?.integrity_check!=='ok'||db.prepare('PRAGMA foreign_key_check').get())throw Error('Agent Instance: SQLite integrity/FK geçersiz.');
 for(const column of ['room_id','instructions','profile_revision'])if(!db.prepare('PRAGMA table_info(agents)').all().some(c=>c.name===column))throw Error('Agent Instance: ajan sütunu eksik.');
 if(!db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='job_agent_snapshots'").get())throw Error('Agent Instance: görev snapshot tablosu eksik.');
 for(const trigger of ['mo04_agent_insert_guard','mo04_agent_update_guard','mo04_agent_revision','mo04_snapshot_immutable_update','mo04_snapshot_immutable_delete','mo04_snapshot_scope'])if(!db.prepare("SELECT 1 FROM sqlite_master WHERE type='trigger' AND name=?").get(trigger))throw Error('Agent Instance: koruma trigger eksik.');
 if(db.prepare('SELECT 1 FROM agents WHERE prototype_id IS NULL OR prototype_version IS NULL OR profile_revision<1 OR instructions IS NULL LIMIT 1').get())throw Error('Agent Instance: zorunlu prototip bağı eksik.');
 if(db.prepare('SELECT 1 FROM agents a LEFT JOIN rooms r ON r.id=a.room_id AND r.office_id=a.office_id WHERE a.room_id IS NOT NULL AND r.id IS NULL LIMIT 1').get())throw Error('Agent Instance: çapraz ofis oda bağı.');
 if(db.prepare('SELECT 1 FROM job_agent_snapshots s LEFT JOIN jobs j ON j.id=s.job AND j.office_id=s.office_id WHERE j.id IS NULL LIMIT 1').get())throw Error('Agent Instance: görev snapshot ofisi geçersiz.');
}

// Existing v3 files are migrated only on a verified backup restored to a separate target.
export function migrateAgentInstances(db,{beforeCommit}={}){
 const version=db.prepare('PRAGMA user_version').get().user_version;
 if(version===INSTANCE_SCHEMA_VERSION){verifyAgentInstances(db);return false;}
 if(version!==3)throw Error('Agent Instance: yalnız prototip sürüm 3 kaynak desteklenir.');
 verifyAgentPrototypes(db);
 if(db.prepare("SELECT 1 FROM sqlite_master WHERE name='job_agent_snapshots' OR name GLOB 'mo04_*' LIMIT 1").get())throw Error('Agent Instance: sürümsüz kısmi şema.');
 const columns=Object.fromEntries(historical.map(t=>[t,db.prepare(`PRAGMA table_info(${q(t)})`).all().map(c=>c.name)]));
 const before=Object.fromEntries(historical.map(t=>[t,digest(db,t,columns[t])]));
 db.exec('BEGIN IMMEDIATE');
 try{
  db.exec(`ALTER TABLE agents ADD COLUMN room_id TEXT REFERENCES rooms(id);
   ALTER TABLE agents ADD COLUMN instructions TEXT NOT NULL DEFAULT '';
   ALTER TABLE agents ADD COLUMN profile_revision INTEGER NOT NULL DEFAULT 1 CHECK(profile_revision>=1);
   CREATE TABLE job_agent_snapshots(job TEXT NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,position INTEGER NOT NULL CHECK(position>=0),agent_id TEXT NOT NULL,office_id TEXT NOT NULL REFERENCES offices(id),prototype_id TEXT NOT NULL,prototype_version INTEGER NOT NULL,name TEXT NOT NULL,role TEXT NOT NULL,provider TEXT NOT NULL,department TEXT NOT NULL,instructions TEXT NOT NULL,desk TEXT NOT NULL,room_id TEXT,company_id TEXT,company_title TEXT,company_brief TEXT,profile_revision INTEGER NOT NULL,PRIMARY KEY(job,position),UNIQUE(job,agent_id),FOREIGN KEY(prototype_id,prototype_version) REFERENCES agent_prototype_versions(prototype_id,version));
   DROP TRIGGER prototype_agent_pinned;
   CREATE TRIGGER mo04_agent_insert_guard BEFORE INSERT ON agents WHEN (NEW.prototype_id IS NOT NULL AND (NEW.prototype_version IS NULL OR NOT EXISTS(SELECT 1 FROM agent_prototype_versions WHERE prototype_id=NEW.prototype_id AND version=NEW.prototype_version))) OR (NEW.room_id IS NOT NULL AND NOT EXISTS(SELECT 1 FROM rooms WHERE id=NEW.room_id AND office_id=NEW.office_id)) BEGIN SELECT RAISE(ABORT,'Instance prototip veya oda bağı geçersiz.'); END;
   CREATE TRIGGER mo04_agent_update_guard BEFORE UPDATE OF prototype_id,prototype_version,room_id ON agents WHEN NEW.prototype_id IS NULL OR NEW.prototype_version IS NULL OR (OLD.prototype_id IS NOT NULL AND (NEW.prototype_id<>OLD.prototype_id OR NEW.prototype_version<>OLD.prototype_version) AND NEW.profile_revision<>OLD.profile_revision+1) OR (NEW.room_id IS NOT NULL AND NOT EXISTS(SELECT 1 FROM rooms WHERE id=NEW.room_id AND office_id=NEW.office_id)) BEGIN SELECT RAISE(ABORT,'Instance profili veya oda bağı geçersiz.'); END;
   CREATE TRIGGER mo04_agent_revision AFTER UPDATE OF name,role,provider,department,desk,room_id,instructions ON agents WHEN NEW.profile_revision=OLD.profile_revision BEGIN UPDATE agents SET profile_revision=OLD.profile_revision+1 WHERE id=NEW.id; END;
   CREATE TRIGGER mo04_snapshot_immutable_update BEFORE UPDATE ON job_agent_snapshots BEGIN SELECT RAISE(ABORT,'Görev profil snapshot değiştirilemez.'); END;
   CREATE TRIGGER mo04_snapshot_immutable_delete BEFORE DELETE ON job_agent_snapshots BEGIN SELECT RAISE(ABORT,'Görev profil snapshot silinemez.'); END;
   CREATE TRIGGER mo04_snapshot_scope BEFORE INSERT ON job_agent_snapshots WHEN NOT EXISTS(SELECT 1 FROM jobs WHERE id=NEW.job AND office_id=NEW.office_id) OR NOT EXISTS(SELECT 1 FROM agents WHERE id=NEW.agent_id AND office_id=NEW.office_id AND prototype_id=NEW.prototype_id AND prototype_version=NEW.prototype_version) BEGIN SELECT RAISE(ABORT,'Görev profil snapshot ofisi veya ajan bağı geçersiz.'); END;
   PRAGMA user_version=4;`);
  for(const table of historical)if(digest(db,table,columns[table])!==before[table])throw Error('Agent Instance: '+table+' eski kayıtları değişti.');
  beforeCommit?.();verifyAgentInstances(db);db.exec('COMMIT');return true;
 }catch(e){db.exec('ROLLBACK');throw e;}
}
