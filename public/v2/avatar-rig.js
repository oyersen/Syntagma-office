// Original procedural rig. No external models, textures or network requests.
import * as T from '/vendor/three.module.js';
import {poseAngles} from './avatar-motion.js';
import {blinkScale} from './office-view.js';
const shirts=[0x397a82,0x465e8d,0x99627d,0xb18552,0x667955,0x796295];
const skins=[0xdab69b,0xb98664,0xe6c1a5,0x96664d,0xc89477,0xe0ae91];
const hairs=[0x352d29,0x20232b,0x674830,0x29251e,0x503a30,0x3c3235];
export function makeRig(id,root){
 let seed=0;for(const c of id)seed=(seed*31+c.charCodeAt(0))>>>0;const i=seed%6;
 const body=new T.Group();root.add(body);
 const material=c=>new T.MeshStandardMaterial({color:c,roughness:.88});
 const shirt=material(shirts[i]),collar=material(0xe4e8e9),skin=material(skins[i]),hair=material(hairs[i]),pants=material(0x354052),shoe=material(0x232936),eye=material(0x222b33),white=material(0xe8e7db);
 const mesh=(geo,mat,parent,x,y,z)=>{const m=new T.Mesh(geo,mat);m.position.set(x,y,z);m.castShadow=true;parent.add(m);return m;};
 // All geometry is immutable and shared only within this avatar's own disposal scope.
 const sphere=new T.SphereGeometry(1,12,10),capsules=new Map();
 const oval=(parent,mat,x,y,z,sx,sy,sz)=>{const m=mesh(sphere,mat,parent,x,y,z);m.scale.set(sx,sy,sz);return m;};
 const tube=(parent,mat,y,r,length)=>{const key=r+':'+length;if(!capsules.has(key))capsules.set(key,new T.CapsuleGeometry(r,length,4,8));return mesh(capsules.get(key),mat,parent,0,y,0);};
 const joint=(parent,x,y,z)=>{const g=new T.Group();g.position.set(x,y,z);parent.add(g);return g;};
 oval(body,shirt,0,1.00,0,.24,.29,.15);oval(body,collar,0,1.19,.105,.095,.11,.042);oval(body,pants,0,1.12,.153,.025,.075,.015);oval(body,pants,0,.74,0,.21,.12,.14);tube(body,skin,1.30,.075,.08);
 const head=joint(body,0,1.49,0);oval(head,skin,0,0,0,.20,.235,.18);
 oval(head,hair,0,.115,-.055,.206,.15,.184);oval(head,hair,0,.035,-.125,.19,.18,.10);
 const eyes=[];for(const side of [-1,1]){oval(head,skin,side*.20,-.018,0,.037,.065,.041);const socket=joint(head,side*.07,.025,.162);oval(socket,white,0,0,0,.038,.027,.018);oval(socket,eye,0,0,.015,.015,.019,.009);eyes.push(socket);}
 for(const side of [-1,1]){const brow=oval(head,hair,side*.07,.076,.162,.044,.009,.013);brow.rotation.z=side*.12;}oval(head,skin,0,-.045,.18,.04,.045,.035);const mouth=oval(head,hair,0,-.116,.164,.047,.012,.01);
 const limbs=[];
 for(const side of [-1,1]){
  const arm=joint(body,side*.25,1.18,0);tube(arm,shirt,-.13,.082,.14);
  const elbow=joint(arm,0,-.29,0);tube(elbow,shirt,-.105,.066,.11);oval(elbow,skin,0,-.25,0,.069,.085,.059);
  const leg=joint(body,side*.12,.73,0);tube(leg,pants,-.16,.085,.18);
  const knee=joint(leg,0,-.33,0);tube(knee,pants,-.12,.072,.15);oval(knee,shoe,0,-.29,.065,.09,.067,.15);
  limbs.push({arm,elbow,leg,knee,side});
 }
 // All materials belong to this one avatar. Shared across its meshes only.
 return {body,head,mouth,eyes,limbs};
}
export function animateRig(rig,mode,seconds,blend,reduced,offset={x:0,z:0}){
 const lerp=(v,t)=>v+(t-v)*blend;const seated=mode==='sit'||mode==='type';
 for(const l of rig.limbs){const p=poseAngles(mode,seconds,l.side,reduced);
  l.arm.rotation.x=lerp(l.arm.rotation.x,p.shoulder);l.elbow.rotation.x=lerp(l.elbow.rotation.x,p.elbow);l.leg.rotation.x=lerp(l.leg.rotation.x,p.hip);l.knee.rotation.x=lerp(l.knee.rotation.x,p.knee);
 }
 const p=poseAngles(mode,seconds,1,reduced);rig.body.position.set(lerp(rig.body.position.x,seated?offset.x:0),lerp(rig.body.position.y,p.lower+p.bob),lerp(rig.body.position.z,seated?offset.z:0));
 rig.head.rotation.x=lerp(rig.head.rotation.x,mode==='type'?-.10:mode==='listen'&&!reduced?Math.sin(seconds*3)*.06:0);
 for(const eye of rig.eyes)eye.scale.y=blinkScale(seconds,0,reduced);
 rig.mouth.scale.y=lerp(rig.mouth.scale.y,mode==='talk'&&!reduced?.018+Math.abs(Math.sin(seconds*12))*.024:.012);
}
