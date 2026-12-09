import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {closeSync,copyFileSync,existsSync,lstatSync,mkdirSync,mkdtempSync,openSync,readFileSync,readSync,readdirSync,realpathSync,rmSync,writeFileSync} from 'node:fs';
import {dirname,join,relative,resolve,isAbsolute} from 'node:path';
import {tmpdir} from 'node:os';
import {fileURLToPath} from 'node:url';
import {verifyThree,verifyThreeFiles,THREE_VERSION} from './dependency-policy.mjs';
const MANIFEST='portable-manifest.json';
const supportedNode=v=>{const m=/^v(22|24)\.(\d+)\.(\d+)$/.exec(v||'');return !!m&&(m[1]==='24'||Number(m[2])>=16);};
const tools=['portable.mjs','start-beta.mjs','release-config.mjs','beta-launch.mjs','local-qa.mjs','dependency-policy.mjs'];
const launcher='@echo off\r\nsetlocal\r\nset "NODE_OPTIONS="\r\nset "NODE_PATH="\r\ncd /d "%~dp0" || exit /b 1\r\n"%~dp0node.exe" tools\\portable.mjs start\r\nif errorlevel 1 (\r\n  echo SYNTAGMA could not start. Review the error above.\r\n  pause\r\n  exit /b 1\r\n)\r\n';
function regular(path){const s=lstatSync(path);if(!s.isFile()||s.isSymbolicLink()||!s.size)throw Error('Nonempty regular file required: '+path);return s;}
function windowsExecutable(path,arch){
 regular(path);const fd=openSync(path,'r'),header=Buffer.alloc(64),pe=Buffer.alloc(6);
 try{if(readSync(fd,header,0,64,0)!==64||header.toString('ascii',0,2)!=='MZ')throw Error('Windows PE executable required');
  const offset=header.readUInt32LE(0x3c);if(offset<64||offset>1024*1024||readSync(fd,pe,0,6,offset)!==6||pe.toString('ascii',0,4)!=='PE\0\0'||pe.readUInt16LE(4)!==({x64:0x8664,arm64:0xaa64})[arch])throw Error('Windows PE architecture mismatch');
 }finally{closeSync(fd);}
}
function directory(path){const s=lstatSync(path);if(!s.isDirectory()||s.isSymbolicLink())throw Error('Regular directory required: '+path);}
function outside(root,path){const p=relative(root,path);return p==='..'||p.startsWith('..'+(process.platform==='win32'?'\\':'/'))||isAbsolute(p);}
function entries(root,{mutable=false}={}){const out=[];function walk(dir,prefix=''){directory(dir);for(const e of readdirSync(dir,{withFileTypes:true})){if(!prefix&&(e.name===MANIFEST||(mutable&&['.env','data'].includes(e.name))))continue;const name=prefix+e.name,p=join(dir,e.name);if(e.isDirectory()&&!e.isSymbolicLink())walk(p,name+'/');else{regular(p);out.push(name);}}}walk(root);return out.sort();}
function digest(path){const bytes=readFileSync(path);return {bytes:bytes.length,sha256:createHash('sha256').update(bytes).digest('hex')};}
function copy(source,target){regular(source);mkdirSync(dirname(target),{recursive:true});copyFileSync(source,target,1);}
function copyCode(source,target){for(const name of entries(source)){if(!/\.(?:mjs|js|html|css|json|svg|png|webp|woff2?)$/i.test(name)||name.split('/').some(p=>p.startsWith('.')))throw Error('Unexpected source file: '+name);copy(join(source,name),join(target,name));}}
export function assemblePortable({snapshot,three,nodeExe,nodeLicense,output,head,nodeVersion,arch}){
 if(!/^[a-f0-9]{40}$/.test(head)||!supportedNode(nodeVersion)||!['x64','arm64'].includes(arch))throw Error('Invalid package provenance');
 snapshot=realpathSync(snapshot);three=realpathSync(three);output=resolve(output);windowsExecutable(nodeExe,arch);const parent=realpathSync(dirname(output));if(!outside(snapshot,join(parent,relative(dirname(output),output)))||!outside(three,join(parent,relative(dirname(output),output))))throw Error('Package destination must be outside inputs');
 const pkg=JSON.parse(readFileSync(join(snapshot,'package.json'),'utf8'));verifyThree(snapshot,three);
 mkdirSync(output,{mode:0o700}); // Exclusive; never overwrite a prior distribution.
 try{
  copyCode(join(snapshot,'src'),join(output,'src'));copyCode(join(snapshot,'public','v2'),join(output,'public','v2'));if(existsSync(join(snapshot,'public','app')))copyCode(join(snapshot,'public','app'),join(output,'public','app'));
  for(const name of tools)copy(join(snapshot,'tools',name),join(output,'tools',name));
  for(const name of ['package.json','LICENSE','build/three.module.js','build/three.core.js'])copy(join(three,name),join(output,'node_modules','three',name));
  copy(nodeExe,join(output,'node.exe'));copy(nodeLicense,join(output,'NODE-LICENSE.txt'));
  writeFileSync(join(output,'package.json'),JSON.stringify({name:pkg.name,version:pkg.version,type:'module',private:true},null,2)+'\n',{flag:'wx'});
  writeFileSync(join(output,'start-syntagma.cmd'),launcher,{flag:'wx'});
  writeFileSync(join(output,'READ-ME.txt'),'SYNTAGMA local demo candidate. Private use only. Double-click start-syntagma.cmd. No Git/npm/install required. First admin password is in the local .env. Keep .env and data private; back them up before moving or upgrading. No live models. This is not a signed or approved release.\r\n',{flag:'wx'});
  const files=Object.fromEntries(entries(output).map(p=>[p,digest(join(output,p))]));
  writeFileSync(join(output,MANIFEST),JSON.stringify({format:1,head,nodeVersion,arch,three:THREE_VERSION,files},null,2)+'\n',{flag:'wx'});
  verifyPortable(output);return {head,output,files:Object.keys(files).length};
 }catch(e){rmSync(output,{recursive:true,force:true});throw e;}
}
export function verifyPortable(root){
 directory(root);regular(join(root,MANIFEST));const m=JSON.parse(readFileSync(join(root,MANIFEST),'utf8'));
 if(m.format!==1||!(/^[a-f0-9]{40}$/).test(m.head)||!supportedNode(m.nodeVersion)||!['x64','arm64'].includes(m.arch)||m.three!==THREE_VERSION||!m.files||typeof m.files!=='object'||Array.isArray(m.files))throw Error('Invalid portable manifest');
 const actual=entries(root,{mutable:true}),expected=Object.keys(m.files).sort();if(JSON.stringify(actual)!==JSON.stringify(expected))throw Error('Portable file set mismatch');
 for(const p of actual){const d=digest(join(root,p)),v=m.files[p];if(!v||d.bytes!==v.bytes||d.sha256!==v.sha256)throw Error('Portable integrity mismatch: '+p);}
 for(const p of ['node.exe','NODE-LICENSE.txt','start-syntagma.cmd','package.json','src/v2/server.mjs','public/v2/index.html','node_modules/three/LICENSE','node_modules/three/build/three.module.js','node_modules/three/build/three.core.js',...tools.map(t=>'tools/'+t)])if(!Object.hasOwn(m.files,p))throw Error('Required portable file missing: '+p);
 windowsExecutable(join(root,'node.exe'),m.arch);
 verifyThreeFiles(join(root,'node_modules','three'));
 return m;
}
function run(root,args,env){const r=spawnSync(process.execPath,args,{cwd:root,env,stdio:'inherit',windowsHide:true});if(r.error||r.status!==0)throw Error('Local command failed: '+args[0]);}
async function cli(root,args){
 if(process.platform!=='win32'||!['x64','arm64'].includes(process.arch))throw Error('Windows x64/ARM64 required');
 const [major,minor]=process.versions.node.split('.').map(Number);if(![22,24].includes(major)||major===22&&minor<16)throw Error('Node 22.16+ or 24 required');
 if(args[0]==='build'&&args.length===3){
  const {qaEnv,snapshot,dependencyVersions}=await import('./local-qa.mjs');
  const output=resolve(args[1]),parent=realpathSync(dirname(output));if(!outside(realpathSync(root),join(parent,relative(dirname(output),output))))throw Error('Output must be outside checkout');
  const license=resolve(args[2]);regular(license);dependencyVersions(root,false);const temp=mkdtempSync(join(tmpdir(),'syntagma-portable-'));
  try{const head=snapshot(root,temp);run(root,['tools/local-qa.mjs','--core'],qaEnv());const current=spawnSync('git',['rev-parse','HEAD'],{cwd:root,encoding:'utf8',env:qaEnv()});if(current.status!==0||current.stdout.trim()!==head)throw Error('Checkout changed during acceptance');const result=assemblePortable({snapshot:temp,three:join(root,'node_modules','three'),nodeExe:process.execPath,nodeLicense:license,output,head,nodeVersion:process.version,arch:process.arch});console.log(JSON.stringify(result));}finally{rmSync(temp,{recursive:true,force:true});}return;
 }
 if(args[0]==='start'&&args.length===1){
  const m=verifyPortable(root);if(m.nodeVersion!==process.version||m.arch!==process.arch)throw Error('Bundled Node runtime mismatch');
  const {checkPorts}=await import('./local-qa.mjs');const {localConfig,launchEnv}=await import('./beta-launch.mjs');const {setupLocal}=await import('./release-config.mjs');let config=localConfig(root);await checkPorts([config?.port??4180]);if(!config){setupLocal(root);config=localConfig(root);}if(!config)throw Error('Local configuration missing');
  console.log('Admin password is in local .env. Demo: http://127.0.0.1:'+config.port);run(root,['tools/start-beta.mjs'],launchEnv(config));return;
 }
 throw Error('Usage: node tools/portable.mjs build <new-output-dir> <official-node-LICENSE> | start');
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){try{await cli(fileURLToPath(new URL('../',import.meta.url)),process.argv.slice(2));}catch(e){console.error(e.message);process.exitCode=1;}}
