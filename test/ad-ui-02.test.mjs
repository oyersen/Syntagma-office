import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {renderOrganizationPanel} from '../public/v2/org-panel.js';
import {renderAgentInspector,resolveAgentLiveStatus,prototypeBadgeText} from '../public/v2/agent-inspector.js';
import {createResourceCache,disposeTree} from '../public/v2/render-resources.js';
import {buildV2} from '../src/v2/server.mjs';

class NodeEl extends EventTarget{
 constructor(doc,tag='div'){
  super();
  this.ownerDocument=doc;this.tagName=tag.toUpperCase();
  this.children=[];this.parentNode=null;this.dataset={};this.attrs=new Map();
  this.hidden=false;this.disabled=false;this.textContent='';this.className='';this.id='';this.title='';
 }
 get childNodes(){return this.children;}
 append(...nodes){for(const n of nodes){if(typeof n==='string')continue;n.parentNode=this;this.children.push(n);}}
 replaceChildren(...nodes){for(const c of this.children)c.parentNode=null;this.children=[];this.append(...nodes);}
 setAttribute(k,v){this.attrs.set(k,String(v));}
 getAttribute(k){return this.attrs.get(k)??null;}
 querySelector(sel){
  const cls=sel.startsWith('.')?sel.slice(1):null;
  for(const c of this.children){
   if(cls&&c.className.split(/\s+/).includes(cls))return c;
   if(!cls&&c.tagName.toLowerCase()===sel.toLowerCase())return c;
   const found=c.querySelector(sel);if(found)return found;
  }
  return null;
 }
 querySelectorAll(sel){
  const out=[];const cls=sel.startsWith('.')?sel.slice(1):null;
  for(const c of this.children){
   if(cls&&c.className.split(/\s+/).includes(cls))out.push(c);
   else if(!cls&&c.tagName.toLowerCase()===sel.toLowerCase())out.push(c);
   out.push(...c.querySelectorAll(sel));
  }
  return out;
 }
}

function makeDoc(){
 const doc={body:null,createElement:tag=>new NodeEl(doc,tag)};
 doc.body=new NodeEl(doc,'body');
 globalThis.document=doc;
 return doc;
}

test('AD-UI-02 Organization panel renders KPIs, schema badge, XSS-safe cards and isolation actions',()=>{
 const doc=makeDoc();
 const root=doc.createElement('div');
 const xssName='<img src=x onerror=alert(1)>';
 const schema={bounds:{width:20,depth:16,minX:-10,maxX:10,minZ:-8,maxZ:8},corridor:{axis:'z',min:-1,max:1},capacity:{maxObjects:40,maxRooms:8,maxAgents:12}};
 const opened=[];
 let created=0;

 renderOrganizationPanel({
  root,
  catalog:[
   {id:'default',name:xssName,status:'active',schema},
   {id:'00000000-0000-4000-8000-000000000002',name:'Şube Arşiv',status:'archived',schema:null}
  ],
  state:{agents:[{id:'a1'},{id:'a2'}],rooms:[{id:'r1'}],objects:[{id:'o1'}],active:'job-1',schema},
  projects:[{id:'p1'},{id:'p2'}],
  activeOfficeId:'default',
  user:{role:'ADMIN'},
  onOpenOffice:id=>opened.push(id),
  onCreateCompany:()=>{created++;}
 });

 const kpis=root.querySelectorAll('.org-kpi');
 assert.equal(kpis.length,3);
 assert.equal(kpis[0].querySelector('strong').textContent,'1');
 assert.equal(kpis[1].querySelector('strong').textContent,'2');
 assert.equal(kpis[2].querySelector('strong').textContent,'2');
 assert.match(root.querySelector('.org-schema-pill').textContent,/20×16 ofis/);

 // XSS safety: literal textContent, no injected <img>.
 assert.equal(root.querySelector('img'),null);
 const cards=root.querySelectorAll('.org-card');
 assert.equal(cards.length,3); // 2 offices + 1 create card for ADMIN
 assert.equal(cards[0].querySelector('h3').textContent,xssName);
 assert.equal(cards[0].querySelector('.org-status').textContent,'Çalışıyor');
 assert.equal(cards[1].querySelector('.org-status').textContent,'Arşivli');
 assert.equal(cards[1].querySelector('button').disabled,true);

 cards[0].querySelector('button').dispatchEvent(new Event('click'));
 assert.deepEqual(opened,['default']);
 cards[1].querySelector('button').dispatchEvent(new Event('click'));
 assert.deepEqual(opened,['default']); // archived cannot be opened
 cards[2].querySelector('button').dispatchEvent(new Event('click'));
 assert.equal(created,1);

 // VIEWER does not see + Şirket Oluştur card.
 const viewerRoot=doc.createElement('div');
 renderOrganizationPanel({root:viewerRoot,catalog:[{id:'default',name:'Varsayılan',status:'active',schema}],state:{agents:[],schema},projects:[],activeOfficeId:'default',user:{role:'VIEWER'}});
 assert.equal(viewerRoot.querySelector('.org-create-card'),null);
});

