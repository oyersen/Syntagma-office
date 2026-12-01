// Local, opt-in render measurements. No telemetry or GPU timing claims.
export function createPerformanceMonitor({interval=1000,publish=()=>{}}={}){
 if(!Number.isFinite(interval)||interval<250)throw Error('Invalid sampling interval');
 let enabled=false,visible=false,start=null,frames=0,total=0,peak=0;
 function reset(){start=null;frames=total=peak=0;if(enabled)publish({status:visible?'warming':'paused'});}
 function setEnabled(value){value=Boolean(value);if(value===enabled)return;enabled=value;reset();if(!enabled)publish({status:'off'});}
 function setVisible(value){value=Boolean(value);if(value===visible)return;visible=value;reset();}
 function record(now,cpuMs,readStats){
  if(!enabled||!visible||!Number.isFinite(now)||!Number.isFinite(cpuMs)||cpuMs<0)return;
  if(start===null){start=now;return;}
  if(now<start||now-start>interval*3){reset();start=now;return;}
  frames++;total+=cpuMs;peak=Math.max(peak,cpuMs);
  const elapsed=now-start;if(elapsed<interval)return;
  const stats=readStats();publish({status:'sample',fps:frames*1000/elapsed,cpuMeanMs:total/frames,cpuPeakMs:peak,...stats});start=now;frames=total=peak=0;
 }
 return {setEnabled,setVisible,reset,record,get measuring(){return enabled&&visible;}};
}
export function rendererStats(info){
 const count=v=>Number.isFinite(v)&&v>=0?Math.floor(v):null;
 return {drawCalls:count(info?.render?.calls),triangles:count(info?.render?.triangles),geometries:count(info?.memory?.geometries),textures:count(info?.memory?.textures)};
}
