import {spawnSync} from 'node:child_process';
import {normalizeJsonResponse} from './response-normalizer.mjs';
const error=message=>Object.assign(new Error(message),{status:422});
const ident=/^[A-Za-z_][A-Za-z0-9_]*$/;
function sqlCheck(source,requiredTables){
 const statements=source.split(';').map(x=>x.trim()).filter(Boolean),tables=new Map(),refs=[];
 if(!statements.length||statements.length>16||/['"`]|--|\/\*/.test(source))throw error('SQL şema işlemi eksik veya desteklenmiyor.');
 const names=raw=>{const list=raw.split(',').map(x=>x.trim().toLowerCase());if(!list.length||list.some(x=>!ident.test(x))||new Set(list).size!==list.length)throw error('SQL anahtar sütunları geçersiz.');return list;};
 const partsOf=raw=>{const parts=[];let depth=0,start=0;for(let i=0;i<raw.length;i++){if(raw[i]==='(')depth++;else if(raw[i]===')')depth--;else if(raw[i]===','&&depth===0){parts.push(raw.slice(start,i).trim());start=i+1;}if(depth<0||depth>1)throw error('Desteklenmeyen SQL parantez yapısı.');}if(depth)throw error('SQL parantezleri kapanmadı.');parts.push(raw.slice(start).trim());return parts;};
 for(const statement of statements){
  const match=/^CREATE\s+TABLE\s+([A-Za-z_][A-Za-z0-9_]*)\s*\(([\s\S]+)\)$/i.exec(statement);if(!match)throw error('Yalnız sınırlı CREATE TABLE şeması statik olarak doğrulanır.');
  const name=match[1].toLowerCase();if(tables.has(name))throw error('SQL tablo adı tekrarlı.');
  const columns=new Set(),keys=[],parts=partsOf(match[2]);let primary=false;
  if(!parts.length||parts.length>64||parts.some(x=>!x))throw error('SQL sütun sınırı veya tanımı geçersiz.');
  for(const part of parts){
   const key=/^(PRIMARY\s+KEY|UNIQUE)\s*\(([^()]+)\)$/i.exec(part);
   if(key){const cols=names(key[2]);if(/^PRIMARY/i.test(key[1])){if(primary)throw error('SQL birden fazla PRIMARY KEY içeriyor.');primary=true;}keys.push(cols);continue;}
   const fk=/^FOREIGN\s+KEY\s*\(([^()]+)\)\s+REFERENCES\s+([A-Za-z_][A-Za-z0-9_]*)\s*\(([^()]+)\)$/i.exec(part);
   if(fk){const from=names(fk[1]),target=names(fk[3]);if(from.length!==target.length)throw error('SQL yabancı anahtar sütun sayısı uyuşmuyor.');refs.push({from:name,columns:from,to:fk[2].toLowerCase(),target});continue;}
   const column=/^([A-Za-z_][A-Za-z0-9_]*)\s+(INTEGER|INT|TEXT|REAL|BLOB|NUMERIC|DATETIME|TIMESTAMP|DATE|BOOLEAN|VARCHAR(?:\(([1-9][0-9]{0,4})\))?)(?=\s|$)(.*)$/i.exec(part);
   if(!column)throw error('Desteklenmeyen SQL sütun tanımı.');
   if(column[3]&&Number(column[3])>65535)throw error('VARCHAR uzunluğu geçersiz.');
   const col=column[1].toLowerCase();if(columns.has(col))throw error('SQL sütunu tekrarlı.');columns.add(col);
   let rest=column[4].trim(),unique=false,pk=false,notNull=false,reference=false;
   while(rest){
    let m;
    if((m=/^PRIMARY\s+KEY\b/i.exec(rest))){if(primary||pk)throw error('SQL birden fazla PRIMARY KEY içeriyor.');primary=pk=true;keys.push([col]);}
    else if((m=/^UNIQUE\b/i.exec(rest))){if(unique)throw error('SQL UNIQUE tekrarlı.');unique=true;keys.push([col]);}
    else if((m=/^NOT\s+NULL\b/i.exec(rest))){if(notNull)throw error('SQL NOT NULL tekrarlı.');notNull=true;}
    else if((m=/^REFERENCES\s+([A-Za-z_][A-Za-z0-9_]*)\s*\(([^()]+)\)/i.exec(rest))){if(reference)throw error('SQL REFERENCES tekrarlı.');reference=true;const target=names(m[2]);if(target.length!==1)throw error('SQL yabancı anahtar sütun sayısı uyuşmuyor.');refs.push({from:name,columns:[col],to:m[1].toLowerCase(),target});}
    else throw error('Desteklenmeyen SQL sütun kısıtı.');
    rest=rest.slice(m[0].length).trim();
   }
  }
  for(const key of keys)if(key.some(col=>!columns.has(col)))throw error('SQL PRIMARY KEY veya UNIQUE sütunu eksik.');
  tables.set(name,{columns,keys});
 }
 for(const ref of refs){const from=tables.get(ref.from),to=tables.get(ref.to);if(!from||!to||ref.columns.some(col=>!from.columns.has(col))||ref.target.some(col=>!to.columns.has(col)))throw error('SQL yabancı anahtar hedefi veya sütunu eksik.');if(!to.keys.some(key=>key.length===ref.target.length&&key.every((col,i)=>col===ref.target[i])))throw error('SQL yabancı anahtar hedefi PRIMARY KEY veya UNIQUE değil.');}
 for(const table of requiredTables)if(!ident.test(table)||!tables.has(table.toLowerCase()))throw error('Zorunlu SQL tablosu eksik: '+table);
 return {tables:[...tables.keys()],foreignKeys:refs.length,mode:'static-only'};
}
export function validateDeliverables(raw,contract,agentId){
 if(typeof raw!=='string'||Buffer.byteLength(raw)>131072)throw error('Uzman çıktısı boyut sınırını aşıyor.');
 if(!contract.explicit){if(!raw.trim())throw error('Boş uzman çıktısı.');return [{id:'legacy-'+agentId,format:'text',content:raw,check:{mode:'legacy-text'}}];}
 let envelope;try{envelope=JSON.parse(normalizeJsonResponse(raw).normalized);}catch{throw error('Uzman teslimatı geçerli JSON zarfı değil.');}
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
