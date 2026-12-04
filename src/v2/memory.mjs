import {randomUUID} from 'node:crypto';
import {fail} from './auth.mjs';
const MAX=200, MAX_BYTES=8192, DEFAULT_OFFICE_ID='default';
const admin=u=>{if(u?.role!=='ADMIN')throw fail(403,'Admin yetkisi gerekli.');};
const text=(v,max)=>{if(typeof v!=='string'||!v.trim()||v.trim().length>max)throw fail(400,'Geçersiz metin alanı.');return v.trim();};
export function createMemory(db){
 const scoped=!!db.prepare("SELECT 1 FROM pragma_table_info('memories') WHERE name='office_id'").get();
 const hasAgentOffice=!!db.prepare("SELECT 1 FROM pragma_table_info('agents') WHERE name='office_id'").get();
 const hasAuditOffice=!!db.prepare("SELECT 1 FROM pragma_table_info('audit') WHERE name='office_id'").get();
 const audit=(actor,action,officeId=DEFAULT_OFFICE_ID)=>hasAuditOffice?db.prepare('INSERT INTO audit(actor,action,created,office_id) VALUES(?,?,?,?)').run(actor,action,Date.now(),officeId):db.prepare('INSERT INTO audit(actor,action,created) VALUES(?,?,?)').run(actor,action,Date.now());
 function scope(body,officeId=DEFAULT_OFFICE_ID){
  if(!['workspace','agent','company'].includes(body.scope))throw fail(400,'Geçersiz hafıza kapsamı.');
  const id=body.scope==='workspace'?null:text(body.scopeId,100);
  if(id&&!(hasAgentOffice?db.prepare('SELECT 1 FROM '+(body.scope==='agent'?'agents':'companies')+' WHERE id=? AND office_id=?').get(id,officeId):db.prepare('SELECT 1 FROM '+(body.scope==='agent'?'agents':'companies')+' WHERE id=?').get(id)))throw fail(400,'Hafıza kapsamı bulunamadı.');return [body.scope,id];
 }
 const metadata=(officeId=DEFAULT_OFFICE_ID)=>scoped?db.prepare('SELECT id,title,scope,scope_id,version,source_job,updated FROM memories WHERE office_id=? ORDER BY updated DESC,id').all(officeId):db.prepare('SELECT id,title,scope,scope_id,version,source_job,updated FROM memories ORDER BY updated DESC,id').all();
 function list(user,q='',officeId=DEFAULT_OFFICE_ID){admin(user);if(typeof q!=='string'||q.length>200)throw fail(400,'Geçersiz arama.');const key=q.trim().toLocaleLowerCase('tr');const rows=scoped?db.prepare('SELECT * FROM memories WHERE office_id=? ORDER BY updated DESC,id').all(officeId):db.prepare('SELECT * FROM memories ORDER BY updated DESC,id').all();return rows.filter(m=>!key||(m.title+' '+m.content).toLocaleLowerCase('tr').includes(key));}
 function save(body,user,id,officeId=DEFAULT_OFFICE_ID){admin(user);if(body.shared!==true)throw fail(400,'Ortak çalışma alanında kullanılmasına açık onay gerekli.');const title=text(body.title,100),[kind,scopeId]=scope(body,officeId);
  const old=id?(scoped?db.prepare('SELECT * FROM memories WHERE id=? AND office_id=?').get(id,officeId):db.prepare('SELECT * FROM memories WHERE id=?').get(id)):null;
  if(id&&!old)throw fail(404,'Hafıza bulunamadı.');if(old&&body.version!==old.version)throw fail(409,'Hafıza değişti. Yeniden yükleyin.');
  let content,sourceJob=null;
  if(body.sourceJob){if(old)throw fail(400,'Görevden aktarım yalnızca yeni kayıtta yapılabilir.');sourceJob=text(body.sourceJob,100);const job=scoped?db.prepare("SELECT id FROM jobs WHERE id=? AND status='completed' AND office_id=?").get(sourceJob,officeId):db.prepare("SELECT id FROM jobs WHERE id=? AND status='completed'").get(sourceJob);if(!job)throw fail(400,'Yalnızca tamamlanmış görev aktarılabilir.');const row=scoped?db.prepare("SELECT text FROM events WHERE job=? AND office_id=? AND kind IN ('deliverable.ready','agent.output') ORDER BY seq DESC LIMIT 1").get(sourceJob,officeId):db.prepare("SELECT text FROM events WHERE job=? AND kind IN ('deliverable.ready','agent.output') ORDER BY seq DESC LIMIT 1").get(sourceJob);if(!row)throw fail(400,'Görev çıktısı yok.');content='Görev çıktısı — insan tarafından ayrıca doğrulanmalıdır.\n'+row.text;}
  else content=text(body.content,MAX_BYTES);
  if(Buffer.byteLength(content,'utf8')>MAX_BYTES)throw fail(413,'Hafıza metni 8 KiB sınırını aşıyor.');
  db.exec('BEGIN IMMEDIATE');try{
   if(old){if(scoped)db.prepare('UPDATE memories SET title=?,scope=?,scope_id=?,content=?,source_job=?,version=version+1,updated=? WHERE id=? AND office_id=?').run(title,kind,scopeId,content,sourceJob,Date.now(),id,officeId);else db.prepare('UPDATE memories SET title=?,scope=?,scope_id=?,content=?,source_job=?,version=version+1,updated=? WHERE id=?').run(title,kind,scopeId,content,sourceJob,Date.now(),id);}
   else{const count=scoped?db.prepare('SELECT count(*) n FROM memories WHERE office_id=?').get(officeId).n:db.prepare('SELECT count(*) n FROM memories').get().n;if(count>=MAX)throw fail(409,'Hafıza kapasitesi dolu.');id=randomUUID();if(scoped)db.prepare('INSERT INTO memories(id,title,scope,scope_id,content,source_job,version,updated,office_id) VALUES(?,?,?,?,?,?,1,?,?)').run(id,title,kind,scopeId,content,sourceJob,Date.now(),officeId);else db.prepare('INSERT INTO memories(id,title,scope,scope_id,content,source_job,version,updated) VALUES(?,?,?,?,?,?,1,?)').run(id,title,kind,scopeId,content,sourceJob,Date.now());}
   audit(user.id,'memory.save:'+id,officeId);db.exec('COMMIT');return {id};
  }catch(e){db.exec('ROLLBACK');throw e;}
 }
 function remove(id,version,user,officeId=DEFAULT_OFFICE_ID){admin(user);db.exec('BEGIN IMMEDIATE');try{if(!(scoped?db.prepare('DELETE FROM memories WHERE id=? AND version=? AND office_id=?').run(id,version,officeId):db.prepare('DELETE FROM memories WHERE id=? AND version=?').run(id,version)).changes)throw fail(409,'Hafıza değişti veya silindi.');audit(user.id,'memory.delete:'+id,officeId);db.exec('COMMIT');}catch(e){db.exec('ROLLBACK');throw e;}}
 function resolve(items,agents,officeId=DEFAULT_OFFICE_ID){
  if(!Array.isArray(items)||items.length<1||items.length>3||new Set(items.map(i=>i?.id)).size!==items.length||items.some(i=>!i||typeof i.id!=='string'||!Number.isSafeInteger(i.version)||i.version<1)||!agents.length)throw fail(400,'En fazla 3 farklı hafıza seçin.');
  if(hasAgentOffice&&agents.some(a=>a.office_id&&a.office_id!==officeId))throw fail(403,'Hafıza seçili ofisin ekibine ait değil.');
  return items.map(i=>{const m=scoped?db.prepare('SELECT * FROM memories WHERE id=? AND version=? AND office_id=?').get(i.id,i.version,officeId):db.prepare('SELECT * FROM memories WHERE id=? AND version=?').get(i.id,i.version);if(!m)throw fail(403,'Hafıza değişti veya silindi; yeniden onay gerekli.');const allowed=m.scope==='workspace'||(m.scope==='agent'&&agents.every(a=>a.id===m.scope_id))||(m.scope==='company'&&agents.every(a=>scoped?db.prepare('SELECT 1 FROM company_members WHERE company_id=? AND agent_id=? AND office_id=?').get(m.scope_id,a.id,officeId):db.prepare('SELECT 1 FROM company_members WHERE company_id=? AND agent_id=?').get(m.scope_id,a.id)));if(!allowed)throw fail(403,'Hafıza seçili ekibin tamamına açık değil.');return m;});
 }
 function validateChoice(choice,agents,officeId=DEFAULT_OFFICE_ID){if(choice==null)return [];if(choice.confirm!==true)throw fail(400,'Hafızanın model sağlayıcılarına aktarımı için açık onay gerekli.');return resolve(choice.items,agents,officeId).map(({id,version})=>({id,version}));}
 return {metadata,list,save,remove,resolve,validateChoice};
}

