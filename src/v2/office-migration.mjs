// MO-01: transitional registry. Existing table layouts and positional inserts stay intact
// until MO-02 rebuilds them with office_id and composite foreign keys.
export const DEFAULT_OFFICE_ID='default';
export const OFFICE_SCHEMA_VERSION=1;
const entities=['rooms','objects','agents','companies','projects','jobs','memories'];
const quote=s=>'"'+s+'"';
const registry=t=>'office_'+t;

function checks(db){
 const integrity=db.prepare('PRAGMA integrity_check').all();
 if(integrity.length!==1||integrity[0].integrity_check!=='ok'||db.prepare('PRAGMA foreign_key_check').get())throw Error('Office Registry: SQLite integrity veya FK kontrolü başarısız.');
 for(const [table,column] of [['events','job'],['usage_log','job']]){
  if(db.prepare(`SELECT 1 FROM ${quote(table)} c LEFT JOIN jobs j ON j.id=c.${quote(column)} WHERE j.id IS NULL LIMIT 1`).get())throw Error('Office Registry: '+table+' kaydı olmayan göreve bağlı.');
 }
}

export function verifyOfficeRegistry(db){
 if(db.prepare('PRAGMA user_version').get().user_version!==OFFICE_SCHEMA_VERSION)throw Error('Office Registry: desteklenmeyen şema sürümü.');
 checks(db);
 if(db.prepare("SELECT value FROM meta WHERE key='seeded'").get()?.value!=='1')throw Error('Office Registry: başlangıç kaydı eksik.');
 const offices=db.prepare('SELECT id,status,archived_at FROM offices').all();
 if(offices.length!==1||offices[0].id!==DEFAULT_OFFICE_ID||offices[0].status!=='active'||offices[0].archived_at!==null)throw Error('Office Registry: varsayılan ofis geçersiz.');
 for(const table of entities){
  const mapping=registry(table);
  const unmatched=db.prepare(`SELECT 1 FROM ${quote(table)} e LEFT JOIN ${quote(mapping)} m ON m.entity_id=e.id AND m.office_id=? WHERE m.entity_id IS NULL LIMIT 1`).get(DEFAULT_OFFICE_ID);
  const extra=db.prepare(`SELECT 1 FROM ${quote(mapping)} WHERE office_id<>? LIMIT 1`).get(DEFAULT_OFFICE_ID);
  const trigger=db.prepare("SELECT 1 FROM sqlite_master WHERE type='trigger' AND name=?").get(mapping+'_insert');
  if(unmatched||extra||!trigger)throw Error('Office Registry: '+table+' ofis eşlemesi eksik veya geçersiz.');
 }
}

export function migrateOfficeRegistry(db,{beforeCommit}={}){
 const version=db.prepare('PRAGMA user_version').get().user_version;
 if(version===OFFICE_SCHEMA_VERSION){verifyOfficeRegistry(db);return false;}
 if(version!==0)throw Error('Office Registry: ileri/uyumsuz şema sürümü.');
 if(db.prepare("SELECT 1 FROM sqlite_master WHERE name='offices' OR name GLOB 'office_*' LIMIT 1").get())throw Error('Office Registry: sürümsüz kısmi şema bulundu.');
 checks(db);
 db.exec('BEGIN IMMEDIATE');
 try{
  db.exec(`CREATE TABLE offices(id TEXT PRIMARY KEY,name TEXT NOT NULL,status TEXT NOT NULL CHECK(status IN ('active','archived')),created_at INTEGER NOT NULL,archived_at INTEGER, CHECK((status='active' AND archived_at IS NULL) OR (status='archived' AND archived_at IS NOT NULL)));
   CREATE TRIGGER offices_one BEFORE INSERT ON offices WHEN NEW.id<>'${DEFAULT_OFFICE_ID}' BEGIN SELECT RAISE(ABORT,'İkinci ofis MO-02 tamamlanmadan kullanılamaz.'); END;
   CREATE TRIGGER offices_keep BEFORE DELETE ON offices BEGIN SELECT RAISE(ABORT,'Varsayılan ofis silinemez.'); END;
   CREATE TRIGGER offices_id BEFORE UPDATE OF id ON offices BEGIN SELECT RAISE(ABORT,'Ofis ID değiştirilemez.'); END;
   CREATE TRIGGER offices_active BEFORE UPDATE OF status,archived_at ON offices WHEN NEW.status<>'active' OR NEW.archived_at IS NOT NULL BEGIN SELECT RAISE(ABORT,'Varsayılan ofis arşivlenemez.'); END;`);
  db.prepare('INSERT INTO offices VALUES(?,?,?,?,?)').run(DEFAULT_OFFICE_ID,'Varsayılan Ofis','active',Date.now(),null);
  for(const table of entities){
   const mapping=registry(table);
   db.exec(`CREATE TABLE ${quote(mapping)}(entity_id TEXT PRIMARY KEY REFERENCES ${quote(table)}(id) ON DELETE CASCADE,office_id TEXT NOT NULL REFERENCES offices(id) ON DELETE RESTRICT CHECK(office_id='${DEFAULT_OFFICE_ID}'));
    INSERT INTO ${quote(mapping)}(entity_id,office_id) SELECT id,'${DEFAULT_OFFICE_ID}' FROM ${quote(table)};
    CREATE TRIGGER ${quote(mapping+'_insert')} AFTER INSERT ON ${quote(table)} BEGIN INSERT INTO ${quote(mapping)}(entity_id,office_id) VALUES(NEW.id,'${DEFAULT_OFFICE_ID}'); END;`);
  }
  db.exec('PRAGMA user_version=1');
  beforeCommit?.();
  verifyOfficeRegistry(db);
  db.exec('COMMIT');
  return true;
 }catch(e){db.exec('ROLLBACK');throw e;}
}
