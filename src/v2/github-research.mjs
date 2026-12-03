import {createHash} from 'node:crypto';
import {fail} from './auth.mjs';
const MAX_FILE=16384,MAX_RESPONSE=65536,DEFAULT_OFFICE_ID='default';
export function validateSource(s){
 if(!s||typeof s!=='object'||Array.isArray(s))throw fail(400,'GitHub kaynak bilgisi gerekli.');
 const {repo,path,ref}=s;
 if(typeof repo!=='string'||!/^[A-Za-z0-9-]{1,39}\/[A-Za-z0-9_.-]{1,100}$/.test(repo)||['.','..'].includes(repo.split('/')[1]))throw fail(400,'Geçersiz repository.');
 if(typeof path!=='string'||path.length>200||!path.split('/').every(p=>/^[A-Za-z0-9_-][A-Za-z0-9_.-]*$/.test(p))||!(/\.(md|txt|js|mjs|cjs|ts|tsx|jsx|py|json|css|html|go|rs|java|cs|sql)$/i.test(path)))throw fail(400,'Yalnızca izinli metin/kod dosyaları.');
 if(typeof ref!=='string'||!/^[a-f0-9]{40}$/.test(ref))throw fail(400,'40 karakterli commit SHA gerekli.');
 return {repo:repo.toLowerCase(),path,ref};
}
export async function readPublicSource(source,request=fetch){
 const s=validateSource(source),url='https://api.github.com/repos/'+s.repo+'/contents/'+s.path.split('/').map(encodeURIComponent).join('/')+'?ref='+s.ref;
 let response;try{response=await request(url,{method:'GET',redirect:'error',credentials:'omit',headers:{Accept:'application/vnd.github+json','User-Agent':'SYNTAGMA-Research'},signal:AbortSignal.timeout(12000)});}catch{throw fail(502,'GitHub bağlantısı başarısız.');}
 if(!response.ok){await response.body?.cancel().catch(()=>{});throw fail(502,'GitHub kaynak isteği başarısız: HTTP '+response.status);}
 let raw;try{const reader=response.body.getReader(),chunks=[];let size=0;try{for(;;){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>MAX_RESPONSE){await reader.cancel();throw Error();}chunks.push(Buffer.from(value));}}finally{reader.releaseLock();}raw=JSON.parse(Buffer.concat(chunks).toString('utf8'));}catch{throw fail(502,'GitHub yanıtı geçersiz veya çok büyük.');}
 if(raw?.type!=='file'||raw.path!==s.path||raw.encoding!=='base64'||!Number.isInteger(raw.size)||raw.size<1||raw.size>MAX_FILE||typeof raw.content!=='string'||raw.submodule_git_url||raw.target)throw fail(422,'Kaynak desteklenen bir metin dosyası değil veya boyut sınırı aşıldı.');
 const encoded=raw.content.replace(/\s/g,'');const bytes=Buffer.from(encoded,'base64');
 const blob=createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');
 if(bytes.length!==raw.size||bytes.toString('base64')!==encoded||blob!==raw.sha)throw fail(502,'GitHub dosya bütünlüğü doğrulanamadı.');
 let content;try{content=new TextDecoder('utf-8',{fatal:true}).decode(bytes);if(content.includes('\0'))throw Error();}catch{throw fail(422,'Kaynak UTF-8 metin değil.');}
 return {...s,blob,bytes:bytes.length,url:'https://github.com/'+s.repo+'/blob/'+s.ref+'/'+s.path.split('/').map(encodeURIComponent).join('/'),content};
}
export function createResearch(db,request=fetch){
 const scoped=!!db.prepare("SELECT 1 FROM pragma_table_info('research_grants') WHERE name='office_id'").get();
 const hasAgentOffice=!!db.prepare("SELECT 1 FROM pragma_table_info('agents') WHERE name='office_id'").get();
 const hasAuditOffice=!!db.prepare("SELECT 1 FROM pragma_table_info('audit') WHERE name='office_id'").get();
 const list=(officeId=DEFAULT_OFFICE_ID)=>scoped?db.prepare('SELECT agent_id,repo,path,ref FROM research_grants WHERE office_id=? ORDER BY agent_id').all(officeId):db.prepare('SELECT agent_id,repo,path,ref FROM research_grants ORDER BY agent_id').all();
 function setGrant(body,user,officeId=DEFAULT_OFFICE_ID){
  if(user?.role!=='ADMIN')throw fail(403,'Admin yetkisi gerekli.');
  if(typeof body?.agentId!=='string'||!(hasAgentOffice?db.prepare('SELECT 1 FROM agents WHERE id=? AND office_id=?').get(body.agentId,officeId):db.prepare('SELECT 1 FROM agents WHERE id=?').get(body.agentId)))throw fail(400,'Ajan bulunamadı.');
  if(typeof body.enabled!=='boolean')throw fail(400,'Geçersiz izin.');
  const source=body.enabled?validateSource(body.source):null;
  db.exec('BEGIN IMMEDIATE');try{
   if(source){
    if(scoped)db.prepare('INSERT INTO research_grants(agent_id,repo,path,ref,office_id) VALUES(?,?,?,?,?) ON CONFLICT(agent_id) DO UPDATE SET repo=excluded.repo,path=excluded.path,ref=excluded.ref').run(body.agentId,source.repo,source.path,source.ref,officeId);
    else db.prepare('INSERT INTO research_grants(agent_id,repo,path,ref) VALUES(?,?,?,?) ON CONFLICT(agent_id) DO UPDATE SET repo=excluded.repo,path=excluded.path,ref=excluded.ref').run(body.agentId,source.repo,source.path,source.ref);
   }else{
    if(scoped)db.prepare('DELETE FROM research_grants WHERE agent_id=? AND office_id=?').run(body.agentId,officeId);
    else db.prepare('DELETE FROM research_grants WHERE agent_id=?').run(body.agentId);
   }
   const action='research.grant:'+body.agentId+':'+(source?JSON.stringify(source):'revoked');
   if(hasAuditOffice)db.prepare('INSERT INTO audit(actor,action,created,office_id) VALUES(?,?,?,?)').run(user.id,action,Date.now(),officeId);
   else db.prepare('INSERT INTO audit(actor,action,created) VALUES(?,?,?)').run(user.id,action,Date.now());
   db.exec('COMMIT');
  }catch(e){db.exec('ROLLBACK');throw e;}
  return list(officeId);
 }
 function authorize(source,agents,officeId=DEFAULT_OFFICE_ID){
  const s=validateSource(source);
  if(hasAgentOffice&&agents.some(a=>a.office_id&&a.office_id!==officeId))throw fail(403,'Seçili ajanlar başka ofise ait.');
  if(!agents.length||agents.some(a=>!(scoped?db.prepare('SELECT 1 FROM research_grants WHERE agent_id=? AND repo=? AND path=? AND ref=? AND office_id=?').get(a.id,s.repo,s.path,s.ref,officeId):db.prepare('SELECT 1 FROM research_grants WHERE agent_id=? AND repo=? AND path=? AND ref=?').get(a.id,s.repo,s.path,s.ref))))throw fail(403,'Seçili tüm ajanlara bu kesin kaynak için izin verilmeli.');
  return s;
 }
 function validateChoice(choice,agents,officeId=DEFAULT_OFFICE_ID){if(choice===undefined||choice===null)return null;if(choice.confirm!==true)throw fail(400,'Kaynağın seçili model sağlayıcılarına aktarımı için açık onay gerekli.');return authorize(choice.source,agents,officeId);}
 async function read(source,agents,officeId=DEFAULT_OFFICE_ID){authorize(source,agents,officeId);const result=await readPublicSource(source,request);authorize(source,agents,officeId);return result;}
 return {list,setGrant,authorize,validateChoice,read};
}
