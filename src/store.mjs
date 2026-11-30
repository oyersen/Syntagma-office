import {mkdirSync,readFileSync,writeFileSync,renameSync} from 'node:fs';
import {dirname} from 'node:path';
export function createStore(file) {
  mkdirSync(dirname(file),{recursive:true,mode:0o700});
  let tasks;
  try { tasks=JSON.parse(readFileSync(file,'utf8')); if(!Array.isArray(tasks)) throw new Error('Invalid store'); }
  catch(e){if(e.code!=='ENOENT') throw e;tasks=[];}
  function save(){writeFileSync(file+'.tmp',JSON.stringify(tasks,null,2),{mode:0o600});renameSync(file+'.tmp',file);}
  for(const task of tasks) if(task.status==='running'||task.status==='queued'){
    task.status='interrupted';task.error='Sunucu yeniden başladı; otomatik ücretli tekrar yok.';
    for(const step of task.steps) if(step.status==='running'||step.status==='queued') step.status='interrupted';
  }
  save();
  return {tasks,save};
}
