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
export function betaEnv(env){return {...env,ENABLE_LIVE:'0',SYNTAGMA_EXEC_ENABLED:'0',SYNTAGMA_MCP_ENDPOINTS:'[]'};}
export function betaPort(value){const raw=value??'4180';if(typeof raw!=='string'||!/^\d{1,5}$/.test(raw)||Number(raw)<1024||Number(raw)>65535)throw Error('V2_PORT 1024–65535 aralığında olmalı.');return Number(raw);}
export async function denyNetwork(){throw Error('Beta demo: harici araç ve model ağı kapalı.');}
