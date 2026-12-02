import {DatabaseSync} from 'node:sqlite';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createBackup,verifyBackup,restoreBackup} from './backup.mjs';
import {migrateOfficeRegistry,verifyOfficeRegistry} from '../src/v2/office-migration.mjs';

// Operator starts the app from the returned destination only after reviewing the evidence.
// Source and backup remain untouched; no automatic cutover or in-place downgrade.
export async function migrateOfficeFile(source,bundle,destination){
 source=resolve(source);bundle=resolve(bundle);destination=resolve(destination);
 const original=new DatabaseSync(source,{readOnly:true});
 try{if(original.prepare('PRAGMA user_version').get().user_version!==0)throw Error('Yalnız legacy sürüm 0 veritabanı taşınabilir.');}
 finally{original.close();}
 const backup=await createBackup(source,bundle);await verifyBackup(bundle);
 const restored=await restoreBackup(bundle,destination);
 const db=new DatabaseSync(restored.file);
 try{migrateOfficeRegistry(db);verifyOfficeRegistry(db);}finally{db.close();}
 return {source,bundle,destination:restored.file,backupSha256:backup.sha256,sessionsCleared:restored.sessionsCleared,unfinishedInterrupted:restored.unfinishedInterrupted};
}

if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const [source,bundle,destination,...rest]=process.argv.slice(2);
 try{if(rest.length||!source||!bundle||!destination)throw Error('Kullanım: node tools/migrate-office.mjs <eski-sqlite> <yeni-yedek-dizini> <yeni-hedef-dizini>');console.log(JSON.stringify(await migrateOfficeFile(source,bundle,destination),null,2));}
 catch(e){console.error('Office Registry migration başarısız: '+e.message);process.exitCode=1;}
}
