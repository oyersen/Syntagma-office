import {spawnSync} from 'node:child_process';
import {cpSync,existsSync,lstatSync,mkdirSync,mkdtempSync,readFileSync,rmSync,symlinkSync,writeFileSync} from 'node:fs';
import {join,resolve,dirname,relative,isAbsolute} from 'node:path';
import {tmpdir} from 'node:os';
import {fileURLToPath} from 'node:url';
const configs=['playwright.config.cjs','playwright.v2.config.cjs','playwright.company.config.cjs','playwright.integration.config.cjs','playwright.research.config.cjs','playwright.memory.config.cjs','playwright.mcp.config.cjs','playwright.project.config.cjs'];
const allowed=new Set(['PATH','PATHEXT','SYSTEMROOT','WINDIR','COMSPEC','TEMP','TMP','TMPDIR','HOME','USERPROFILE','LOCALAPPDATA','APPDATA','LANG','LC_ALL','DISPLAY','WAYLAND_DISPLAY','XDG_RUNTIME_DIR','XDG_CACHE_HOME','PLAYWRIGHT_BROWSERS_PATH']);
export function qaEnv(source=process.env){return {...Object.fromEntries(Object.entries(source).filter(([k])=>allowed.has(k.toUpperCase()))),CI:'true',ENABLE_LIVE:'0',SYNTAGMA_EXEC_ENABLED:'0',SYNTAGMA_MCP_ENDPOINTS:'[]'};}
export function plan(full=true){return [['syntax',['tools/check-sources.mjs']],['node-tests',['--test']],['setup',['tools/setup-local.mjs']],['beta-smoke',['tools/ci-beta-smoke.mjs']],...(full?configs.map(c=>[c,['node_modules/@playwright/test/cli.js','test','--config='+c]]):[])];}
function git(root,args){const r=spawnSync('git',args,{cwd:root,encoding:'utf8',env:qaEnv(),windowsHide:true,maxBuffer:8*1024*1024});if(r.error||r.status!==0)throw Error('Git kontrolü başarısız. Temiz bir Git çalışma kopyası gerekli.');return r.stdout;}
export function snapshot(root,target){
 root=resolve(root);target=resolve(target);if(!relative(root,target).startsWith('..'+(process.platform==='win32'?'\\':'/'))&&!isAbsolute(relative(root,target)))throw Error('Test kopyası depo dışında olmalı.');
 const head=git(root,['rev-parse','HEAD']).trim();if(!/^[a-f0-9]{40}$/.test(head)||git(root,['status','--porcelain','--untracked-files=no']).trim())throw Error('Önce takip edilen dosyaları commit edin; temiz kaynak gerekli.');
 for(const path of git(root,['ls-files','-z']).split('\0').filter(Boolean)){
  const parts=path.split('/');if(parts.some(x=>!x||x==='.'||x==='..'||x.includes('\\')||x.includes(':'))||['data','backups','recoveries','node_modules','qa-reports','.git'].includes(parts[0])||parts.some(x=>x.startsWith('.env')&&x!=='.env.example'))throw Error('Test kopyasında hassas veya geçersiz takip edilen yol.');
  let current=root;for(const part of parts){current=join(current,part);if(lstatSync(current).isSymbolicLink())throw Error('Takip edilen sembolik bağlantı desteklenmiyor.');}
  if(!lstatSync(current).isFile())throw Error('Yalnızca normal takip edilen dosyalar desteklenir.');const dest=join(target,...parts);mkdirSync(dirname(dest),{recursive:true});cpSync(current,dest,{errorOnExist:true,force:false});
 }
 if(git(root,['rev-parse','HEAD']).trim()!==head||git(root,['status','--porcelain','--untracked-files=no']).trim())throw Error('Kaynak kopyalama sırasında değişti.');return head;
}
export function executePlan(steps,run){return steps.map(([name,args])=>{try{const r=run(args);return {name,passed:r.status===0&&!r.error,exitCode:r.status??null};}catch{return {name,passed:false,exitCode:null};}});}
export function main(root,args){
 if(args.length>1||args.some(a=>a!=='--core'))throw Error('Kullanım: node tools/local-qa.mjs [--core]');const full=!args.includes('--core');
 const [major,minor]=process.versions.node.split('.').map(Number);if(major<22||major===22&&minor<16)throw Error('Yerel kabul için Node 22.16+ gerekli.');
 root=resolve(root);if(!existsSync(join(root,'node_modules','three','build','three.module.js')))throw Error('Önce yerel npm bağımlılıklarını yükleyin; otomatik indirme yapılmaz.');if(full&&!existsSync(join(root,'node_modules','@playwright','test','cli.js')))throw Error('Tam kabul için yerel Playwright ve Chromium kurulumu gerekli.');
 const scratch=mkdtempSync(join(tmpdir(),'syntagma-local-qa-'));let report;
 try{
  const head=snapshot(root,scratch);symlinkSync(join(root,'node_modules'),join(scratch,'node_modules'),process.platform==='win32'?'junction':'dir');
  const reports=join(root,'qa-reports');mkdirSync(reports,{recursive:true});report=mkdtempSync(join(reports,'run-'));
  const results=executePlan(plan(full),a=>{console.log('\n[LOCAL QA] '+a.join(' '));return spawnSync(process.execPath,a,{cwd:scratch,env:qaEnv(),stdio:'inherit',windowsHide:true});});
  for(const name of ['test-results','test-results-v2','test-results-company','test-results-integration','test-results-research','test-results-memory','test-results-mcp','test-results-project','playwright-report'])if(existsSync(join(scratch,name)))cpSync(join(scratch,name),join(report,name),{recursive:true});
  const passed=results.every(x=>x.passed);writeFileSync(join(report,'report.json'),JSON.stringify({head,mode:full?'full':'core',platform:process.platform,node:process.version,finishedAt:new Date().toISOString(),passed,results},null,2)+'\n',{flag:'wx',mode:0o600});
  console.log('Yerel rapor: '+report);return passed?0:1;
 }finally{rmSync(scratch,{recursive:true,force:true});}
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){try{process.exitCode=main(fileURLToPath(new URL('../',import.meta.url)),process.argv.slice(2));}catch(e){console.error(e.message);process.exitCode=1;}}
