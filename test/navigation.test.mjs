import test from 'node:test';import assert from 'node:assert/strict';import {findPath,blocked} from '../public/v2/navigation.js';
test('navigation avoids rotated furniture and stays inside floor',()=>{
 const obstacles=[{type:'desk',x:0,z:3,rotation:90},{type:'meeting',x:0,z:-4,rotation:0}];
 const path=findPath({x:-5,z:3},{x:5,z:3},obstacles);assert.ok(path.length>=3);
 let prev={x:-5,z:3};for(const p of path){assert.ok(!blocked(p.x,p.z,obstacles));const n=Math.ceil(Math.hypot(p.x-prev.x,p.z-prev.z)*2);for(let i=1;i<=n;i++)assert.ok(!blocked(prev.x+(p.x-prev.x)*i/n,prev.z+(p.z-prev.z)*i/n,obstacles));prev=p;}
 assert.deepEqual(path.at(-1),{x:5,z:3});
});
