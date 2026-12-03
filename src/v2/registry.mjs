import {randomUUID} from 'node:crypto';
import {fail,passwordHash} from './auth.mjs';
import {DEFAULT_OFFICE_ID} from './office-migration.mjs';
import {layoutIssue} from '../../public/v2/navigation.js';
import {roomIssue} from '../../public/v2/room-geometry.js';
const clean=(v,max=80)=>{if(typeof v!=='string'||!v.trim()||v.trim().length>max)throw fail(400,'Geçersiz metin alanı.');return v.trim();};
const footprint={desk:[2,2],meeting:[4,3],plant:[1,1],sofa:[3,1],shelf:[2,1]};
function extent(o){let [w,h]=footprint[o.type];if(o.rotation===90||o.rotation===270)[w,h]=[h,w];return [w/2,h/2];}
export function saveObject(db,b,id,officeId=DEFAULT_OFFICE_ID){
 const type=clean(b.type),name=clean(b.name);if(!Object.hasOwn(footprint,type))throw fail(400,'Geçersiz obje türü.');
 const {x,z,rotation}=b;if(!Number.isInteger(x)||!Number.isInteger(z)||![0,90,180,270].includes(rotation))throw fail(400,'Geçersiz koordinat.');
 const o={type,name,x,z,rotation},[w,h]=extent(o);
 if(Math.abs(x)+w>10||Math.abs(z)+h>8||Math.abs(z)-h<1)throw fail(400,'Sınır dışı veya merkezi geçiş koridoru.');
 for(const other of db.prepare('SELECT * FROM objects WHERE office_id=? AND id<>?').all(officeId,id||'')){const [ow,oh]=extent(other);if(Math.abs(x-other.x)<w+ow+.5&&Math.abs(z-other.z)<h+oh+.5)throw fail(400,'Objeler çakışıyor.');}
 const issue=layoutIssue(db.prepare('SELECT * FROM rooms WHERE office_id=?').all(officeId),[...db.prepare('SELECT * FROM objects WHERE office_id=? AND id<>?').all(officeId,id||''),o]);if(issue)throw fail(400,issue);
 if(id){if(!db.prepare('SELECT id FROM objects WHERE id=? AND office_id=?').get(id,officeId))throw fail(404,'Obje yok.');if(type!=='desk'&&db.prepare('SELECT 1 FROM agents WHERE desk=? AND office_id=?').get(id,officeId))throw fail(409,'Atanmış masa türü değiştirilemez.');db.prepare('UPDATE objects SET type=?,name=?,x=?,z=?,rotation=? WHERE id=? AND office_id=?').run(type,name,x,z,rotation,id,officeId);}
 else {if(db.prepare('SELECT count(*) AS n FROM objects WHERE office_id=?').get(officeId).n>=40)throw fail(409,'Obje sınırı.');id=randomUUID();db.prepare('INSERT INTO objects(id,type,name,x,z,rotation,office_id) VALUES(?,?,?,?,?,?,?)').run(id,type,name,x,z,rotation,officeId);}
 return id;
}
export function saveRoom(db,b,id,officeId=DEFAULT_OFFICE_ID){
 const r={name:clean(b.name),x:b.x,z:b.z,width:b.width,depth:b.depth,doorSide:b.doorSide,doorOffset:b.doorOffset};
 const issue=roomIssue(r);if(issue)throw fail(400,issue);
 if(id&&!db.prepare('SELECT 1 FROM rooms WHERE id=? AND office_id=?').get(id,officeId))throw fail(404,'Oda yok.');
 const other=db.prepare('SELECT * FROM rooms WHERE office_id=? AND id<>?').all(officeId,id||'');
 if(other.length>=8)throw fail(409,'Oda sınırı 8.');
 const conflict=layoutIssue([...other,r],db.prepare('SELECT * FROM objects WHERE office_id=?').all(officeId));if(conflict)throw fail(400,conflict);
 if(id)db.prepare('UPDATE rooms SET name=?,x=?,z=?,width=?,depth=?,doorSide=?,doorOffset=? WHERE id=? AND office_id=?').run(r.name,r.x,r.z,r.width,r.depth,r.doorSide,r.doorOffset,id,officeId);
 else{id=randomUUID();db.prepare('INSERT INTO rooms(id,name,x,z,width,depth,doorSide,doorOffset,office_id) VALUES(?,?,?,?,?,?,?,?,?)').run(id,r.name,r.x,r.z,r.width,r.depth,r.doorSide,r.doorOffset,officeId);}
 return id;
}
export function saveAgent(db,b,id,providers,officeId=DEFAULT_OFFICE_ID){
 const name=clean(b.name),role=clean(b.role),provider=clean(b.provider),desk=clean(b.desk),department=clean(b.department);
 if(!['planner','maker','reviewer'].includes(role)||!providers.list().some(p=>p.id===provider))throw fail(400,'Geçersiz rol veya sağlayıcı.');
 if(!db.prepare("SELECT 1 FROM objects WHERE id=? AND office_id=? AND type='desk'").get(desk,officeId))throw fail(400,'Masa bulunamadı.');
 if(db.prepare('SELECT 1 FROM agents WHERE desk=? AND office_id=? AND id<>?').get(desk,officeId,id||''))throw fail(409,'Masa dolu.');
 if(id){if(!db.prepare('SELECT 1 FROM agents WHERE id=? AND office_id=?').get(id,officeId))throw fail(404,'Ajan yok.');db.prepare('UPDATE agents SET name=?,role=?,provider=?,desk=?,department=? WHERE id=? AND office_id=?').run(name,role,provider,desk,department,id,officeId);}
 else{if(db.prepare('SELECT count(*) AS n FROM agents WHERE office_id=?').get(officeId).n>=12)throw fail(409,'Ajan sınırı 12.');id=randomUUID();db.prepare('INSERT INTO agents(id,name,role,provider,desk,department,office_id) VALUES(?,?,?,?,?,?,?)').run(id,name,role,provider,desk,department,officeId);}
 return id;
}
export function createUser(db,b){
 const name=clean(b.name,60),role=clean(b.role);if(!['ADMIN','OPERATOR','VIEWER'].includes(role))throw fail(400,'Geçersiz rol.');
 if(db.prepare('SELECT 1 FROM users WHERE name=?').get(name))throw fail(409,'Kullanıcı mevcut.');
 const id=randomUUID();db.prepare('INSERT INTO users VALUES(?,?,?,?)').run(id,name,passwordHash(b.password),role);return id;
}
export function updateUser(db,b,id,actor){
 const user=db.prepare('SELECT * FROM users WHERE id=?').get(id);if(!user)throw fail(404,'Kullanıcı yok.');
 const name=clean(b.name,60),role=clean(b.role);if(!['ADMIN','OPERATOR','VIEWER'].includes(role))throw fail(400,'Geçersiz rol.');
 if(id===actor&&role!=='ADMIN')throw fail(409,'Kendi yönetici yetkinizi kaldıramazsınız.');
 if(db.prepare('SELECT 1 FROM users WHERE name=? AND id<>?').get(name,id))throw fail(409,'Kullanıcı adı mevcut.');
 const password=b.password?passwordHash(b.password):user.password;
 db.exec('BEGIN');try{db.prepare('UPDATE users SET name=?,role=?,password=? WHERE id=?').run(name,role,password,id);if(name!==user.name||password!==user.password||role!==user.role)db.prepare('DELETE FROM sessions WHERE user_id=?').run(id);db.exec('COMMIT');}catch(e){db.exec('ROLLBACK');throw e;}
 return id;
}
export function remove(db,type,id,actor,officeId=DEFAULT_OFFICE_ID){
 if(type==='objects'&&db.prepare('SELECT 1 FROM agents WHERE desk=? AND office_id=?').get(id,officeId))throw fail(409,'Masa kullanımda.');
 if(type==='rooms'&&db.prepare('SELECT 1 FROM agents WHERE room_id=? AND office_id=?').get(id,officeId))throw fail(409,'Oda kullanımda.');
 if(type==='agents'&&db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='project_agents'").get()&&db.prepare('SELECT 1 FROM project_agents WHERE agent_id=? AND office_id=?').get(id,officeId))throw fail(409,'Ajan projede kullanılıyor.');
 if(type==='users'&&id===actor)throw fail(409,'Kendi hesabınızı silemezsiniz.');
 const table={objects:'objects',rooms:'rooms',agents:'agents',users:'users'}[type];if(!table)throw fail(404,'Geçersiz işlem.');
 if(type==='users'){if(!db.prepare('DELETE FROM users WHERE id=?').run(id).changes)throw fail(404,'Kayıt yok.');return;}
 if(!db.prepare('DELETE FROM '+table+' WHERE id=? AND office_id=?').run(id,officeId).changes)throw fail(404,'Kayıt yok.');
}
