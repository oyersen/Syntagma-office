import {createHash} from 'node:crypto';
import {verifyOfficeSceneScope} from './office-scene-migration.mjs';

export const OFFICE_MODULE_VERSION=6;
const unlocked=['projects','project_tasks','project_docs','memories','artifacts','research_grants','mcp_presets','mcp_runs','execution_presets','execution_runs'];
const locked=['jobs','job_contracts','project_runs','events','usage_log'];
const historical=['offices','users','sessions','meta','mcp_registry','agent_prototypes','agent_prototype_versions','agent_prototype_bindings','objects','rooms','agents','companies','company_members',...unlocked,...locked,'audit','job_agent_snapshots'];
const q=s=>'"'+s+'"';
const digest=(db,table,cols)=>createHash('sha256').update(JSON.stringify(db.prepare(`SELECT ${cols.map(q).join(',')} FROM ${q(table)} ORDER BY rowid`).all())).digest('hex');

function parseProjectTeam(db,project){
 let ids;try{ids=JSON.parse(project.agents);}catch{throw Error('Office Module Scope: bozuk proje ajan listesi.');}
 if(!Array.isArray(ids)||new Set(ids).size!==ids.length||ids.some(id=>typeof id!=='string'||!db.prepare('SELECT 1 FROM agents WHERE id=? AND office_id=?').get(id,project.office_id)))throw Error('Office Module Scope: çözülemeyen veya çapraz ofis proje ajanı.');
 return ids;
}

function parseTaskDepends(db,task){
 let deps;try{deps=JSON.parse(task.depends);}catch{throw Error('Office Module Scope: bozuk görev bağımlılığı.');}
 if(!Array.isArray(deps)||new Set(deps).size!==deps.length||deps.some(id=>typeof id!=='string'||id===task.id||!db.prepare('SELECT 1 FROM project_tasks WHERE id=? AND project_id=? AND office_id=?').get(id,task.project_id,task.office_id)))throw Error('Office Module Scope: çözülemeyen veya çapraz ofis görev bağımlılığı.');
 return deps;
}

