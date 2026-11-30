// Half-unit occupancy grid. Static obstacles include a small avatar clearance.
const sizes={desk:[2,2],meeting:[4,3],plant:[1,1],sofa:[3,1],shelf:[2,1]};
const minX=-9.5,maxX=9.5,minZ=-7.5,maxZ=7.5,step=.5;
const key=(x,z)=>x+','+z;
function bounds(o){let [w,h]=sizes[o.type]||[1,1];if(o.rotation%180!==0)[w,h]=[h,w];return [w/2+.25,h/2+.25];}
export function blocked(x,z,objects){return x<minX||x>maxX||z<minZ||z>maxZ||objects.some(o=>{const [w,h]=bounds(o);return Math.abs(x-o.x)<w&&Math.abs(z-o.z)<h;});}
function nearest(p,objects){
 let best=null,dist=Infinity;
 for(let x=minX;x<=maxX;x+=step)for(let z=minZ;z<=maxZ;z+=step){if(blocked(x,z,objects))continue;const d=(x-p.x)**2+(z-p.z)**2;if(d<dist){best={x,z};dist=d;}}
 return best;
}
export function findPath(start,end,objects){
 const s=nearest(start,objects),t=nearest(end,objects);if(!s||!t)return [];
 const queue=[s],parents=new Map([[key(s.x,s.z),null]]),target=key(t.x,t.z);
 for(let i=0;i<queue.length;i++){const c=queue[i],k=key(c.x,c.z);if(k===target)break;
  for(const [dx,dz] of [[step,0],[-step,0],[0,step],[0,-step]]){const x=c.x+dx,z=c.z+dz,n=key(x,z);if(!parents.has(n)&&!blocked(x,z,objects)){parents.set(n,c);queue.push({x,z});}}
 }
 if(!parents.has(target))return [];
 const path=[];let p=t;while(p){path.push(p);p=parents.get(key(p.x,p.z));}path.reverse();
 // Preserve corners and compress collinear segments.
 const result=[];for(let i=0;i<path.length;i++){const a=path[i-1],b=path[i],c=path[i+1];if(!a||!c||(a.x!==c.x&&a.z!==c.z))result.push(b);}
 return result.filter(p=>Math.hypot(p.x-start.x,p.z-start.z)>.04);
}
