// Scoped resource ownership: immutable shared geometry/materials live for one scene or layout generation.
export function createResourceCache(){
 const entries=new Map(),owned=new Set();let closed=false;
 return {
  get(key,create){if(closed)throw Error('Render resource cache disposed');if(!entries.has(key)){const resource=create();entries.set(key,resource);owned.add(resource);}return entries.get(key);},
  owns(resource){return owned.has(resource);},
  get size(){return owned.size;},
  dispose(){if(closed)return;closed=true;const resources=[...owned];entries.clear();owned.clear();for(const r of resources)r.dispose();}
 };
}
// Deduplicate disposal of resources shared inside a single object tree (including material arrays).
// Resources owned by a longer-lived cache must be excluded and disposed by that cache instead.
export function disposeTree(root,exclude=()=>false){
 const resources=new Set();root.traverse(o=>{if(o.geometry)resources.add(o.geometry);for(const m of Array.isArray(o.material)?o.material:[o.material])if(m)resources.add(m);});
 for(const r of resources)if(!exclude(r))r.dispose();
}
