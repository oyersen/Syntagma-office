// Pure camera and animation math. Presentation only.
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
export function cameraPreset(mode,point={x:0,z:0}){
 if(mode==='top')return {angle:0,elevation:1.48,distance:34,x:0,y:0,z:0};
 if(mode==='focus'&&Number.isFinite(point.x)&&Number.isFinite(point.z))return {angle:.72,elevation:.42,distance:9,x:point.x,y:1,z:point.z};
 return {angle:.72,elevation:.85,distance:34,x:0,y:0,z:0};
}
export function shortestAngle(from,to){return Math.atan2(Math.sin(to-from),Math.cos(to-from));}
export function damping(dt,rate=9,reduced=false){return reduced?1:1-Math.exp(-Math.max(0,Number.isFinite(dt)?dt:0)*rate);}
export function turnYaw(from,to,dt,reduced=false){return from+shortestAngle(from,to)*damping(dt,12,reduced);}
export function cameraStep(current,goal,dt,reduced=false){const t=damping(dt,7,reduced),r={};for(const k of ['elevation','distance','x','y','z'])r[k]=current[k]+(goal[k]-current[k])*t;r.angle=current.angle+shortestAngle(current.angle,goal.angle)*t;return r;}
export function orbitView(view,dx,dy){if(!Number.isFinite(dx)||!Number.isFinite(dy))return view;return {...view,angle:Math.atan2(Math.sin(view.angle-dx*.008),Math.cos(view.angle-dx*.008)),elevation:clamp(view.elevation+dy*.006,.18,1.49)};}
export function zoomView(view,delta,focused=false){if(!Number.isFinite(delta))return view;return {...view,distance:clamp(view.distance+delta*.025,focused?6:12,48)};}
export function cameraPosition(v){return {x:v.x+Math.sin(v.angle)*Math.cos(v.elevation)*v.distance,y:v.y+Math.sin(v.elevation)*v.distance,z:v.z+Math.cos(v.angle)*Math.cos(v.elevation)*v.distance};}
export function actorPhase(id){let n=0;for(const c of String(id))n=(Math.imul(n,31)+c.charCodeAt(0))>>>0;return (n%997)/997*8;}
export function blinkScale(seconds,phase,reduced=false){if(reduced)return 1;const t=((seconds+phase)%4.8+4.8)%4.8;return t<.16?1-.92*Math.sin(Math.PI*t/.16):1;}
export const lightingPreset=mode=>mode==='evening'?{background:0x172337,sky:0xb9cdef,ground:0x6b5345,ambient:1.55,sun:0xffc78f,key:2.2,fill:0x8eb9ff,fillPower:.9}:{background:0x253543,sky:0xe6f4ff,ground:0x897b6b,ambient:2.1,sun:0xfff0dc,key:2.5,fill:0xbfdfff,fillPower:.65};
