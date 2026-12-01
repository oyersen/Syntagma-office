import {randomUUID,createHash} from 'node:crypto';
import {fail} from './auth.mjs';
const TOOL='workspace.export';
const MAX_BYTES=128*1024,MAX_TOTAL=10*1024*1024,MAX_COUNT=200;
const access=(user,owner)=>user?.role==='ADMIN'||(!!user?.id&&user.id===owner);
export function createIntegrations(db){
 const enabled=()=>db.prepare("SELECT value FROM meta WHERE key='workspace_export_enabled'").get()?.value==='1';
 function catalog(){return [{id:TOOL,name:'File Workspace · TXT',implemented:true,enabled:enabled(),description:'Tamamlanan görevleri indirilebilir UTF-8 metin dosyası olarak saklar.'},{id:'github.read',name:'GitHub · Public source',implemented:true,enabled:null,description:'Ajan bazlı kaynak izni; yönetim ekranından ayarlanır.',perAgent:true},{id:'memory.read',name:'Agent Memory',implemented:true,enabled:null,perAgent:true,description:'Ortak bilgi havuzu; görev bazlı kapsam ve sürüm onayı.'},{id:'mcp.call',name:'MCP Manager',implemented:true,enabled:null,perAgent:true,description:'Yapılandırılmış yerel sunucu, sabit araç parametreleri ve ekip onayı.'},{id:'execution.run',name:'Secure Execution · JavaScript',implemented:true,enabled:null,perAgent:true,description:'Yönetici onaylı sabit kod, Linux Docker gerektirir.'},...['Web Research','REST API'].map(name=>({id:name,name,implemented:false,enabled:false,description:'Henüz uygulanmadı.'}))];}
 function setEnabled(value,user){
  if(user?.role!=='ADMIN')throw fail(403,'Admin yetkisi gerekli.');
  if(typeof value!=='boolean')throw fail(400,'Geçersiz araç ayarı.');
  db.exec('BEGIN IMMEDIATE');try{
   db.prepare("INSERT INTO meta(key,value) VALUES('workspace_export_enabled',?) ON CONFLICT(key) DO UPDATE SET value=excluded.value").run(value?'1':'0');
   db.prepare('INSERT INTO audit(actor,action,created) VALUES(?,?,?)').run(user.id,'tool.policy:'+TOOL+':'+value,Date.now());db.exec('COMMIT');
  }catch(e){db.exec('ROLLBACK');throw e;}
 }
 function validateChoice(choice){if(choice!==undefined&&typeof choice!=='boolean')throw fail(400,'Geçersiz dosya üretim tercihi.');if(choice===true&&!enabled())throw fail(403,'Dosya üretim aracı yönetici tarafından etkinleştirilmeli.');}
 function publish(jobId,{demo,autonomous}){
  if(!enabled())throw fail(403,'Dosya üretim aracı kapalı.');
  const job=db.prepare("SELECT * FROM jobs WHERE id=? AND status='completed'").get(jobId);if(!job)throw fail(409,'Yalnızca tamamlanmış görev dışa aktarılabilir.');
  const existing=db.prepare('SELECT id,filename,bytes,sha256 FROM artifacts WHERE job=?').get(jobId);if(existing)return existing;
  const rows=autonomous?db.prepare("SELECT text FROM events WHERE job=? AND kind='deliverable.ready' ORDER BY seq DESC LIMIT 1").all(jobId):db.prepare("SELECT text FROM events WHERE job=? AND kind='agent.output' ORDER BY seq DESC LIMIT 1").all(jobId);
  if(!rows.length||!rows[0].text.trim())throw fail(409,'Dışa aktarılacak çıktı bulunamadı.');
  const content=['SYNTAGMA — Görev teslimi','Görev: '+job.title,'Görev ID: '+job.id,demo?'SİMÜLASYON — gerçek model üretimi veya doğrulama değildir.':autonomous?'Model denetçisi onayladı; bağımsız doğrulama yapılmadı.':'Manuel akışın son ajan çıktısı; kalite onayı garanti edilmez.','',rows[0].text,''].join('\n');
  const buffer=Buffer.from(content,'utf8'),bytes=buffer.length;if(bytes>MAX_BYTES)throw fail(413,'Dosya boyutu sınırı aşıldı.');
  const id=randomUUID(),filename='syntagma-'+jobId+'.txt',sha256=createHash('sha256').update(buffer).digest('hex');
  db.exec('BEGIN IMMEDIATE');try{
   const quota=db.prepare('SELECT count(*) AS n,coalesce(sum(bytes),0) AS bytes FROM artifacts').get();if(quota.n>=MAX_COUNT||quota.bytes+bytes>MAX_TOTAL)throw fail(409,'Dosya arşivi kapasitesi dolu.');
   db.prepare('INSERT INTO artifacts(id,job,filename,content,bytes,sha256,created) VALUES(?,?,?,?,?,?,?)').run(id,jobId,filename,buffer,bytes,sha256,Date.now());
   db.prepare('INSERT INTO audit(actor,action,created) VALUES(?,?,?)').run(job.owner,'tool.export:'+id,Date.now());db.exec('COMMIT');
  }catch(e){db.exec('ROLLBACK');throw e;}
  return {id,filename,bytes,sha256};
 }
 function list(user){return db.prepare('SELECT a.id,a.job,a.filename,a.bytes,a.sha256,a.created,j.title FROM artifacts a JOIN jobs j ON j.id=a.job WHERE (?=1 OR j.owner=?) ORDER BY a.created DESC LIMIT 200').all(user.role==='ADMIN'?1:0,user.id);}
 function download(id,user){const row=db.prepare('SELECT a.*,j.owner FROM artifacts a JOIN jobs j ON j.id=a.job WHERE a.id=?').get(id);if(!row||!access(user,row.owner))throw fail(404,'Dosya bulunamadı.');return {filename:row.filename,content:Buffer.from(row.content),sha256:row.sha256};}
 return {catalog,setEnabled,validateChoice,publish,list,download};
}
