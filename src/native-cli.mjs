import {spawn} from 'node:child_process';
import {mkdtemp,rm,stat} from 'node:fs/promises';
import {join,isAbsolute} from 'node:path';
import {tmpdir,homedir} from 'node:os';
const MAX=524288;
export function cliArgs(engine,model){
 if(typeof model!=='string'||!/^[A-Za-z0-9][A-Za-z0-9._-]{0,99}$/.test(model))throw Error('Invalid model.');
 if(engine==='codex')return ['--ask-for-approval','never','exec','--json','--ephemeral','--ignore-user-config','--skip-git-repo-check','--sandbox','read-only','--model',model,'-'];
 if(engine==='claude')return ['-p','--output-format','json','--no-session-persistence','--permission-mode','dontAsk','--tools','','--disallowedTools','mcp__*','--strict-mcp-config','--mcp-config','{"mcpServers":{}}','--setting-sources','','--no-chrome','--max-turns','1','--model',model];
 throw Error('Invalid engine.');
}
export function parseCli(engine,stdout){
 let output,usage;
 if(typeof stdout!=='string'||Buffer.byteLength(stdout)>MAX)throw Error('Invalid CLI output.');
 if(engine==='codex'){
  let completed=false,started=false,thread=false;const items=new Set();
  for(const line of stdout.split(/\r?\n/).filter(Boolean)){
   const e=JSON.parse(line);if(completed||!e||typeof e.type!=='string')throw Error('Unexpected event.');
   if(e.type==='thread.started'&&!thread&&!started){thread=true;continue;}
   if(e.type==='turn.started'&&thread&&!started){started=true;continue;}
   if(!started)throw Error('Unexpected event.');
   if(e.type==='item.started'||e.type==='item.updated'||e.type==='item.completed'){
    const i=e.item;if(!i||!['reasoning','agent_message'].includes(i.type))throw Error('Tool activity or unsupported CLI event.');
    if(e.type==='item.completed'&&i.type==='agent_message'){if(typeof i.id!=='string'||items.has(i.id)||typeof i.text!=='string')throw Error('Invalid message.');items.add(i.id);output=i.text;}continue;
   }
   if(e.type==='turn.completed'){completed=true;usage={input:e.usage?.input_tokens,output:e.usage?.output_tokens};continue;}
   throw Error('CLI failed or unsupported event.');
  }
  if(!completed)throw Error('Incomplete CLI turn.');
 }else if(engine==='claude'){
  const r=JSON.parse(stdout);if(r?.type!=='result'||r.subtype!=='success'||r.is_error!==false||r.num_turns!==1)throw Error('Incomplete CLI result.');output=r.result;usage={input:r.usage?.input_tokens,output:r.usage?.output_tokens};
 }else throw Error('Invalid engine.');
 if(typeof output!=='string'||!output.trim()||output.length>24000)throw Error('Invalid CLI text.');return {output,usage};
}
// Linux process-group cancellation is best-effort; external isolation is required.
export function captureNative(file,args,{input,cwd,env,signal,timeout=75000,limit=MAX}={}){
 return new Promise((resolve,reject)=>{
  if(signal?.aborted)return reject(Error('Cancelled.'));let child;try{child=spawn(file,args,{cwd,env,shell:false,detached:true,stdio:['pipe','pipe','pipe']});}catch{return reject(Error('CLI start failed.'));}
  let failure=false,n=0;const out=[];
  const stop=()=>{failure=true;try{if(child.pid)process.kill(-child.pid,'SIGKILL');}catch{try{child.kill('SIGKILL');}catch{}}};
  const timer=setTimeout(stop,timeout);signal?.addEventListener('abort',stop,{once:true});
  const done=()=>{clearTimeout(timer);signal?.removeEventListener('abort',stop);};
  child.stdout.on('data',b=>{n+=b.length;if(n>limit)stop();else if(!failure)out.push(b);});child.stderr.on('data',b=>{n+=b.length;if(n>limit)stop();});
  child.stdin.on('error',()=>{});child.on('error',()=>{failure=true;});child.on('close',code=>{done();if(failure||code!==0)return reject(Error('CLI failed, cancelled or exceeded limits.'));try{resolve(new TextDecoder('utf-8',{fatal:true}).decode(Buffer.concat(out)));}catch{reject(Error('Invalid CLI encoding.'));}});child.stdin.end(input);
 });
}
export function makeCliRunner(env,config,{capture=captureNative}={}){
 if(process.platform!=='linux'||process.getuid?.()===0||env.SYNTAGMA_NATIVE_WORKER_ENABLED!=='1'||env.SYNTAGMA_NATIVE_ISOLATION_ACK!=='dedicated-test-host')throw Error('Dedicated non-root Linux runtime and explicit approval required.');
 const files=new Map(config.engines.map(e=>{const f=env['SYNTAGMA_NATIVE_'+e.engine.toUpperCase()+'_BIN'];if(typeof f!=='string'||!isAbsolute(f))throw Error('Trusted absolute binary path required.');return [e.engine,f];}));
 const home=homedir(),childEnv={HOME:home,PATH:'/usr/local/bin:/usr/bin:/bin',LANG:'C.UTF-8',CODEX_HOME:join(home,'.codex'),DISABLE_UPDATES:'1',CLAUDE_CODE_SKIP_PROMPT_HISTORY:'1'};
 return async(d,{signal})=>{const f=files.get(d.engine);if(!f||!(await stat(f)).isFile()||signal.aborted)throw Error('CLI unavailable.');const dir=await mkdtemp(join(tmpdir(),'syntagma-native-'));try{return parseCli(d.engine,await capture(f,cliArgs(d.engine,d.model),{input:d.prompt,cwd:dir,env:childEnv,signal}));}finally{await rm(dir,{recursive:true,force:true});}};
}
