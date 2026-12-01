import test from 'node:test';import assert from 'node:assert/strict';
import {roomIssue,roomWalls,doorInside,geometryIssue} from '../public/v2/room-geometry.js';
import {findPath,blocked,reachable,layoutIssue,nearestWalkable} from '../public/v2/navigation.js';
const room={id:'room1',name:'Toplantı odası',x:5,z:4,width:6,depth:4,doorSide:'north',doorOffset:0};
const sample=(start,path,rooms,objects=[])=>{let prev=start;for(const p of path){const n=Math.max(1,Math.ceil(Math.hypot(p.x-prev.x,p.z-prev.z)/.05));for(let i=0;i<=n;i++)assert.equal(blocked(prev.x+(p.x-prev.x)*i/n,prev.z+(p.z-prev.z)*i/n,objects,rooms),false);prev=p;}};
test('room wall geometry includes exactly one accessible door opening',()=>{
 assert.equal(roomIssue(room),null);assert.equal(roomWalls(room).length,5);
 assert.equal(blocked(5,2,[],[room]),false);assert.equal(blocked(3,2,[],[room]),true);
 const start={x:1,z:4},end={x:5,z:4},path=findPath(start,end,[],[room]);assert.deepEqual(path.at(-1),end);sample(start,path,[room]);
 assert.ok(path.some(p=>p.z<=2));assert.ok(reachable({x:0,z:0},doorInside(room),[],[room]));
});
test('all four door orientations preserve valid paths',()=>{
 for(const side of ['north','south','east','west']){const r={...room,doorSide:side};const start={x:0,z:0};const path=findPath(start,{x:5,z:4},[],[r]);assert.deepEqual(path.at(-1),{x:5,z:4});sample(start,path,[r]);assert.equal(layoutIssue([r],[]),null);}
});
test('invalid geometry, overlap, corridor and blocked entrance rejected',()=>{
 assert.ok(roomIssue({...room,width:3}));assert.ok(roomIssue({...room,z:2}));assert.ok(roomIssue({...room,doorOffset:3}));assert.ok(roomIssue({...room,x:9}));
 assert.ok(geometryIssue([room,{...room,id:'r2',x:6}],[]));assert.ok(layoutIssue([room],[{type:'desk',x:5,z:3,rotation:0}]));
 assert.ok(layoutIssue([room],[{type:'plant',x:3,z:2,rotation:0}]));
 assert.equal(layoutIssue([{...room,depth:5}],[{type:'desk',x:5,z:5,rotation:180}]),null);
});
test('moving furniture can block a desk approach without touching room walls',()=>{
 const desk={type:'desk',x:-5,z:-3,rotation:0},plant={type:'plant',x:-5,z:-2,rotation:0};assert.ok(layoutIssue([room],[desk,plant]));
});
test('legacy furniture path and non-grid start remain safe',()=>{
 const objects=[{type:'desk',x:0,z:3,rotation:90},{type:'meeting',x:0,z:-4,rotation:0}];const start={x:-5.13,z:3.1},end={x:5,z:3};const path=findPath(start,end,objects);assert.deepEqual(path.at(-1),end);sample(start,path,[],objects);
 assert.deepEqual(findPath({x:0,z:3},end,objects),[]);assert.ok(nearestWalkable({x:0,z:3},objects));
});
