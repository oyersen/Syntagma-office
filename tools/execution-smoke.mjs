// Explicit opt-in: run only on a dedicated test host with a trusted preinstalled image.
import assert from 'node:assert/strict';
import {executionConfig,runContainer} from '../src/v2/execution-runner.mjs';
if(!process.argv.includes('--confirm')||process.env.SYNTAGMA_EXEC_ENABLED!=='1')throw Error('Explicit --confirm and SYNTAGMA_EXEC_ENABLED=1 required.');
const config=executionConfig(process.env);
const code='import assert from "node:assert/strict"; import {writeFileSync} from "node:fs"; assert.equal(process.getuid(),65534); assert.throws(()=>writeFileSync("/syntagma-smoke","x")); writeFileSync("/tmp/syntagma-smoke","ok"); console.log("syntagma-smoke-ok");';
const r=await runContainer(config,code);assert.equal(r.status,'passed',JSON.stringify(r));assert.match(r.stdout,/syntagma-smoke-ok/);
console.log('Real Docker smoke passed: nonroot UID, read-only root, writable temporary workspace and successful cleanup. Not a complete isolation/security audit.');
