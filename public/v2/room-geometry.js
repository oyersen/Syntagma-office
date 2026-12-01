// Shared geometry for editor, renderer, server validation and navigation.
export const FLOOR={minX:-9.5,maxX:9.5,minZ:-7.5,maxZ:7.5};
export const SIZES={desk:[2,2],meeting:[4,3],plant:[1,1],sofa:[3,1],shelf:[2,1]};
export const WALL=.2, DOOR=2, CLEARANCE=.25;
export function furnitureRect(o){let [w,d]=SIZES[o.type];if(o.rotation%180!==0)[w,d]=[d,w];return {x:o.x,z:o.z,w,d};}
export function overlaps(a,b,pad=0){return Math.abs(a.x-b.x)<(a.w+b.w)/2+pad-1e-9&&Math.abs(a.z-b.z)<(a.d+b.d)/2+pad-1e-9;}
export function roomRect(r){return {x:r.x,z:r.z,w:r.width,d:r.depth};}
export function roomIssue(r){
 if(typeof r.name!=='string'||!r.name.trim()||r.name.trim().length>80)return 'Oda adı gerekli (en fazla 80 karakter).';
 if(![r.x,r.z,r.width,r.depth,r.doorOffset].every(Number.isInteger)||r.width<4||r.width>12||r.depth<4||r.depth>10||!['north','south','east','west'].includes(r.doorSide))return 'Oda ölçüleri veya kapı konumu geçersiz.';
 const span=['north','south'].includes(r.doorSide)?r.width:r.depth;
 if(Math.abs(r.doorOffset)+DOOR/2+.5>span/2)return 'Kapı oda köşesine çok yakın.';
 if(Math.abs(r.x)+r.width/2+WALL/2>FLOOR.maxX||Math.abs(r.z)+r.depth/2+WALL/2>FLOOR.maxZ||Math.abs(r.z)-r.depth/2-WALL/2<1.25)return 'Oda sınır dışında veya ana koridoru kapatıyor.';
 return null;
}
export function doorCenter(r){const h=['north','south'].includes(r.doorSide);return {x:r.x+(h?r.doorOffset:(r.doorSide==='east'?r.width/2:-r.width/2)),z:r.z+(h?(r.doorSide==='south'?r.depth/2:-r.depth/2):r.doorOffset),horizontal:h};}
export function doorInside(r){const c=doorCenter(r);return {x:c.x+(r.doorSide==='east'?-1:r.doorSide==='west'?1:0),z:c.z+(r.doorSide==='south'?-1:r.doorSide==='north'?1:0)};}
export function roomWalls(r){
 const out=[];
 for(const side of ['north','south','east','west']){
  const h=side==='north'||side==='south',span=h?r.width:r.depth,center=h?r.x:r.z,edge=h?r.z+(side==='north'?-r.depth/2:r.depth/2):r.x+(side==='west'?-r.width/2:r.width/2);
  const intervals=side===r.doorSide?[[-span/2,r.doorOffset-DOOR/2],[r.doorOffset+DOOR/2,span/2]]:[[-span/2,span/2]];
  for(const [a,b] of intervals){if(b<=a)continue;const mid=center+(a+b)/2;out.push(h?{x:mid,z:edge,w:b-a,d:WALL}:{x:edge,z:mid,w:WALL,d:b-a});}
 }
 return out;
}
export function deskApproach(o){const a=o.rotation*Math.PI/180;return {x:o.x+Math.sin(a)*1.35,z:o.z+Math.cos(a)*1.35};}
export function geometryIssue(rooms,objects){
 const furniture=objects.map(furnitureRect);
 for(let i=0;i<rooms.length;i++){
  const r=rooms[i],issue=roomIssue(r);if(issue)return issue;
  if(rooms.slice(0,i).some(other=>overlaps(roomRect(r),roomRect(other),.5)))return 'Odalar çakışıyor veya aralarında yeterli boşluk yok.';
  const walls=roomWalls(r),c=doorCenter(r),passage={x:c.x,z:c.z,w:c.horizontal?DOOR:2.4,d:c.horizontal?2.4:DOOR};
  if(furniture.some(f=>walls.some(w=>overlaps(w,f,.25))||overlaps(passage,f,.15)))return 'Duvar veya kapı geçişi mobilyayla çakışıyor.';
  if(rooms.some(other=>other!==r&&roomWalls(other).some(w=>overlaps(passage,w,.25))))return 'Kapı geçişi başka bir oda duvarıyla çakışıyor.';
 }
 return null;
}
