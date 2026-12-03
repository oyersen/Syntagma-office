import {DatabaseSync} from 'node:sqlite';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createBackup,verifyBackup,restoreBackup} from './backup.mjs';
import {verifyOfficeModuleScope} from '../src/v2/office-module-migration.mjs';
import {migrateOfficeWorkforceScope,verifyOfficeWorkforceScope} from '../src/v2/office-workforce-migration.mjs';

export async function migrateOfficeWorkforceFile(source,bundle,destination){
 source=resolve(source);bundle=resolve(bundle);destination=resolve(destination);
 const original=new DatabaseSync(source,{readOnly:true});
 try{verifyOfficeModuleScope(original);}finally{original.close();}
 const backup=await createBackup(source,bundle);await verifyBackup(bundle);
 const restored=await restoreBackup(bundle,destination);
 const db=new DatabaseSync(restored.file);
 try{migrateOfficeWorkforceScope(db);verifyOfficeWorkforceScope(db);}finally{db.close();}
 return {source,bundle,destination:restored.file,backupSha256:backup.sha256,sessionsCleared:restored.sessionsCleared,unfinishedInterrupted:restored.unfinishedInterrupted};
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const [source,bundle,destination,...rest]=process.argv.slice(2);
 try{if(rest.length||!source||!bundle||!destination)throw Error('Kullanım: node tools/migrate-office-workforce.mjs <v6-sqlite> <yeni-yedek-dizini> <yeni-hedef-dizini>');console.log(JSON.stringify(await migrateOfficeWorkforceFile(source,bundle,destination),null,2));}
 catch(e){console.error('Office Workforce Scope migration başarısız: '+e.message);process.exitCode=1;}
}
