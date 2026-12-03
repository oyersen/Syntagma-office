import {randomUUID} from 'node:crypto';
import {fail} from './auth.mjs';
import {DEFAULT_OFFICE_ID} from './office-migration.mjs';

const idPattern=/^(?:default|[a-f0-9-]{36})$/;
const deepFreeze=value=>{if(value&&typeof value==='object'){Object.freeze(value);for(const child of Object.values(value))deepFreeze(child);}return value;};
export const OFFICE_SCHEMA=deepFreeze({
 bounds:{width:20,depth:16,minX:-10,maxX:10,minZ:-8,maxZ:8},
 corridor:{axis:'z',min:-1,max:1},
 capacity:{maxObjects:40,maxRooms:8,maxAgents:12}
});
export function officeSchema(office){return office?.status==='active'?OFFICE_SCHEMA:null;}
const dataTables=['rooms','objects','agents','companies','projects','jobs','memories','research_grants','company_members','job_contracts','project_tasks','project_runs','project_docs','artifacts','mcp_presets','mcp_runs','execution_presets','execution_runs','events','usage_log'];
const unsupportedSql=dataTables.map(t=>`SELECT 1 FROM ${t} WHERE office_id<>'default'`).join(' UNION ALL ');
const unsupportedStatements=new WeakMap();
export function assertScopedDataReady(db){
 let statement=unsupportedStatements.get(db);if(!statement){statement=db.prepare('SELECT 1 FROM ('+unsupportedSql+') LIMIT 1');unsupportedStatements.set(db,statement);}
 if(statement.get())throw fail(409,'İkinci ofis veri yolu kapsamlandırılmadan açılamaz.');
}
export function resolveOffice(db,req,body={},write=false){
 const values=new URL(req.url,'http://localhost').searchParams.getAll('officeId');
 if(values.length>1)throw fail(400,'Çelişkili officeId.');
 const hasBody=Object.hasOwn(body,'officeId');
 if(hasBody&&(typeof body.officeId!=='string'||!idPattern.test(body.officeId)))throw fail(400,'Geçersiz officeId.');
 if(values.length&&!idPattern.test(values[0]))throw fail(400,'Geçersiz officeId.');
 if(values.length&&hasBody&&values[0]!==body.officeId)throw fail(400,'Çelişkili officeId.');
 const id=values[0]??(hasBody?body.officeId:DEFAULT_OFFICE_ID);
 const office=db.prepare('SELECT id,name,status,created_at,archived_at FROM offices WHERE id=?').get(id);
 if(!office)throw fail(404,'Ofis yok.');
 if(write&&office.status!=='active')throw fail(409,'Arşivlenmiş ofis salt okunur.');
 return {id,office};
}

export function officeCatalog(db){return db.prepare('SELECT id,name,status,created_at,archived_at FROM offices ORDER BY created_at,id').all().map(office=>({...office,schema:officeSchema(office)}));}
export function createOffice(db,body,user){
 if(user.role!=='ADMIN')throw fail(403,'Admin yetkisi gerekli.');
 const name=body.name;
 if(typeof name!=='string'||!name.trim()||name.length>80)throw fail(400,'Ofis adı gerekli.');
 const id=randomUUID();db.exec('BEGIN IMMEDIATE');
 try{db.prepare('INSERT INTO offices(id,name,status,created_at,archived_at) VALUES(?,?,?, ?,NULL)').run(id,name.trim(),'active',Date.now());db.prepare('INSERT INTO audit(actor,action,created,office_id) VALUES(?,?,?,?)').run(user.id,'office.create:'+id,Date.now(),id);db.exec('COMMIT');return {id};}
 catch(e){db.exec('ROLLBACK');throw e;}
}
export function setOfficeStatus(db,id,status,user){
 if(user.role!=='ADMIN')throw fail(403,'Admin yetkisi gerekli.');
 if(!idPattern.test(id)||!['active','archived'].includes(status))throw fail(400,'Ofis durumu geçersiz.');
 const office=db.prepare('SELECT id,status FROM offices WHERE id=?').get(id);
 if(!office)throw fail(404,'Ofis yok.');
 if(id===DEFAULT_OFFICE_ID&&status!=='active')throw fail(409,'Varsayılan ofis arşivlenemez.');
 if(office.status===status)return {id,status};
 if(status==='archived'&&db.prepare("SELECT 1 FROM jobs WHERE office_id=? AND status IN ('queued','running') LIMIT 1").get(id))throw fail(409,'Etkin işi olan ofis arşivlenemez.');
 db.exec('BEGIN IMMEDIATE');
 try{db.prepare('UPDATE offices SET status=?,archived_at=? WHERE id=?').run(status,status==='archived'?Date.now():null,id);db.prepare('INSERT INTO audit(actor,action,created,office_id) VALUES(?,?,?,?)').run(user.id,'office.'+status+':'+id,Date.now(),id);db.exec('COMMIT');return {id,status};}
 catch(e){db.exec('ROLLBACK');throw e;}
}
