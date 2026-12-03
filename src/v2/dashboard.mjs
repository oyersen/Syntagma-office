import {fail} from './auth.mjs';
const DAY=86400000;
export function dashboard(db,days=7,now=Date.now(),officeId='default'){
 if(![7,30].includes(days))throw fail(400,'Rapor aralığı 7 veya 30 gün olmalı.');
 const scoped=!!db.prepare("SELECT 1 FROM pragma_table_info('agents') WHERE name='office_id'").get();
 const start=Math.floor(now/DAY)*DAY-(days-1)*DAY;
 const jobs=scoped?db.prepare('SELECT status,count(*) n FROM jobs WHERE created>=? AND created<=? AND office_id=? GROUP BY status ORDER BY status').all(start,now,officeId):db.prepare('SELECT status,count(*) n FROM jobs WHERE created>=? AND created<=? GROUP BY status ORDER BY status').all(start,now);
 const daily=scoped?db.prepare('SELECT CAST(created / 86400000 AS INTEGER)*86400000 day,count(*) n FROM jobs WHERE created>=? AND created<=? AND office_id=? GROUP BY day ORDER BY day').all(start,now,officeId):db.prepare('SELECT CAST(created / 86400000 AS INTEGER)*86400000 day,count(*) n FROM jobs WHERE created>=? AND created<=? GROUP BY day ORDER BY day').all(start,now);
 const byDay=new Map(daily.map(r=>[r.day,r.n]));
 const series=Array.from({length:days},(_,i)=>({date:new Date(start+i*DAY).toISOString().slice(0,10),created:byDay.get(start+i*DAY)||0}));
 const agents=db.prepare(`SELECT a.id,a.name,a.department,a.role,a.provider,count(u.id) attempts,
 coalesce(sum(CASE WHEN u.status='completed' THEN 1 ELSE 0 END),0) completed,
 coalesce(sum(CASE WHEN u.live=1 THEN 1 ELSE 0 END),0) live,
 coalesce(sum(CASE WHEN u.live=0 THEN 1 ELSE 0 END),0) demo
 FROM agents a LEFT JOIN usage_log u ON u.agent=a.id AND u.created>=? AND u.created<=?${scoped?' AND u.office_id=?':''}${scoped?' WHERE a.office_id=?':''}
 GROUP BY a.id ORDER BY a.department,a.name,a.id`).all(...(scoped?[start,now,officeId,officeId]:[start,now]));
 const projects=db.prepare(`SELECT p.id,p.name,count(t.id) total,
 coalesce(sum(CASE WHEN t.accepted_job IS NOT NULL THEN 1 ELSE 0 END),0) accepted,
 coalesce(sum(CASE WHEN t.accepted_job IS NOT NULL AND r.demo=1 THEN 1 ELSE 0 END),0) demoAccepted
 FROM projects p LEFT JOIN project_tasks t ON t.project_id=p.id${scoped?' AND t.office_id=p.office_id':''}
 LEFT JOIN project_runs r ON r.job_id=t.accepted_job${scoped?' AND r.office_id=t.office_id':''}${scoped?' WHERE p.office_id=?':''} GROUP BY p.id ORDER BY p.created DESC,p.id`).all(...(scoped?[officeId]:[]));
 const departments=scoped?db.prepare('SELECT department,count(*) agents FROM agents WHERE office_id=? GROUP BY department ORDER BY department').all(officeId):db.prepare('SELECT department,count(*) agents FROM agents GROUP BY department ORDER BY department').all();
 const calls=scoped?db.prepare('SELECT count(*) attempts,coalesce(sum(CASE WHEN live=1 THEN 1 ELSE 0 END),0) live,coalesce(sum(CASE WHEN live=0 THEN 1 ELSE 0 END),0) demo FROM usage_log WHERE created>=? AND created<=? AND office_id=?').get(start,now,officeId):db.prepare('SELECT count(*) attempts,coalesce(sum(CASE WHEN live=1 THEN 1 ELSE 0 END),0) live,coalesce(sum(CASE WHEN live=0 THEN 1 ELSE 0 END),0) demo FROM usage_log WHERE created>=? AND created<=?').get(start,now);
 const artifacts=scoped?db.prepare('SELECT count(*) n FROM artifacts WHERE created>=? AND created<=? AND office_id=?').get(start,now,officeId).n:db.prepare('SELECT count(*) n FROM artifacts WHERE created>=? AND created<=?').get(start,now).n;
 return {days,start,asOf:now,jobs,series,agents,projects,departments,calls,artifacts};
}
