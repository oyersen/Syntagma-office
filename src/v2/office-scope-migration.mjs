import {DEFAULT_OFFICE_ID,verifyOfficeRegistry} from './office-migration.mjs';
import {createHash} from 'node:crypto';

export const OFFICE_SCOPE_VERSION=2;
const parents=['objects','rooms','agents','companies','jobs','projects','memories'];
const children=['research_grants','company_members','job_contracts','project_tasks','project_runs','project_docs','artifacts','mcp_presets','mcp_runs','execution_presets','execution_runs','events','usage_log'];
const tables=[...parents,...children];
const mo05Unlocked=new Set(['objects','rooms','agents','companies','company_members']),mo06Unlocked=new Set(['projects','project_tasks','project_docs','memories','artifacts','research_grants','mcp_presets','mcp_runs','execution_presets','execution_runs']),mo07Unlocked=new Set(['jobs','job_contracts','project_runs','events','usage_log']);
const protectedTables=[...tables,'audit','offices','users','sessions','meta','mcp_registry'];
const links={
 agents:[['desk','objects']], research_grants:[['agent_id','agents']],
 company_members:[['company_id','companies'],['agent_id','agents']],
 job_contracts:[['job','jobs']], project_tasks:[['project_id','projects'],['accepted_job','jobs']],
 project_runs:[['task_id','project_tasks'],['job_id','jobs']],project_docs:[['project_id','projects']],
 artifacts:[['job','jobs']],mcp_runs:[['job','jobs'],['preset','mcp_presets','id']],
 execution_runs:[['job','jobs'],['preset','execution_presets','id']],
 events:[['job','jobs']],usage_log:[['job','jobs']],memories:[['source_job','jobs']]
};
const key={research_grants:'agent_id',company_members:'agent_id',job_contracts:'job',project_runs:'seq',mcp_runs:'job',execution_runs:'job',events:'seq',usage_log:'id'};
const cascades=new Set(['research_grants.agent_id','company_members.agent_id','job_contracts.job']);
const q=s=>'"'+s+'"';
function valid(db,expectedVersion=OFFICE_SCOPE_VERSION){
 if(db.prepare('PRAGMA integrity_check').get()?.integrity_check!=='ok'||db.prepare('PRAGMA foreign_key_check').get())throw Error('Office Scope: SQLite integrity/FK geçersiz.');
 const fallback=db.prepare("SELECT id,status,archived_at FROM offices WHERE id='default'").get();
 if(!fallback||fallback.status!=='active'||fallback.archived_at!==null)throw Error('Office Scope: varsayılan ofis geçersiz.');
 for(const t of tables){
  const scope=db.prepare(`PRAGMA table_info(${q(t)})`).all().find(c=>c.name==='office_id');
  if(!scope||scope.notnull!==1)throw Error('Office Scope: '+t+' office_id kısıtı eksik.');
  if(db.prepare(`SELECT 1 FROM ${q(t)} e LEFT JOIN offices o ON o.id=e.office_id WHERE o.id IS NULL LIMIT 1`).get())throw Error('Office Scope: '+t+' ofisi eksik.');
  if(!((expectedVersion>=5&&mo05Unlocked.has(t))||(expectedVersion>=6&&mo06Unlocked.has(t))||(expectedVersion>=7&&mo07Unlocked.has(t)))&&db.prepare(`SELECT 1 FROM ${q(t)} WHERE office_id<>? LIMIT 1`).get(DEFAULT_OFFICE_ID))throw Error('Office Scope: ikinci ofis veri yolu henüz kapalı.');
  if(!db.prepare(`SELECT 1 FROM pragma_index_list('${t}') WHERE "unique"=1 AND name='mo02_${t}_scope'`).get())throw Error('Office Scope: '+t+' bileşik anahtarı eksik.');
  if(!((expectedVersion>=5&&mo05Unlocked.has(t))||(expectedVersion>=6&&mo06Unlocked.has(t))||(expectedVersion>=7&&mo07Unlocked.has(t)))&&!db.prepare("SELECT 1 FROM sqlite_master WHERE type='trigger' AND name=?").get('mo02_'+t+'_blocked_insert'))throw Error('Office Scope: '+t+' yazma koruması eksik.');
  if(!db.prepare("SELECT 1 FROM sqlite_master WHERE type='trigger' AND name=?").get('mo02_'+t+'_blocked_update'))throw Error('Office Scope: '+t+' taşıma koruması eksik.');
  const fk=db.prepare(`PRAGMA foreign_key_list(${q(t)})`).all();
  for(const [field,parent,parentKey='id'] of links[t]??[]){
   if(!fk.some(x=>x.table===parent&&x.from===field&&x.to===parentKey&&fk.some(y=>y.id===x.id&&y.seq!==x.seq&&y.table===parent&&y.from==='office_id'&&y.to==='office_id')))throw Error('Office Scope: '+t+' bileşik FK eksik.');
  }
 }
 for(const t of parents)if(db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name=?").get('office_'+t))throw Error('Office Scope: geçiş üyelik tablosu kaldı.');
 for(const trigger of ['mo02_agent_desk_insert','mo02_agent_desk_update','mo02_memory_scope_insert','mo02_memory_scope_update'])if(!db.prepare("SELECT 1 FROM sqlite_master WHERE type='trigger' AND name=?").get(trigger))throw Error('Office Scope: ilişki koruması eksik.');
 const v=db.prepare('PRAGMA user_version').get().user_version;
 if(v!==expectedVersion)throw Error('Office Scope: desteklenmeyen şema sürümü.');
}
function digest(db,table,cols){
 const rows=db.prepare(`SELECT ${cols.map(q).join(',')} FROM ${q(table)} ORDER BY rowid`).all();
 return createHash('sha256').update(JSON.stringify(rows)).digest('hex');
}
export function verifyOfficeScope(db,{expectedVersion=OFFICE_SCOPE_VERSION}={}){valid(db,expectedVersion);}

function checkJsonLinks(db){
 for(const a of db.prepare('SELECT id,desk FROM agents').all())if(!db.prepare("SELECT 1 FROM objects WHERE id=? AND type='desk'").get(a.desk))throw Error('Office Scope: ajan masası eksik veya yanlış tür.');
 for(const p of db.prepare('SELECT id,agents FROM projects').all()){
  let ids;try{ids=JSON.parse(p.agents);}catch{throw Error('Office Scope: bozuk proje ajan listesi.');}
  if(!Array.isArray(ids)||ids.some(id=>typeof id!=='string'||!db.prepare('SELECT 1 FROM agents WHERE id=?').get(id)))throw Error('Office Scope: çözülemeyen proje ajanı.');
 }
 for(const t of db.prepare('SELECT id,project_id,depends FROM project_tasks').all()){
  let ids;try{ids=JSON.parse(t.depends);}catch{throw Error('Office Scope: bozuk görev bağımlılığı.');}
  if(!Array.isArray(ids)||ids.some(id=>typeof id!=='string'||!db.prepare('SELECT 1 FROM project_tasks WHERE id=? AND project_id=?').get(id,t.project_id)))throw Error('Office Scope: çözülemeyen görev bağımlılığı.');
 }
 for(const m of db.prepare('SELECT id,scope,scope_id FROM memories').all()){
  if(m.scope==='workspace'&&m.scope_id!==null)throw Error('Office Scope: workspace hafızası bağı geçersiz.');
  if(m.scope==='agent'&&!db.prepare('SELECT 1 FROM agents WHERE id=?').get(m.scope_id))throw Error('Office Scope: hafıza ajan bağı eksik.');
  if(m.scope==='company'&&!db.prepare('SELECT 1 FROM companies WHERE id=?').get(m.scope_id))throw Error('Office Scope: hafıza şirket bağı eksik.');
 }
}

// No in-place upgrade of an existing file: the operator uses a verified backup and a
// separate destination. This function runs only on that destination or a new database.
export function migrateOfficeScope(db,{beforeCommit}={}){
 const v=db.prepare('PRAGMA user_version').get().user_version;
 if(v===OFFICE_SCOPE_VERSION){verifyOfficeScope(db);return false;}
 if(v!==1)throw Error('Office Scope: yalnız sürüm 1 kaynak desteklenir.');
 verifyOfficeRegistry(db);checkJsonLinks(db);
 const allowedTriggers=new Set(parents.map(t=>'office_'+t+'_insert'));
 const sourceTriggers=db.prepare("SELECT name FROM sqlite_master WHERE type='trigger' AND tbl_name IN ("+tables.map(()=>'?').join(',')+")").all(...tables);
 if(sourceTriggers.some(t=>!allowedTriggers.has(t.name)))throw Error('Office Scope: bilinmeyen tablo trigger kayıpsız taşınamaz.');
 const originalColumns=Object.fromEntries(protectedTables.map(t=>[t,db.prepare(`PRAGMA table_info(${q(t)})`).all().map(r=>r.name)]));
 const before=Object.fromEntries(protectedTables.map(t=>[t,digest(db,t,originalColumns[t])]));
 const indexes=db.prepare("SELECT sql FROM sqlite_master WHERE type='index' AND sql IS NOT NULL AND tbl_name IN ("+tables.map(()=>'?').join(',')+")").all(...tables).map(r=>r.sql);
 db.exec('PRAGMA foreign_keys=OFF');let begun=false;
 try{
  db.exec('BEGIN IMMEDIATE');begun=true;
  for(const t of tables){
   const original=db.prepare("SELECT sql FROM sqlite_master WHERE type='table' AND name=?").get(t)?.sql;
   if(!original||!new RegExp('^CREATE TABLE (?:IF NOT EXISTS )?'+t+'\\(').test(original))throw Error('Office Scope: beklenmeyen '+t+' şeması.');
   const cols=originalColumns[t];
   if(cols.includes('office_id'))throw Error('Office Scope: kısmi '+t+' şeması.');
   const refs=(links[t]??[]).map(([field,parent,parentKey='id'])=>`,FOREIGN KEY(${q(field)},office_id) REFERENCES ${q(parent)}(${q(parentKey)},office_id)`+(cascades.has(t+'.'+field)?' ON DELETE CASCADE':''));
   const create=original.replace(/^CREATE TABLE (?:IF NOT EXISTS )?\w+\(/,`CREATE TABLE ${q('__mo02_'+t)}(`);
   const column=`,office_id TEXT NOT NULL DEFAULT '${DEFAULT_OFFICE_ID}' REFERENCES offices(id)`;
   const definition=t==='project_docs'?create.replace(',UNIQUE(project_id,path)',column+',UNIQUE(project_id,path)'):create.slice(0,-1)+column+')';
   try{db.exec(definition.slice(0,-1)+refs.join('')+')');}
   catch(e){throw Error('Office Scope: '+t+' şeması kurulamadı: '+e.message);}
   db.exec(`INSERT INTO ${q('__mo02_'+t)}(${cols.map(q).join(',')},office_id) SELECT ${cols.map(q).join(',')},'${DEFAULT_OFFICE_ID}' FROM ${q(t)}`);
  }
  for(const t of [...children,...parents])db.exec(`DROP TABLE ${q(t)}`);
  for(const t of tables)db.exec(`ALTER TABLE ${q('__mo02_'+t)} RENAME TO ${q(t)}`);
  for(const t of parents)db.exec(`CREATE UNIQUE INDEX ${q('mo02_'+t+'_scope')} ON ${q(t)}(id,office_id)`);
  for(const t of children)db.exec(`CREATE UNIQUE INDEX ${q('mo02_'+t+'_scope')} ON ${q(t)}(${q(key[t]??'id')},office_id)`);
  for(const sql of indexes)db.exec(sql);
  for(const t of parents){db.exec(`DROP TRIGGER IF EXISTS ${q('office_'+t+'_insert')}; DROP TABLE ${q('office_'+t)}`);}
  db.exec(`DROP TRIGGER offices_one; DROP TRIGGER offices_active;
   CREATE TRIGGER offices_default_active BEFORE UPDATE OF status,archived_at ON offices WHEN OLD.id='default' AND (NEW.status<>'active' OR NEW.archived_at IS NOT NULL) BEGIN SELECT RAISE(ABORT,'Varsayılan ofis arşivlenemez.'); END;
   CREATE TRIGGER offices_no_delete BEFORE DELETE ON offices WHEN OLD.id<>'default' AND (EXISTS(SELECT 1 FROM agents WHERE office_id=OLD.id) OR EXISTS(SELECT 1 FROM jobs WHERE office_id=OLD.id)) BEGIN SELECT RAISE(ABORT,'Referanslı ofis silinemez.'); END;`);
  for(const t of tables)db.exec(`CREATE TRIGGER ${q('mo02_'+t+'_blocked_insert')} BEFORE INSERT ON ${q(t)} WHEN NEW.office_id<>'default' BEGIN SELECT RAISE(ABORT,'İkinci ofis veri yolu MO-03–07 tamamlanmadan kapalı.'); END;
   CREATE TRIGGER ${q('mo02_'+t+'_blocked_update')} BEFORE UPDATE OF office_id ON ${q(t)} WHEN NEW.office_id<>OLD.office_id BEGIN SELECT RAISE(ABORT,'Ofisler arası taşıma kapalı.'); END;`);
  db.exec(`CREATE TRIGGER mo02_agent_desk_insert BEFORE INSERT ON agents WHEN NOT EXISTS(SELECT 1 FROM objects WHERE id=NEW.desk AND office_id=NEW.office_id AND type='desk') BEGIN SELECT RAISE(ABORT,'Ajan masası aynı ofiste olmalı.'); END;
   CREATE TRIGGER mo02_agent_desk_update BEFORE UPDATE OF desk,office_id ON agents WHEN NOT EXISTS(SELECT 1 FROM objects WHERE id=NEW.desk AND office_id=NEW.office_id AND type='desk') BEGIN SELECT RAISE(ABORT,'Ajan masası aynı ofiste olmalı.'); END;
   CREATE TRIGGER mo02_memory_scope_insert BEFORE INSERT ON memories WHEN (NEW.scope='workspace' AND NEW.scope_id IS NOT NULL) OR (NEW.scope='agent' AND NOT EXISTS(SELECT 1 FROM agents WHERE id=NEW.scope_id AND office_id=NEW.office_id)) OR (NEW.scope='company' AND NOT EXISTS(SELECT 1 FROM companies WHERE id=NEW.scope_id AND office_id=NEW.office_id)) BEGIN SELECT RAISE(ABORT,'Hafıza bağı aynı ofiste olmalı.'); END;
   CREATE TRIGGER mo02_memory_scope_update BEFORE UPDATE OF scope,scope_id,office_id ON memories WHEN (NEW.scope='workspace' AND NEW.scope_id IS NOT NULL) OR (NEW.scope='agent' AND NOT EXISTS(SELECT 1 FROM agents WHERE id=NEW.scope_id AND office_id=NEW.office_id)) OR (NEW.scope='company' AND NOT EXISTS(SELECT 1 FROM companies WHERE id=NEW.scope_id AND office_id=NEW.office_id)) BEGIN SELECT RAISE(ABORT,'Hafıza bağı aynı ofiste olmalı.'); END;`);
  db.exec('ALTER TABLE audit ADD COLUMN office_id TEXT REFERENCES offices(id); PRAGMA user_version=2');
  for(const t of protectedTables)if(digest(db,t,originalColumns[t])!==before[t])throw Error('Office Scope: '+t+' eski kayıtları değişti.');
  beforeCommit?.();valid(db);db.exec('COMMIT');begun=false;return true;
 }catch(e){if(begun)db.exec('ROLLBACK');throw e;}
 finally{db.exec('PRAGMA foreign_keys=ON');}
}
