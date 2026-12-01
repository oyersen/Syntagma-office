import {createHash} from 'node:crypto';import {buildV2} from '../src/v2/server.mjs';
const bytes=Buffer.from('Public test fixture');const sha=createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');
buildV2({file:':memory:',env:{SYNTAGMA_ADMIN_PASSWORD:'test-only-research-password-123',ENABLE_LIVE:'0'},delay:5,researchRequest:async()=>new Response(JSON.stringify({type:'file',path:'README.md',size:bytes.length,encoding:'base64',content:bytes.toString('base64'),sha}))}).listen(4183,'127.0.0.1');
