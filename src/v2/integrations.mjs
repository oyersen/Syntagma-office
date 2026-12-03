import {randomUUID,createHash} from 'node:crypto';
import {fail} from './auth.mjs';
const TOOL='workspace.export',DEFAULT_OFFICE_ID='default';
const MAX_BYTES=128*1024,MAX_TOTAL=10*1024*1024,MAX_COUNT=200;
const access=(user,owner)=>user?.role==='ADMIN'||(!!user?.id&&user.id===owner);
export function createIntegrations(db){
 const scoped=!!db.prepare("SELECT 1 FROM pragma_table_info('artifacts') WHERE name='office_id'").get();
 const hasAuditOffice=!!db.prepare("SELECT 1 FROM pragma_table_info('audit') WHERE name='office_id'").get();
 const policyKey=(officeId=DEFAULT_OFFICE_ID)=>officeId===DEFAULT_OFFICE_ID?'workspace_export_enabled':'workspace_export_enabled:'+officeId;
 const enabled=(officeId=DEFAULT_OFFICE_ID)=>db.prepare('SELECT value FROM meta WHERE key=?').get(policyKey(officeId))?.value==='1';
 const audit=(actor,action,officeId=DEFAULT_OFFICE_ID)=>hasAuditOffice?db.prepare('INSERT INTO audit(actor,action,created,office_id) VALUES(?,?,?,?)').run(actor,action,Date.now(),officeId):db.prepare('INSERT INTO audit(actor,action,created) VALUES(?,?,?)').run(actor,action,Date.now());
 function catalog(officeId=DEFAULT_OFFICE_ID){return [{id:TOOL,name:'File Workspace · TXT',implemented:true,enabled:enabled(officeId),description:'Tamamlanan görevleri indirilebilir UTF-8 metin dosyası olarak saklar.'},{id:'github.read',name:'GitHub · Public source',implemented:true,enabled:null,description:'Ajan bazlı kaynak izni; yönetim ekranından ayarlanır.',perAgent:true},{id:'memory.read',name:'Agent Memory',implemented:true,enabled:null,perAgent:true,description:'Ortak bilgi havuzu; görev bazlı kapsam ve sürüm onayı.'},{id:'mcp.call',name:'MCP Manager',implemented:true,enabled:null,perAgent:true,description:'Yapılandırılmış yerel sunucu, sabit araç parametreleri ve ekip onayı.'},{id:'execution.run',name:'Secure Execution · JavaScript',implemented:true,enabled:null,perAgent:true,description:'Yönetici onaylı sabit kod, Linux Docker gerektirir.'},...['Web Research','REST API'].map(name=>({id:name,name,implemented:false,enabled:false,description:'Henüz uygulanmadı.'}))];}
 function setEnabled(value,user,officeId=DEFAULT_OFFICE_ID){
  if(user?.role!=='ADMIN')throw fail(403,'Admin yetkisi gerekli.');
  if(typeof value!=='boolean')throw fail(400,'Geçersiz araç ayarı.');
  db.exec('BEGIN IMMEDIATE');try{
   db.prepare('INSERT INTO meta(key,value) VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value').run(policyKey(officeId),value?'1':'0');
   audit(user.id,'tool.policy:'+TOOL+':'+value,officeId);db.exec('COMMIT');
  }catch(e){db.exec('ROLLBACK');throw e;}
 }
 function validateChoice(choice,officeId=DEFAULT_OFFICE_ID){if(choice!==undefined&&typeof choice!=='boolean')throw fail(400,'Geçersiz dosya üretim tercihi.');if(choice===true&&!enabled(officeId))throw fail(403,'Dosya üretim aracı yönetici tarafından etkinleştirilmeli.');}
 function publish(jobId,{demo,autonomous},officeId=DEFAULT_OFFICE_ID){
  if(!enabled(officeId))throw fail(403,'Dosya üretim aracı kapalı.');
  const job=scoped?db.prepare("SELECT * FROM jobs WHERE id=? AND status='completed' AND office_id=?").get(jobId,officeId):db.prepare("SELECT * FROM jobs WHERE id=? AND status='completed'").get(jobId);if(!job)throw fail(409,'Yalnızca tamamlanmış görev dışa aktarılabilir.');
  const existing=scoped?db.prepare('SELECT id,filename,bytes,sha256 FROM artifacts WHERE job=? AND office_id=?').get(jobId,officeId):db.prepare('SELECT id,filename,bytes,sha256 FROM artifacts WHERE job=?').get(jobId);if(existing)return existing;
  const rows=autonomous?(scoped?db.prepare("SELECT text FROM events WHERE job=? AND office_id=? AND kind='deliverable.ready' ORDER BY seq DESC LIMIT 1").all(jobId,officeId):db.prepare("SELECT text FROM events WHERE job=? AND kind='deliverable.ready' ORDER BY seq DESC LIMIT 1").all(jobId)):(scoped?db.prepare("SELECT text FROM events WHERE job=? AND office_id=? AND kind='agent.output' ORDER BY seq DESC LIMIT 1").all(jobId,officeId):db.prepare("SELECT text FROM events WHERE job=? AND kind='agent.output' ORDER BY seq DESC LIMIT 1").all(jobId));
  if(!rows.length||!rows[0].text.trim())throw fail(409,'Dışa aktarılacak çıktı bulunamadı.');
  const content=['SYNTAGMA — Görev teslimi','Görev: '+job.title,'Görev ID: '+job.id,demo?'SİMÜLASYON — gerçek model üretimi veya doğrulama değildir.':autonomous?'Model denetçisi onayladı; bağımsız doğrulama yapılmadı.':'Manuel akışın son ajan çıktısı; kalite onayı garanti edilmez.','',rows[0].text,''].join('\n');
  const buffer=Buffer.from(content,'utf8'),bytes=buffer.length;if(bytes>MAX_BYTES)throw fail(413,'Dosya boyutu sınırı aşıldı.');
  const id=randomUUID(),filename='syntagma-'+jobId+'.txt',sha256=createHash('sha256').update(buffer).digest('hex');
  db.exec('BEGIN IMMEDIATE');try{
   const quota=scoped?db.prepare('SELECT count(*) AS n,coalesce(sum(bytes),0) AS bytes FROM artifacts WHERE office_id=?').get(officeId):db.prepare('SELECT count(*) AS n,coalesce(sum(bytes),0) AS bytes FROM artifacts').get();if(quota.n>=MAX_COUNT||quota.bytes+bytes>MAX_TOTAL)throw fail(409,'Dosya arşivi kapasitesi dolu.');
   if(scoped)db.prepare('INSERT INTO artifacts(id,job,filename,content,bytes,sha256,created,office_id) VALUES(?,?,?,?,?,?,?,?)').run(id,jobId,filename,buffer,bytes,sha256,Date.now(),officeId);
   else db.prepare('INSERT INTO artifacts(id,job,filename,content,bytes,sha256,created) VALUES(?,?,?,?,?,?,?)').run(id,jobId,filename,buffer,bytes,sha256,Date.now());
   audit(job.owner,'tool.export:'+id,officeId);db.exec('COMMIT');
  }catch(e){db.exec('ROLLBACK');throw e;}
  return {id,filename,bytes,sha256};
 }
 function list(user,officeId=DEFAULT_OFFICE_ID){return scoped?db.prepare('SELECT a.id,a.job,a.filename,a.bytes,a.sha256,a.created,j.title FROM artifacts a JOIN jobs j ON j.id=a.job WHERE a.office_id=? AND j.office_id=? AND (?=1 OR j.owner=?) ORDER BY a.created DESC LIMIT 200').all(officeId,officeId,user.role==='ADMIN'?1:0,user.id):db.prepare('SELECT a.id,a.job,a.filename,a.bytes,a.sha256,a.created,j.title FROM artifacts a JOIN jobs j ON j.id=a.job WHERE (?=1 OR j.owner=?) ORDER BY a.created DESC LIMIT 200').all(user.role==='ADMIN'?1:0,user.id);}
 function download(id,user,officeId=DEFAULT_OFFICE_ID){const row=scoped?db.prepare('SELECT a.*,j.owner FROM artifacts a JOIN jobs j ON j.id=a.job WHERE a.id=? AND a.office_id=? AND j.office_id=?').get(id,officeId,officeId):db.prepare('SELECT a.*,j.owner FROM artifacts a JOIN jobs j ON j.id=a.job WHERE a.id=?').get(id);if(!row||!access(user,row.owner))throw fail(404,'Dosya bulunamadı.');return {filename:row.filename,content:Buffer.from(row.content),sha256:row.sha256};}
 return {catalog,setEnabled,validateChoice,publish,list,download};
}
