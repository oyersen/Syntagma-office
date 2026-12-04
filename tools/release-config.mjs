import {randomBytes} from 'node:crypto';
import {writeFileSync} from 'node:fs';
import {join} from 'node:path';
export function checkRuntime(version=process.versions.node){
 const [major,minor]=version.split('.').map(Number);
 if(!Number.isInteger(major)||!Number.isInteger(minor)||major<22||major===22&&minor<13)throw Error('Node.js 22.13+ gerekli. Node 22 veya 24 LTS önerilir.');
}
export function setupLocal(root){
 checkRuntime();const path=join(root,'.env');
 const password=randomBytes(24).toString('base64url');
 const content=['# Local only. Never commit or share this file.','SYNTAGMA_ADMIN_PASSWORD='+password,'V2_PORT=4180','ENABLE_LIVE=0','SYNTAGMA_EXEC_ENABLED=0','SYNTAGMA_MCP_ENDPOINTS=[]',''].join('\n');
 try{writeFileSync(path,content,{flag:'wx',mode:0o600});return {created:true,path};}catch(e){if(e.code==='EEXIST')return {created:false,path};throw e;}
}
const betaKeys=new Set(['PATH','PATHEXT','SYSTEMROOT','WINDIR','COMSPEC','TEMP','TMP','TMPDIR','HOME','USERPROFILE','LOCALAPPDATA','APPDATA','LANG','LC_ALL','DISPLAY','WAYLAND_DISPLAY','XDG_RUNTIME_DIR','XDG_CACHE_HOME','CI']);
export function betaEnv(env,{live=false}={}){
 const base={...Object.fromEntries(Object.entries(env).filter(([key])=>betaKeys.has(key.toUpperCase()))),SYNTAGMA_ADMIN_PASSWORD:env.SYNTAGMA_ADMIN_PASSWORD,V2_PORT:env.V2_PORT,ENABLE_LIVE:'0',SYNTAGMA_EXEC_ENABLED:'0',SYNTAGMA_MCP_ENDPOINTS:'[]'};
 if(!live)return base;
 return {...base,ENABLE_LIVE:env.ENABLE_LIVE==='1'?'1':'0',OLLAMA_MODEL:env.OLLAMA_MODEL||'',OLLAMA_PORT:env.OLLAMA_PORT||'11434'};
}
export function betaPort(value){const raw=value??'4180';if(typeof raw!=='string'||!/^\d{1,5}$/.test(raw)||Number(raw)<1024||Number(raw)>65535)throw Error('V2_PORT 1024–65535 aralığında olmalı.');return Number(raw);}
export async function denyNetwork(){throw Error('Beta demo: harici araç ve model ağı kapalı.');}
export async function localOllamaFetch(url,opts){
 const u=new URL(url);
 if(u.protocol!=='http:'||!['127.0.0.1','localhost','::1','[::1]'].includes(u.hostname))throw Error('Beta live: yalnızca yerel Ollama (loopback) adresine izin verilir.');
 return fetch(url,opts);
}
