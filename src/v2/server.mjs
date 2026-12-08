import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {resolve,sep,extname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {openDb,snapshot,audit} from './db.mjs';
import {resolveOffice,officeCatalog,officeSchema,createOffice,setOfficeStatus,assertScopedDataReady} from './office-scope.mjs';
import {createAuth,initialize,fail} from './auth.mjs';
import {validateLocalRequest,validateJsonRequest} from './request-policy.mjs';
import {saveObject,saveRoom,saveAgent,createUser,updateUser,remove} from './registry.mjs';
import {templates,previewCompany,installCompany,companySnapshot} from './company.mjs';
import {dashboard} from './dashboard.mjs';
import {createProjects} from './projects.mjs';
import {createExecution} from './execution.mjs';
import {createMcp} from './mcp.mjs';
import {createMemory,listJobMemories,saveJobMemory} from './memory.mjs';
import {validateDag,executeDag,listWorkflows,saveWorkflow} from './workflow-dag.mjs';
import {createResearch} from './github-research.mjs';
import {createIntegrations} from './integrations.mjs';
import {createAgentPrototypes} from './agent-prototypes.mjs';
import {createAgentInstances} from './agent-instances.mjs';
import {createOperations} from './operations.mjs';
import {createModelHub} from './model-hub.mjs';
import {createWorkforce} from './workforce.mjs';
import {createProviders} from '../providers.mjs';
import {createProviderHealth} from '../provider-health.mjs';
const root=fileURLToPath(new URL('../../',import.meta.url));
const appRoot=resolve(root,'public/app');
const appMime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.svg':'image/svg+xml','.json':'application/json; charset=utf-8','.png':'image/png','.ico':'image/x-icon'};
const staticFiles={
 '/':['public/v2/index.html','text/html'], '/login':['public/v2/index.html','text/html'], '/office':['public/v2/index.html','text/html'], '/admin':['public/v2/index.html','text/html'],
 '/v2/provider-panel.js':['public/v2/provider-panel.js','text/javascript'],
 '/v2/model-hub-panel.js':['public/v2/model-hub-panel.js','text/javascript'],
'/v2/workflow-studio.js':['public/v2/workflow-studio.js','text/javascript'],
 '/v2/dashboard-panel.js':['public/v2/dashboard-panel.js','text/javascript'],
 '/v2/department-tone.js':['public/v2/department-tone.js','text/javascript'],
 '/v2/command-center.js':['public/v2/command-center.js','text/javascript'],
 '/v2/workspace-nav.js':['public/v2/workspace-nav.js','text/javascript'],
 '/v2/ui-kit.js':['public/v2/ui-kit.js','text/javascript'],
 '/v2/job-history.js':['public/v2/job-history.js','text/javascript'],
 '/v2/context-lifecycle.js':['public/v2/context-lifecycle.js','text/javascript'],
 '/v2/performance-monitor.js':['public/v2/performance-monitor.js','text/javascript'],
 '/v2/graphics-quality.js':['public/v2/graphics-quality.js','text/javascript'],
 '/v2/render-resources.js':['public/v2/render-resources.js','text/javascript'],
 '/v2/render-budget.js':['public/v2/render-budget.js','text/javascript'],
 '/v2/office-view.js':['public/v2/office-view.js','text/javascript'],
 '/v2/label-layout.js':['public/v2/label-layout.js','text/javascript'],
 '/v2/project-panel.js':['public/v2/project-panel.js','text/javascript'],
 '/v2/execution-panel.js':['public/v2/execution-panel.js','text/javascript'],
 '/v2/mcp-panel.js':['public/v2/mcp-panel.js','text/javascript'],
 '/v2/memory-panel.js':['public/v2/memory-panel.js','text/javascript'],
 '/v2/integration-hub.js':['public/v2/integration-hub.js','text/javascript'],
 '/v2/company-builder.js':['public/v2/company-builder.js','text/javascript'],
 '/v2/org-panel.js':['public/v2/org-panel.js','text/javascript'],
 '/v2/agent-inspector.js':['public/v2/agent-inspector.js','text/javascript'],
 '/v2/avatar-motion.js':['public/v2/avatar-motion.js','text/javascript'], '/v2/avatar-rig.js':['public/v2/avatar-rig.js','text/javascript'],
 '/v2/room-geometry.js':['public/v2/room-geometry.js','text/javascript'],
 '/v2/navigation.js':['public/v2/navigation.js','text/javascript'], '/v2/layout.js':['public/v2/layout.js','text/javascript'],
 '/v2/toast.js':['public/v2/toast.js','text/javascript'],
 '/v2/wizard.js':['public/v2/wizard.js','text/javascript'],
 '/v2/app.js':['public/v2/app.js','text/javascript'], '/v2/scene.js':['public/v2/scene.js','text/javascript'], '/v2/style.css':['public/v2/style.css','text/css'],
 '/vendor/three.module.js':['node_modules/three/build/three.module.js','text/javascript'], '/vendor/three.core.js':['node_modules/three/build/three.core.js','text/javascript']
};
export function buildV2({file=resolve(root,'data/v2.sqlite'),env=process.env,providers=createProviders(env),delay=1000,researchRequest=fetch,mcpRequest=fetch,executionRunner,modelSync=null}={}){
 const db=openDb(file);try{initialize(db,env);}catch(e){db.close();throw e;}const health=createProviderHealth(providers),auth=createAuth(db),operations=createOperations(db),modelHub=createModelHub(db,providers,operations,{syncCatalog:modelSync}),integrations=createIntegrations(db),research=createResearch(db,researchRequest),memory=createMemory(db),mcp=createMcp(db,env,mcpRequest),execution=createExecution(db,env,executionRunner),projects=createProjects(db),prototypes=createAgentPrototypes(db,providers),workforce=createWorkforce(db,providers,{delay,operations,integrations,research,memory,mcp,execution}),instances=createAgentInstances(db,providers,{isBusy:()=>Boolean(workforce.active||workforce.queued)});
 const server=createServer(async(req,res)=>{
  res.setHeader('Cache-Control','no-store');res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Referrer-Policy','no-referrer');
  res.setHeader('Content-Security-Policy',"default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'self'; object-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'");
  const send=(status,data)=>{res.writeHead(status,{'Content-Type':'application/json; charset=utf-8'});res.end(JSON.stringify(data));};
  try{
   validateLocalRequest(req.headers,server.address().port);
   const path=new URL(req.url,'http://localhost').pathname,method=req.method;
   if(method==='GET'&&path==='/health')return send(200,{ok:true});
   if(method==='GET'&&Object.hasOwn(staticFiles,path)){const [f,type]=staticFiles[path];const bytes=await readFile(resolve(root,f));res.writeHead(200,{'Content-Type':type+'; charset=utf-8'});return res.end(bytes);}
   if(method==='GET'&&(path==='/app'||path.startsWith('/app/'))){
    let rel=path.slice(4);
    try{rel=decodeURIComponent(rel);}catch{throw fail(400,'Geçersiz yol.');}
    const cleanRel=rel.replace(/^\/+/,'');
    const candidate=cleanRel?resolve(appRoot,cleanRel):resolve(appRoot,'index.html');
    if(candidate!==appRoot&&!candidate.startsWith(appRoot+sep))throw fail(403,'Geçersiz yol.');
    const ext=extname(candidate).toLowerCase();
    const target=ext?candidate:resolve(appRoot,'index.html');
    try{const bytes=await readFile(target);res.writeHead(200,{'Content-Type':appMime[extname(target).toLowerCase()]||'application/octet-stream'});return res.end(bytes);}
    catch{throw fail(404,'Bulunamadı.');}
   }
   if(!path.startsWith('/api/'))throw fail(404,'Bulunamadı.');
   let body={};if(['POST','PUT','DELETE'].includes(method)){
    validateJsonRequest(req.headers);
    const chunks=[];let size=0;for await(const c of req){size+=c.length;if(size>65536)throw fail(413,'İstek çok büyük.');chunks.push(c);}
    try{body=JSON.parse(Buffer.concat(chunks).toString('utf8'));if(!body||typeof body!=='object'||Array.isArray(body))throw Error();}catch{throw fail(400,'Geçersiz JSON.');}
   }
   if(path==='/api/login'&&method==='POST'){if(new URL(req.url,'http://localhost').searchParams.has('officeId')||Object.hasOwn(body,'officeId'))throw fail(400,'Giriş ofis bağlamı taşımaz.');const user=auth.login(req,res,body);audit(db,user.id,'login');return send(200,user);}
   const user=auth.current(req);if(!user)throw fail(401,'Oturum gerekli.');
   if(path==='/api/me'&&method==='GET'){resolveOffice(db,req,body);return send(200,user);}
   if(path==='/api/logout'&&method==='POST'){resolveOffice(db,req,body);auth.logout(req,res);audit(db,user.id,'logout');return send(200,{ok:true});}
   if(path.startsWith('/api/admin/')&&user.role!=='ADMIN')throw fail(403,'Admin yetkisi gerekli.');
   if(method!=='GET'&&user.role==='VIEWER')throw fail(403,'Yazma yetkisi yok.');
   const office=resolveOffice(db,req,body,method!=='GET'&&!path.startsWith('/api/admin/offices'));
   if(path==='/api/offices'&&method==='GET')return send(200,officeCatalog(db));
   const officeRoute=/^\/api\/offices\/([a-f0-9-]{36}|default)$/.exec(path);
   if(officeRoute&&method==='GET'){if(new URL(req.url,'http://localhost').searchParams.has('officeId')&&office.id!==officeRoute[1])throw fail(400,'Çelişkili officeId.');const entry=officeCatalog(db).find(o=>o.id===officeRoute[1]);if(!entry)throw fail(404,'Ofis yok.');return send(200,entry);}
   if(path==='/api/admin/offices'&&method==='POST')return send(201,createOffice(db,body,user));
   const officeAdmin=/^\/api\/admin\/offices\/([a-f0-9-]{36}|default)$/.exec(path);
   if(officeAdmin&&method==='PUT'){if((new URL(req.url,'http://localhost').searchParams.has('officeId')||Object.hasOwn(body,'officeId'))&&office.id!==officeAdmin[1])throw fail(400,'Çelişkili officeId.');return send(200,setOfficeStatus(db,officeAdmin[1],body.status,user));}
   assertScopedDataReady(db);




   if(path==='/api/state'&&method==='GET'){return send(200,{...snapshot(db,office.id),companies:companySnapshot(db,office.id),active:workforce.activeOffice===office.id?workforce.active:null,queued:workforce.queued,cancelling:workforce.activeOffice===office.id?workforce.cancelling:null,providers:providers.list(),tools:integrations.catalog(office.id),researchGrants:research.list(office.id),memories:memory.metadata(office.id),mcpChoices:mcp.choices(office.id),executionChoices:execution.choices(office.id),schema:officeSchema(office.office)});}
   if(path==='/api/models/catalog'&&method==='GET')return send(200,modelHub.catalog());
   if(path==='/api/models/sync'&&method==='POST')return send(200,await modelHub.sync(body,user));
   if(path==='/api/models/recommend'&&method==='GET'){const role=new URL(req.url,'http://localhost').searchParams.get('role')||'';return send(200,modelHub.recommend(role,office.id));}
   if(path==='/api/workflows'&&method==='GET')return send(200,listWorkflows(db,office.id));
   const jobMemMatch=path.match(/^\/api\/jobs\/([^/]+)\/memories$/);
   if(jobMemMatch&&method==='GET')return send(200,listJobMemories(db,decodeURIComponent(jobMemMatch[1]),office.id));
   if(jobMemMatch&&method==='POST'){const saved=saveJobMemory(db,decodeURIComponent(jobMemMatch[1]),body||{},user,office.id);audit(db,user.id,'job_memory_save:'+saved.id,office.id);return send(201,saved);}
   if(path==='/api/workflows'&&method==='POST'){
     if(user.role==='VIEWER')throw fail(403,'Görüntüleyici rolü iş akışı kaydedemez.');
     try{const saved=saveWorkflow(db,office.id,body||{},user);audit(db,user.id,'workflow_save:'+saved.id,office.id);return send(201,saved);}
     catch(e){if(e.status)throw e;if(/çağrı sınırı doldu/i.test(e.message))throw fail(429,e.message);throw fail(400,e.message);}
   }
   if(path==='/api/workflows/dag/validate'&&method==='POST'){
     try{const dag=validateDag(body?.nodes);return send(200,{valid:true,layers:dag.layers.map((l)=>l.map((n)=>n.id))});}
     catch(e){if(e.status)throw e;if(/çağrı sınırı doldu/i.test(e.message))throw fail(429,e.message);throw fail(400,e.message);}
   }
   if(path==='/api/workflows/dag/run'&&method==='POST'){
     if(user.role==='VIEWER')throw fail(403,'Görüntüleyici rolü iş akışı çalıştıramaz.');
     try{
       const officeAgents=snapshot(db,office.id).agents||[];
      const nodes=Array.isArray(body?.nodes)?body.nodes:[];
      let liveCount=0;
      for(const node of nodes){
        let matched=null;
        if(node?.agentId){matched=officeAgents.find((a)=>a.id===node.agentId);if(!matched)throw fail(400,'Ofiste eşleşen ajan bulunamadı: '+node.agentId);}
        else if(node?.role){matched=officeAgents.find((a)=>a.role===node.role);if(!matched)throw fail(400,'Ofiste eşleşen rol ajanı bulunamadı: '+node.role);}
        else{matched=officeAgents[0]||null;}
        const pId=matched?.provider||'demo';
        if(pId!=='demo')liveCount++;
      }
      if(liveCount>0){
        const uSum=operations.summary();
        const rem=Math.max(0,uSum.dailyLiveLimit-uSum.liveCallsToday);
        if(liveCount>rem)throw fail(429,'Günlük gerçek model çağrı sınırı doldu.');
      }
      const dagJobId='dag-'+office.id+'-'+Date.now();
      let dagJobCreated=false;
      let outcome;
      try{
       outcome=await executeDag(body?.nodes,async(node,{upstreamOutputs})=>{
         const agent=node.agentId?officeAgents.find((a)=>a.id===node.agentId):node.role?officeAgents.find((a)=>a.role===node.role):(officeAgents[0]||null);
         const providerId=agent?.provider||'demo';
         if(providerId!=='demo'){
           if(!providers.ready(providerId))throw new Error('Model hazır değil: ENABLE_LIVE=1, OLLAMA_MODEL ve Ollama servisini kontrol edin.');
           if(body?.confirmLive!==true)throw new Error('Gerçek model kullanımı için confirmLive onayı gerekli.');
          if(!dagJobCreated){db.prepare("INSERT OR IGNORE INTO jobs(id,title,status,created,owner,office_id) VALUES(?,?,?,?,?,?)").run(dagJobId,'DAG Run','running',Date.now(),user.id,office.id);dagJobCreated=true;}
          db.prepare("INSERT OR IGNORE INTO jobs(id,title,status,created,owner,office_id) VALUES(?,?,?,?,?,?)").run(dagJobId,'DAG Run','running',Date.now(),user.id,office.id);
          const usageId=operations.begin(dagJobId,agent?.id||'dag',providerId,office.id);
          let usage=null;
          const upstreamText=Object.entries(upstreamOutputs).map(([k,v])=>`${k}: ${v?.output||''}`).join('\n');
          const prompt=upstreamText?`${node.task||node.id}\n\nÖnceki çıktılar:\n${upstreamText}`:(node.task||node.id);
          try{
           const output=String(await providers.run(providerId,{agent,prompt,context:[],onUsage:u=>{usage=u;}})||'');
           operations.finish(usageId,'completed',usage);
           return {id:node.id,agentId:agent?.id||null,role:agent?.role||node.role||null,provider:providerId,status:'completed',upstreamCount:Object.keys(upstreamOutputs).length,output};
          }catch(err){operations.finish(usageId,'failed',usage);throw err;}
         }
         const upstreamText=Object.entries(upstreamOutputs).map(([k,v])=>`${k}: ${v?.output||''}`).join('\n');
         const prompt=upstreamText?`${node.task||node.id}\n\nÖnceki çıktılar:\n${upstreamText}`:(node.task||node.id);
         const output=providerId==='demo'
           ?`[Simülasyon · ${agent?`${agent.name} (${agent.role})`:(node.role||'genel')}] ${node.task||node.id}`
           :String(await providers.run(providerId,{agent,prompt,context:[]})||'');
         return {
           id:node.id,
           agentId:agent?.id||null,
           role:agent?.role||node.role||null,
           provider:providerId,
           status:'completed',
           upstreamCount:Object.keys(upstreamOutputs).length,
           output
         };
       },{concurrency:body?.concurrency});
       if(dagJobCreated)db.prepare("UPDATE jobs SET status='completed' WHERE id=?").run(dagJobId);
      }catch(dagErr){if(dagJobCreated)db.prepare("UPDATE jobs SET status='failed' WHERE id=?").run(dagJobId);throw dagErr;}
      audit(db,user.id,'workflow_dag_run',office.id);
       return send(200,outcome);
     }catch(e){if(e.status)throw e;throw fail(400,e.message);}
   }
   if(path==='/api/projects'&&method==='GET')return send(200,projects.list(office.id));
   if(path==='/api/projects'&&method==='POST')return send(201,projects.create(body,user,office.id));

   const projectRoute=/^\/api\/projects\/([a-f0-9-]{36})\/(tasks|documents)$/.exec(path);
   if(projectRoute&&method==='POST')return send(201,projectRoute[2]==='tasks'?projects.addTask(projectRoute[1],body,user,office.id):projects.document(projectRoute[1],body,user,office.id));

   const docRoute=/^\/api\/project-documents\/([a-f0-9-]{36})$/.exec(path);
   if(docRoute&&method==='GET')return send(200,projects.readDoc(docRoute[1],office.id));
   if(method==='GET'&&path==='/api/artifacts')return send(200,integrations.list(user,office.id));

   if(method==='GET'&&/^\/api\/artifacts\/[a-f0-9-]{36}$/.test(path)){
    const file=integrations.download(path.split('/').at(-1),user,office.id);
    res.writeHead(200,{'Content-Type':'application/octet-stream','Content-Disposition':'attachment; filename="'+file.filename+'"','Content-Length':file.content.length,'X-Artifact-SHA256':file.sha256});return res.end(file.content);

   }
   if(path.startsWith('/api/admin/')&&user.role!=='ADMIN')throw fail(403,'Admin yetkisi gerekli.');
   if(path==='/api/admin/company/templates'&&method==='GET')return send(200,templates());
   if(path==='/api/admin/instances'&&method==='GET')return send(200,instances.list(user,office.id));
   const instanceDetail=/^\/api\/admin\/instances\/([a-zA-Z0-9-]+)$/.exec(path);
   if(instanceDetail&&method==='GET')return send(200,instances.detail(instanceDetail[1],user,office.id));
   const instanceApply=/^\/api\/admin\/instances\/([a-zA-Z0-9-]+)\/apply$/.exec(path);




   const busy=()=>{if(workforce.active||workforce.queued)throw fail(409,'Aktif görev sırasında yapı değiştirilemez.');};
   if(path==='/api/admin/company/preview'&&method==='POST'){busy();return send(200,previewCompany(db,body,office.id));}
   if(path==='/api/admin/company/install'&&method==='POST'){busy();return send(201,installCompany(db,body,providers,user.id,office.id));}
   if(path==='/api/admin/instances'&&method==='POST'){busy();return send(201,instances.create(body,user,office.id));}
   if(instanceDetail&&method==='PUT'){busy();return send(200,instances.edit(instanceDetail[1],body,user,office.id));}

   if(instanceApply&&method==='POST'){busy();return send(200,instances.apply(instanceApply[1],body,user,office.id));}
   const sceneMatch=/^\/api\/admin\/(agents|objects|rooms)(?:\/([a-zA-Z0-9-]+))?$/.exec(path);
   if(sceneMatch){
    busy();const [,type,id]=sceneMatch;let result;
    if(method==='DELETE'&&id){remove(db,type,id,user.id,office.id);result=id;}
    else if((method==='POST'&&!id||method==='PUT'&&id)&&type==='objects')result=saveObject(db,body,id,office.id);
    else if((method==='POST'&&!id||method==='PUT'&&id)&&type==='rooms')result=saveRoom(db,body,id,office.id);
    else if((method==='POST'&&!id||method==='PUT'&&id)&&type==='agents')result=saveAgent(db,body,id,providers,office.id);
    else throw fail(405,'İşlem desteklenmiyor.');
 
    audit(db,user.id,method+':'+type+':'+result,office.id);return send(200,{id:result});
   }
   // MO-06 admin endpoints scoped by office_id (protected by ADMIN check at L73 & L88).
   if(path==='/api/admin/execution'&&method==='GET')return send(200,execution.registry(user,office.id));
   if(path==='/api/admin/execution/presets'&&method==='POST')return send(201,execution.create(body,user,office.id));
   if(method==='DELETE'&&/^\/api\/admin\/execution\/presets\/[a-f0-9-]{36}$/.test(path)){execution.revoke(path.split('/').at(-1),user,office.id);return send(200,{ok:true});}
   if(path==='/api/admin/mcp'&&method==='GET')return send(200,mcp.registry(user,office.id));
   if(path==='/api/admin/mcp/discover'&&method==='POST')return send(200,await mcp.discover(body.serverId,user,office.id));
   if(path==='/api/admin/mcp/presets'&&method==='POST')return send(201,mcp.createPreset(body,user,office.id));
   if(method==='DELETE'&&/^\/api\/admin\/mcp\/presets\/[a-f0-9-]{36}$/.test(path)){mcp.revoke(path.split('/').at(-1),user,office.id);return send(200,{ok:true});}
   if(path==='/api/admin/memory'&&method==='GET')return send(200,memory.list(user,new URL(req.url,'http://localhost').searchParams.get('q')||'',office.id));
   if(path==='/api/admin/memory'&&method==='POST')return send(201,memory.save(body,user,undefined,office.id));
   if(/^\/api\/admin\/memory\/[a-f0-9-]{36}$/.test(path)){const id=path.split('/').at(-1);if(method==='PUT')return send(200,memory.save(body,user,id,office.id));if(method==='DELETE'){memory.remove(id,body.version,user,office.id);return send(200,{ok:true});}}
   if(path==='/api/admin/research'&&method==='PUT')return send(200,research.setGrant(body,user,office.id));
   if(path==='/api/admin/integrations'&&method==='PUT'){integrations.setEnabled(body.enabled,user,office.id);return send(200,integrations.catalog(office.id));}
   // MO-07 workforce, AQE, Inspector and dashboard routes scoped by office_id.






   const taskRoute=/^\/api\/project-tasks\/([a-f0-9-]{36})\/(run|accept)$/.exec(path);
   if(taskRoute&&method==='POST'){if(taskRoute[2]==='accept')return send(200,projects.accept(taskRoute[1],body,user,office.id));const plan=projects.prepare(taskRoute[1],body,user,office.id);const {id,done}=workforce.submit(plan.body,user,plan,office.id);done.catch(()=>console.error('Workflow persistence error'));return send(202,{id});}






   if(method==='GET'&&/^\/api\/jobs\/[a-zA-Z0-9-]+$/.test(path)){const id=path.split('/').at(-1),job=db.prepare('SELECT * FROM jobs WHERE id=? AND office_id=?').get(id,office.id);if(!job)throw fail(404,'Görev yok.');const stored=db.prepare('SELECT contract FROM job_contracts WHERE job=? AND office_id=?').get(id,office.id);return send(200,{job,contract:stored?JSON.parse(stored.contract):null,events:db.prepare('SELECT * FROM events WHERE job=? AND office_id=? ORDER BY seq').all(id,office.id),usage:db.prepare('SELECT agent,provider,status,input_tokens,output_tokens,created,finished FROM usage_log WHERE job=? AND office_id=? ORDER BY created').all(id,office.id),profiles:db.prepare('SELECT position,agent_id,office_id,prototype_id,prototype_version,name,role,provider,department,desk,room_id,company_id,profile_revision FROM job_agent_snapshots WHERE job=? AND office_id=? ORDER BY position').all(id,office.id)});}
   if(method==='POST'&&/^\/api\/jobs\/[a-zA-Z0-9-]+\/cancel$/.test(path)){
    if(user.role==='VIEWER')throw fail(403,'Yazma yetkisi yok.');const id=path.split('/')[3],status=workforce.cancel(id,user,office.id);audit(db,user.id,'cancel:'+id,office.id);return send(200,{status});
   }
   if(path==='/api/jobs'&&method==='POST'){
    if(user.role==='VIEWER')throw fail(403,'Yazma yetkisi yok.');const {id,done}=workforce.submit(body,user,null,office.id);done.catch(()=>console.error('Workflow persistence error'));audit(db,user.id,'job:'+id,office.id);return send(202,{id});
   }
   if(!path.startsWith('/api/admin/'))throw fail(404,'Bulunamadı.');
   if(user.role!=='ADMIN')throw fail(403,'Admin yetkisi gerekli.');
   if(path==='/api/admin/dashboard'&&method==='GET'){const days=new URL(req.url,'http://localhost').searchParams.get('days')??'7';if(!['7','30'].includes(days))throw fail(400,'Rapor aralığı 7 veya 30 gün olmalı.');return send(200,dashboard(db,Number(days),undefined,office.id));}

   if(office.id!=='default')throw fail(409,'İkinci ofis veri yolları henüz kapalı.');if(path==='/api/admin/users'&&method==='GET')return send(200,db.prepare('SELECT id,name,role FROM users').all());
   if(path==='/api/admin/audit'&&method==='GET')return send(200,db.prepare('SELECT * FROM audit ORDER BY seq DESC LIMIT 100').all());












   if(path==='/api/admin/models/policy'&&method==='PUT')return send(200,modelHub.setPolicy(body,user));
   if(path==='/api/admin/models/benchmarks'&&method==='POST')return send(201,modelHub.recordBenchmark(body,user));
   if(path==='/api/admin/provider-health'&&method==='GET')return send(200,health.list());
   if(path==='/api/admin/provider-health'&&method==='POST'){const result=await health.probe(body);audit(db,user.id,'provider.probe:'+result.id+':'+result.status);return send(200,result);}
   if(path==='/api/admin/usage'&&method==='GET')return send(200,operations.summary());
   if(path==='/api/admin/usage'&&method==='PUT'){operations.setLimit(body.dailyLiveLimit);audit(db,user.id,'usage-limit:'+body.dailyLiveLimit);return send(200,operations.summary());}

   if(path==='/api/admin/prototypes'&&method==='GET')return send(200,prototypes.list(user));



   const prototypeDetail=/^\/api\/admin\/prototypes\/([a-zA-Z0-9:-]+)$/.exec(path);
   if(prototypeDetail&&method==='GET')return send(200,prototypes.detail(prototypeDetail[1],user));
   if(workforce.active||workforce.queued)throw fail(409,'Aktif görev sırasında yapı değiştirilemez.');
   if(path==='/api/admin/prototypes'&&method==='POST')return send(201,prototypes.create(body,user));




   const prototypeAction=/^\/api\/admin\/prototypes\/([a-zA-Z0-9:-]+)\/(versions|archive)$/.exec(path);
   if(prototypeAction&&method==='POST')return send(prototypeAction[2]==='versions'?201:200,prototypeAction[2]==='versions'?prototypes.revise(prototypeAction[1],body,user):prototypes.archive(prototypeAction[1],user));


   const match=/^\/api\/admin\/users(?:\/([a-zA-Z0-9-]+))?$/.exec(path);if(!match)throw fail(404,'Bulunamadı.');
   const [,id]=match;let result;
   if(method==='DELETE'&&id){remove(db,'users',id,user.id);result=id;}
   else if(method==='POST'&&!id)result=createUser(db,body);
   else if(method==='PUT'&&id)result=updateUser(db,body,id,user.id);
   else throw fail(405,'İşlem desteklenmiyor.');

   audit(db,user.id,method+':users:'+result);return send(200,{id:result});








  }catch(e){if(!res.headersSent)return send(e.status||500,{error:e.status?e.message:'Sunucu hatası.'});res.destroy();}
 });
 server.on('close',()=>{if(!workforce.active)db.close();});
 return server;
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){const port=Number(process.env.V2_PORT||4180);buildV2().listen(port,'127.0.0.1',()=>console.log('SYNTAGMA v0.2 http://127.0.0.1:'+port));}
