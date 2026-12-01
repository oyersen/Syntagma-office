import {buildV2} from '../src/v2/server.mjs';
const env={SYNTAGMA_ADMIN_PASSWORD:'test-only-mcp-password-123',ENABLE_LIVE:'0',SYNTAGMA_MCP_ENDPOINTS:JSON.stringify([{id:'fixture',url:'http://127.0.0.1:9000/mcp',tools:['lookup']}])};
const tool={name:'lookup',annotations:{readOnlyHint:true},inputSchema:{type:'object',properties:{q:{type:'string'}},required:['q'],additionalProperties:false}};
buildV2({file:':memory:',env,delay:5,mcpRequest:async(u,o)=>{const b=JSON.parse(o.body);return new Response(JSON.stringify({jsonrpc:'2.0',id:b.id,result:{resultType:'complete',...(b.method==='tools/list'?{tools:[tool]}:{content:[{type:'text',text:'Fixture tool result'}]})}}),{headers:{'Content-Type':'application/json'}});}}).listen(4185,'127.0.0.1');
