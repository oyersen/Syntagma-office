const $=id=>document.getElementById(id);
const status={queued:'Bekliyor',running:'Çalışıyor',completed:'Tamamlandı',failed:'Hata',skipped:'Atlandı',interrupted:'Kesildi'};
const element=(tag,text,cls)=>{const node=document.createElement(tag);if(text!==undefined)node.textContent=text;if(cls)node.className=cls;return node;};
let initialized=false,lastHistory='',busy=false;
function render(state){
  $('connection').textContent='● LOCAL ONLINE';$('active').textContent=state.active?'01':'00';$('complete').textContent=String(state.tasks.filter(t=>t.status==='completed').length).padStart(2,'0');
  const latest=state.tasks[0];$('mode').textContent=latest?.steps.some(s=>s.provider!=='demo')?'LIVE':'DEMO';$('modehint').textContent=$('mode').textContent==='DEMO'?'Model çağrısı yok':'Gerçek sağlayıcı seçildi';
  $('submit').disabled=state.active||busy;
  $('desks').replaceChildren(...state.roles.map(role=>{
    const step=latest?.steps.find(s=>s.id===role.id);const desk=element('div',undefined,'desk '+(step?.status||'idle'));const station=element('div',undefined,'station');station.append(element('div',undefined,'monitor'),element('div',undefined,'avatar'));desk.append(station,element('strong',role.name),element('small',role.title),element('span',status[step?.status]||'Hazır','status'));return desk;
  }));
  if(!initialized){for(const role of state.roles){const label=element('label',role.name+' · '+role.title);const select=element('select');select.id='provider-'+role.id;for(const p of state.providers){const opt=element('option',p.label+(p.configured?'':' · kapalı'));opt.value=p.id;opt.disabled=!p.configured;select.append(opt);}label.append(select);$('providers').append(label);}initialized=true;}
  $('count').textContent=state.tasks.length+' kayıt';
  const signature=JSON.stringify(state.tasks);if(signature===lastHistory)return;lastHistory=signature;
  const open=new Set([...$('jobs').querySelectorAll('details[open]')].map(n=>n.dataset.id));
  if(!state.tasks.length){$('jobs').replaceChildren(element('p','Henüz görev yok. Komuta merkezinden ilk görevi başlatın.'));return;}
  $('jobs').replaceChildren(...state.tasks.map((task,i)=>{const node=element('details',undefined,'job');node.dataset.id=task.id;node.open=open.has(task.id)||(!open.size&&i===0);node.append(element('summary',(status[task.status]||task.status)+' · '+task.task.slice(0,90)),element('p',new Date(task.createdAt).toLocaleString('tr-TR')+' · '+task.id));if(task.error)node.append(element('p',task.error,'error'));for(const s of task.steps){const step=element('div',undefined,'step');step.append(element('strong',s.name+' · '+s.provider+' · '+status[s.status]),element('pre',s.output||'Henüz çıktı yok.'));node.append(step);}return node;}));
}
async function refresh(){try{const r=await fetch('/api/state',{cache:'no-store'});if(!r.ok)throw Error();render(await r.json());}catch{$('connection').textContent='Bağlantı yok';$('submit').disabled=true;}}
$('taskform').addEventListener('submit',async e=>{e.preventDefault();if(busy)return;busy=true;$('submit').disabled=true;$('error').textContent='';try{const providers=Object.fromEntries(['planner','maker','reviewer'].map(id=>[id,$('provider-'+id).value]));const r=await fetch('/api/tasks',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({task:$('task').value,providers,confirmLive:$('confirm').checked})});const result=await r.json();if(!r.ok)throw Error(result.error);$('task').value='';$('confirm').checked=false;}catch(err){$('error').textContent=err.message;}finally{busy=false;await refresh();}});
$('submit').disabled=true;await refresh();setInterval(refresh,1500);
