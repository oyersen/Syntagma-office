import {spawnSync} from 'node:child_process';
import {lstatSync,readFileSync} from 'node:fs';
import {basename,isAbsolute,join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {parseEnv} from 'node:util';
import {setupLocal,betaPort,betaEnv} from './release-config.mjs';
import {qaEnv,dependencyVersions,checkPorts} from './local-qa.mjs';
function stat(path){try{return lstatSync(path);}catch(e){if(e.code==='ENOENT')return null;throw e;}}
export function localConfig(root){
 const data=stat(join(root,'data'));if(data&&(!data.isDirectory()||data.isSymbolicLink()))throw Error('Normal data dizini gerekli.');
 let hasDb=false;for(const suffix of ['','-wal','-shm','-journal']){const s=stat(join(root,'data','beta.sqlite'+suffix));if(s){if(!s.isFile()||s.isSymbolicLink())throw Error('Normal beta veritabanı dosyası gerekli.');hasDb=true;}}
 const p=join(root,'.env'),s=stat(p);if(!s){if(hasDb)throw Error('Mevcut beta verisi var ancak .env bulunamadı. Eski yerel yapılandırmayı geri yükleyin.');return null;}
 if(!s.isFile()||s.isSymbolicLink()||s.size>65536)throw Error('Normal yerel .env dosyası gerekli (en fazla 64 KiB).');
 const env=parseEnv(readFileSync(p,'utf8')),password=env.SYNTAGMA_ADMIN_PASSWORD;
 if(typeof password!=='string'||password.length<12||password.length>128)throw Error('Yerel .env içinde 12–128 karakterlik admin parolası gerekli. Dosya değiştirilmedi.');
 return {password,port:betaPort(env.V2_PORT)};
}
export function launchEnv(config,source=process.env){return betaEnv({...qaEnv(source),SYNTAGMA_ADMIN_PASSWORD:config.password,V2_PORT:String(config.port)});}
function ensureRuntime(version=process.versions.node){const [major,minor]=version.split('.').map(Number);if(![22,24].includes(major)||major===22&&minor<16)throw Error('Node.js 22.16+ veya 24 LTS gerekli.');}
export async function prepareBeta(root,{prepareOnly=false,source=process.env,run=runStep,ports=checkPorts}={}){
 root=resolve(root);ensureRuntime();let config=localConfig(root);if(!prepareOnly)await ports([config?.port??4180]);
 const env=qaEnv(source);delete env.CI;
 if(!stat(join(root,'node_modules','three'))){
  const cli=source.npm_execpath;if(typeof cli!=='string'||!isAbsolute(cli)||basename(cli)!=='npm-cli.js'||!stat(cli)?.isFile())throw Error('npm run beta:prepare veya npm run beta:launch komutunu kullanın.');
  run('npm dependencies',[cli,'install','--ignore-scripts','--no-audit','--no-fund','--no-package-lock'],{root,env});
 }
 dependencyVersions(root,false);if(!stat(join(root,'node_modules','three','build','three.module.js'))?.isFile())throw Error('Three.js kurulumu eksik.');
 run('local core acceptance',['tools/local-qa.mjs','--core'],{root,env});
 // A failed QA run never reaches configuration creation or the application.
 if(!config){if(!localConfig(root))setupLocal(root);config=localConfig(root);}else config=localConfig(root);
 if(!config)throw Error('Yerel yapılandırma bulunamadı.');
 console.log('Beta hazırlığı tamamlandı. Kullanıcı: admin. İlk parola yerel .env dosyasındadır.');
 if(!prepareOnly){await ports([config.port]);console.log('Demo: http://127.0.0.1:'+config.port);run('beta demo',['tools/start-beta.mjs'],{root,env:launchEnv(config,source)});}
 return {prepared:true,launched:!prepareOnly,port:config.port};
}
function runStep(label,args,{root,env}){console.log('[BETA] '+label);const r=spawnSync(process.execPath,args,{cwd:root,env,stdio:'inherit',windowsHide:true});if(r.error||r.status!==0)throw Error(label+' başarısız; sonraki adımlar çalıştırılmadı.');}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){try{const args=process.argv.slice(2);if(args.length>1||args.some(a=>a!=='--prepare'))throw Error('Kullanım: npm run beta:prepare | npm run beta:launch');await prepareBeta(fileURLToPath(new URL('../',import.meta.url)),{prepareOnly:args.includes('--prepare')});}catch(e){console.error(e.message);process.exitCode=1;}}
