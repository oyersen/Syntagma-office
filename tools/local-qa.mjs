import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {createServer} from 'node:net';
import {cpSync,existsSync,lstatSync,mkdirSync,mkdtempSync,readFileSync,realpathSync,readdirSync,rmSync,symlinkSync,writeFileSync} from 'node:fs';
import {join,resolve,dirname,relative,isAbsolute} from 'node:path';
import {tmpdir} from 'node:os';
import {fileURLToPath} from 'node:url';
import {verifyThree} from './dependency-policy.mjs';
const configs=['playwright.config.cjs','playwright.v2.config.cjs','playwright.company.config.cjs','playwright.integration.config.cjs','playwright.research.config.cjs','playwright.memory.config.cjs','playwright.mcp.config.cjs','playwright.project.config.cjs'];
const allowed=new Set(['PATH','PATHEXT','SYSTEMROOT','WINDIR','COMSPEC','TEMP','TMP','TMPDIR','HOME','USERPROFILE','LOCALAPPDATA','APPDATA','LANG','LC_ALL','DISPLAY','WAYLAND_DISPLAY','XDG_RUNTIME_DIR','XDG_CACHE_HOME','PLAYWRIGHT_BROWSERS_PATH']);
export function qaEnv(source=process.env){return {...Object.fromEntries(Object.entries(source).filter(([k])=>allowed.has(k.toUpperCase()))),CI:'true',ENABLE_LIVE:'0',SYNTAGMA_EXEC_ENABLED:'0',SYNTAGMA_MCP_ENDPOINTS:'[]'};}
export function plan(full=true){return [['syntax',['tools/check-sources.mjs']],['node-tests',['--test']],['setup',['tools/setup-local.mjs']],['beta-smoke',['tools/ci-beta-smoke.mjs']],...(full?configs.map(c=>[c,['node_modules/@playwright/test/cli.js','test','--config='+c]]):[])];}
function git(root,args,binary=false){const r=spawnSync('git',args,{cwd:root,...(binary?{}:{encoding:'utf8'}),env:{...qaEnv(),GIT_NO_REPLACE_OBJECTS:'1'},windowsHide:true,maxBuffer:16*1024*1024});if(r.error||r.status!==0)throw Error('Git kontrolü başarısız. Temiz bir Git çalışma kopyası gerekli.');return r.stdout;}
function outside(root,target){const p=relative(root,target);return p==='..'||p.startsWith('..'+(process.platform==='win32'?'\\':'/'))||isAbsolute(p);}
const canonical=path=>realpathSync.native(path);
function canonicalCandidate(path){let current=resolve(path),tail=[];while(!existsSync(current)){const parent=dirname(current);if(parent===current)throw Error('Test yolu çözümlenemedi.');tail.unshift(current.slice(parent.length).replace(/^[/\\]/,''));current=parent;}return resolve(canonical(current),...tail);}
export function snapshot(root,target){
 root=canonical(root);target=resolve(target);
 if(!outside(root,canonicalCandidate(target)))throw Error('Test kopyası depo dışında olmalı.');
 const head=git(root,['rev-parse','HEAD']).trim();if(!/^[a-f0-9]{40}$/.test(head)||git(root,['status','--porcelain','--untracked-files=no']).trim())throw Error('Önce takip edilen dosyaları commit edin; temiz kaynak gerekli.');
 if(relative(root,canonical(git(root,['rev-parse','--show-toplevel']).trim()))!=='')throw Error('Git depo kökü gerekli.');
 const entries=[],paths=new Set();
 for(const row of new TextDecoder('utf-8',{fatal:true}).decode(git(root,['ls-tree','-r','-z','--full-tree',head],true)).split('\0').filter(Boolean)){
  const m=/^(100644|100755) blob ([a-f0-9]{40})\t([^\r\n]+)$/.exec(row);if(!m)throw Error('Sadece normal Git blob dosyaları desteklenir.');
  const [,mode,sha,path]=m,parts=path.split('/'),key=process.platform==='win32'?path.toLowerCase():path;
  if(parts.some(x=>!x||x==='.'||x==='..'||/[\\:\x00-\x1f]/.test(x))||['data','backups','recoveries','node_modules','qa-reports','.git'].includes(parts[0].toLowerCase())||parts.some(x=>x.toLowerCase().startsWith('.env')&&x!=='.env.example')||paths.has(key))throw Error('Test kopyasında hassas veya geçersiz takip edilen yol.');paths.add(key);entries.push({mode,sha,parts});
 }
 if(!existsSync(target))mkdirSync(target,{mode:0o700});
 if(lstatSync(target).isSymbolicLink()||!lstatSync(target).isDirectory()||!outside(root,canonical(target))||readdirSync(target).length)throw Error('Boş ve depo dışında gerçek test dizini gerekli.');
 for(const {mode,sha,parts} of entries){
  const bytes=git(root,['cat-file','blob',sha],true),actual=createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');if(actual!==sha)throw Error('Git blob bütünlüğü uyuşmuyor.');
  const dest=join(target,...parts);mkdirSync(dirname(dest),{recursive:true});writeFileSync(dest,bytes,{flag:'wx',mode:mode==='100755'?0o700:0o600});
 }
 if(git(root,['rev-parse','HEAD']).trim()!==head||git(root,['status','--porcelain','--untracked-files=no']).trim())throw Error('Kaynak kopyalama sırasında değişti.');return head;
}
export function dependencyVersions(root,full){
 const versions={};verifyThree(root);for(const [name,wanted,manifest] of [['three','0.183.2','three/package.json'],...(full?[['playwright','1.58.0','@playwright/test/package.json']]:[])]){
  let version;try{version=JSON.parse(readFileSync(join(root,'node_modules',manifest),'utf8')).version;}catch{throw Error('Yerel bağımlılık eksik: '+name);}
  if(version!==wanted)throw Error('Yerel bağımlılık sürümü uyuşmuyor: '+name+' (gerekli '+wanted+')');versions[name]=version;
 }return versions;
}
export async function checkPorts(ports){
 for(const port of ports){await new Promise((ok,fail)=>{const s=createServer();s.once('error',()=>fail(Error('Test portu kullanımda veya erişilemiyor: '+port)));s.listen({host:'127.0.0.1',port,exclusive:true},()=>s.close(e=>e?fail(e):ok()));});}
}
export function executePlan(steps,run){return steps.map(([name,args])=>{try{const r=run(args);return {name,passed:r.status===0&&!r.error,exitCode:r.status??null};}catch{return {name,passed:false,exitCode:null};}});}
export async function main(root,args){
 if(args.length>1||args.some(a=>a!=='--core'))throw Error('Kullanım: node tools/local-qa.mjs [--core]');const full=!args.includes('--core');
 const [major,minor]=process.versions.node.split('.').map(Number);if(major<22||major===22&&minor<16)throw Error('Yerel kabul için Node 22.16+ gerekli.');
 root=resolve(root);if(!existsSync(join(root,'node_modules','three','build','three.module.js')))throw Error('Önce yerel npm bağımlılıklarını yükleyin; otomatik indirme yapılmaz.');if(full&&!existsSync(join(root,'node_modules','@playwright','test','cli.js')))throw Error('Tam kabul için yerel Playwright ve Chromium kurulumu gerekli.');
 const dependencies=dependencyVersions(root,full);await checkPorts(full?[4173,4180,4181,4182,4183,4184,4185,4186,4191]:[4191]);
 const scratch=mkdtempSync(join(tmpdir(),'syntagma-local-qa-'));let report;
 try{
  const head=snapshot(root,scratch);symlinkSync(join(root,'node_modules'),join(scratch,'node_modules'),process.platform==='win32'?'junction':'dir');
  const reports=join(root,'qa-reports');mkdirSync(reports,{recursive:true});if(lstatSync(reports).isSymbolicLink()||!lstatSync(reports).isDirectory())throw Error('Rapor dizini geçersiz.');report=mkdtempSync(join(reports,'run-'));
  const results=executePlan(plan(full),a=>{console.log('\n[LOCAL QA] '+a.join(' '));return spawnSync(process.execPath,a,{cwd:scratch,env:qaEnv(),stdio:'inherit',windowsHide:true});});
  for(const name of ['test-results','test-results-v2','test-results-company','test-results-integration','test-results-research','test-results-memory','test-results-mcp','test-results-project','playwright-report'])if(existsSync(join(scratch,name)))cpSync(join(scratch,name),join(report,name),{recursive:true});
  const passed=results.every(x=>x.passed);writeFileSync(join(report,'report.json'),JSON.stringify({head,mode:full?'full':'core',dependencies,platform:process.platform,node:process.version,finishedAt:new Date().toISOString(),passed,results},null,2)+'\n',{flag:'wx',mode:0o600});
  console.log('Yerel rapor: '+report);return passed?0:1;
 }finally{rmSync(scratch,{recursive:true,force:true});}
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){try{process.exitCode=await main(fileURLToPath(new URL('../',import.meta.url)),process.argv.slice(2));}catch(e){console.error(e.message);process.exitCode=1;}}
