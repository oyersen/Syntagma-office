import {randomUUID} from 'node:crypto';
import {fail} from './auth.mjs';
const utcDay=()=>{const d=new Date();return Date.UTC(d.getUTCFullYear(),d.getUTCMonth(),d.getUTCDate());};
const tokenCount=v=>Number.isSafeInteger(v)&&v>=0?v:null;
export function createOperations(db){
 const limit=()=>Number(db.prepare("SELECT value FROM meta WHERE key='daily_live_limit'").get()?.value||20);
 function setLimit(value){
  if(!Number.isInteger(value)||value<0||value>10000)throw fail(400,'Günlük çağrı sınırı 0–10000 olmalı.');
  db.prepare("INSERT INTO meta(key,value) VALUES('daily_live_limit',?) ON CONFLICT(key) DO UPDATE SET value=excluded.value").run(String(value));
 }
 function countToday(){return db.prepare('SELECT count(*) AS n FROM usage_log WHERE live=1 AND created>=?').get(utcDay()).n;}
 function begin(job,agent,provider){
  const live=provider==='demo'?0:1;
  if(live&&countToday()>=limit())throw fail(429,'Günlük gerçek model çağrı sınırı doldu.');
  const id=randomUUID();db.prepare('INSERT INTO usage_log(id,job,agent,provider,live,status,created) VALUES(?,?,?,?,?,?,?)').run(id,job,agent,provider,live,'started',Date.now());return id;
 }
 function finish(id,status,usage){
  db.prepare('UPDATE usage_log SET status=?,input_tokens=?,output_tokens=?,finished=? WHERE id=?').run(status,tokenCount(usage?.input),tokenCount(usage?.output),Date.now(),id);
 }
 function summary(){
  const rows=db.prepare("SELECT provider, count(*) AS calls, sum(CASE WHEN status='completed' THEN 1 ELSE 0 END) AS completed, sum(CASE WHEN input_tokens IS NOT NULL AND output_tokens IS NOT NULL THEN 1 ELSE 0 END) AS measured, sum(input_tokens) AS input_tokens, sum(output_tokens) AS output_tokens FROM usage_log WHERE created>=? GROUP BY provider ORDER BY provider").all(utcDay());
  return {dailyLiveLimit:limit(),liveCallsToday:countToday(),providers:rows};
 }
 return {begin,finish,summary,setLimit};
}
