import {spawnSync} from 'node:child_process';
const error=message=>Object.assign(new Error(message),{status:422});
const ident=/^[A-Za-z_][A-Za-z0-9_]*$/;
function sqlCheck(source,requiredTables){
 const statements=source.split(';').map(x=>x.trim()).filter(Boolean),tables=new Map(),refs=[];
 if(!statements.length||statements.length>16)throw error('SQL şema işlemi eksik veya sınırı aşıyor.');
 for(const statement of statements){const match=/^CREATE\s+TABLE\s+([A-Za-z_][A-Za-z0-9_]*)\s*\(([\s\S]+)\)$/i.exec(statement);if(!match)throw error('Yalnız sınırlı CREATE TABLE şeması statik olarak doğrulanır.');const name=match[1].toLowerCase();if(tables.has(name))throw error('SQL tablo adı tekrarlı.');const columns=new Set();const parts=match[2].split(/,(?![^()]*\))/).map(x=>x.trim());if(!parts.length||parts.length>64)throw error('SQL sütun sınırı aşıldı.');for(const part of parts){const fk=/^FOREIGN\s+KEY\s*\(([A-Za-z_][A-Za-z0-9_]*)\)\s+REFERENCES\s+([A-Za-z_][A-Za-z0-9_]*)\s*\(([A-Za-z_][A-Za-z0-9_]*)\)$/i.exec(part);if(fk){refs.push({from:name,column:fk[1].toLowerCase(),to:fk[2].toLowerCase(),target:fk[3].toLowerCase()});continue;}const column=/^([A-Za-z_][A-Za-z0-9_]*)\s+(INTEGER|INT|TEXT|REAL|BLOB|NUMERIC)(?:\s+(?:PRIMARY\s+KEY|NOT\s+NULL|UNIQUE))*?(?:\s+REFERENCES\s+([A-Za-z_][A-Za-z0-9_]*)\s*\(([A-Za-z_][A-Za-z0-9_]*)\))?$/i.exec(part);if(!column)throw error('Desteklenmeyen SQL sütun tanımı.');const col=column[1].toLowerCase();if(columns.has(col))throw error('SQL sütunu tekrarlı.');columns.add(col);if(column[3])refs.push({from:name,column:col,to:column[3].toLowerCase(),target:column[4].toLowerCase()});}tables.set(name,columns);}
 for(const ref of refs)if(!tables.get(ref.from)?.has(ref.column)||!tables.get(ref.to)?.has(ref.target))throw error('SQL yabancı anahtar hedefi veya sütunu eksik.');
 for(const table of requiredTables)if(!ident.test(table)||!tables.has(table.toLowerCase()))throw error('Zorunlu SQL tablosu eksik: '+table);
 return {tables:[...tables.keys()],foreignKeys:refs.length,mode:'static-only'};
}
export function validateDeliverables(raw,contract,agentId){
 if(typeof raw!=='string'||Buffer.byteLength(raw)>131072)throw error('Uzman çıktısı boyut sınırını aşıyor.');
 if(!contract.explicit){if(!raw.trim())throw error('Boş uzman çıktısı.');return [{id:'legacy-'+agentId,format:'text',content:raw,check:{mode:'legacy-text'}}];}
 let envelope;try{envelope=JSON.parse(raw);}catch{throw error('Uzman teslimatı geçerli JSON zarfı değil.');}
 if(!envelope||!Array.isArray(envelope.deliverables))throw error('Uzman teslimat zarfı eksik.');
 const expected=contract.deliverables.filter(d=>d.agentId===agentId),seen=new Set(),results=[];
 for(const item of envelope.deliverables){const spec=expected.find(d=>d.id===item?.id);if(!spec||seen.has(item.id)||typeof item.content!=='string'||!item.content.trim())throw error('Eksik, mükerrer veya beklenmeyen teslimat.');seen.add(item.id);if(Buffer.byteLength(item.content)>spec.maxBytes)throw error('Teslimat boyut sınırını aşıyor: '+spec.id);let check={mode:'format'};
  if(['text','markdown'].includes(spec.format)){const content=item.content.trim();if(Buffer.byteLength(content)<24||content.length<500&&/^(i|we)\s+(will|can)\s+|^(hazırlayacağım|yapacağım|sunacağım|hazırlayacağız)\b/i.test(content)&&!/[\n#*|{}]/.test(content))throw error('Somut metin teslimatı eksik: '+spec.id);check={mode:'structure-and-size-only'};}
  if(spec.format==='json'){let value;try{value=JSON.parse(item.content);}catch{throw error('Geçersiz JSON teslimatı: '+spec.id);}if(!value||typeof value!=='object'||Array.isArray(value)||spec.requiredKeys.some(k=>!Object.hasOwn(value,k)))throw error('JSON alanları eksik: '+spec.id);check={mode:'json-structure',keys:Object.keys(value)};}
  if(spec.format==='sql')check=sqlCheck(item.content,spec.requiredTables);
  if(spec.format==='javascript'){const r=spawnSync(process.execPath,['--check','--input-type=module'],{input:item.content,encoding:'utf8',timeout:3000,maxBuffer:65536,env:{PATH:process.env.PATH||''}});if(r.error||r.status!==0)throw error('JavaScript syntax geçersiz: '+spec.id);check={mode:'syntax-only'};}
  results.push({id:spec.id,format:spec.format,content:item.content,check});}
 if(expected.length!==seen.size)throw error('Zorunlu teslimat kapsamı eksik.');return results;
}
