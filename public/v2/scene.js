import * as T from '/vendor/three.module.js';
import {findPath,blocked,nearestWalkable} from './navigation.js';
import {roomWalls,doorCenter,DOOR,deskApproach} from './room-geometry.js';
import {initialMotion,applyMotion,poseMode} from './avatar-motion.js';
import {departmentTone} from './department-tone.js';
import {placeLabels} from './label-layout.js';
import {cameraPreset,cameraStep,cameraPosition,orbitView,zoomView,turnYaw,damping,actorPhase,lightingPreset} from './office-view.js';
import {makeRig,animateRig} from './avatar-rig.js';
import {createRenderLoop,writeLabelPlacement} from './render-budget.js';
import {qualityPreset,pixelRatioFor,qualityFps,applyQuality} from './graphics-quality.js';
import {createPerformanceMonitor,rendererStats} from './performance-monitor.js';
import {bindContextLifecycle,canRender} from './context-lifecycle.js';
import {createResourceCache,disposeTree} from './render-resources.js';
export function createScene(container,labels,onSelect,onCameraMode=()=>{},onPerformance=()=>{}){
 const monitor=createPerformanceMonitor({publish:onPerformance});
 const scene=new T.Scene();scene.background=new T.Color(0x172332);
 const camera=new T.PerspectiveCamera(42,1,.1,150);
 let quality=qualityPreset('balanced');
 const renderer=new T.WebGLRenderer({antialias:true});renderer.setPixelRatio(pixelRatioFor(quality,globalThis.devicePixelRatio));renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1;container.prepend(renderer.domElement);
 const ambient=new T.HemisphereLight(0xe6f4ff,0x897b6b,2.1);scene.add(ambient);const sun=new T.DirectionalLight(0xfff0dc,2.5);sun.position.set(-8,14,9);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);Object.assign(sun.shadow.camera,{left:-14,right:14,top:12,bottom:-12});sun.shadow.normalBias=.02;scene.add(sun);const fill=new T.DirectionalLight(0xbfdfff,.65);fill.position.set(9,6,-8);scene.add(fill);
 function setLighting(mode){if(!['day','evening'].includes(mode))return false;const p=lightingPreset(mode);scene.background.setHex(p.background);ambient.color.setHex(p.sky);ambient.groundColor.setHex(p.ground);ambient.intensity=p.ambient;sun.color.setHex(p.sun);sun.intensity=p.key;fill.color.setHex(p.fill);fill.intensity=p.fillPower;container.dataset.lightingMode=mode;return true;}setLighting('day');
 const root=new T.Group(),people=new T.Group();scene.add(root,people);
 const fixedResources=createResourceCache();let layoutResources=createResourceCache();
 const mat=(c,cache=layoutResources)=>cache.get('material:'+c,()=>new T.MeshStandardMaterial({color:c,roughness:.8}));
 const box=(w,h,d,c,x,y,z,parent)=>{const cache=parent===scene?fixedResources:layoutResources;const o=new T.Mesh(cache.get('box:'+w+':'+h+':'+d,()=>new T.BoxGeometry(w,h,d)),mat(c,cache));o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;parent.add(o);return o;};
 box(20,.25,16,0xc2b9a8,0,-.15,0,scene);
 const lines=[];for(let x=-10;x<=10;x++)lines.push(x,.015,-8,x,.015,8);for(let z=-8;z<=8;z++)lines.push(-10,.015,z,10,.015,z);
 const geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.Float32BufferAttribute(lines,3));scene.add(new T.LineSegments(geometry,new T.LineBasicMaterial({color:0x8e918a,transparent:true,opacity:.23})));
 box(20,.65,.15,0x35495b,0,.32,-8,scene);box(.15,.65,16,0x35495b,-10,.32,0,scene);
 for(const x of [-8,-4,0,4,8]){box(3.7,1.1,.12,0x698d9e,x,1.1,-8,scene);box(.08,1.15,.16,0x35495b,x,1.1,-7.9,scene);box(3.75,.1,.16,0x35495b,x,1.7,-7.9,scene);}
 for(const z of [-6,-2,2,6]){box(.12,.95,3.7,0x8a9c9c,-10,1.05,z,scene);box(.16,.1,3.75,0x35495b,-9.9,1.55,z,scene);}
 box(19.9,.04,.07,0xd6b78a,0,.05,-1,scene);box(19.9,.04,.07,0xd6b78a,0,.05,1,scene);
 box(19.9,.025,2,0x52706d,0,.025,0,scene);
 let cameraMode='overview',goal=cameraPreset('overview'),view={...goal};function cameraPos(){const p=cameraPosition(view);camera.position.set(p.x,p.y,p.z);camera.lookAt(view.x,view.y,view.z);camera.updateMatrixWorld();}
 container.dataset.cameraMode=cameraMode;cameraPos();const actors=new Map();let objects=[],rooms=[],objectById=new Map(),signature='',agentSignature='',selected=null,interactionUntil=0;
 function setView(mode){if(!['overview','top','focus'].includes(mode))return false;const actor=actors.get(selected);if(mode==='focus'&&!actor)return false;cameraMode=mode;interactionUntil=performance.now()+700;goal=cameraPreset(mode,actor?.g.position);container.dataset.cameraMode=mode;onCameraMode(mode);return true;}
 function dispose(g){disposeTree(g);g.removeFromParent();}
 function roomModel(r){
  const g=new T.Group();root.add(g);
  box(r.width-.18,.025,r.depth-.18,0x8aa1a0,r.x,.025,r.z,g);
  for(const wall of roomWalls(r)){box(wall.w,1.36,wall.d,0x486575,wall.x,.68,wall.z,g);box(wall.w,.08,wall.d,0xacc7ca,wall.x,1.4,wall.z,g);}
  const c=doorCenter(r);
  box(c.horizontal?DOOR:.12,.03,c.horizontal?.12:DOOR,0xd6b78a,c.x,.04,c.z,g);
  box(c.horizontal?DOOR:.12,.1,c.horizontal?.12:DOOR,0xb7c4c3,c.x,2.17,c.z,g);
 }
 function furniture(o){const g=new T.Group();g.position.set(o.x,0,o.z);g.rotation.y=o.rotation*Math.PI/180;root.add(g);
  if(o.type==='desk'){box(1.7,.14,1.05,0xe0c4a1,0,.85,-.25,g);for(const x of [-.65,.65])for(const z of [-.62,.12])box(.12,.8,.12,0x40515a,x,.4,z,g);box(.72,.48,.09,0x263546,0,1.17,-.52,g);box(.62,.37,.02,0x73c7c2,0,1.17,-.465,g);box(.12,.18,.12,0x374550,0,.98,-.51,g);box(.35,.035,.24,0x374550,0,.94,-.48,g);box(.56,.032,.21,0x495564,0,.946,-.08,g);box(.11,.038,.16,0x495564,.43,.95,-.08,g);box(.7,.12,.55,0x4a6576,0,.42,.59,g);box(.7,.52,.12,0x4a6576,0,.67,.88,g);box(.09,.32,.09,0x354550,0,.20,.59,g);box(.46,.06,.08,0x354550,0,.05,.59,g);box(.08,.06,.46,0x354550,0,.05,.59,g);}
  else if(o.type==='meeting'){box(3.6,.15,1.7,0xd0a777,0,.84,0,g);box(.58,.026,.36,0x374550,-.8,.93,.15,g);box(.58,.026,.36,0xe8e2cf,.8,.93,-.1,g);box(.35,.8,.35,0x425566,-1,.4,0,g);box(.35,.8,.35,0x425566,1,.4,0,g);for(const x of [-1.2,0,1.2])for(const z of [-1.15,1.15]){box(.52,.12,.52,0x526f83,x,.42,z,g);box(.52,.48,.12,0x526f83,x,.66,z+Math.sign(z)*.25,g);}}
  else if(o.type==='plant'){box(.55,.55,.55,0xa28469,0,.275,0,g);for(let k=0;k<5;k++){const theta=k*Math.PI*2/5;const leaf=new T.Mesh(layoutResources.get('leaf-sphere',()=>new T.SphereGeometry(1,10,8)),mat(k%2?0x498968:0x5a9c72));leaf.position.set(Math.cos(theta)*.19,.95+(k%2)*.12,Math.sin(theta)*.19);leaf.scale.set(.20,.40,.17);leaf.rotation.z=Math.sin(theta)*.55;leaf.rotation.x=Math.cos(theta)*.55;leaf.castShadow=true;g.add(leaf);}}
  else if(o.type==='sofa'){box(2.7,.42,.9,0x567a88,0,.25,0,g);box(2.7,.55,.2,0x567a88,0,.63,-.4,g);for(const x of [-1.28,1.28])box(.2,.35,.9,0x567a88,x,.52,0,g);}
  else{box(1.8,1.6,.65,0x7f8f9d,0,.8,0,g);for(const y of [.45,.85,1.25])box(1.55,.08,.7,0xc3bda8,0,y,0,g);}
 }
 function human(a,i){const g=new T.Group();people.add(g);g.userData.agent=a.id;
  const rig=makeRig(a.id,g);
  const label=document.createElement('button');label.type='button';label.className='avatar-label';label.dataset.agentId=a.id;label.dataset.departmentTone=departmentTone(a.department);const name=document.createElement('strong'),status=document.createElement('small');label.append(name,status);label.onclick=()=>selectAgent(a.id);labels.append(label);const pos=nearestWalkable(home(a),objects,rooms)||{x:0,z:0};
  g.position.set(pos.x,0,pos.z);g.scale.setScalar(1.13);const actor={a,g,rig,motion:initialMotion(),label,name,statusLabel:status,phase:actorPhase(a.id),route:[],status:'Hazır',idle:performance.now()+6000+i*1700};actors.set(a.id,actor);return actor;
 }
 function home(a){const d=objectById.get(a.desk);if(!d)return {x:0,z:0};return deskApproach(d);}
 function move(actor,dest,status){if(!actor)return;const p=actor.g.position;actor.status=status;actor.route=findPath(p,dest,objects,rooms).map(v=>new T.Vector3(v.x,0,v.z));actor.idle=performance.now()+10000;}
 function sync(state){objects=state.objects;rooms=state.rooms||[];const sig=JSON.stringify([objects,rooms]);const layoutChanged=sig!==signature;if(layoutChanged){objectById=new Map(objects.map(o=>[o.id,o]));root.clear();layoutResources.dispose();layoutResources=createResourceCache();rooms.forEach(roomModel);objects.forEach(furniture);signature=sig;for(const actor of actors.values()){const p=actor.g.position;if(blocked(p.x,p.z,objects,rooms)){const safe=nearestWalkable(p,objects,rooms);if(safe)p.set(safe.x,0,safe.z);}actor.route=[];}}
  const aSig=JSON.stringify(state.agents);if(aSig!==agentSignature||layoutChanged){for(const [id,a] of actors){if(!state.agents.some(x=>x.id===id)){dispose(a.g);a.label.remove();actors.delete(id);}}state.agents.forEach((a,i)=>{const existing=actors.get(a.id);if(existing){existing.a=a;existing.label.dataset.departmentTone=departmentTone(a.department);if(!state.active)move(existing,home(a),'Hazır');}else human(a,i);});agentSignature=aSig;}
 }
 function event(e){const a=actors.get(e.actor),b=actors.get(e.target),now=performance.now(),eventTime=Number.isFinite(e.created)?now-Math.max(0,Date.now()-e.created):now;
  for(const actor of actors.values())actor.motion=applyMotion(actor.motion,e,actor.a.id,eventTime);
  if(e.kind==='task.assigned'&&a&&!a.motion.meeting)move(a,home(a.a),'Görev alındı');
  if(e.kind==='agent.working'&&a)a.status='Çalışıyor';
  if(e.kind==='agent.output'&&a)a.status='Çıktı hazır';
  if(['handoff.requested','consult.requested'].includes(e.kind)&&a&&b){const dest=home(b.a);move(a,{x:dest.x+1.1,z:dest.z},e.kind==='consult.requested'?'Destek istiyor':'Görev aktarıyor');b.status='Görev alıyor';}
  if(['message.sent','consult.response'].includes(e.kind)&&a){a.status='Mesaj gönderdi';a.bubble=e.text.slice(0,65);a.bubbleUntil=eventTime+3500;}
  if(e.kind==='message.received'&&a)a.status='Mesaj aldı';
  if(e.kind==='consult.resumed'&&a)move(a,home(a.a),'Görevine dönüyor');
  if(e.kind==='meeting.started'){const m=objects.find(o=>o.type==='meeting');if(m){if(a)move(a,{x:m.x-1,z:m.z-2},'Toplantı');if(b)move(b,{x:m.x+1,z:m.z-2},'Toplantı');}}
  if(e.kind==='meeting.ended'){if(a)move(a,home(a.a),'Hazır');if(b)move(b,home(b.a),'Denetlendi');}
  if(['task.completed','task.failed','task.cancelled','task.needs_review'].includes(e.kind))for(const a of actors.values())move(a,home(a.a),e.kind==='task.completed'?'Tamamlandı':e.kind==='task.needs_review'?'İnceleme bekliyor':'Durdu');
 }
 function selectAgent(id){if(!actors.has(id))return;selected=id;onSelect(id);}
 let down=null;const ray=new T.Raycaster(),v=new T.Vector2();const canvas=renderer.domElement;
 canvas.addEventListener('pointerdown',e=>{interactionUntil=performance.now()+700;down={x:e.clientX,y:e.clientY,startX:e.clientX,startY:e.clientY};canvas.setPointerCapture(e.pointerId);});
 canvas.addEventListener('pointermove',e=>{if(!down)return;interactionUntil=performance.now()+700;goal=orbitView(goal,e.clientX-down.x,e.clientY-down.y);down.x=e.clientX;down.y=e.clientY;});
 canvas.addEventListener('pointerup',e=>{if(!down)return;const click=Math.hypot(e.clientX-down.startX,e.clientY-down.startY)<5;down=null;if(click){const r=canvas.getBoundingClientRect();v.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);ray.setFromCamera(v,camera);for(const hit of ray.intersectObjects(people.children,true)){let g=hit.object;while(g&&!g.userData.agent)g=g.parent;if(g){selectAgent(g.userData.agent);break;}}}});
 canvas.addEventListener('pointercancel',()=>down=null);
 canvas.addEventListener('wheel',e=>{e.preventDefault();interactionUntil=performance.now()+700;goal=zoomView(goal,e.deltaY,cameraMode==='focus');},{passive:false});
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');let active=false,viewVisible=true,disposed=false,lastWidth=0,lastHeight=0;const projected=new T.Vector3();
 let contextState='ready';const contextNotice=container.querySelector('#worldcontext');container.dataset.contextState=contextState;if(contextNotice)contextNotice.hidden=true;labels.hidden=false;
 function frame(now,dt){const started=monitor.measuring?performance.now():null;const anchors=[],w=container.clientWidth,h=container.clientHeight;if(cameraMode==='focus'){const focus=actors.get(selected);if(focus){goal={...goal,x:focus.g.position.x,z:focus.g.position.z};}else setView('overview');}view=cameraStep(view,goal,dt,reduced.matches);cameraPos();
  for(const actor of actors.values()){const {g,rig}=actor;if(!active&&!reduced.matches&&!actor.route.length&&now>actor.idle){const h=home(actor.a),atHome=Math.hypot(h.x-g.position.x,h.z-g.position.z)<.4;actor.motion=initialMotion();move(actor,atHome?{x:(Math.random()-.5)*16,z:0}:h,atHome?'Ofiste dolaşıyor':'Hazır');actor.idle=now+9000;}
   const target=actor.route[0];let walking=false;if(target){const dx=target.x-g.position.x,dz=target.z-g.position.z,len=Math.hypot(dx,dz);if(len<.06||reduced.matches){g.position.copy(target);actor.route.shift();}else{walking=true;g.rotation.y=turnYaw(g.rotation.y,Math.atan2(dx,dz),dt,reduced.matches);const speed=Math.min(len,dt*7);g.position.x+=dx/len*speed;g.position.z+=dz/len*speed;}}
   const desk=objectById.get(actor.a.desk),homePosition=home(actor.a),atDesk=!!desk&&Math.hypot(homePosition.x-g.position.x,homePosition.z-g.position.z)<.4&&!actor.route.length;
   const mode=poseMode(actor.motion,{walking:walking||actor.route.length>0,atDesk,now});const seated=mode==='sit'||mode==='type';const blend=damping(dt,10,reduced.matches);let offset={x:0,z:0};
   if(seated&&desk){
    const r=desk.rotation*Math.PI/180,yaw=r+Math.PI;g.rotation.y=yaw;
    const dx=desk.x+Math.sin(r)*.59-g.position.x,dz=desk.z+Math.cos(r)*.59-g.position.z;
    offset={x:(dx*Math.cos(yaw)-dz*Math.sin(yaw))/1.13,z:(dx*Math.sin(yaw)+dz*Math.cos(yaw))/1.13};
   }else if(!actor.route.length&&actor.motion.partner&&['talk','listen'].includes(mode)){
    const peer=actors.get(actor.motion.partner);if(peer){const p=peer.g.position;if(Math.hypot(p.x-g.position.x,p.z-g.position.z)>.1)g.rotation.y=turnYaw(g.rotation.y,Math.atan2(p.x-g.position.x,p.z-g.position.z),dt,reduced.matches);}
   }
   animateRig(rig,mode,now/1000+actor.phase,blend,reduced.matches,offset);
   const moving=String(walking);if(actor.label.dataset.moving!==moving)actor.label.dataset.moving=moving;if(actor.label.dataset.pose!==mode)actor.label.dataset.pose=mode;
   const p=rig.head.getWorldPosition(projected);p.y+=.38;p.project(camera);if(p.z>=-1&&p.z<=1)anchors.push({id:actor.a.id,x:(p.x+1)*.5*w,y:(1-p.y)*.5*h,priority:actor.a.id===selected?10:actor.status==='Çalışıyor'?5:walking?3:0});
   if(actor.name.textContent!==actor.a.name)actor.name.textContent=actor.a.name;if(actor.statusLabel.textContent!==actor.status)actor.statusLabel.textContent=actor.status;const description=actor.a.name+' · '+actor.status;if(actor.label.getAttribute('aria-label')!==description)actor.label.setAttribute('aria-label',description);const pressed=String(actor.a.id===selected);if(actor.label.getAttribute('aria-pressed')!==pressed)actor.label.setAttribute('aria-pressed',pressed);actor.label.classList.toggle('active',actor.a.id===selected||actor.status==='Çalışıyor');
  }
  const placement=placeLabels(anchors,w,h,{labelWidth:w<480?104:124});for(const actor of actors.values())writeLabelPlacement(actor.label,placement.get(actor.a.id));renderer.render(scene,camera);if(started!==null){const finished=performance.now();monitor.record(finished,finished-started,()=>({...rendererStats(renderer.info),targetFps:Number(container.dataset.renderFps)}));}
 }
 const loop=createRenderLoop({request:cb=>requestAnimationFrame(cb),cancel:id=>cancelAnimationFrame(id),render:frame,rate:now=>{const fps=qualityFps(quality,{active,interacting:!!down||now<interactionUntil,reduced:reduced.matches});const value=String(fps);if(container.dataset.renderFps!==value)container.dataset.renderFps=value;return fps;}});
 function refreshQuality(){const ratio=applyQuality(renderer,scene,quality,globalThis.devicePixelRatio);container.dataset.renderPixelRatio=String(ratio);container.dataset.renderShadows=String(renderer.shadowMap.enabled);}
 function setQuality(mode){if(disposed)return false;const next=qualityPreset(mode);if(!next)return false;quality=next;container.dataset.graphicsQuality=mode;if(contextState==='ready')refreshQuality();monitor.reset();return true;}
 setQuality('balanced');
 const resize=()=>{if(disposed)return;const w=container.clientWidth,h=container.clientHeight,visible=canRender({context:contextState,officeVisible:viewVisible,documentHidden:document.hidden,width:w,height:h});
  if(visible)refreshQuality();
  if(visible&&(w!==lastWidth||h!==lastHeight)){lastWidth=w;lastHeight=h;renderer.setSize(w,h,false);camera.aspect=w/h;camera.fov=w/h<1.1?56:42;camera.updateProjectionMatrix();}
  loop.setVisible(visible);monitor.setVisible(visible);const state=visible?'running':'paused';if(container.dataset.renderState!==state)container.dataset.renderState=state;if(!visible)container.dataset.renderFps='0';
 };
 const contextBinding=bindContextLifecycle(canvas,{onChange:state=>{if(disposed)return;contextState=state;container.dataset.contextState=state;down=null;labels.hidden=state==='lost';if(contextNotice)contextNotice.hidden=state!=='lost';if(state==='ready'){lastWidth=0;lastHeight=0;}resize();}});
 const observer=new ResizeObserver(resize);observer.observe(container);document.addEventListener('visibilitychange',resize);resize();
 return {sync,event,select:id=>{selected=actors.has(id)?id:null;if(!selected&&cameraMode==='focus')setView('overview');},setView,setLighting,setQuality,setPerformance:v=>{if(!disposed)monitor.setEnabled(v);},setVisible:v=>{viewVisible=Boolean(v);resize();},setActive:v=>{active=Boolean(v);},reset:()=>setView('overview'),destroy:()=>{if(disposed)return;disposed=true;contextBinding.destroy();if(contextNotice)contextNotice.hidden=true;labels.hidden=false;delete container.dataset.contextState;delete container.dataset.cameraMode;delete container.dataset.lightingMode;delete container.dataset.graphicsQuality;delete container.dataset.renderPixelRatio;delete container.dataset.renderShadows;monitor.setEnabled(false);loop.destroy();document.removeEventListener('visibilitychange',resize);observer.disconnect();container.dataset.renderState='paused';container.dataset.renderFps='0';root.clear();layoutResources.dispose();disposeTree(scene,r=>fixedResources.owns(r));fixedResources.dispose();actors.clear();people.clear();sun.shadow.dispose();renderer.dispose();if(contextState==='ready')try{renderer.forceContextLoss?.();}catch{}canvas.remove();labels.replaceChildren();}};
}
