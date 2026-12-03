import {randomUUID,createHash} from 'node:crypto';
import {fail} from './auth.mjs';
import {executionConfig,runContainer} from './execution-runner.mjs';
const DEFAULT_OFFICE_ID='default';
const admin=u=>{if(u?.role!=='ADMIN')throw fail(403,'Admin yetkisi gerekli.');};
const hash=s=>createHash('sha256').update(s,'utf8').digest('hex');
export function createExecution(db,env={},runner=runContainer){
 const config=executionConfig(env);
 const scoped=!!db.prepare("SELECT 1 FROM pragma_table_info('execution_presets') WHERE name='office_id'").get();
 const hasAgentOffice=!!db.prepare("SELECT 1 FROM pragma_table_info('agents') WHERE name='office_id'").get();
 const hasAuditOffice=!!db.prepare("SELECT 1 FROM pragma_table_info('audit') WHERE name='office_id'").get();
 const audit=(u,a,officeId=DEFAULT_OFFICE_ID)=>hasAuditOffice?db.prepare('INSERT INTO audit(actor,action,created,office_id) VALUES(?,?,?,?)').run(u,a,Date.now(),officeId):db.prepare('INSERT INTO audit(actor,action,created) VALUES(?,?,?)').run(u,a,Date.now());
 const blocked=()=>!!db.prepare("SELECT 1 FROM execution_runs WHERE status IN ('interrupted','cleanup_unverified') LIMIT 1").get();
 const choices=(officeId=DEFAULT_OFFICE_ID)=>config&&!blocked()?(scoped?db.prepare('SELECT id,title,code,sha,agents,image FROM execution_presets WHERE enabled=1 AND image=? AND office_id=? ORDER BY created DESC').all(config.image,officeId):db.prepare('SELECT id,title,code,sha,agents,image FROM execution_presets WHERE enabled=1 AND image=? ORDER BY created DESC').all(config.image)).map(p=>({...p,agents:JSON.parse(p.agents)})):[];
 function registry(user,officeId=DEFAULT_OFFICE_ID){
  admin(user);
  const presets=(scoped?db.prepare('SELECT * FROM execution_presets WHERE office_id=? ORDER BY created DESC').all(officeId):db.prepare('SELECT * FROM execution_presets ORDER BY created DESC').all()).map(p=>({...p,agents:JSON.parse(p.agents)}));
  const runs=scoped?db.prepare('SELECT * FROM execution_runs WHERE office_id=? ORDER BY created DESC LIMIT 50').all(officeId):db.prepare('SELECT * FROM execution_runs ORDER BY created DESC LIMIT 50').all();
  return {configured:!!config,blocked:blocked(),image:config?.image||null,presets,runs};
 }
 function create(body,user,officeId=DEFAULT_OFFICE_ID){
  admin(user);if(!config||blocked())throw fail(409,'Execution kapalı veya temizlik doğrulaması gerekli.');
  if(body?.confirm!==true||typeof body.title!=='string'||!body.title.trim()||body.title.length>80||typeof body.code!=='string'||!body.code.trim()||Buffer.byteLength(body.code)>4096||body.code.includes('\0')||!Array.isArray(body.agents)||!body.agents.length||body.agents.length>12||new Set(body.agents).size!==body.agents.length||body.agents.some(id=>typeof id!=='string'||!(hasAgentOffice?db.prepare('SELECT 1 FROM agents WHERE id=? AND office_id=?').get(id,officeId):db.prepare('SELECT 1 FROM agents WHERE id=?').get(id))))throw fail(400,'Geçerli kod, ekip ve açık onay gerekli.');
  const total=scoped?db.prepare('SELECT count(*) n FROM execution_presets WHERE office_id=?').get(officeId).n:db.prepare('SELECT count(*) n FROM execution_presets').get().n;
  const activeCount=scoped?db.prepare('SELECT count(*) n FROM execution_presets WHERE enabled=1 AND office_id=?').get(officeId).n:db.prepare('SELECT count(*) n FROM execution_presets WHERE enabled=1').get().n;
  if(total>=100||activeCount>=8)throw fail(409,'Execution izin sınırı.');
  const id=randomUUID();db.exec('BEGIN IMMEDIATE');try{
   if(scoped)db.prepare('INSERT INTO execution_presets(id,title,code,sha,agents,image,enabled,created,office_id) VALUES(?,?,?,?,?,?,1,?,?)').run(id,body.title.trim(),body.code,hash(body.code),JSON.stringify(body.agents),config.image,Date.now(),officeId);
   else db.prepare('INSERT INTO execution_presets(id,title,code,sha,agents,image,enabled,created) VALUES(?,?,?,?,?,?,1,?)').run(id,body.title.trim(),body.code,hash(body.code),JSON.stringify(body.agents),config.image,Date.now());
   audit(user.id,'execution.approve:'+id,officeId);db.exec('COMMIT');
  }catch(e){db.exec('ROLLBACK');throw e;}
  return {id};
 }
 function revoke(id,user,officeId=DEFAULT_OFFICE_ID){admin(user);db.exec('BEGIN IMMEDIATE');try{if(!(scoped?db.prepare('UPDATE execution_presets SET enabled=0 WHERE id=? AND enabled=1 AND office_id=?').run(id,officeId):db.prepare('UPDATE execution_presets SET enabled=0 WHERE id=? AND enabled=1').run(id)).changes)throw fail(404,'İzin yok.');audit(user.id,'execution.revoke:'+id,officeId);db.exec('COMMIT');}catch(e){db.exec('ROLLBACK');throw e;}}
 function authorize(id,agents,officeId=DEFAULT_OFFICE_ID){
  if(!config||blocked())throw fail(403,'Execution kapalı veya temizlik doğrulanmadı.');
  const p=scoped?db.prepare('SELECT * FROM execution_presets WHERE id=? AND enabled=1 AND image=? AND office_id=?').get(id,config.image,officeId):db.prepare('SELECT * FROM execution_presets WHERE id=? AND enabled=1 AND image=?').get(id,config.image);
  const allowedAgents=p?JSON.parse(p.agents):[];
  if(!p||hash(p.code)!==p.sha||!agents.length||agents.some(a=>(hasAgentOffice&&a.office_id&&a.office_id!==officeId)||!allowedAgents.includes(a.id)||!(hasAgentOffice?db.prepare('SELECT 1 FROM agents WHERE id=? AND office_id=?').get(a.id,officeId):db.prepare('SELECT 1 FROM agents WHERE id=?').get(a.id))))throw fail(403,'Kod veya ekip izni geçersiz.');
  return p;
 }
 function validateChoice(choice,agents,officeId=DEFAULT_OFFICE_ID){if(choice==null)return null;if(choice.confirm!==true||typeof choice.id!=='string')throw fail(400,'Kod çalıştırma ve çıktı aktarımı için açık onay gerekli.');const p=authorize(choice.id,agents,officeId);if(choice.sha!==p.sha)throw fail(409,'Kod özeti değişti.');return p.id;}
 async function execute(id,agents,job,check,officeId=DEFAULT_OFFICE_ID){
  const p=authorize(id,agents,officeId),day=Math.floor(Date.now()/86400000)*86400000;if(db.prepare('SELECT count(*) n FROM execution_runs WHERE created>=?').get(day).n>=10||db.prepare('SELECT count(*) n FROM execution_runs').get().n>=500)throw fail(429,'Execution çağrı sınırı dolu.');check();
  const name='syntagma-exec-'+randomUUID();
  if(scoped)db.prepare('INSERT INTO execution_runs(job,preset,sha,container,status,exit_code,stdout,stderr,created,finished,office_id) VALUES(?,?,?,?,?,?,?,?,?,?,?)').run(job,id,p.sha,name,'started',null,'','',Date.now(),null,officeId);
  else db.prepare('INSERT INTO execution_runs(job,preset,sha,container,status,exit_code,stdout,stderr,created,finished) VALUES(?,?,?,?,?,?,?,?,?,?)').run(job,id,p.sha,name,'started',null,'','',Date.now(),null);
  let r;try{r=await runner(config,p.code,{name,check:()=>{check();authorize(id,agents,officeId);}});}catch{r={status:'cleanup_unverified',code:null,stdout:'',stderr:''};}
  db.prepare('UPDATE execution_runs SET status=?,exit_code=?,stdout=?,stderr=?,finished=? WHERE job=?').run(r.status,r.code,r.stdout,r.stderr,Date.now(),job);check();authorize(id,agents,officeId);if(r.status!=='passed')throw fail(422,'Kod çalıştırma başarısız: '+r.status+'. Yönetici yürütme kayıtlarını incelemeli.');return {preset:id,sha:p.sha,exitCode:r.code,stdout:r.stdout,stderr:r.stderr};
 }
 return {registry,choices,create,revoke,authorize,validateChoice,execute};
}
