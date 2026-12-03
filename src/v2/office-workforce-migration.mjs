import {createHash} from 'node:crypto';
import {verifyOfficeModuleScope} from './office-module-migration.mjs';

export const OFFICE_WORKFORCE_VERSION=7;
const unlocked=['jobs','job_contracts','project_runs','events','usage_log'];
const historical=['offices','users','sessions','meta','mcp_registry','agent_prototypes','agent_prototype_versions','agent_prototype_bindings','objects','rooms','agents','companies','company_members','projects','project_tasks','project_docs','memories','artifacts','research_grants','mcp_presets','mcp_runs','execution_presets','execution_runs',...unlocked,'audit','job_agent_snapshots','project_agents','task_dependencies'];
const q=s=>'"'+s+'"';
const digest=(db,table,cols)=>createHash('sha256').update(JSON.stringify(db.prepare(`SELECT ${cols.map(q).join(',')} FROM ${q(table)} ORDER BY rowid`).all())).digest('hex');

export function verifyOfficeWorkforceScope(db){
 verifyOfficeModuleScope(db,{expectedVersion:OFFICE_WORKFORCE_VERSION});
 if(db.prepare('PRAGMA integrity_check').get()?.integrity_check!=='ok'||db.prepare('PRAGMA foreign_key_check').get())throw Error('Office Workforce Scope: SQLite integrity/FK geçersiz.');
 for(const t of unlocked){
  if(db.prepare("SELECT 1 FROM sqlite_master WHERE type='trigger' AND name=?").get('mo02_'+t+'_blocked_insert'))throw Error('Office Workforce Scope: '+t+' yazma kilidi açık kaldı.');
  if(!db.prepare("SELECT 1 FROM sqlite_master WHERE type='trigger' AND name=?").get('mo02_'+t+'_blocked_update'))throw Error('Office Workforce Scope: '+t+' taşıma koruması eksik.');
 }
 for(const [table,col] of [['job_contracts','job'],['events','job'],['usage_log','job'],['artifacts','job'],['project_runs','job_id'],['mcp_runs','job'],['execution_runs','job'],['job_agent_snapshots','job']]){
  if(db.prepare(`SELECT 1 FROM ${q(table)} c LEFT JOIN jobs j ON j.id=c.${col} AND j.office_id=c.office_id WHERE j.id IS NULL LIMIT 1`).get())throw Error('Office Workforce Scope: '+table+' görev ofis bağı geçersiz.');
 }
 if(db.prepare('SELECT 1 FROM project_runs r LEFT JOIN project_tasks t ON t.id=r.task_id AND t.office_id=r.office_id WHERE t.id IS NULL LIMIT 1').get())throw Error('Office Workforce Scope: project_runs görev ofisi geçersiz.');
 if(db.prepare('SELECT 1 FROM project_tasks t LEFT JOIN jobs j ON j.id=t.accepted_job AND j.office_id=t.office_id WHERE t.accepted_job IS NOT NULL AND j.id IS NULL LIMIT 1').get())throw Error('Office Workforce Scope: accepted_job ofisi geçersiz.');
 if(db.prepare('SELECT 1 FROM memories m LEFT JOIN jobs j ON j.id=m.source_job AND j.office_id=m.office_id WHERE m.source_job IS NOT NULL AND j.id IS NULL LIMIT 1').get())throw Error('Office Workforce Scope: hafıza source_job ofisi geçersiz.');
}

// Existing v6 files are migrated only on a verified backup restored to a separate target.
export function migrateOfficeWorkforceScope(db,{beforeCommit}={}){
 const version=db.prepare('PRAGMA user_version').get().user_version;
 if(version===OFFICE_WORKFORCE_VERSION){verifyOfficeWorkforceScope(db);return false;}
 if(version!==6)throw Error('Office Workforce Scope: yalnız Office Module Scope sürüm 6 kaynak desteklenir.');
 verifyOfficeModuleScope(db);
 const columns=Object.fromEntries(historical.map(t=>[t,db.prepare(`PRAGMA table_info(${q(t)})`).all().map(c=>c.name)]));
 const before=Object.fromEntries(historical.map(t=>[t,digest(db,t,columns[t])]));
 db.exec('BEGIN IMMEDIATE');
 try{
  for(const t of unlocked)db.exec(`DROP TRIGGER IF EXISTS ${q('mo02_'+t+'_blocked_insert')}`);
  db.exec('PRAGMA user_version=7');
  for(const table of historical)if(digest(db,table,columns[table])!==before[table])throw Error('Office Workforce Scope: '+table+' eski kayıtları değişti.');
  beforeCommit?.();verifyOfficeWorkforceScope(db);db.exec('COMMIT');return true;
 }catch(e){db.exec('ROLLBACK');throw e;}
}
