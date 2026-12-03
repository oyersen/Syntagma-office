import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync,readFileSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {createToastManager} from '../public/v2/toast.js';
import {createWizard} from '../public/v2/wizard.js';
import {NAV_GROUPS,viewTitle} from '../public/v2/workspace-nav.js';
import {buildV2} from '../src/v2/server.mjs';

class NodeEl extends EventTarget{
 constructor(doc,tag='div'){
  super();
  this.ownerDocument=doc;this.tagName=tag.toUpperCase();
  this.children=[];this.parentNode=null;this.dataset={};this.attrs=new Map();
  this.hidden=false;this.disabled=false;this.tabIndex=0;this.textContent='';this.className='';this.id='';
 }
 get childNodes(){return this.children;}
 get firstChild(){return this.children[0]??null;}
 append(...nodes){
  for(const n of nodes){
   if(typeof n==='string')continue;
   n.parentNode=this;this.children.push(n);
  }
 }
 replaceChildren(...nodes){
  for(const c of this.children)c.parentNode=null;
  this.children=[];
  this.append(...nodes);
 }
 remove(){
  if(!this.parentNode)return;
  const i=this.parentNode.children.indexOf(this);
  if(i>=0)this.parentNode.children.splice(i,1);
  this.parentNode=null;
 }
 setAttribute(k,v){this.attrs.set(k,String(v));}
 removeAttribute(k){this.attrs.delete(k);}
 getAttribute(k){return this.attrs.get(k)??null;}
 contains(n){return this===n||this.children.some(c=>c.contains(n));}
 focus(){this.ownerDocument.activeElement=this;}
 querySelector(sel){
  const cls=sel.startsWith('.')?sel.slice(1):null;
  for(const c of this.children){
   if(cls&&c.className.split(/\s+/).includes(cls))return c;
   if(!cls&&c.tagName.toLowerCase()===sel.toLowerCase())return c;
   const found=c.querySelector(sel);
   if(found)return found;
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
 const doc={activeElement:null,body:null,createElement:tag=>new NodeEl(doc,tag),querySelector:sel=>doc.body.querySelector(sel)};
 doc.body=new NodeEl(doc,'body');
 return doc;
}

test('toast manager enforces max 3, XSS textContent, aria-live roles, durations and hover pause',()=>{
 const doc=makeDoc();
 let clock=1000,nextId=1;
 const timers=new Map();
 const toast=createToastManager(doc,{
  now:()=>clock,
  setTimer:(fn,ms)=>{const id=nextId++;timers.set(id,{fn,at:clock+ms});return id;},
  clearTimer:id=>timers.delete(id)
 });
 const advance=ms=>{clock+=ms;for(const [id,t] of [...timers.entries()])if(t.at<=clock){timers.delete(id);t.fn();}};

 // XSS safety: literal textContent, no parsed child tags.
 const xss='<img src=x onerror=alert(1)>';
 const t1=toast.success(xss);
 assert.equal(toast.count(),1);
 assert.equal(t1.getAttribute('role'),'status');
 assert.equal(t1.getAttribute('aria-live'),'polite');
 assert.equal(t1.querySelector('.toast-message').textContent,xss);
 assert.equal(t1.querySelector('img'),null);

 // Pause on pointerenter at +2000ms -> remaining 2500ms, then resume after +1000ms.
 advance(2000);
 t1.dispatchEvent(new Event('pointerenter'));
 advance(4000);
 assert.equal(toast.count(),1);
 t1.dispatchEvent(new Event('pointerleave'));
 advance(2499);
 assert.equal(toast.count(),1);
 advance(1);
 assert.equal(toast.count(),0);

 // Max 3 stacking + warning 6.5s + error manual close only (aria-live=assertive).
 const a=toast.info('Bilgi 1');
 const b=toast.warning('Uyarı 2');
 const c=toast.error('Kritik hata');
 assert.equal(c.getAttribute('role'),'alert');
 assert.equal(c.getAttribute('aria-live'),'assertive');
 const d=toast.success('Bilgi 4');
 assert.equal(toast.count(),3);
 assert.equal(doc.querySelector('.toast-stack').children.includes(a),false);
 assert.ok(doc.querySelector('.toast-stack').children.includes(b));
 assert.ok(doc.querySelector('.toast-stack').children.includes(c));
 assert.ok(doc.querySelector('.toast-stack').children.includes(d));

 advance(4500);
 assert.equal(toast.count(),2); // d closed at 4.5s; b (6.5s) and c (manual) stay
 advance(2000);
 assert.equal(toast.count(),1); // b closed at 6.5s; c stays
 advance(60000);
 assert.equal(toast.count(),1);
 c.querySelector('.toast-close').dispatchEvent(new Event('click'));
 assert.equal(toast.count(),0);
});

test('wizard manages stepper aria-current, validation blocking, focus, progressive details and zero-orphan cancel',async()=>{
 const doc=makeDoc();
 const root=doc.createElement('div');
 const warnings=[];
 let completed=0,cancelled=0;
 const wApi=createWizard({
  root,
  initialState:{name:'',extra:'varsayılan'},
  toast:{warning:m=>warnings.push(m),error:m=>warnings.push(m)},
  onComplete:()=>{completed++;},
  onCancel:()=>{cancelled++;},
  steps:[
   {
    id:'s1',title:'Birinci Adım',
    render(box,s){box.append(doc.createElement('p'));s._rendered1=(s._rendered1||0)+1;},
    validate:s=>s.name.length>=2?{valid:true}:{valid:false,message:'Ad en az 2 karakter olmalı.'}
   },
   {
    id:'s2',title:'İkinci Adım',
    render(box){box.append(doc.createElement('p'));},
    advanced(box){box.append(doc.createElement('p'));}
   }
  ]
 });

 const stepItems=root.querySelector('.wizard-steps').children;
 assert.equal(stepItems[0].getAttribute('aria-current'),'step');
 assert.equal(stepItems[0].dataset.state,'active');
 assert.equal(root.querySelector('.wizard-advanced').hidden,true);

 // Invalid Next blocks transition, shows inline error & toast.warning.
 await wApi.next();
 assert.equal(wApi.index,0);
 assert.equal(warnings[0],'Ad en az 2 karakter olmalı.');
 assert.equal(root.querySelector('.wizard-error').hidden,false);

 // Valid Next moves to Step 2, focuses heading, sets data-state=done & reveals <details>.
 wApi.state.name='Acme';
 await wApi.next();
 assert.equal(wApi.index,1);
 assert.equal(stepItems[0].dataset.state,'done');
 assert.equal(stepItems[1].getAttribute('aria-current'),'step');
 assert.equal(doc.activeElement,root.querySelector('.wizard-heading'));
 assert.equal(root.querySelector('.wizard-advanced').hidden,false);

 // Back preserves state.
 wApi.back();
 assert.equal(wApi.index,0);
 assert.equal(wApi.state.name,'Acme');

 // Cancel when dirty asks confirmation without completing; confirm resets clean.
 wApi.cancel();
 assert.equal(root.querySelector('.wizard-cancel-confirm').hidden,false);
 assert.equal(completed,0);
 assert.equal(cancelled,0);
 root.querySelector('.wizard-cancel-confirm').querySelector('.danger').dispatchEvent(new Event('click'));
 assert.equal(cancelled,1);
 assert.equal(wApi.state.name,'');
 assert.equal(completed,0);
});

test('language consistency §1.3 standardized across workspace-nav, index.html and staticFiles',()=>{
 const titles=NAV_GROUPS.flatMap(g=>g.items.map(i=>i.label));
 for(const wanted of ['Proje Çalışma Alanı','Şirket Kurulumu','Entegrasyon Merkezi','Ajan Hafızası','MCP Araçları','Güvenli Kod Yürütme']){
  assert.ok(titles.includes(wanted),'Missing nav label: '+wanted);
 }
 for(const banned of ['Project Workspace','Company Builder','Integration Hub','Agent Memory','MCP Manager','Secure Execution']){
  assert.equal(titles.includes(banned),false,'Old English label remained: '+banned);
 }
 assert.equal(viewTitle('projects'),'Proje Çalışma Alanı');
 assert.equal(viewTitle('company'),'Şirket Kurulumu');

 const html=readFileSync(new URL('../public/v2/index.html',import.meta.url),'utf8');
 for(const wanted of ['AI İŞ GÜCÜ SİSTEMİ / BETA','OPERASYONLAR / YEREL ALAN','KOMUTA MERKEZİ','CANLI OFİS KATI / 3D','AJAN DENETÇİSİ']){
  assert.ok(html.includes(wanted),'Missing index.html label: '+wanted);
 }
 for(const banned of ['WORKFORCE OS / BETA CANDIDATE','OPERATIONS / LOCAL WORKSPACE','COMMAND CENTER','LIVE FLOOR / WEBGL','AGENT INSPECTOR']){
  assert.equal(html.includes(banned),false,'Old HTML eyebrow remained: '+banned);
 }
 const hubJs=readFileSync(new URL('../public/v2/integration-hub.js',import.meta.url),'utf8');
 assert.equal(hubJs.includes('Integration Hub'),false);
});

test('AD-UI-01 Path A: preview/install overrides validate placement, match SHA-256 fingerprint, reject 409 stale and serve toast/wizard assets',async t=>{
 const dir=mkdtempSync(join(tmpdir(),'syntagma-ui-core-'));
 const file=join(dir,'ui-core.sqlite'),password='UiCorePass!12345';
 const server=buildV2({file,env:{SYNTAGMA_ADMIN_PASSWORD:password,ENABLE_LIVE:'0'},delay:0});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 t.after(async()=>{server.closeAllConnections?.();await new Promise(r=>server.close(r));rmSync(dir,{recursive:true,force:true});});

 const base='http://127.0.0.1:'+server.address().port;
 const req=(p,m='GET',body={},cookie='')=>fetch(base+'/api/'+p,{method:m,headers:{...(cookie?{Cookie:cookie}:{}),...(m==='GET'?{}:{'Content-Type':'application/json','X-Syntagma-Request':'1'})},...(m==='GET'?{}:{body:JSON.stringify(body)})});
 const loginRes=await req('login','POST',{name:'admin',password});
 assert.equal(loginRes.status,200);
 const cookie=loginRes.headers.get('set-cookie').split(';')[0];

 // toast.js & wizard.js served via staticFiles.
 for(const asset of ['/v2/toast.js','/v2/wizard.js']){
  const r=await fetch(base+asset);
  assert.equal(r.status,200,asset);
  assert.match(r.headers.get('content-type'),/text\/javascript/);
 }

 // Default preview, then override desk[0] cleanly and verify new fingerprint installs atomically.
 const basePrev=await (await req('admin/company/preview','POST',{name:'Özel Ofis',templateId:'technical'},cookie)).json();
 assert.equal(basePrev.desks.length,4);
 const customDesks=basePrev.desks.map(d=>({x:d.x,z:d.z,rotation:d.rotation}));
 // Pick a verified free coordinate away from corridor & objects.
 customDesks[0]={x:-8,z:-6,rotation:0};
 const overrides={room:{x:basePrev.room.x,z:basePrev.room.z,width:basePrev.room.width,depth:basePrev.room.depth,doorSide:basePrev.room.doorSide,doorOffset:basePrev.room.doorOffset},decor:{x:basePrev.decor.x,z:basePrev.decor.z,rotation:basePrev.decor.rotation},desks:customDesks};

 const customPrevRes=await req('admin/company/preview','POST',{name:'Özel Ofis',templateId:'technical',overrides},cookie);
 assert.equal(customPrevRes.status,200);
 const customPrev=await customPrevRes.json();
 assert.notEqual(customPrev.fingerprint,basePrev.fingerprint);
 assert.equal(customPrev.desks[0].x,-8);
 assert.equal(customPrev.desks[0].z,-6);

 // Tampering overrides without refreshing preview rejects with 409 stale fingerprint.
 const tamperedOverrides={...overrides,desks:[{x:8,z:-6,rotation:0},...customDesks.slice(1)]};
 const staleRes=await req('admin/company/install','POST',{name:'Özel Ofis',templateId:'technical',overrides:tamperedOverrides,fingerprint:customPrev.fingerprint,confirm:true},cookie);
 assert.equal(staleRes.status,409);

 // Invalid overrides (corridor, out-of-bounds, collision, wrong length, unknown keys) fail with 400.
 for(const bad of [
  {...overrides,desks:[{x:0,z:0,rotation:0},...customDesks.slice(1)]},
  {...overrides,desks:[{x:10,z:-6,rotation:0},...customDesks.slice(1)]},
  {...overrides,desks:[{x:-6,z:-3,rotation:0},...customDesks.slice(1)]},
  {...overrides,desks:[{x:-8,z:-6,rotation:0}]},
  {...overrides,unexpected:true}
 ]){
  assert.equal((await req('admin/company/preview','POST',{name:'Özel Ofis',templateId:'technical',overrides:bad},cookie)).status,400);
 }

 // Valid install with matching fingerprint persists custom coordinates atomically.
 const instRes=await req('admin/company/install','POST',{name:'Özel Ofis',templateId:'technical',overrides,fingerprint:customPrev.fingerprint,confirm:true},cookie);
 assert.equal(instRes.status,201);
 const inst=await instRes.json();
 assert.equal(inst.name,'Özel Ofis');
 assert.equal(inst.agentCount,4);
 assert.equal(inst.roomCount,1);

 const stateAfter=await (await req('state','GET',{},cookie)).json();
 assert.ok(stateAfter.objects.some(o=>o.name==='Özel Ofis · CEO'&&o.x===-8&&o.z===-6));

 // Same AD-UI-01 overrides work in a second office cleanly.
 const officeB=(await (await req('admin/offices','POST',{name:'İkinci'},cookie)).json()).id;
 assert.equal((await req('admin/objects?officeId='+officeB,'POST',{type:'meeting',name:'M',x:0,z:6,rotation:0},cookie)).status,200);
 const bPrev=await (await req('admin/company/preview?officeId='+officeB,'POST',{name:'Özel Şube',templateId:'software',overrides:{desks:[{x:-8,z:-6,rotation:0},{x:-5,z:-6,rotation:0},{x:5,z:-6,rotation:0},{x:8,z:-6,rotation:0}]}},cookie)).json();
 assert.equal((await req('admin/company/install?officeId='+officeB,'POST',{name:'Özel Şube',templateId:'software',overrides:{desks:[{x:-8,z:-6,rotation:0},{x:-5,z:-6,rotation:0},{x:5,z:-6,rotation:0},{x:8,z:-6,rotation:0}]},fingerprint:bPrev.fingerprint,confirm:true},cookie)).status,201);
 assert.ok((await (await req('state?officeId='+officeB,'GET',{},cookie)).json()).objects.some(o=>o.name==='Özel Şube · CEO'&&o.x===-8&&o.z===-6));
});
