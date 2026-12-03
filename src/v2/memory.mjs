import {randomUUID} from 'node:crypto';
import {fail} from './auth.mjs';
const MAX=200, MAX_BYTES=8192;
const admin=u=>{if(u?.role!=='ADMIN')throw fail(403,'Admin yetkisi gerekli.');};
const text=(v,max)=>{if(typeof v!=='string'||!v.trim()||v.trim().length>max)throw fail(400,'Geçersiz metin alanı.');return v.trim();};
export function createMemory(db){
 const scoped=!!db.prepare("SELECT 1 FROM pragma_table_info('agents') WHERE name='office_id'").get();
 function scope(body){
  if(!['workspace','agent','company'].includes(body.scope))throw fail(400,'Geçersiz hafıza kapsamı.');
  const id=body.scope==='workspace'?null:text(body.scopeId,100);
  if(id&&!(scoped?db.prepare('SELECT 1 FROM '+(body.scope==='agent'?'agents':'companies')+' WHERE id=? AND office_id=?').get(id,'default'):db.prepare('SELECT 1 FROM '+(body.scope==='agent'?'agents':'companies')+' WHERE id=?').get(id)))throw fail(400,'Hafıza kapsamı bulunamadı.');return [body.scope,id];
 }
 const metadata=()=>db.prepare('SELECT id,title,scope,scope_id,version,source_job,updated FROM memories ORDER BY updated DESC,id').all();
 function list(user,q=''){admin(user);if(typeof q!=='string'||q.length>200)throw fail(400,'Geçersiz arama.');const key=q.trim().toLocaleLowerCase('tr');return db.prepare('SELECT * FROM memories ORDER BY updated DESC,id').all().filter(m=>!key||(m.title+' '+m.content).toLocaleLowerCase('tr').includes(key));}
 function save(body,user,id){admin(user);if(body.shared!==true)throw fail(400,'Ortak çalışma alanında kullanılmasına açık onay gerekli.');const title=text(body.title,100),[kind,scopeId]=scope(body);
  const old=id?db.prepare('SELECT * FROM memories WHERE id=?').get(id):null;
  if(id&&!old)throw fail(404,'Hafıza bulunamadı.');if(old&&body.version!==old.version)throw fail(409,'Hafıza değişti. Yeniden yükleyin.');
  let content,sourceJob=null;
  if(body.sourceJob){if(old)throw fail(400,'Görevden aktarım yalnızca yeni kayıtta yapılabilir.');sourceJob=text(body.sourceJob,100);const job=db.prepare("SELECT id FROM jobs WHERE id=? AND status='completed'").get(sourceJob);if(!job)throw fail(400,'Yalnızca tamamlanmış görev aktarılabilir.');const row=db.prepare("SELECT text FROM events WHERE job=? AND kind IN ('deliverable.ready','agent.output') ORDER BY seq DESC LIMIT 1").get(sourceJob);if(!row)throw fail(400,'Görev çıktısı yok.');content='Görev çıktısı — insan tarafından ayrıca doğrulanmalıdır.\n'+row.text;}
  else content=text(body.content,MAX_BYTES);
  if(Buffer.byteLength(content,'utf8')>MAX_BYTES)throw fail(413,'Hafıza metni 8 KiB sınırını aşıyor.');
  db.exec('BEGIN IMMEDIATE');try{
   if(old){db.prepare('UPDATE memories SET title=?,scope=?,scope_id=?,content=?,source_job=?,version=version+1,updated=? WHERE id=?').run(title,kind,scopeId,content,sourceJob,Date.now(),id);}
   else{if(db.prepare('SELECT count(*) n FROM memories').get().n>=MAX)throw fail(409,'Hafıza kapasitesi dolu.');id=randomUUID();db.prepare('INSERT INTO memories(id,title,scope,scope_id,content,source_job,version,updated) VALUES(?,?,?,?,?,?,1,?)').run(id,title,kind,scopeId,content,sourceJob,Date.now());}
   db.prepare('INSERT INTO audit(actor,action,created) VALUES(?,?,?)').run(user.id,'memory.save:'+id,Date.now());db.exec('COMMIT');return {id};
  }catch(e){db.exec('ROLLBACK');throw e;}
 }
 function remove(id,version,user){admin(user);db.exec('BEGIN IMMEDIATE');try{if(!db.prepare('DELETE FROM memories WHERE id=? AND version=?').run(id,version).changes)throw fail(409,'Hafıza değişti veya silindi.');db.prepare('INSERT INTO audit(actor,action,created) VALUES(?,?,?)').run(user.id,'memory.delete:'+id,Date.now());db.exec('COMMIT');}catch(e){db.exec('ROLLBACK');throw e;}}
 function resolve(items,agents){
  if(!Array.isArray(items)||items.length<1||items.length>3||new Set(items.map(i=>i?.id)).size!==items.length||items.some(i=>!i||typeof i.id!=='string'||!Number.isSafeInteger(i.version)||i.version<1)||!agents.length)throw fail(400,'En fazla 3 farklı hafıza seçin.');
  return items.map(i=>{const m=db.prepare('SELECT * FROM memories WHERE id=? AND version=?').get(i.id,i.version);if(!m)throw fail(403,'Hafıza değişti veya silindi; yeniden onay gerekli.');const allowed=m.scope==='workspace'||(m.scope==='agent'&&agents.every(a=>a.id===m.scope_id))||(m.scope==='company'&&agents.every(a=>db.prepare('SELECT 1 FROM company_members WHERE company_id=? AND agent_id=?').get(m.scope_id,a.id)));if(!allowed)throw fail(403,'Hafıza seçili ekibin tamamına açık değil.');return m;});
 }
 function validateChoice(choice,agents){if(choice==null)return [];if(choice.confirm!==true)throw fail(400,'Hafızanın model sağlayıcılarına aktarımı için açık onay gerekli.');return resolve(choice.items,agents).map(({id,version})=>({id,version}));}
 return {metadata,list,save,remove,resolve,validateChoice};
}