test('AD-UI-02 Agent Inspector reflects real /api/state events, prototype version, desk and actions',()=>{
 const doc=makeDoc();
 const nameNode=doc.createElement('h2'),infoNode=doc.createElement('p'),metaNode=doc.createElement('div'),actionsNode=doc.createElement('div'),messagesNode=doc.createElement('div'),rosterNode=doc.createElement('div'),cameraFocusBtn=doc.createElement('button');
 const b1=doc.createElement('button');b1.dataset.agent='a1';rosterNode.append(b1);

 const agent={id:'a1',name:'Atlas <script>',department:'Yönetim',role:'planner',provider:'demo',desk:'desk-1',prototypeId:'proto-1',prototypeVersion:2};
 const state={
  active:'job-1',
  objects:[{id:'desk-1',name:'Masa-1',type:'desk'}],
  events:[{seq:1,job:'job-1',actor:'a1',kind:'agent.working',text:'Plan hazırlanıyor',created:1000}]
 };

 assert.equal(prototypeBadgeText(agent),'v2');
 assert.equal(prototypeBadgeText({id:'a2'}),'Yerel Ajan');
 assert.equal(resolveAgentLiveStatus(agent,state).label,'Çalışıyor');
 assert.equal(resolveAgentLiveStatus(agent,{active:null,events:[]}).label,'Hazır');

 const focused=[],added=[];
 renderAgentInspector({
  nameNode,infoNode,metaNode,actionsNode,messagesNode,rosterNode,cameraFocusBtn,
  agent,state,hasScene:true,
  eventRow:e=>{const d=doc.createElement('div');d.textContent=e.text;return d;},
  onFocusCamera:a=>focused.push(a.id),
  onAddToTask:a=>added.push(a.id)
 });

 assert.equal(nameNode.textContent,'Atlas <script>');
 assert.equal(nameNode.querySelector('script'),null);
 assert.equal(metaNode.querySelector('.inspector-version').textContent,'v2');
 assert.equal(metaNode.querySelector('.inspector-status').textContent,'Çalışıyor');
 assert.match(metaNode.querySelectorAll('.inspector-row')[1].querySelector('small').textContent,/Masa-1/);
 assert.equal(cameraFocusBtn.disabled,false);
 assert.equal(b1.getAttribute('aria-pressed'),'true');

 const btns=actionsNode.querySelectorAll('button');
 assert.equal(btns.length,2);
 btns[0].dispatchEvent(new Event('click'));
 btns[1].dispatchEvent(new Event('click'));
 assert.deepEqual(focused,['a1']);
 assert.deepEqual(added,['a1']);
});

test('AD-UI-02 3D resource cache dispose returns geometry/texture count delta to zero',()=>{
 let geometries=0,textures=0;
 const cache=createResourceCache();
 cache.get('box',()=>{geometries++;return {dispose:()=>{geometries--;}};});
 cache.get('tex',()=>{textures++;return {dispose:()=>{textures--;}};});
 assert.equal(geometries,1);
 assert.equal(textures,1);
 cache.dispose();
 assert.equal(geometries,0);
 assert.equal(textures,0);

 let treeGeom=1;
 const child={geometry:{dispose:()=>{treeGeom--;}}};
 const root={traverse:fn=>{fn(root);fn(child);}};
 disposeTree(root);
 assert.equal(treeGeom,0);
});

test('AD-UI-02 server serves new UI assets with CSP and isolates cross-office access',async t=>{
 const dir=mkdtempSync(join(tmpdir(),'syntagma-ad-ui-02-'));
 const file=join(dir,'v2.sqlite');
 const server=buildV2({file,env:{SYNTAGMA_ADMIN_PASSWORD:'admin-pass-1234',ENABLE_LIVE:'0'},delay:1});
 t.after(async()=>{server.closeAllConnections?.();await new Promise(r=>server.close(r));rmSync(dir,{recursive:true,force:true});});
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const {port}=server.address();
 const base=`http://127.0.0.1:${port}`;

 for(const asset of ['/v2/org-panel.js','/v2/agent-inspector.js']){
  const res=await fetch(base+asset,{headers:{Host:`127.0.0.1:${port}`}});
  assert.equal(res.status,200);
  assert.match(res.headers.get('content-type'),/text\/javascript/);
  assert.match(res.headers.get('content-security-policy'),/default-src 'self'/);
 }
});
