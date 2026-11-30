import {randomUUID} from 'node:crypto';
export const roles=[{id:'planner',name:'Atlas',title:'Strateji & Planlama'},{id:'maker',name:'Nova',title:'Üretim & Geliştirme'},{id:'reviewer',name:'Iris',title:'Kalite & Denetim'}];
export function createOffice(store,providers){
  let active=false;
  const now=()=>new Date().toISOString();
  function submit(input){
    if(active) throw Object.assign(new Error('Bir görev zaten yürütülüyor.'),{status:409});
    if(store.tasks.length>=200) throw Object.assign(new Error('Arşiv dolu. Veriyi yedekleyip temizleyin.'),{status:409});
    const task=typeof input?.task==='string'?input.task.trim():'';
    if(!task||task.length>4000) throw Object.assign(new Error('Görev 1–4000 karakter olmalı.'),{status:400});
    const steps=roles.map(role=>{
      const provider=input.providers?.[role.id]||'demo';
      if(typeof provider!=='string'||!providers.ready(provider)) throw Object.assign(new Error('Seçili sağlayıcı yapılandırılmamış.'),{status:400});
      return {...role,provider,status:'queued',output:''};
    });
    if(steps.some(s=>s.provider!=='demo') && input.confirmLive!==true) throw Object.assign(new Error('Gerçek model kullanımı için onay gerekli.'),{status:400});
    if(steps.some(s=>s.provider==='demo')&&steps.some(s=>s.provider!=='demo')) throw Object.assign(new Error('Demo ve gerçek adımlar aynı iş akışında karıştırılamaz.'),{status:400});
    const job={id:randomUUID(),task,status:'queued',createdAt:now(),steps};
    store.tasks.unshift(job);store.save();active=true;
    const done=execute(job).finally(()=>{active=false;});
    return {job,done};
  }
  async function execute(job){
    job.status='running';store.save();
    try{
      for(const step of job.steps){
        step.status='running';step.startedAt=now();store.save();
        step.output=await providers.run(step.provider,{role:step.id,task:job.task,context:job.steps.filter(s=>s.status==='completed').map(s=>({role:s.id,output:s.output})),session:job.id+'-'+step.id});
        step.status='completed';step.finishedAt=now();store.save();
      }
      job.status='completed';
    }catch(e){
      job.status='failed';job.error=e.message?.startsWith('Sağlayıcı')?e.message:'Görev başarısız; bağlantı veya zaman aşımı. Otomatik tekrar yok.';
      for(const step of job.steps) if(step.status==='running') step.status='failed';else if(step.status==='queued') step.status='skipped';
    }finally{job.finishedAt=now();store.save();}
  }
  return {submit,snapshot:()=>({roles,providers:providers.list(),tasks:store.tasks,active})};
}
