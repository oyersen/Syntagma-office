import {fail} from './auth.mjs';

export function minimumCalls(agentCount,mode){
 if(!Number.isSafeInteger(agentCount)||agentCount<1||agentCount>8||!['manual','autonomous'].includes(mode))throw fail(400,'Görev çağrı bütçesi geçersiz.');
 return agentCount;
}

export function createCallBudget(agentCount,mode){
 minimumCalls(agentCount,mode);
 const max=mode==='autonomous'?2*agentCount-1:agentCount+2;
 let used=0;
 return {max,get used(){return used;},get remaining(){return max-used;},canAfford(calls=1,reserve=0){return Number.isSafeInteger(calls)&&calls>=0&&Number.isSafeInteger(reserve)&&reserve>=0&&used+calls+reserve<=max;},take(){if(used>=max)throw fail(422,'Görev çağrı bütçesi doldu.');used++;}};
}