export function verifyOfficeModuleScope(db,{expectedVersion=OFFICE_MODULE_VERSION}={}){
 verifyOfficeSceneScope(db,{expectedVersion});
 if(db.prepare('PRAGMA integrity_check').get()?.integrity_check!=='ok'||db.prepare('PRAGMA foreign_key_check').get())throw Error('Office Module Scope: SQLite integrity/FK geçersiz.');
 for(const t of unlocked){
  if(db.prepare("SELECT 1 FROM sqlite_master WHERE type='trigger' AND name=?").get('mo02_'+t+'_blocked_insert'))throw Error('Office Module Scope: '+t+' yazma kilidi açık kaldı.');
  if(!db.prepare("SELECT 1 FROM sqlite_master WHERE type='trigger' AND name=?").get('mo02_'+t+'_blocked_update'))throw Error('Office Module Scope: '+t+' taşıma koruması eksik.');
 }
 for(const t of locked){
  if(expectedVersion>=7){
   if(!db.prepare("SELECT 1 FROM sqlite_master WHERE type='trigger' AND name=?").get('mo02_'+t+'_blocked_update'))throw Error('Office Module Scope: '+t+' taşıma koruması eksik.');
   continue;
  }
  if(!db.prepare("SELECT 1 FROM sqlite_master WHERE type='trigger' AND name=?").get('mo02_'+t+'_blocked_insert'))throw Error('Office Module Scope: '+t+' kilidi eksik.');
  if(!db.prepare("SELECT 1 FROM sqlite_master WHERE type='trigger' AND name=?").get('mo02_'+t+'_blocked_update'))throw Error('Office Module Scope: '+t+' taşıma koruması eksik.');
  if(db.prepare(`SELECT 1 FROM ${q(t)} WHERE office_id<>'default' LIMIT 1`).get())throw Error('Office Module Scope: '+t+' içinde ikinci ofis kaydı bulundu.');
 }
 for(const table of ['project_agents','task_dependencies'])if(!db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name=?").get(table))throw Error('Office Module Scope: '+table+' tablosu eksik.');
 for(const trigger of ['mo06_project_agents_blocked_update','mo06_task_deps_insert_guard','mo06_task_deps_blocked_update'])if(!db.prepare("SELECT 1 FROM sqlite_master WHERE type='trigger' AND name=?").get(trigger))throw Error('Office Module Scope: koruma trigger eksik.');
 if(db.prepare('SELECT 1 FROM project_agents pa LEFT JOIN projects p ON p.id=pa.project_id AND p.office_id=pa.office_id LEFT JOIN agents a ON a.id=pa.agent_id AND a.office_id=pa.office_id WHERE p.id IS NULL OR a.id IS NULL LIMIT 1').get())throw Error('Office Module Scope: proje ajan bağı geçersiz.');
 if(db.prepare('SELECT 1 FROM task_dependencies td LEFT JOIN project_tasks t1 ON t1.id=td.task_id AND t1.project_id=td.project_id AND t1.office_id=td.office_id LEFT JOIN project_tasks t2 ON t2.id=td.depends_on AND t2.project_id=td.project_id AND t2.office_id=td.office_id WHERE t1.id IS NULL OR t2.id IS NULL LIMIT 1').get())throw Error('Office Module Scope: görev bağımlılık bağı geçersiz.');
 if(db.prepare("SELECT 1 FROM memories m WHERE (m.scope='agent' AND NOT EXISTS(SELECT 1 FROM agents a WHERE a.id=m.scope_id AND a.office_id=m.office_id)) OR (m.scope='company' AND NOT EXISTS(SELECT 1 FROM companies c WHERE c.id=m.scope_id AND c.office_id=m.office_id)) OR (m.scope='workspace' AND m.scope_id IS NOT NULL) LIMIT 1").get())throw Error('Office Module Scope: hafıza kapsam bağı geçersiz.');
 for(const p of db.prepare('SELECT id,agents,office_id FROM projects').all()){
  const ids=parseProjectTeam(db,p),rel=db.prepare('SELECT agent_id FROM project_agents WHERE project_id=? AND office_id=? ORDER BY position').all(p.id,p.office_id).map(r=>r.agent_id);
  if(ids.length!==rel.length||ids.some((id,i)=>id!==rel[i]))throw Error('Office Module Scope: proje ajan ilişkisi uyumsuz.');
 }
 for(const task of db.prepare('SELECT id,project_id,depends,office_id FROM project_tasks').all()){
  const deps=parseTaskDepends(db,task),rel=db.prepare('SELECT depends_on FROM task_dependencies WHERE task_id=? AND project_id=? AND office_id=? ORDER BY position').all(task.id,task.project_id,task.office_id).map(r=>r.depends_on);
  if(deps.length!==rel.length||deps.some((id,i)=>id!==rel[i]))throw Error('Office Module Scope: görev bağımlılık ilişkisi uyumsuz.');
 }
}

// Existing v5 files are migrated only on a verified backup restored to a separate target.
export function migrateOfficeModuleScope(db,{beforeCommit}={}){
 const version=db.prepare('PRAGMA user_version').get().user_version;
 if(version===OFFICE_MODULE_VERSION){verifyOfficeModuleScope(db);return false;}
 if(version!==5)throw Error('Office Module Scope: yalnız Office Scene Scope sürüm 5 kaynak desteklenir.');
 verifyOfficeSceneScope(db);
 if(db.prepare("SELECT 1 FROM sqlite_master WHERE name IN ('project_agents','task_dependencies') OR name GLOB 'mo06_*' LIMIT 1").get())throw Error('Office Module Scope: sürümsüz kısmi şema.');
 const projectTeams=db.prepare('SELECT id,agents,office_id FROM projects ORDER BY rowid').all().map(p=>({p,ids:parseProjectTeam(db,p)}));
 const taskDeps=db.prepare('SELECT id,project_id,depends,office_id FROM project_tasks ORDER BY rowid').all().map(t=>({t,deps:parseTaskDepends(db,t)}));
 const columns=Object.fromEntries(historical.map(t=>[t,db.prepare(`PRAGMA table_info(${q(t)})`).all().map(c=>c.name)]));
 const before=Object.fromEntries(historical.map(t=>[t,digest(db,t,columns[t])]));
 db.exec('BEGIN IMMEDIATE');
 try{
  for(const t of unlocked)db.exec(`DROP TRIGGER IF EXISTS ${q('mo02_'+t+'_blocked_insert')}`);
  db.exec(`CREATE TABLE project_agents(project_id TEXT NOT NULL,agent_id TEXT NOT NULL,office_id TEXT NOT NULL REFERENCES offices(id),position INTEGER NOT NULL CHECK(position>=0),PRIMARY KEY(project_id,agent_id),UNIQUE(project_id,position),FOREIGN KEY(project_id,office_id) REFERENCES projects(id,office_id) ON DELETE CASCADE,FOREIGN KEY(agent_id,office_id) REFERENCES agents(id,office_id));
   CREATE INDEX mo06_project_agents_agent ON project_agents(agent_id,office_id);
   CREATE TRIGGER mo06_project_agents_blocked_update BEFORE UPDATE OF office_id ON project_agents WHEN NEW.office_id<>OLD.office_id BEGIN SELECT RAISE(ABORT,'Ofisler arası taşıma kapalı.'); END;
   CREATE TABLE task_dependencies(task_id TEXT NOT NULL,depends_on TEXT NOT NULL,project_id TEXT NOT NULL,office_id TEXT NOT NULL REFERENCES offices(id),position INTEGER NOT NULL CHECK(position>=0),PRIMARY KEY(task_id,depends_on),UNIQUE(task_id,position),CHECK(task_id<>depends_on),FOREIGN KEY(task_id,office_id) REFERENCES project_tasks(id,office_id) ON DELETE CASCADE,FOREIGN KEY(depends_on,office_id) REFERENCES project_tasks(id,office_id),FOREIGN KEY(project_id,office_id) REFERENCES projects(id,office_id) ON DELETE CASCADE);
   CREATE INDEX mo06_task_deps_project ON task_dependencies(project_id,office_id);
   CREATE TRIGGER mo06_task_deps_insert_guard BEFORE INSERT ON task_dependencies WHEN NOT EXISTS(SELECT 1 FROM project_tasks WHERE id=NEW.task_id AND project_id=NEW.project_id AND office_id=NEW.office_id) OR NOT EXISTS(SELECT 1 FROM project_tasks WHERE id=NEW.depends_on AND project_id=NEW.project_id AND office_id=NEW.office_id) BEGIN SELECT RAISE(ABORT,'Görev bağımlılığı aynı proje ve ofiste olmalı.'); END;
   CREATE TRIGGER mo06_task_deps_blocked_update BEFORE UPDATE OF office_id ON task_dependencies WHEN NEW.office_id<>OLD.office_id BEGIN SELECT RAISE(ABORT,'Ofisler arası taşıma kapalı.'); END;`);
  const addAgent=db.prepare('INSERT INTO project_agents(project_id,agent_id,office_id,position) VALUES(?,?,?,?)');
  for(const {p,ids} of projectTeams)ids.forEach((id,pos)=>addAgent.run(p.id,id,p.office_id,pos));
  const addDep=db.prepare('INSERT INTO task_dependencies(task_id,depends_on,project_id,office_id,position) VALUES(?,?,?,?,?)');
  for(const {t,deps} of taskDeps)deps.forEach((dep,pos)=>addDep.run(t.id,dep,t.project_id,t.office_id,pos));
  db.exec('PRAGMA user_version=6');
  for(const table of historical)if(digest(db,table,columns[table])!==before[table])throw Error('Office Module Scope: '+table+' eski kayıtları değişti.');
  beforeCommit?.();verifyOfficeModuleScope(db);db.exec('COMMIT');return true;
 }catch(e){db.exec('ROLLBACK');throw e;}
}
