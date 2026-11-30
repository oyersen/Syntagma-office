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
  const done=run(id,title,agents,body.allowConsult===true).finally(()=>{active=null;});return {id,done};
 }
 async function run(id,title,agents,allowConsult){
  const context=[];const demo=agents[0].provider==='demo';let consulted=false,calls=0;
  async function invoke(a,task,ctx,suffix){if(++calls>agents.length+2)throw Error('Call budget exceeded');return providers.run(a.provider,{role:a.role,task,context:ctx.map(({role,output})=>({role,output})),session:id+'-'+a.id+'-'+suffix});}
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
    const peers=agents.filter(p=>p.id!==a.id);
    const canConsult=allowConsult&&!consulted&&peers.length>0;
    const request=canConsult?title+'\nEk protokol: yalnızca gerekliyse yanıtının son satırında [[CONSULT:ajan-kimliği]] yaz ve önceki satırda sorunu belirt. İzinli ekip: '+peers.map(p=>p.id+' ('+p.name+', '+p.role+')').join(', '):title;
    let output=await invoke(a,request,context,'main');
    const marker=/\[\[CONSULT:([a-zA-Z0-9-]{1,64})\]\]\s*$/.exec(output);
    const target=canConsult?(demo&&a.role==='maker'?peers[0]:peers.find(p=>p.id===marker?.[1])):null;
    if(target){
      consulted=true;const question=demo?'[SİMÜLASYON] Bu taslak için hangi riskleri kontrol etmeliyim?':output.replace(marker[0],'').trim().slice(0,4000);
      event(id,'consult.requested',a.id,target.id,question);await sleep(delay);
      event(id,'message.sent',a.id,target.id,question);await sleep(delay);
      event(id,'agent.working',target.id,null,'Destek isteği değerlendiriliyor.');
      const answer=await invoke(target,'Destek isteği: '+question,context,'consult');
      event(id,'consult.response',target.id,a.id,answer);await sleep(delay);
      event(id,'message.received',a.id,target.id,'Destek yanıtı alındı.');
      event(id,'consult.resumed',a.id,target.id,'Ajan görevine devam ediyor.');await sleep(delay);
      output=await invoke(a,title,[...context,{role:a.role,output:question},{role:target.role,output:answer}],'resume');
    }
    context.push({role:a.role,output});event(id,'agent.output',a.id,null,output);await sleep(delay);
    if(prev&&a.role==='reviewer'&&db.prepare("SELECT 1 FROM objects WHERE type='meeting' LIMIT 1").get())event(id,'meeting.ended',prev.id,a.id,'Denetim çıktısı hazır.');
   }
   db.prepare("UPDATE jobs SET status='completed' WHERE id=?").run(id);event(id,'task.completed',agents.at(-1).id,null,demo?'Simülasyon tamamlandı.':'İş akışı tamamlandı.');
  }catch(e){db.prepare("UPDATE jobs SET status='failed' WHERE id=?").run(id);event(id,'task.failed',null,null,e.message?.startsWith('Sağlayıcı')?e.message:'Model veya bağlantı hatası; tekrar yapılmadı.');}
 }
 return {submit,get active(){return active;}};
}
