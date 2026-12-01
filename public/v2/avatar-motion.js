// Pure pose selection; presentation only, never issues model requests.
export function initialMotion(){return {activity:'idle',meeting:false,speechUntil:0,partner:null};}
export function applyMotion(state,event,id,now){
 const actor=event.actor===id,target=event.target===id;
 if(['task.completed','task.failed','task.cancelled','task.needs_review'].includes(event.kind))return initialMotion();
 if(!actor&&!target)return state;
 switch(event.kind){
  case 'task.assigned': return actor?{...state,activity:'assigned',speechUntil:0}:state;
  case 'agent.working': return actor?{...state,activity:'working',speechUntil:0}:state;
  case 'agent.output': return actor?{...state,activity:'ready',speechUntil:0}:state;
  case 'handoff.requested':case 'consult.requested': return {...state,activity:'exchange',partner:actor?event.target:event.actor,meeting:false,speechUntil:0};
  case 'message.sent':case 'consult.response': return actor?{...state,activity:'exchange',partner:event.target,speechUntil:now+2600}:{...state,activity:'exchange',partner:event.actor,speechUntil:0};
  case 'message.received': return actor?{...state,activity:'exchange',partner:event.target,speechUntil:0}:state;
  case 'meeting.started': return {...state,activity:'exchange',meeting:true,partner:actor?event.target:event.actor,speechUntil:0};
  case 'meeting.ended': return initialMotion();
  case 'consult.resumed': return actor?{...initialMotion(),activity:'assigned'}:initialMotion();
  default:return state;
 }
}
export function poseMode(state,{walking=false,atDesk=false,now=0}={}){
 if(walking)return 'walk';
 if(state.speechUntil>now)return 'talk';
 if(state.meeting||state.activity==='exchange')return 'listen';
 if(atDesk&&state.activity==='working')return 'type';
 if(atDesk&&['idle','assigned','ready'].includes(state.activity))return 'sit';
 return 'stand';
}
export function poseAngles(mode,seconds,side,reduced=false){
 const t=reduced?0:seconds;
 const swing=mode==='walk'?Math.sin(t*11)*.58*side:0;
 if(mode==='walk')return {hip:swing,knee:Math.max(0,-swing)*.9,shoulder:-swing*.8,elbow:-.16,lower:0,bob:Math.abs(Math.sin(t*11))*.045};
 if(mode==='sit'||mode==='type')return {hip:-Math.PI/2,knee:Math.PI/2,shoulder:mode==='type'?-.88:-.45,elbow:mode==='type'?-.65+Math.sin(t*15+side)*.07:-.8,lower:-.30,bob:0};
 if(mode==='talk')return {hip:0,knee:0,shoulder:side>0?-.65-Math.sin(t*5)*.2:-.18,elbow:side>0?-1.1:-.28,lower:0,bob:Math.sin(t*3)*.014};
 return {hip:0,knee:0,shoulder:-.08,elbow:-.12,lower:0,bob:Math.sin(t*2)*.012};
}
