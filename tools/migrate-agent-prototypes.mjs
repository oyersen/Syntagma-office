import {DatabaseSync} from 'node:sqlite';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createBackup,verifyBackup,restoreBackup} from './backup.mjs';
import {verifyOfficeScope} from '../src/v2/office-scope-migration.mjs';
import {migrateAgentPrototypes,verifyAgentPrototypes} from '../src/v2/agent-prototype-migration.mjs';

// The source v2 file and verified bundle are retained. Only a distinct restored copy
// is upgraded; the operator reviews it before any manual cutover.
export async function migrateAgentPrototypeFile(source,bundle,destination){
 source=resolve(source);bundle=resolve(bundle);destination=resolve(destination);
 const original=new DatabaseSync(source,{readOnly:true});
 try{verifyOfficeScope(original);}finally{original.close();}
 const backup=await createBackup(source,bundle);await verifyBackup(bundle);
 const restored=await restoreBackup(bundle,destination);
 const db=new DatabaseSync(restored.file);
 try{migrateAgentPrototypes(db);verifyAgentPrototypes(db);}finally{db.close();}
 return {source,bundle,destination:restored.file,backupSha256:backup.sha256,sessionsCleared:restored.sessionsCleared,unfinishedInterrupted:restored.unfinishedInterrupted};
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const [source,bundle,destination,...rest]=process.argv.slice(2);
 try{if(rest.length||!source||!bundle||!destination)throw Error('Kullanım: node tools/migrate-agent-prototypes.mjs <v2-sqlite> <yeni-yedek-dizini> <yeni-hedef-dizini>');console.log(JSON.stringify(await migrateAgentPrototypeFile(source,bundle,destination),null,2));}
 catch(e){console.error('Agent Prototype migration başarısız: '+e.message);process.exitCode=1;}
}
