import {readdirSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
export function collectSources(root){
 const files=[];function walk(dir){for(const e of readdirSync(dir,{withFileTypes:true})){const p=join(dir,e.name);if(e.isDirectory())walk(p);else if(e.isFile()&&/\.(mjs|cjs|js)$/.test(e.name))files.push(p);}}
 for(const name of ['src','public','tools','test','e2e'])walk(join(root,name));
 for(const e of readdirSync(root,{withFileTypes:true}))if(e.isFile()&&/\.config\.(js|cjs|mjs)$/.test(e.name))files.push(join(root,e.name));
 return files.sort();
}
export function checkSources(root){const files=collectSources(root);let failed=0;for(const file of files){const r=spawnSync(process.execPath,['--check',file],{stdio:'inherit'});if(r.error||r.status!==0)failed++;}return {files:files.length,failed};}
if(process.argv[1]&&fileURLToPath(import.meta.url)===process.argv[1]){const result=checkSources(fileURLToPath(new URL('../',import.meta.url)));console.log('Syntax: '+result.files+' files, '+result.failed+' failed.');if(result.failed)process.exitCode=1;}
