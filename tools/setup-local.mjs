import {fileURLToPath} from 'node:url';
import {checkRuntime,setupLocal} from './release-config.mjs';
checkRuntime();
if(process.argv.includes('--check-runtime'))console.log('Node runtime OK.');
else{
 const result=setupLocal(fileURLToPath(new URL('../',import.meta.url)));
 console.log(result.created?'Yerel .env oluşturuldu. İlk admin parolasını dosyadan okuyun.':'.env zaten mevcut; değiştirilmedi.');
 console.log('npm run start:beta → http://127.0.0.1:4180 (varsayılan port)');
}
