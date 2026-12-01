// Local presentation settings only. Balanced retains the original renderer defaults.
const preset=(pixelRatioCap,shadows,idleFps,activeFps)=>Object.freeze({pixelRatioCap,shadows,idleFps,activeFps});
export const QUALITY=Object.freeze({low:preset(1,false,20,30),balanced:preset(1.6,true,30,60),high:preset(2,true,30,60)});
export function qualityPreset(mode){return Object.hasOwn(QUALITY,mode)?QUALITY[mode]:null;}
export function pixelRatioFor(profile,deviceRatio){const ratio=Number.isFinite(deviceRatio)&&deviceRatio>0?deviceRatio:1;return Math.min(profile.pixelRatioCap,ratio);}
export function qualityFps(profile,{active=false,interacting=false,reduced=false}={}){return reduced?15:active||interacting?profile.activeFps:profile.idleFps;}
export function applyQuality(renderer,scene,profile,deviceRatio){
 const ratio=pixelRatioFor(profile,deviceRatio);
 if(renderer.getPixelRatio()!==ratio)renderer.setPixelRatio(ratio);
 if(renderer.shadowMap.enabled!==profile.shadows){
  renderer.shadowMap.enabled=profile.shadows;
  if(profile.shadows)renderer.shadowMap.needsUpdate=true;
  // Shadow shader variants must be reconsidered; shared materials are invalidated once.
  const materials=new Set();scene.traverse(o=>{for(const m of Array.isArray(o.material)?o.material:[o.material])if(m)materials.add(m);});
  for(const m of materials)m.needsUpdate=true;
 }
 return ratio;
}
