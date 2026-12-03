// Accessible stacked toast manager using textContent only.
const DEFAULT_DURATIONS=Object.freeze({success:4500,info:4500,warning:6500,error:null});
const KIND_LABEL=Object.freeze({success:'Başarılı',info:'Bilgi',warning:'Uyarı',error:'Hata'});
const MAX_VISIBLE=3;

export function createToastManager(doc=document,{root,durations=DEFAULT_DURATIONS,setTimer=globalThis.setTimeout,clearTimer=globalThis.clearTimeout,now=Date.now}={}){
 let host=root||null;
 const active=[];

 function ensureHost(){
  if(host)return host;
  host=doc.querySelector('.toast-stack');
  if(!host){
   host=doc.createElement('div');
   host.className='toast-stack';
   host.setAttribute('aria-live','polite');
   host.setAttribute('aria-relevant','additions text');
   doc.body.append(host);
  }
  return host;
 }

 function stopTimer(entry){
  if(entry.timerId!==null){clearTimer(entry.timerId);entry.timerId=null;}
 }

 function dismiss(entryOrNode){
  const idx=active.findIndex(e=>e===entryOrNode||e.node===entryOrNode);
  if(idx<0)return false;
  const [entry]=active.splice(idx,1);
  stopTimer(entry);
  entry.node.remove();
  return true;
 }

 function schedule(entry){
  stopTimer(entry);
  if(entry.remaining==null||entry.paused)return;
  if(entry.remaining<=0){dismiss(entry);return;}
  entry.startedAt=now();
  entry.timerId=setTimer(()=>dismiss(entry),entry.remaining);
 }

 function pause(entry){
  if(entry.paused||entry.remaining==null)return;
  entry.paused=true;
  if(entry.startedAt!==null)entry.remaining=Math.max(0,entry.remaining-(now()-entry.startedAt));
  stopTimer(entry);
 }

 function resume(entry){
  if(!entry.paused)return;
  entry.paused=false;
  schedule(entry);
 }

 function show(type,message,{duration}={}){
  const kind=Object.hasOwn(KIND_LABEL,type)?type:'info';
  const text=String(message??'').trim();
  if(!text)return null;
  const container=ensureHost();
  while(active.length>=MAX_VISIBLE)dismiss(active[0]);

  const node=doc.createElement('div');
  node.className='toast toast-'+kind;
  node.dataset.toastType=kind;
  node.setAttribute('role',kind==='error'?'alert':'status');
  node.setAttribute('aria-live',kind==='error'?'assertive':'polite');

  const badge=doc.createElement('span');
  badge.className='toast-kind';
  badge.textContent=KIND_LABEL[kind];

  const body=doc.createElement('p');
  body.className='toast-message';
  body.textContent=text;

  const close=doc.createElement('button');
  close.type='button';
  close.className='toast-close';
  close.setAttribute('aria-label','Bildirimi kapat');
  close.textContent='×';

  const ms=duration!==undefined?duration:durations[kind]??null;
  const entry={node,remaining:ms,startedAt:null,timerId:null,paused:false};

  close.addEventListener('click',()=>dismiss(entry));
  node.addEventListener('pointerenter',()=>pause(entry));
  node.addEventListener('pointerleave',()=>resume(entry));
  node.addEventListener('focusin',()=>pause(entry));
  node.addEventListener('focusout',e=>{if(!e.relatedTarget||!node.contains(e.relatedTarget))resume(entry);});

  node.append(badge,body,close);
  container.append(node);
  active.push(entry);
  schedule(entry);
  return entry.node;
 }

 function clear(){while(active.length)dismiss(active[0]);}

 return {
  show,
  success:(msg,opts)=>show('success',msg,opts),
  info:(msg,opts)=>show('info',msg,opts),
  warning:(msg,opts)=>show('warning',msg,opts),
  error:(msg,opts)=>show('error',msg,opts),
  dismiss,
  clear,
  count:()=>active.length
 };
}
