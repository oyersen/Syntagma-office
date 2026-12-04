import {randomUUID} from 'node:crypto';
import {fail} from './auth.mjs';
const utcDay=now=>{const d=new Date(now());return Date.UTC(d.getUTCFullYear(),d.getUTCMonth(),d.getUTCDate());};
const tokenCount=v=>Number.isSafeInteger(v)&&v>=0?v:null;
export function createOperations(db,{now=Date.now}={}){
 const scoped=!!db.prepare("SELECT 1 FROM pragma_table_info('usage_log') WHERE name='office_id'").get();
 const limit=()=>Number(db.prepare("SELECT value FROM meta WHERE key='daily_live_limit'").get()?.value||20);
 function setLimit(value){
  if(!Number.isInteger(value)||value<0||value>10000)throw fail(400,'Günlük çağrı sınırı 0–10000 olmalı.');
  db.prepare("INSERT INTO meta(key,value) VALUES('daily_live_limit',?) ON CONFLICT(key) DO UPDATE SET value=excluded.value").run(String(value));
 }
 function countToday(){const day=utcDay(now);return db.prepare('SELECT count(*) AS n FROM usage_log WHERE live=1 AND created>=? AND created<?').get(day,day+86400000).n;}
 function remainingLive(){return Math.max(0,limit()-countToday());}
 function requireLiveCapacity(calls){if(!Number.isSafeInteger(calls)||calls<0)throw fail(400,'Canlı çağrı rezervasyonu geçersiz.');if(calls>remainingLive())throw fail(429,'Günlük gerçek model çağrı sınırı doldu.');}
 function begin(job,agent,provider,officeId='default'){
  const live=provider==='demo'?0:1;
  if(live)requireLiveCapacity(1);
  const id=randomUUID();
  if(scoped)db.prepare('INSERT INTO usage_log(id,job,agent,provider,live,status,created,office_id) VALUES(?,?,?,?,?,?,?,?)').run(id,job,agent,provider,live,'started',now(),officeId);
  else db.prepare('INSERT INTO usage_log(id,job,agent,provider,live,status,created) VALUES(?,?,?,?,?,?,?)').run(id,job,agent,provider,live,'started',now());
  return id;
 }
 function finish(id,status,usage){
  db.prepare('UPDATE usage_log SET status=?,input_tokens=?,output_tokens=?,finished=? WHERE id=?').run(status,tokenCount(usage?.input),tokenCount(usage?.output),now(),id);
 }
 function summary(){
  const day=utcDay(now),rows=db.prepare("SELECT provider, count(*) AS calls, sum(CASE WHEN status='completed' THEN 1 ELSE 0 END) AS completed, sum(CASE WHEN input_tokens IS NOT NULL AND output_tokens IS NOT NULL THEN 1 ELSE 0 END) AS measured, sum(input_tokens) AS input_tokens, sum(output_tokens) AS output_tokens FROM usage_log WHERE created>=? AND created<? GROUP BY provider ORDER BY provider").all(day,day+86400000);
  return {dailyLiveLimit:limit(),liveCallsToday:countToday(),providers:rows};
 }
 return {begin,finish,summary,setLimit,remainingLive,requireLiveCapacity};
}
