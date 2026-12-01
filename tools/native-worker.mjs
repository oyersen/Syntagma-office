import {nativeConfig,createNativeWorker} from '../src/native-runtime.mjs';
import {makeCliRunner} from '../src/native-cli.mjs';
if(!process.argv.includes('--confirm-isolated-host'))throw Error('Explicit isolated host confirmation required.');
const config=nativeConfig(process.env);const run=makeCliRunner(process.env,config);const server=createNativeWorker({...config,run});
server.listen(config.port,'127.0.0.1',()=>console.log('SYNTAGMA native worker · '+config.engines.map(e=>e.engine).join(', ')+' · loopback only'));
