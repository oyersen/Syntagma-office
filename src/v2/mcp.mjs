import {randomUUID,createHash} from 'node:crypto';
import {fail} from './auth.mjs';
const VERSION='2026-07-28',NAME=/^[A-Za-z0-9_.-]{1,128}$/,DEFAULT_OFFICE_ID='default';
const obj=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const admin=u=>{if(u?.role!=='ADMIN')throw fail(403,'Admin yetkisi gerekli.');};
const canonical=x=>Array.isArray(x)?'['+x.map(canonical).join(',')+']':obj(x)?'{'+Object.keys(x).sort().map(k=>JSON.stringify(k)+':'+canonical(x[k])).join(',')+'}':JSON.stringify(x);
const hash=x=>createHash('sha256').update(canonical(x)).digest('hex');
export function endpointConfig(raw='[]'){
 let rows;try{rows=JSON.parse(raw);}catch{throw Error('SYNTAGMA_MCP_ENDPOINTS JSON geçersiz.');}
 if(!Array.isArray(rows)||rows.length>8)throw Error('En fazla 8 MCP sunucusu.');const seen=new Set();
 return rows.map(s=>{if(!obj(s)||typeof s.id!=='string'||!NAME.test(s.id)||seen.has(s.id)||typeof s.url!=='string'||!/^http:\/\/127\.0\.0\.1:[1-9][0-9]{0,4}\/mcp$/.test(s.url)||!Array.isArray(s.tools)||s.tools.length<1||s.tools.length>20||s.tools.some(n=>typeof n!=='string'||!NAME.test(n))||new Set(s.tools).size!==s.tools.length)throw Error('MCP sunucu tanımı geçersiz.');const u=new URL(s.url);if(!u.port)throw Error('MCP portu açıkça belirtilmeli.');seen.add(s.id);return {id:s.id,url:s.url,tools:s.tools};});
}
async function rpc(server,method,params,request){
 const id=randomUUID(),headers={'Content-Type':'application/json',Accept:'application/json, text/event-stream','MCP-Protocol-Version':VERSION,'Mcp-Method':method};if(method==='tools/call')headers['Mcp-Name']=params.name;
 const body={jsonrpc:'2.0',id,method,params:{...params,_meta:{'io.modelcontextprotocol/protocolVersion':VERSION,'io.modelcontextprotocol/clientInfo':{name:'SYNTAGMA',version:'0.2'},'io.modelcontextprotocol/clientCapabilities':{}}}};
 try{const r=await request(server.url,{method:'POST',headers,body:JSON.stringify(body),redirect:'error',credentials:'omit',signal:AbortSignal.timeout(10000)});if(!r.ok||!r.headers.get('content-type')?.toLowerCase().startsWith('application/json')){await r.body?.cancel();throw Error();}const reader=r.body.getReader(),chunks=[];let n=0;try{for(;;){const {done,value}=await reader.read();if(done)break;n+=value.byteLength;if(n>65536){await reader.cancel();throw Error();}chunks.push(Buffer.from(value));}}finally{reader.releaseLock();}const data=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(Buffer.concat(chunks)));if(data?.jsonrpc!=='2.0'||data.id!==id||data.error||!obj(data.result)||data.result.resultType!=='complete')throw Error();return data.result;}catch{throw fail(502,'MCP yanıtı geçersiz, desteklenmiyor veya bağlantı başarısız. Otomatik tekrar yok.');}
}
const keys=(o,allowed)=>obj(o)&&Object.keys(o).every(k=>allowed.includes(k));
const scalar=(v,t)=>t==='string'?typeof v==='string'&&v.length<=2000:t==='boolean'?typeof v==='boolean':t==='integer'?Number.isSafeInteger(v):t==='number'?typeof v==='number'&&Number.isFinite(v):false;
function supported(t){const s=t?.inputSchema;if(!obj(t)||typeof t.name!=='string'||!NAME.test(t.name)||t.annotations?.readOnlyHint!==true||t.outputSchema!==undefined||!keys(s,['type','properties','required','additionalProperties','title','description'])||s.type!=='object'||s.additionalProperties!==false)return false;const p=s.properties??{},r=s.required??[];return obj(p)&&Object.keys(p).length<=12&&Array.isArray(r)&&new Set(r).size===r.length&&r.every(k=>typeof k==='string'&&Object.hasOwn(p,k))&&Object.entries(p).every(([k,v])=>NAME.test(k)&&!['__proto__','constructor','prototype'].includes(k)&&keys(v,['type','title','description','enum'])&&['string','boolean','integer','number'].includes(v.type)&&(v.enum===undefined||Array.isArray(v.enum)&&v.enum.length>0&&v.enum.every(x=>scalar(x,v.type))));}
function argsFor(tool,args){const s=tool.inputSchema,p=s.properties??{};if(!obj(args)||!Object.keys(args).every(k=>Object.hasOwn(p,k))||!(s.required??[]).every(k=>Object.hasOwn(args,k))||!Object.entries(args).every(([k,v])=>scalar(v,p[k].type)&&(!p[k].enum||p[k].enum.includes(v)))||Buffer.byteLength(JSON.stringify(args))>8192)throw fail(400,'MCP araç parametreleri desteklenen şemaya uymuyor.');return canonical(args);}
export function createMcp(db,env={},request=fetch){
 const servers=endpointConfig(env.SYNTAGMA_MCP_ENDPOINTS);let busy=false;
 const scoped=!!db.prepare("SELECT 1 FROM pragma_table_info('mcp_presets') WHERE name='office_id'").get();
 const hasAgentOffice=!!db.prepare("SELECT 1 FROM pragma_table_info('agents') WHERE name='office_id'").get();
 const hasAuditOffice=!!db.prepare("SELECT 1 FROM pragma_table_info('audit') WHERE name='office_id'").get();
 const config=id=>{const s=servers.find(x=>x.id===id);if(!s)throw fail(403,'MCP sunucusu yapılandırılmamış.');return s;};
 const audit=(user,action,officeId=DEFAULT_OFFICE_ID)=>hasAuditOffice?db.prepare('INSERT INTO audit(actor,action,created,office_id) VALUES(?,?,?,?)').run(user,action,Date.now(),officeId):db.prepare('INSERT INTO audit(actor,action,created) VALUES(?,?,?)').run(user,action,Date.now());
 async function scan(s){const r=await rpc(s,'tools/list',{},request);if(!Array.isArray(r.tools)||r.tools.length>100||r.nextCursor||new Set(r.tools.map(t=>t?.name)).size!==r.tools.length)throw fail(422,'MCP araç listesi desteklenmiyor.');return r.tools.filter(t=>s.tools.includes(t?.name)&&supported(t)).map(t=>({name:t.name,description:typeof t.description==='string'?t.description.slice(0,1000):'',inputSchema:t.inputSchema,fingerprint:hash(t)}));}
 function registry(user,officeId=DEFAULT_OFFICE_ID){
  admin(user);
  const presets=(scoped?db.prepare('SELECT * FROM mcp_presets WHERE office_id=? ORDER BY created DESC').all(officeId):db.prepare('SELECT * FROM mcp_presets ORDER BY created DESC').all()).map(p=>({...p,args:JSON.parse(p.args),agents:JSON.parse(p.agents)}));
  const runs=scoped?db.prepare('SELECT * FROM mcp_runs WHERE office_id=? ORDER BY created DESC LIMIT 100').all(officeId):db.prepare('SELECT * FROM mcp_runs ORDER BY created DESC LIMIT 100').all();
  return {servers:servers.map(s=>({id:s.id,url:s.url,tools:s.tools,discovered:JSON.parse(db.prepare('SELECT tools FROM mcp_registry WHERE server_id=? AND endpoint=?').get(s.id,s.url)?.tools||'[]')})),presets,runs};
 }
 async function discover(id,user,officeId=DEFAULT_OFFICE_ID){admin(user);if(busy)throw fail(409,'MCP keşfi sürüyor.');const s=config(id);busy=true;try{const tools=await scan(s);db.prepare('INSERT INTO mcp_registry VALUES(?,?,?) ON CONFLICT(server_id) DO UPDATE SET endpoint=excluded.endpoint,tools=excluded.tools').run(s.id,s.url,JSON.stringify(tools));audit(user.id,'mcp.discover:'+s.id,officeId);return tools;}finally{busy=false;}}
 function createPreset(body,user,officeId=DEFAULT_OFFICE_ID){
  admin(user);if(body.confirm!==true)throw fail(400,'Güvenilir sunucu, araç ve parametreler için açık onay gerekli.');
  const s=config(body.serverId);const tools=JSON.parse(db.prepare('SELECT tools FROM mcp_registry WHERE server_id=? AND endpoint=?').get(s.id,s.url)?.tools||'[]');const tool=tools.find(t=>t.name===body.tool&&t.fingerprint===body.fingerprint&&s.tools.includes(t.name));if(!tool)throw fail(409,'Araç yeniden keşfedilmeli.');
  if(!Array.isArray(body.agents)||body.agents.length<1||body.agents.length>12||new Set(body.agents).size!==body.agents.length||body.agents.some(a=>typeof a!=='string'||!(hasAgentOffice?db.prepare('SELECT 1 FROM agents WHERE id=? AND office_id=?').get(a,officeId):db.prepare('SELECT 1 FROM agents WHERE id=?').get(a))))throw fail(400,'Geçerli ajan izinleri gerekli.');
  const args=argsFor(tool,body.args);
  const total=scoped?db.prepare('SELECT count(*) n FROM mcp_presets WHERE office_id=?').get(officeId).n:db.prepare('SELECT count(*) n FROM mcp_presets').get().n;
  const activeCount=scoped?db.prepare('SELECT count(*) n FROM mcp_presets WHERE enabled=1 AND office_id=?').get(officeId).n:db.prepare('SELECT count(*) n FROM mcp_presets WHERE enabled=1').get().n;
  if(total>=200||activeCount>=20)throw fail(409,'Etkin MCP izin sınırı.');
  const id=randomUUID();db.exec('BEGIN IMMEDIATE');try{
   if(scoped)db.prepare('INSERT INTO mcp_presets(id,server_id,endpoint,tool,fingerprint,args,agents,enabled,created,office_id) VALUES(?,?,?,?,?,?,?,?,?,?)').run(id,s.id,s.url,tool.name,tool.fingerprint,args,JSON.stringify(body.agents),1,Date.now(),officeId);
   else db.prepare('INSERT INTO mcp_presets(id,server_id,endpoint,tool,fingerprint,args,agents,enabled,created) VALUES(?,?,?,?,?,?,?,?,?)').run(id,s.id,s.url,tool.name,tool.fingerprint,args,JSON.stringify(body.agents),1,Date.now());
   audit(user.id,'mcp.preset:'+id,officeId);db.exec('COMMIT');
  }catch(e){db.exec('ROLLBACK');throw e;}
  return {id};
 }
 function revoke(id,user,officeId=DEFAULT_OFFICE_ID){admin(user);db.exec('BEGIN IMMEDIATE');try{if(!(scoped?db.prepare('UPDATE mcp_presets SET enabled=0 WHERE id=? AND enabled=1 AND office_id=?').run(id,officeId):db.prepare('UPDATE mcp_presets SET enabled=0 WHERE id=? AND enabled=1').run(id)).changes)throw fail(404,'MCP izni bulunamadı.');audit(user.id,'mcp.revoke:'+id,officeId);db.exec('COMMIT');}catch(e){db.exec('ROLLBACK');throw e;}}
 function authorize(id,agents,officeId=DEFAULT_OFFICE_ID){
  const p=scoped?db.prepare('SELECT * FROM mcp_presets WHERE id=? AND enabled=1 AND office_id=?').get(id,officeId):db.prepare('SELECT * FROM mcp_presets WHERE id=? AND enabled=1').get(id);if(!p)throw fail(403,'MCP izni kapalı.');
  const s=config(p.server_id);const allowedAgents=JSON.parse(p.agents);
  if(s.url!==p.endpoint||!s.tools.includes(p.tool)||!agents.length||agents.some(a=>(hasAgentOffice&&a.office_id&&a.office_id!==officeId)||!allowedAgents.includes(a.id)||!(hasAgentOffice?db.prepare('SELECT 1 FROM agents WHERE id=? AND office_id=?').get(a.id,officeId):db.prepare('SELECT 1 FROM agents WHERE id=?').get(a.id))))throw fail(403,'MCP kapsamı değişti veya ekip yetkisiz.');
  return {p,s};
 }
 function validateChoice(choice,agents,officeId=DEFAULT_OFFICE_ID){if(choice==null)return null;if(choice.confirm!==true||typeof choice.id!=='string')throw fail(400,'MCP çağrısı ve sonuç aktarımı için açık onay gerekli.');authorize(choice.id,agents,officeId);return choice.id;}
 function choices(officeId=DEFAULT_OFFICE_ID){return (scoped?db.prepare('SELECT id,server_id,endpoint,tool,args,agents FROM mcp_presets WHERE enabled=1 AND office_id=?').all(officeId):db.prepare('SELECT id,server_id,endpoint,tool,args,agents FROM mcp_presets WHERE enabled=1').all()).filter(p=>servers.some(s=>s.id===p.server_id&&s.url===p.endpoint&&s.tools.includes(p.tool))).map(p=>({...p,args:JSON.parse(p.args),agents:JSON.parse(p.agents)}));}
 async function execute(id,agents,job,check,officeId=DEFAULT_OFFICE_ID){
  let {p,s}=authorize(id,agents,officeId);const live=await scan(s);check();({p,s}=authorize(id,agents,officeId));if(!live.some(t=>t.name===p.tool&&t.fingerprint===p.fingerprint))throw fail(409,'MCP araç tanımı değişti; yeniden onay gerekli.');
  const day=Math.floor(Date.now()/86400000)*86400000;if(db.prepare('SELECT count(*) n FROM mcp_runs WHERE created>=?').get(day).n>=20)throw fail(429,'Günlük MCP çağrı sınırı dolu.');
  if(scoped)db.prepare('INSERT INTO mcp_runs(job,preset,server_id,tool,status,created,office_id) VALUES(?,?,?,?,?,?,?)').run(job,id,p.server_id,p.tool,'started',Date.now(),officeId);
  else db.prepare('INSERT INTO mcp_runs(job,preset,server_id,tool,status,created) VALUES(?,?,?,?,?,?)').run(job,id,p.server_id,p.tool,'started',Date.now());
  try{const result=await rpc(s,'tools/call',{name:p.tool,arguments:JSON.parse(p.args)},request);check();authorize(id,agents,officeId);if(result.isError===true||result.structuredContent!==undefined||!Array.isArray(result.content)||!result.content.length||result.content.some(c=>c?.type!=='text'||typeof c.text!=='string'))throw fail(422,'MCP araç sonucu desteklenmiyor veya hata döndürdü.');const content=result.content.map(c=>c.text).join('\n');if(Buffer.byteLength(content)>16384)throw fail(422,'MCP araç çıktısı çok büyük.');db.prepare("UPDATE mcp_runs SET status='completed' WHERE job=?").run(job);return {server:p.server_id,tool:p.tool,preset:id,content};}
  catch(e){db.prepare("UPDATE mcp_runs SET status='failed' WHERE job=?").run(job);throw e;}
 }
 return {registry,discover,createPreset,revoke,authorize,validateChoice,choices,execute};
}
