const ns='http://www.w3.org/2000/svg';
const shape=(tag,attrs={})=>{const n=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,String(v));return n;};
const sizes={desk:[2,2],meeting:[4,3],plant:[1,1],sofa:[3,1],shelf:[2,1]};
const colors={desk:'#75b7bc',meeting:'#e0b884',plant:'#77b693',sofa:'#8f9fc8',shelf:'#ac9fbd'};
export function layoutEditor(objects,onMove,onEdit){
 const root=document.createElement('div');root.className='layout-map';
 const caption=document.createElement('p');caption.textContent='Sürükle-bırak plan editörü · 1 kare = 1 birim. Düzenlemek için objeye tıkla.';root.append(caption);
 const svg=shape('svg',{viewBox:'-10 -8 20 16',role:'img','aria-label':'Ofis yerleşim planı'});root.append(svg);
 svg.append(shape('rect',{x:-10,y:-8,width:20,height:16,fill:'#263748'}),shape('rect',{x:-10,y:-1,width:20,height:2,fill:'#344f60'}));
 for(let x=-10;x<=10;x++)svg.append(shape('path',{d:'M'+x+' -8 V8',stroke:'#45576a','stroke-width':.025}));
 for(let z=-8;z<=8;z++)svg.append(shape('path',{d:'M-10 '+z+' H10',stroke:'#45576a','stroke-width':.025}));
 let drag=null;
 function point(e){const p=svg.createSVGPoint();p.x=e.clientX;p.y=e.clientY;return p.matrixTransform(svg.getScreenCTM().inverse());}
 for(const o of objects){
  const g=shape('g',{transform:'translate('+o.x+' '+o.z+')',tabindex:'0',role:'button','aria-label':o.name,'data-object':o.id});
  const [w,h]=sizes[o.type]||[1,1],r=shape('rect',{x:-w/2,y:-h/2,width:w,height:h,rx:.12,fill:colors[o.type]||'#8093a8',stroke:'#e3eff7','stroke-width':.05,transform:'rotate('+o.rotation+')'});
  const txt=shape('text',{x:0,y:.12,'font-size':.37,'text-anchor':'middle',fill:'#142632','pointer-events':'none'});txt.textContent=o.name.slice(0,14);
  g.append(r,txt);svg.append(g);
  g.addEventListener('pointerdown',e=>{if(drag)return;e.preventDefault();const p=point(e);drag={o,g,x:p.x,z:p.y,nextX:o.x,nextZ:o.z};g.setPointerCapture(e.pointerId);});
  g.addEventListener('pointermove',e=>{if(!drag||drag.g!==g)return;const p=point(e);drag.nextX=Math.round(o.x+p.x-drag.x);drag.nextZ=Math.round(o.z+p.y-drag.z);g.setAttribute('transform','translate('+drag.nextX+' '+drag.nextZ+')');});
  g.addEventListener('pointerup',async()=>{if(!drag||drag.g!==g)return;const d=drag;drag=null;if(d.nextX===o.x&&d.nextZ===o.z){onEdit(o);return;}try{await onMove({...o,x:d.nextX,z:d.nextZ});}catch{g.setAttribute('transform','translate('+o.x+' '+o.z+')');}});
  g.addEventListener('pointercancel',()=>{drag=null;g.setAttribute('transform','translate('+o.x+' '+o.z+')');});
  g.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();onEdit(o);}});
 }
 return root;
}
