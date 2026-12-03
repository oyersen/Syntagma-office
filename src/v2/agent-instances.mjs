import {randomUUID} from 'node:crypto';
import {fail} from './auth.mjs';

const clean=(value,max,label)=>{if(typeof value!=='string'||!value.trim()||value.trim().length>max||/[\x00-\x1f\x7f]/.test(value))throw fail(400,label+' geçersiz.');return value.trim();};
const instruction=value=>{if(typeof value!=='string'||Buffer.byteLength(value,'utf8')>8192||/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/.test(value)||/-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----|\b(?:api[_-]?key|secret|password|token)\s*[:=]\s*\S+/i.test(value))throw fail(400,'Genel talimat geçersiz.');return value;};

export function createAgentInstances(db,providers,{isBusy=()=>false}={}){
 const admin=user=>{if(user?.role!=='ADMIN')throw fail(403,'Admin yetkisi gerekli.');};
 const available=id=>{if(isBusy()||(id&&db.prepare("SELECT 1 FROM job_agent_snapshots s JOIN jobs j ON j.id=s.job WHERE s.agent_id=? AND j.status IN ('queued','running') LIMIT 1").get(id)))throw fail(409,'Aktif görev sırasında ajan profili değiştirilemez.');};
 const audit=(user,action,office)=>db.prepare('INSERT INTO audit(actor,action,created,office_id) VALUES(?,?,?,?)').run(user.id,action,Date.now(),office);
 const get=(id,office)=>{const row=db.prepare('SELECT * FROM agents WHERE id=? AND office_id=?').get(id,office);if(!row)throw fail(404,'Instance yok.');return row;};
 const office=id=>{const row=db.prepare('SELECT status FROM offices WHERE id=?').get(id);if(!row)throw fail(404,'Ofis yok.');if(row.status!=='active')throw fail(409,'Arşivlenmiş ofis salt okunur.');};
 const desk=(id,officeId)=>{if(!db.prepare("SELECT 1 FROM objects WHERE id=? AND office_id=? AND type='desk'").get(id,officeId))throw fail(400,'Masa aynı ofiste bulunmalı.');if(db.prepare('SELECT 1 FROM agents WHERE desk=? AND office_id=?').get(id,officeId))throw fail(409,'Masa dolu.');};
 const room=(id,officeId)=>{if(id!==null&&!db.prepare('SELECT 1 FROM rooms WHERE id=? AND office_id=?').get(id,officeId))throw fail(400,'Oda aynı ofiste bulunmalı.');};
 const company=(id,officeId)=>{if(id!==null&&!db.prepare('SELECT 1 FROM companies WHERE id=? AND office_id=?').get(id,officeId))throw fail(400,'Şirket aynı ofiste bulunmalı.');};
 const version=(id,n)=>{const row=db.prepare('SELECT p.status,p.current_version,v.* FROM agent_prototypes p JOIN agent_prototype_versions v ON v.prototype_id=p.id WHERE p.id=? AND v.version=?').get(id,n);if(!row)throw fail(404,'Prototip sürümü yok.');return row;};
 const profile=(body,current)=>{
  const name=clean(body.name??current.name,80,'Ad'),role=clean(body.role??current.role,40,'Rol'),provider=clean(body.provider??current.provider,80,'Sağlayıcı'),department=clean(body.department??current.department,80,'Bölüm');
  if(!['planner','maker','reviewer'].includes(role)||!providers.list().some(p=>p.id===provider))throw fail(400,'Rol veya sağlayıcı geçersiz.');
  return {name,role,provider,department,instructions:instruction(body.instructions??current.instructions)};
 };
 function list(user,officeId='default'){admin(user);return db.prepare('SELECT a.*,m.company_id FROM agents a LEFT JOIN company_members m ON m.agent_id=a.id WHERE a.office_id=? ORDER BY a.id').all(officeId);}
 function detail(id,user,officeId='default'){admin(user);const agent=get(id,officeId),member=db.prepare('SELECT company_id,title,brief FROM company_members WHERE agent_id=? AND office_id=?').get(id,officeId);return {...agent,company:member??null};}
 function create(body,user,officeId='default'){
  admin(user);available();office(officeId);
  if(!body||typeof body!=='object'||Object.keys(body).some(k=>!['prototypeId','prototypeVersion','desk','roomId','companyId','companyTitle','companyBrief'].includes(k)))throw fail(400,'Instance alanları geçersiz.');
  if(typeof body.prototypeId!=='string'||!body.prototypeId||!Number.isSafeInteger(body.prototypeVersion)||body.prototypeVersion<1)throw fail(400,'Prototip bağlantısı geçersiz.');
  const proto=version(body.prototypeId,body.prototypeVersion);if(proto.status!=='active')throw fail(409,'Arşivli prototipten instance oluşturulamaz.');
  if(!providers.list().some(p=>p.id===proto.default_provider))throw fail(409,'Prototip sağlayıcısı mevcut değil.');
  const deskId=clean(body.desk,80,'Masa'),roomId=body.roomId??null,companyId=body.companyId??null;
  desk(deskId,officeId);room(roomId,officeId);company(companyId,officeId);
  if(db.prepare('SELECT count(*) n FROM agents WHERE office_id=?').get(officeId).n>=12)throw fail(409,'Ofiste ajan sınırı 12.');
  const id=randomUUID();db.exec('BEGIN IMMEDIATE');try{
   db.prepare('INSERT INTO agents(id,name,role,provider,desk,department,office_id,prototype_id,prototype_version,room_id,instructions,profile_revision) VALUES(?,?,?,?,?,?,?,?,?,?,?,1)').run(id,proto.name,proto.default_role,proto.default_provider,deskId,proto.default_department,officeId,body.prototypeId,body.prototypeVersion,roomId,proto.instructions);
   if(companyId)db.prepare('INSERT INTO company_members(company_id,agent_id,title,brief,position,office_id) VALUES(?,?,?,?,?,?)').run(companyId,id,clean(body.companyTitle,80,'Şirket unvanı'),instruction(body.companyBrief??''),db.prepare('SELECT COALESCE(MAX(position),-1)+1 n FROM company_members WHERE company_id=?').get(companyId).n,officeId);
   audit(user,'instance.create:'+id,officeId);db.exec('COMMIT');return {id,profileRevision:1};
  }catch(e){db.exec('ROLLBACK');throw e;}
 }
 function edit(id,body,user,officeId='default'){
  admin(user);available(id);office(officeId);const old=get(id,officeId);
  if(!body||typeof body!=='object'||Object.keys(body).some(k=>!['expectedRevision','name','role','provider','department','instructions','desk','roomId','companyId','companyTitle','companyBrief'].includes(k)))throw fail(400,'Instance alanları geçersiz.');
  if(body.expectedRevision!==old.profile_revision)throw fail(409,'Instance profili değişti.');
  const p=profile(body,old),deskId=body.desk===undefined?old.desk:clean(body.desk,80,'Masa'),roomId=body.roomId===undefined?old.room_id:body.roomId;
  if(deskId!==old.desk)desk(deskId,officeId);room(roomId,officeId);
  const member=db.prepare('SELECT * FROM company_members WHERE agent_id=?').get(id),companyId=body.companyId===undefined?member?.company_id??null:body.companyId;
  company(companyId,officeId);
  db.exec('BEGIN IMMEDIATE');try{
   const updated=db.prepare('UPDATE agents SET name=?,role=?,provider=?,department=?,instructions=?,desk=?,room_id=?,profile_revision=profile_revision+1 WHERE id=? AND office_id=? AND profile_revision=?').run(p.name,p.role,p.provider,p.department,p.instructions,deskId,roomId,id,officeId,old.profile_revision);
   if(updated.changes!==1)throw fail(409,'Instance profili değişti.');
   if(body.companyId!==undefined){db.prepare('DELETE FROM company_members WHERE agent_id=?').run(id);if(companyId)db.prepare('INSERT INTO company_members(company_id,agent_id,title,brief,position,office_id) VALUES(?,?,?,?,?,?)').run(companyId,id,clean(body.companyTitle??member?.title,80,'Şirket unvanı'),instruction(body.companyBrief??member?.brief??''),db.prepare('SELECT COALESCE(MAX(position),-1)+1 n FROM company_members WHERE company_id=?').get(companyId).n,officeId);}
   audit(user,'instance.edit:'+id,officeId);db.exec('COMMIT');return {id,profileRevision:old.profile_revision+1};
  }catch(e){db.exec('ROLLBACK');throw e;}
 }
 function apply(id,body,user,officeId='default'){
  admin(user);available(id);office(officeId);const old=get(id,officeId);
  if(!body||typeof body!=='object'||Object.keys(body).some(k=>!['expectedRevision','expectedPrototypeVersion','targetVersion'].includes(k))||!Number.isSafeInteger(body.targetVersion))throw fail(400,'Sürüm uygulama alanları geçersiz.');
  if(body.expectedRevision!==old.profile_revision||body.expectedPrototypeVersion!==old.prototype_version)throw fail(409,'Instance profili veya sürümü değişti.');
  const target=version(old.prototype_id,body.targetVersion);if(target.status!=='active'||target.version<=old.prototype_version||target.version!==target.current_version)throw fail(409,'Uygulanabilir yeni prototip sürümü yok.');
  if(!providers.list().some(p=>p.id===target.default_provider))throw fail(409,'Hedef sağlayıcı mevcut değil.');
  db.exec('BEGIN IMMEDIATE');try{
   const updated=db.prepare('UPDATE agents SET prototype_version=?,name=?,role=?,provider=?,department=?,instructions=?,profile_revision=profile_revision+1 WHERE id=? AND office_id=? AND prototype_version=? AND profile_revision=?').run(target.version,target.name,target.default_role,target.default_provider,target.default_department,target.instructions,id,officeId,old.prototype_version,old.profile_revision);
   if(updated.changes!==1)throw fail(409,'Instance profili değişti.');
   audit(user,'instance.apply:'+id+':'+target.version,officeId);db.exec('COMMIT');return {id,prototypeVersion:target.version,profileRevision:old.profile_revision+1};
  }catch(e){db.exec('ROLLBACK');throw e;}
 }
 return {list,detail,create,edit,apply};
}
