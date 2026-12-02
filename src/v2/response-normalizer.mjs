import {createHash} from 'node:crypto';
const error=()=>Object.assign(new Error('Yapılandırılmış model çıktısı geçerli tek JSON değil.'),{status:422});
const digest=value=>createHash('sha256').update(value).digest('hex');
export function normalizeJsonResponse(raw){
 if(typeof raw!=='string'||Buffer.byteLength(raw)>131072)throw error();
 const trimmed=raw.trim();let normalized=trimmed,format='raw-json';
 if(trimmed.startsWith('```')){
  const match=/^```json[ \t]*\r?\n([\s\S]*?)\r?\n```$/i.exec(trimmed);
  if(!match)throw error();normalized=match[1].trim();format='markdown-json';
 }
 try{JSON.parse(normalized);}catch{throw error();}
 return {normalized,format,rawSha256:digest(raw),normalizedSha256:digest(normalized)};
}
