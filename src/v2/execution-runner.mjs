import {spawn} from 'node:child_process';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {randomUUID} from 'node:crypto';
export function capture(file,args,{input='',timeout=5000,limit=16384,env=process.env}={}){
 return new Promise(resolve=>{let child;try{child=spawn(file,args,{shell:false,env,stdio:['pipe','pipe','pipe'],windowsHide:true});}catch{return resolve({status:'spawn_error',code:null,stdout:'',stderr:''});}
  let status=null,n=0,done=false;const out=[],err=[];
  const finish=(code)=>{if(done)return;done=true;clearTimeout(timer);resolve({status:status||'exit',code,stdout:Buffer.concat(out).toString('utf8'),stderr:Buffer.concat(err).toString('utf8')});};
  const stop=s=>{if(status)return;status=s;child.kill('SIGKILL');};
  const timer=setTimeout(()=>stop('timeout'),timeout);
  for(const [stream,parts] of [[child.stdout,out],[child.stderr,err]])stream.on('data',b=>{if(status)return;if(n+b.length>limit){stop('output_limit');return;}n+=b.length;parts.push(b);});
  child.on('error',()=>{status='spawn_error';finish(null);});child.on('close',finish);child.stdin.on('error',()=>{});child.stdin.end(input);
 });
}
export function executionConfig(env,platform=process.platform){
 if(env.SYNTAGMA_EXEC_ENABLED!=='1')return null;
 if(platform!=='linux'||!/^sha256:[a-f0-9]{64}$/.test(env.SYNTAGMA_EXEC_IMAGE||''))throw Error('Execution requires Linux and an explicitly pinned local image ID.');
 return {image:env.SYNTAGMA_EXEC_IMAGE};
}
export function dockerArgs(image,name){return ['container','create','--name',name,'--label','syntagma.execution=1','--pull=never','--network=none','--read-only','--user=65534:65534','--cap-drop=ALL','--security-opt=no-new-privileges','--pids-limit=32','--memory=128m','--memory-swap=128m','--cpus=0.5','--ipc=none','--no-healthcheck','--restart=no','--log-driver=none','--ulimit','core=0:0','--tmpfs','/tmp:rw,noexec,nosuid,nodev,size=16m,mode=1777','--workdir=/tmp','--interactive','--entrypoint=/usr/local/bin/node',image,'--input-type=module','-'];}
export async function runContainer(config,code,{command=capture,name='syntagma-exec-'+randomUUID(),check=()=>{}}={}){
 const dir=await mkdtemp(join(tmpdir(),'syntagma-docker-'));const env={PATH:'/usr/bin:/bin',HOME:dir};const call=(args,opts={})=>command('/usr/bin/docker',['--config',dir,'--host','unix:///var/run/docker.sock',...args],{env,...opts});
 let result={status:'infrastructure_error',code:null,stdout:'',stderr:''},attempted=false;
 try{
  const image=await call(['image','inspect',config.image]);if(image.status!=='exit'||image.code!==0)return result;
  const parsed=JSON.parse(image.stdout);if(!Array.isArray(parsed)||parsed.length!==1||parsed[0].Id!==config.image||parsed[0].Os!=='linux'||Object.keys(parsed[0].Config?.Volumes||{}).length)return result;
  check();attempted=true;const created=await call(dockerArgs(config.image,name));if(created.status!=='exit'||created.code!==0)return result;
  check();const run=await call(['container','start','--attach','--interactive',name],{input:code,timeout:10000});
  result={...run,status:run.status==='exit'?'infrastructure_error':run.status};
  if(run.status==='exit'){
   const inspection=await call(['container','inspect','--format','{{json .State}}',name]);
   if(inspection.status==='exit'&&inspection.code===0){const state=JSON.parse(inspection.stdout);if(state.Status==='exited'&&Number.isInteger(state.ExitCode)&&state.ExitCode>=0&&!state.Error&&run.code===state.ExitCode)result={...run,status:state.ExitCode===0&&!state.OOMKilled?'passed':'failed'};}
  }
 }catch{result={status:'infrastructure_error',code:null,stdout:'',stderr:''};}
 finally{if(attempted){try{const clean=await call(['container','rm','--force','--volumes',name]);if(clean.status!=='exit'||clean.code!==0)result.status='cleanup_unverified';}catch{result.status='cleanup_unverified';}}await rm(dir,{recursive:true,force:true}).catch(()=>{});}
 return result;
}
