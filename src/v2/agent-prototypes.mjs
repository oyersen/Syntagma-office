import {randomUUID} from 'node:crypto';
import {fail} from './auth.mjs';

const clean=(value,max,label)=>{
 if(typeof value!=='string'||!value.trim()||value.length>max||/[\x00-\x1f\x7f]/.test(value))throw fail(400,label+' geçersiz.');
 return value.trim();
};
function profile(body,providers,revision=false){
 if(!body||typeof body!=='object'||Object.keys(body).some(key=>!['name','role','provider','department','instructions',...(revision?['expectedVersion']:[])].includes(key)))throw fail(400,'Prototip alanları geçersiz.');
 const name=clean(body.name,80,'Prototip adı');
 const role=clean(body.role,40,'Rol');if(!['planner','maker','reviewer'].includes(role))throw fail(400,'Rol geçersiz.');
 const provider=clean(body.provider,80,'Sağlayıcı');if(!providers.list().some(p=>p.id===provider))throw fail(400,'Sağlayıcı geçersiz.');
 const department=clean(body.department,80,'Bölüm');
 const instructions=body.instructions??'';
 if(typeof instructions!=='string'||Buffer.byteLength(instructions,'utf8')>8192||/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/.test(instructions)||/-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----|\b(?:api[_-]?key|secret|password|token)\s*[:=]\s*\S+/i.test(instructions))throw fail(400,'Genel talimat geçersiz veya gizli bilgi içeriyor.');
 return {name,role,provider,department,instructions};
}
export function createAgentPrototypes(db,providers){
 const admin=user=>{if(user?.role!=='ADMIN')throw fail(403,'Admin yetkisi gerekli.');};
 const get=id=>db.prepare('SELECT * FROM agent_prototypes WHERE id=?').get(id);
 const audit=(actor,action)=>db.prepare('INSERT INTO audit(actor,action,created) VALUES(?,?,?)').run(actor,action,Date.now());
 function list(user){admin(user);return db.prepare(`SELECT p.id,p.current_version,p.status,p.created_at,p.archived_at,v.name,v.default_role AS role,v.default_provider AS provider,v.default_department AS department FROM agent_prototypes p JOIN agent_prototype_versions v ON v.prototype_id=p.id AND v.version=p.current_version ORDER BY p.created_at,p.id`).all();}
 function detail(id,user){admin(user);const row=get(id);if(!row)throw fail(404,'Prototip yok.');return {...row,versions:db.prepare('SELECT version,name,default_role AS role,default_provider AS provider,default_department AS department,instructions,created_at FROM agent_prototype_versions WHERE prototype_id=? ORDER BY version').all(id),linkedAgents:db.prepare('SELECT a.id,a.name,b.version FROM agent_prototype_bindings b JOIN agents a ON a.id=b.agent_id WHERE b.prototype_id=? ORDER BY a.id').all(id)};}
 function create(body,user){
  admin(user);const p=profile(body,providers),id=randomUUID(),now=Date.now();
  db.exec('BEGIN IMMEDIATE');try{db.prepare("INSERT INTO agent_prototypes(id,current_version,status,created_at,archived_at) VALUES(?,1,'active',?,NULL)").run(id,now);db.prepare('INSERT INTO agent_prototype_versions(prototype_id,version,name,default_role,default_provider,default_department,instructions,created_at) VALUES(?,1,?,?,?,?,?,?)').run(id,p.name,p.role,p.provider,p.department,p.instructions,now);audit(user.id,'prototype.create:'+id);db.exec('COMMIT');return {id,version:1};}catch(e){db.exec('ROLLBACK');throw e;}
 }
 function revise(id,body,user){
  admin(user);const row=get(id);if(!row)throw fail(404,'Prototip yok.');if(row.status!=='active')throw fail(409,'Arşivli prototip değiştirilemez.');if(body?.expectedVersion!==row.current_version)throw fail(409,'Prototip sürümü değişti.');const p=profile(body,providers,true),version=row.current_version+1,now=Date.now();
  db.exec('BEGIN IMMEDIATE');try{db.prepare('INSERT INTO agent_prototype_versions(prototype_id,version,name,default_role,default_provider,default_department,instructions,created_at) VALUES(?,?,?,?,?,?,?,?)').run(id,version,p.name,p.role,p.provider,p.department,p.instructions,now);db.prepare('UPDATE agent_prototypes SET current_version=? WHERE id=? AND current_version=?').run(version,id,row.current_version);audit(user.id,'prototype.version:'+id+':'+version);db.exec('COMMIT');return {id,version};}catch(e){db.exec('ROLLBACK');throw e;}
 }
 function archive(id,user){
  admin(user);const row=get(id);if(!row)throw fail(404,'Prototip yok.');if(row.status==='archived')return {id,status:'archived'};
  db.exec('BEGIN IMMEDIATE');try{db.prepare("UPDATE agent_prototypes SET status='archived',archived_at=? WHERE id=? AND status='active'").run(Date.now(),id);audit(user.id,'prototype.archive:'+id);db.exec('COMMIT');return {id,status:'archived'};}catch(e){db.exec('ROLLBACK');throw e;}
 }
 return {list,detail,create,revise,archive};
}
