import test from 'node:test';import assert from 'node:assert/strict';
import {initialMotion,applyMotion,poseMode,poseAngles} from '../public/v2/avatar-motion.js';
const e=(kind,actor='a',target='b')=>({kind,actor,target});
test('working at desk selects typing, travel takes priority',()=>{
 const s=applyMotion(initialMotion(),e('agent.working'),'a',10);
 assert.equal(poseMode(s,{atDesk:true,now:20}),'type');assert.equal(poseMode(s,{walking:true,atDesk:true}),'walk');assert.equal(poseMode(s,{atDesk:false}),'stand');
});
test('only actual message starts speech, expires into listening',()=>{
 let a=applyMotion(initialMotion(),e('handoff.requested'),'a',0);assert.equal(poseMode(a),'listen');
 a=applyMotion(a,e('message.sent'),'a',100);const b=applyMotion(initialMotion(),e('message.sent'),'b',100);
 assert.equal(poseMode(a,{now:200}),'talk');assert.equal(poseMode(b,{now:200}),'listen');assert.equal(poseMode(a,{now:2700}),'listen');
});
test('meeting survives working and assignment, terminal events clear all state',()=>{
 let s=applyMotion(initialMotion(),e('meeting.started'),'b',10);s=applyMotion(s,e('task.assigned','b',null),'b',20);s=applyMotion(s,e('agent.working','b',null),'b',30);
 assert.equal(s.meeting,true);assert.equal(poseMode(s,{atDesk:true}),'listen');assert.deepEqual(applyMotion(s,e('task.failed',null,null),'b',40),initialMotion());
});
test('unrelated and queued cancellation events do not reset the active speaker',()=>{
 const s=applyMotion(initialMotion(),e('consult.response'),'a',50);assert.equal(applyMotion(s,e('task.queue.cancelled',null,null),'a',60),s);assert.equal(applyMotion(s,e('agent.working','c',null),'a',60),s);
});
test('joint poses finite; seated legs bend, reduced motion is deterministic',()=>{
 for(const mode of ['walk','sit','type','talk','listen','stand'])for(const side of [-1,1])assert.ok(Object.values(poseAngles(mode,1.23,side)).every(Number.isFinite));
 const p=poseAngles('sit',1,1);assert.ok(p.hip<0&&p.knee>0&&p.lower<0);assert.deepEqual(poseAngles('type',1,1,true),poseAngles('type',8,1,true));
});
