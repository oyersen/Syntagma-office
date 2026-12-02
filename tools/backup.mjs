import * as sqlite from 'node:sqlite';
const {DatabaseSync,backup}=sqlite;
import {createHash} from 'node:crypto';
import {createReadStream,constants} from 'node:fs';
import {mkdir,lstat,readFile,writeFile,copyFile,chmod,rm} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
const FORMAT='syntagma-sqlite-backup/1',DB='workspace.sqlite',MANIFEST='manifest.json';
const tables=['meta','users','sessions','agents','jobs','events','projects','project_tasks','usage_log','mcp_runs','execution_runs'];
async function regular(path){const s=await lstat(path);if(!s.isFile()||s.isSymbolicLink())throw Error('Normal dosya gerekli.');return s;}
async function directory(path){const s=await lstat(path);if(!s.isDirectory()||s.isSymbolicLink())throw Error('Normal dizin gerekli.');}
async function privateMode(path){if(process.platform==='win32')return;const s=await lstat(path);if(s.mode&0o077)throw Error('Yedek dizini ve dosyaları yalnız sahibine açık olmalı.');}
async function privateFile(path){if(process.platform!=='win32')await chmod(path,0o600);}
async function fingerprint(path){const s=await regular(path),hash=createHash('sha256');let bytes=0;for await(const chunk of createReadStream(path)){hash.update(chunk);bytes+=chunk.length;}if(bytes!==s.size)throw Error('Dosya boyutu değişti.');return {bytes,sha256:hash.digest('hex')};}
function checkDb(db){
 const names=new Set(db.prepare("SELECT name FROM sqlite_master WHERE type='table'").all().map(r=>r.name));
 if(tables.some(t=>!names.has(t))||db.prepare("SELECT value FROM meta WHERE key='seeded'").get()?.value!=='1')throw Error('SYNTAGMA v2 veritabanı gerekli.');
 const rows=db.prepare('PRAGMA integrity_check').all();if(rows.length!==1||rows[0].integrity_check!=='ok'||db.prepare('PRAGMA foreign_key_check').get())throw Error('SQLite bütünlük kontrolü başarısız.');
}
async function noSidecars(path){for(const suffix of ['-wal','-shm','-journal']){try{await lstat(path+suffix);}catch(e){if(e.code==='ENOENT')continue;throw e;}throw Error('Yedek bağımsız SQLite dosyası olmalı; yan dosya bulundu.');}}
async function verifyDb(path){await regular(path);await privateMode(path);await noSidecars(path);const db=new DatabaseSync(path,{readOnly:true});try{checkDb(db);}finally{db.close();}await noSidecars(path);}
async function fresh(dir,work){await mkdir(dir,{mode:0o700});try{return await work();}catch(e){await rm(dir,{recursive:true,force:true});throw e;}}
async function standalone(path,restore=false){
 const db=new DatabaseSync(path);try{
  if(db.prepare('PRAGMA journal_mode=DELETE').get().journal_mode!=='delete')throw Error('Bağımsız SQLite dosyası oluşturulamadı.');
  if(restore){db.exec('BEGIN IMMEDIATE');try{db.exec("DELETE FROM sessions; UPDATE jobs SET status='interrupted' WHERE status IN ('running','queued'); UPDATE usage_log SET status='interrupted' WHERE status='started'; UPDATE mcp_runs SET status='interrupted' WHERE status='started'; UPDATE execution_runs SET status='interrupted' WHERE status='started'; COMMIT;");}catch(e){db.exec('ROLLBACK');throw e;}}
  checkDb(db);
 }finally{db.close();}await privateFile(path);
}
async function manifest(dir){await directory(dir);await privateMode(dir);const path=join(dir,MANIFEST),s=await regular(path);await privateMode(path);if(s.size>4096)throw Error('Manifest çok büyük.');const m=JSON.parse(await readFile(path,'utf8'));if(!m||m.format!==FORMAT||m.file!==DB||!Number.isSafeInteger(m.bytes)||m.bytes<1||!/^[a-f0-9]{64}$/.test(m.sha256)||typeof m.createdAt!=='string'||!Number.isFinite(Date.parse(m.createdAt)))throw Error('Geçersiz yedek manifesti.');return m;}
async function matches(path,m){const f=await fingerprint(path);if(f.bytes!==m.bytes||f.sha256!==m.sha256)throw Error('Yedek SHA-256 veya boyut uyuşmazlığı.');}
export async function createBackup(source,dest){
 if(typeof backup!=='function')throw Error('Yedek oluşturmak için Node.js 22.16+ (22/24 LTS) gerekli.');
 source=resolve(source);dest=resolve(dest);await regular(source);
 return fresh(dest,async()=>{const target=join(dest,DB),db=new DatabaseSync(source,{readOnly:true});try{checkDb(db);await backup(db,target);}finally{db.close();}
  await standalone(target);await noSidecars(target);const m={format:FORMAT,file:DB,createdAt:new Date().toISOString(),...await fingerprint(target)};
  await writeFile(join(dest,MANIFEST),JSON.stringify(m,null,2)+'\n',{flag:'wx',mode:0o600});return m;
 });
}
export async function verifyBackup(dir){dir=resolve(dir);const m=await manifest(dir),path=join(dir,DB);await matches(path,m);await verifyDb(path);return m;}
export async function restoreBackup(bundle,dest){
 bundle=resolve(bundle);dest=resolve(dest);const m=await verifyBackup(bundle);
 return fresh(dest,async()=>{const path=join(dest,DB);await copyFile(join(bundle,DB),path,constants.COPYFILE_EXCL);await matches(path,m);await standalone(path,true);return {file:path,sessionsCleared:true,unfinishedInterrupted:true,...await fingerprint(path)};});
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const [action,a,b,...rest]=process.argv.slice(2);try{
  if(rest.length||!a||!['create','verify','restore'].includes(action)||action==='verify'&&b!==undefined||action!=='verify'&&!b)throw Error('Kullanım: node tools/backup.mjs create <db> <yeni-dizin> | verify <yedek-dizin> | restore <yedek-dizin> <yeni-dizin>');
  const result=action==='create'?await createBackup(a,b):action==='verify'?await verifyBackup(a):await restoreBackup(a,b);console.log(JSON.stringify(result,null,2));
 }catch(e){console.error('Yedekleme/kurtarma başarısız: '+e.message);process.exitCode=1;}
}
