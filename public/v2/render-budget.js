// Presentation only: animation budget, visibility lifecycle and label write deduplication.
export function targetFps({active=false,interacting=false,reduced=false}={}){return reduced?15:active||interacting?60:30;}
export function createRenderLoop({request,cancel,render,rate}){
 let visible=false,destroyed=false,pending=null,generation=0,last=null,due=null,previousRate=null;
 function schedule(){if(!visible||destroyed||pending!==null)return;const token=generation;pending=request(now=>tick(now,token));}
 function tick(now,token){
  if(token!==generation||!visible||destroyed)return;pending=null;
  const fps=rate(now),period=1000/(Number.isFinite(fps)&&fps>0?Math.min(60,fps):30);
  if(previousRate!==period){due=null;previousRate=period;}
  try{
   if(due===null||now+.25>=due){
    const dt=last===null?0:Math.max(0,Math.min(.1,(now-last)/1000));last=now;
    due=due===null?now+period:due+period*Math.max(1,Math.floor((now-due)/period)+1);
    render(now,dt);
   }
  }finally{if(token===generation)schedule();}
 }
 function setVisible(next){next=Boolean(next);if(destroyed||next===visible)return;visible=next;generation++;last=due=previousRate=null;if(pending!==null){cancel(pending);pending=null;}if(visible)schedule();}
 return {setVisible,destroy(){if(destroyed)return;setVisible(false);destroyed=true;},get visible(){return visible;}};
}
export function writeLabelPlacement(label,rect){
 const hidden=!rect;if(label.hidden!==hidden)label.hidden=hidden;if(hidden)return;
 for(const [key,value] of [['left',rect.x],['top',rect.y],['width',rect.w],['height',rect.h]]){const next=Math.round(value)+'px';if(label.style[key]!==next)label.style[key]=next;}
}
