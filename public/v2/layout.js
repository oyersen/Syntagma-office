import {SIZES,roomWalls,doorCenter,DOOR} from './room-geometry.js';
const ns='http://www.w3.org/2000/svg';
const shape=(tag,attrs={})=>{const n=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,String(v));return n;};
const colors={desk:'#75b7bc',meeting:'#e0b884',plant:'#77b693',sofa:'#8f9fc8',shelf:'#ac9fbd'};
export function layoutEditor(objects,onMove,onEdit,rooms=[],onRoomMove,onRoomEdit){
 const root=document.createElement('div');root.className='layout-map';
 const caption=document.createElement('p');caption.textContent=onRoomMove?'Oda planı · Odayı sürükle veya tıklayarak ölçü ve kapı konumunu düzenle.':'Sürükle-bırak plan editörü · 1 kare = 1 birim. Düzenlemek için objeye tıkla.';root.append(caption);
 const svg=shape('svg',{viewBox:'-10 -8 20 16',role:'img','aria-label':onRoomMove?'Oda yerleşim planı':'Ofis yerleşim planı'});root.append(svg);
 svg.append(shape('rect',{x:-10,y:-8,width:20,height:16,fill:'#263748'}),shape('rect',{x:-10,y:-1,width:20,height:2,fill:'#344f60'}));
 for(let x=-10;x<=10;x++)svg.append(shape('path',{d:'M'+x+' -8 V8',stroke:'#45576a','stroke-width':.025}));
 for(let z=-8;z<=8;z++)svg.append(shape('path',{d:'M-10 '+z+' H10',stroke:'#45576a','stroke-width':.025}));
 let drag=null;
 function point(e){const p=svg.createSVGPoint();p.x=e.clientX;p.y=e.clientY;return p.matrixTransform(svg.getScreenCTM().inverse());}
 function draggable(g,o,move,edit){
  if(!move||o.locked){g.setAttribute('pointer-events','none');return;}
  g.setAttribute('tabindex','0');g.setAttribute('role','button');g.setAttribute('aria-label',o.name);
  g.addEventListener('pointerdown',e=>{if(drag)return;e.preventDefault();const p=point(e);drag={g,x:p.x,z:p.y,nextX:o.x,nextZ:o.z};try{g.setPointerCapture(e.pointerId);}catch{}});
  g.addEventListener('pointermove',e=>{if(!drag||drag.g!==g)return;const p=point(e);drag.nextX=Math.round(o.x+p.x-drag.x);drag.nextZ=Math.round(o.z+p.y-drag.z);g.setAttribute('transform','translate('+drag.nextX+' '+drag.nextZ+')');});
  g.addEventListener('pointerup',async()=>{if(!drag||drag.g!==g)return;const d=drag;drag=null;if(d.nextX===o.x&&d.nextZ===o.z){edit?.(o);return;}try{await move({...o,x:d.nextX,z:d.nextZ});}catch{g.setAttribute('transform','translate('+o.x+' '+o.z+')');}});
  g.addEventListener('pointercancel',()=>{drag=null;g.setAttribute('transform','translate('+o.x+' '+o.z+')');});
  g.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();edit?.(o);}});
 }
 for(const r of rooms){
  const g=shape('g',{transform:'translate('+r.x+' '+r.z+')','data-room':r.id,'data-x':r.x,'data-z':r.z});
  g.append(shape('rect',{x:-r.width/2,y:-r.depth/2,width:r.width,height:r.depth,fill:'#4a6a75',opacity:.8}));
  for(const w of roomWalls(r))g.append(shape('rect',{x:w.x-r.x-w.w/2,y:w.z-r.z-w.d/2,width:w.w,height:w.d,fill:'#dce7e7'}));
  const d=doorCenter(r);g.append(shape('rect',{x:d.x-r.x-(d.horizontal?DOOR:.12)/2,y:d.z-r.z-(d.horizontal?.12:DOOR)/2,width:d.horizontal?DOOR:.12,height:d.horizontal?.12:DOOR,fill:'#efc88d'}));
  const txt=shape('text',{x:0,y:-r.depth/2+.55,'font-size':.4,'text-anchor':'middle',fill:'#eef7f5','pointer-events':'none'});txt.textContent=r.name.slice(0,25);g.append(txt);svg.append(g);draggable(g,r,onRoomMove,onRoomEdit);
 }
 for(const o of objects){
  const g=shape('g',{transform:'translate('+o.x+' '+o.z+')','data-object':o.id,'data-x':o.x,'data-z':o.z});
  const [w,h]=SIZES[o.type]||[1,1],r=shape('rect',{x:-w/2,y:-h/2,width:w,height:h,rx:.12,fill:colors[o.type]||'#8093a8',stroke:'#e3eff7','stroke-width':.05,transform:'rotate('+o.rotation+')'});
  const txt=shape('text',{x:0,y:.12,'font-size':.37,'text-anchor':'middle',fill:'#142632','pointer-events':'none'});txt.textContent=o.name.slice(0,14);
  g.append(r,txt);svg.append(g);draggable(g,o,onMove,onEdit);
 }
 return root;
}