function ensureJobMemoryTable(db){
 db.exec(`CREATE TABLE IF NOT EXISTS job_memories(id TEXT PRIMARY KEY,job_id TEXT NOT NULL,office_id TEXT NOT NULL,title TEXT NOT NULL,content TEXT NOT NULL,created_by TEXT,created INTEGER NOT NULL)`);
}
export function listJobMemories(db,jobId,officeId=DEFAULT_OFFICE_ID){
 ensureJobMemoryTable(db);
 return db.prepare('SELECT id,job_id,title,content,created_by,created FROM job_memories WHERE job_id=? AND office_id=? ORDER BY created DESC,id').all(text(jobId,100),officeId);
}
export function saveJobMemory(db,jobId,body,user,officeId=DEFAULT_OFFICE_ID){
 if(!user||user.role==='VIEWER')throw fail(403,'Görüntüleyici görev hafızası ekleyemez.');
 const cleanJob=text(jobId,100);
 const job=db.prepare('SELECT id FROM jobs WHERE id=? AND office_id=?').get(cleanJob,officeId);
 if(!job)throw fail(404,'Görev bulunamadı.');
 const title=text(body?.title,100),content=text(body?.content,MAX_BYTES);
 if(Buffer.byteLength(content,'utf8')>MAX_BYTES)throw fail(413,'Hafıza metni 8 KiB sınırını aşıyor.');
 ensureJobMemoryTable(db);
 const id=randomUUID(),now=Date.now();
 db.prepare('INSERT INTO job_memories(id,job_id,office_id,title,content,created_by,created) VALUES(?,?,?,?,?,?,?)').run(id,cleanJob,officeId,title,content,user.id||null,now);
 return {id,jobId:cleanJob,title,content,created:now};
}
