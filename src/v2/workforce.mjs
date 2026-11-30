import {randomUUID} from 'node:crypto';
import {fail} from './auth.mjs';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
export function createWorkforce(db,providers,{delay=1000}={}){
 let active=null;
 function event(job,kind,actor,target,text=''){db.prepare('INSERT INTO events(job,kind,actor,target,text,created) VALUES(?,?,?,?,?,?)').run(job,kind,actor,target,text,Date.now());}
 function submit(body,user){
  if(active)throw fail(409,'Aktif görev var.');
  const title=typeof body?.title==='string'?body.title.trim():'';
  if(!title||title.length>4000||!Array.isArray(body.agents)||body.agents.length<1||body.agents.length>8||new Set(body.agents).size!==body.agents.length||body.agents.some(id=>typeof id!=='string'))throw fail(400,'Görev ve 1–8 farklı ajan seçin.');
  const agents=body.agents.map(id=>db.prepare('SELECT * FROM agents WHERE id=?').get(id));
  if(agents.some(a=>!a||!providers.ready(a.provider)))throw fail(400,'Ajan veya model hazır değil.');
  if(agents.some(a=>a.provider==='demo')&&agents.some(a=>a.provider!=='demo'))throw fail(400,'Demo ve canlı modeller karıştırılamaz.');
  if(agents.some(a=>a.provider!=='demo')&&body.confirmLive!==true)throw fail(400,'Gerçek model onayı gerekli.');
  const id=randomUUID();db.prepare('INSERT INTO jobs VALUES(?,?,?,?,?)').run(id,title,'running',Date.now(),user.id);active=id;event(id,'task.created',null,agents[0].id,title);
  const done=run(id,title,agents).finally(()=>{active=null;});return {id,done};
 }
 async function run(id,title,agents){
  const context=[];const demo=agents[0].provider==='demo';
  try{
   for(let i=0;i<agents.length;i++){
    const a=agents[i],prev=agents[i-1];
    if(prev){
      event(id,'handoff.requested',prev.id,a.id,'Önceki ajan çıktısı aktarılıyor.');await sleep(delay);
      event(id,'message.sent',prev.id,a.id,context.at(-1).output);await sleep(delay);
      event(id,'message.received',a.id,prev.id,'Bağlam alındı.');
      if(a.role==='reviewer'&&db.prepare("SELECT 1 FROM objects WHERE type='meeting' LIMIT 1").get()){event(id,'meeting.started',prev.id,a.id,'Denetim görüşmesi: önceki çıktı değerlendirilir.');await sleep(delay);}
    }
    event(id,'task.assigned',a.id,null,'Görev atandı.');await sleep(delay);
    event(id,'agent.working',a.id,null,'Model çalışıyor.');
    const output=await providers.run(a.provider,{role:a.role,task:title,context:context.map(({role,output})=>({role,output})),session:id+'-'+a.id});
    context.push({role:a.role,output});event(id,'agent.output',a.id,null,output);await sleep(delay);
    if(prev&&a.role==='reviewer')event(id,'meeting.ended',prev.id,a.id,'Denetim çıktısı hazır.');
   }
   db.prepare("UPDATE jobs SET status='completed' WHERE id=?").run(id);event(id,'task.completed',agents.at(-1).id,null,demo?'Simülasyon tamamlandı.':'İş akışı tamamlandı.');
  }catch(e){db.prepare("UPDATE jobs SET status='failed' WHERE id=?").run(id);event(id,'task.failed',null,null,e.message?.startsWith('Sağlayıcı')?e.message:'Model veya bağlantı hatası; tekrar yapılmadı.');}
 }
 return {submit,get active(){return active;}};
}
