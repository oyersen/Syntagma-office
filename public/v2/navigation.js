import {FLOOR,CLEARANCE,furnitureRect,roomWalls,geometryIssue,doorInside,deskApproach} from './room-geometry.js';
const {minX,maxX,minZ,maxZ}=FLOOR,step=.5;
const key=(x,z)=>x+','+z;
function obstacles(objects,rooms){return [...objects.map(furnitureRect),...rooms.flatMap(roomWalls)];}
function occupied(x,z,rects){return x<minX||x>maxX||z<minZ||z>maxZ||rects.some(o=>Math.abs(x-o.x)<o.w/2+CLEARANCE-1e-9&&Math.abs(z-o.z)<o.d/2+CLEARANCE-1e-9);}
export function blocked(x,z,objects,rooms=[]){return occupied(x,z,obstacles(objects,rooms));}
function clear(a,b,rects){const n=Math.max(1,Math.ceil(Math.hypot(b.x-a.x,b.z-a.z)/.05));for(let i=0;i<=n;i++)if(occupied(a.x+(b.x-a.x)*i/n,a.z+(b.z-a.z)*i/n,rects))return false;return true;}
function nearest(p,rects,requireClear=false){
 let best=null,dist=Infinity;
 for(let x=minX;x<=maxX;x+=step)for(let z=minZ;z<=maxZ;z+=step){if(occupied(x,z,rects))continue;const d=(x-p.x)**2+(z-p.z)**2;if(d<dist&&(!requireClear||clear(p,{x,z},rects))){best={x,z};dist=d;}}
 return best;
}
export function nearestWalkable(p,objects,rooms=[]){return nearest(p,obstacles(objects,rooms));}
function route(start,end,rects,strict=false){
 const s=nearest(start,rects,true),t=nearest(end,rects,strict);if(!s||!t)return null;
 const queue=[s],parents=new Map([[key(s.x,s.z),null]]),target=key(t.x,t.z);
 for(let i=0;i<queue.length;i++){const c=queue[i],k=key(c.x,c.z);if(k===target)break;
  for(const [dx,dz] of [[step,0],[-step,0],[0,step],[0,-step]]){const x=c.x+dx,z=c.z+dz,n=key(x,z);if(!parents.has(n)&&!occupied(x,z,rects)&&clear(c,{x,z},rects)){parents.set(n,c);queue.push({x,z});}}
 }
 if(!parents.has(target))return null;
 const path=[];let p=t;while(p){path.push(p);p=parents.get(key(p.x,p.z));}path.reverse();
 const result=[];for(let i=0;i<path.length;i++){const a=path[i-1],b=path[i],c=path[i+1];if(!a||!c||(a.x!==c.x&&a.z!==c.z))result.push(b);}
 if(strict)result.push(end);
 return result.filter((p,i)=>Math.hypot(p.x-(i?result[i-1].x:start.x),p.z-(i?result[i-1].z:start.z))>.0001);
}
export function findPath(start,end,objects,rooms=[]){return route(start,end,obstacles(objects,rooms))||[];}
export function reachable(start,end,objects,rooms=[]){return route(start,end,obstacles(objects,rooms),true)!==null;}
export function layoutIssue(rooms,objects){
 const issue=geometryIssue(rooms,objects);if(issue||!rooms.length)return issue;
 const targets=[...rooms.map(doorInside),...objects.filter(o=>o.type==='desk').map(deskApproach)];
 if(targets.some(p=>!reachable({x:0,z:0},p,objects,rooms)))return 'Bir oda kapısına veya çalışma masasına geçiş kapanıyor.';
 return null;
}
