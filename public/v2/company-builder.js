import {layoutEditor} from './layout.js';
import {createWizard} from './wizard.js';
import {furnitureRect,overlaps,roomIssue,roomWalls,doorCenter,DOOR,SIZES} from './room-geometry.js';
import {layoutIssue} from './navigation.js';

const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n;};
const roleLabel={planner:'CEO',maker:'Uzman',reviewer:'Kalite'};

function teamView(team){
 const grid=el('div',undefined,'company-team');
 for(const m of team){
  const card=el('article',undefined,'company-member');
  card.append(el('small',roleLabel[m.role]||m.role||'Üye'),el('strong',m.title),el('span',m.department||''),el('p',m.brief));
  grid.append(card);
 }
 return grid;
}

function drawSnapshot3d(canvas,objects,rooms){
 const ctx=canvas.getContext('2d');
 if(!ctx)return;
 const w=canvas.width,h=canvas.height;
 ctx.clearRect(0,0,w,h);
 ctx.fillStyle='#101824';ctx.fillRect(0,0,w,h);
 const proj=(x,y,z)=>({x:w/2+(x-z)*19,y:h/2+(x+z)*9.5-y*16});
 const poly=(pts,fill,stroke)=>{ctx.beginPath();pts.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.closePath();if(fill){ctx.fillStyle=fill;ctx.fill();}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=1.2;ctx.stroke();}};
 poly([proj(-10,0,-8),proj(10,0,-8),proj(10,0,8),proj(-10,0,8)],'#203040','#43586c');
 poly([proj(-10,.02,-1),proj(10,.02,-1),proj(10,.02,1),proj(-10,.02,1)],'#2d4657');
 for(const r of rooms){
  const hw=r.width/2,hd=r.depth/2;
  poly([proj(r.x-hw,.04,r.z-hd),proj(r.x+hw,.04,r.z-hd),proj(r.x+hw,.04,r.z+hd),proj(r.x-hw,.04,r.z+hd)],r.locked?'#2c414f':'#355b60',r.locked?'#648094':'#8ce7d0');
  for(const wall of roomWalls(r)){
   const x1=wall.x-wall.w/2,x2=wall.x+wall.w/2,z1=wall.z-wall.d/2,z2=wall.z+wall.d/2;
   poly([proj(x1,0,z2),proj(x2,0,z2),proj(x2,1.3,z2),proj(x1,1.3,z2)],'#9cb7c0','#d5e5e8');
   poly([proj(x2,0,z1),proj(x2,0,z2),proj(x2,1.3,z2),proj(x2,1.3,z1)],'#b8cdd4','#d5e5e8');
  }
  const d=doorCenter(r);
  const dx=d.horizontal?DOOR/2:.15,dz=d.horizontal?.15:DOOR/2;
  poly([proj(d.x-dx,.06,d.z-dz),proj(d.x+dx,.06,d.z-dz),proj(d.x+dx,.06,d.z+dz),proj(d.x-dx,.06,d.z+dz)],'#efc88d');
 }
 const items=[...objects].sort((a,b)=>(a.x+a.z)-(b.x+b.z));
 for(const o of items){
  let [ow,od]=SIZES[o.type]||[1,1];
  if(o.rotation%180!==0)[ow,od]=[od,ow];
  const hw=ow/2,hd=od/2,top=o.type==='plant'?1.1:.65;
  const fill=o.locked?'#5e768c':o.type==='plant'?'#66b289':'#8ce7d0';
  poly([proj(o.x-hw,top,o.z-hd),proj(o.x+hw,top,o.z-hd),proj(o.x+hw,top,o.z+hd),proj(o.x-hw,top,o.z+hd)],fill,'#e6f5f2');
  poly([proj(o.x-hw,0,o.z+hd),proj(o.x+hw,0,o.z+hd),proj(o.x+hw,top,o.z+hd),proj(o.x-hw,top,o.z+hd)],'#3e6a6f','#84aba9');
 }
}

function validatePreviewPlacement(candidate,kind,plan,state){
 const existingObjects=state.objects||[],existingRooms=state.rooms||[];
 const nextRoom=kind==='room'?candidate:plan.room;
 const nextDecor=kind==='decor'?candidate:plan.decor;
 const nextDesks=plan.desks.map((d,i)=>kind==='desk-'+i?candidate:d);
 if(kind==='room'){
  const err=roomIssue(nextRoom);if(err)return err;
 }else{
  const rect=furnitureRect(candidate),hw=rect.w/2,hh=rect.d/2;
  if(Math.abs(candidate.x)+hw>10||Math.abs(candidate.z)+hh>8||Math.abs(candidate.z)-hh<1)return 'Sınır dışı veya merkezi geçiş koridoru.';
 }
 const additions=[...nextDesks,nextDecor];
 for(let i=0;i<additions.length;i++){
  const r=furnitureRect(additions[i]);
  if(existingObjects.some(o=>overlaps(r,furnitureRect(o),.5)))return 'Objeler mevcut mobilyalarla çakışıyor.';
  for(let j=i+1;j<additions.length;j++)if(overlaps(r,furnitureRect(additions[j]),.5))return 'Yeni objeler çakışıyor.';
 }
 return layoutIssue([...existingRooms,nextRoom],[...existingObjects,...additions]);
}

function toOverrides(plan){
 return {
  room:{x:plan.room.x,z:plan.room.z,width:plan.room.width,depth:plan.room.depth,doorSide:plan.room.doorSide,doorOffset:plan.room.doorOffset},
  decor:{x:plan.decor.x,z:plan.decor.z,rotation:plan.decor.rotation},
  desks:plan.desks.map(d=>({x:d.x,z:d.z,rotation:d.rotation}))
 };
}

export async function renderCompanyBuilder({root,state,api,refresh,notify,toast,isCurrent,launch}){
 const templates=await api('admin/company/templates');
 if(!isCurrent())return;

 const panel=el('section',undefined,'company-builder');
 root.append(panel);
 panel.append(el('p','Hazır bir yapay zekâ şirketini mevcut ofise 4 adımda ekleyin. Önizleme ve kurulum mevcut ekipleri silmez; kurulum demo modunda atomik olarak yapılır.'));

 const wizardHost=el('div');
 panel.append(wizardHost);

 const tplById=id=>templates.find(t=>t.id===id)||null;
 const initial={templateId:null,name:'',previewKey:null,plan:null,overrides:null,viewMode:'2d',confirm:false};

 createWizard({
  root:wizardHost,
  initialState:initial,
  toast,
  completeLabel:'Şirketi oluştur',
  steps:[
   {
    id:'sector',
    title:'Şirket & Sektör',
    render(body,s,wApi){
     const catalog=el('div',undefined,'company-catalog');
     const nameInput=el('input');
     nameInput.required=true;nameInput.maxLength=40;nameInput.name='companyName';nameInput.placeholder='Örn. Acme Studio';nameInput.value=s.name;
     const nameLabel=el('label','Şirket adı');nameLabel.append(nameInput);
     const info=el('p',s.templateId?'Seçili şablon: '+tplById(s.templateId).name:'Bir sektör kartı seçin ve şirket adını yazın.','subtle');

     function syncChoice(){
      for(const b of catalog.children){
       const chosen=b.dataset.template===s.templateId;
       b.classList.toggle('chosen',chosen);
       b.setAttribute('aria-pressed',String(chosen));
      }
      info.textContent=s.templateId?'Seçili şablon: '+tplById(s.templateId).name+' · 4 ajan ve 1 oda':'Bir sektör kartı seçin ve şirket adını yazın.';
     }

     nameInput.addEventListener('input',()=>{
      s.name=nameInput.value;
      const key=(s.templateId||'')+'\0'+s.name.trim();
      if(s.previewKey!==key){s.plan=null;s.overrides=null;s.confirm=false;}
      wApi.clearError();
     });

     for(const t of templates){
      const b=el('button',undefined,'company-template');
      b.type='button';b.dataset.template=t.id;
      b.append(el('strong',t.name),el('span',t.description),el('small',t.team.length+' ajan · 1 oda'),el('span','✓ Seçili','template-check'));
      b.onclick=()=>{
       if(s.templateId!==t.id){s.plan=null;s.overrides=null;s.confirm=false;s.previewKey=null;}
       s.templateId=t.id;
       syncChoice();
       wApi.clearError();
      };
      catalog.append(b);
     }
     syncChoice();
     body.append(catalog,nameLabel,info);
    },
    validate(s){
     if(!s.templateId)return {valid:false,message:'Lütfen bir sektör şablonu seçin.'};
     const clean=s.name.trim();
     if(clean.length<2||clean.length>40)return {valid:false,message:'Şirket adı 2–40 karakter arasında olmalıdır.'};
     return {valid:true};
    }
   },
   {
    id:'layout',
    title:'Ofis Önizleme & Yerleşim',
    async onEnter(s){
     const key=s.templateId+'\0'+s.name.trim();
     if(s.plan&&s.previewKey===key)return;
     const payload={templateId:s.templateId,name:s.name.trim(),...(s.overrides?{overrides:s.overrides}:{})};
     const plan=await api('admin/company/preview','POST',payload);
     if(!isCurrent())return;
     s.plan=plan;
     s.previewKey=key;
     s.overrides=toOverrides(plan);
    },
    render(body,s,wApi){
     const p=s.plan;
     if(!p){body.append(el('p','Önizleme yüklenmedi.'));return;}
     const wrap=el('div',undefined,'company-preview');
     const head=el('div',undefined,'company-preview-head');
     head.append(el('strong',p.name+' · Yerleşim önizlemesi'));

     const tabs=el('div',undefined,'company-view-tabs');
     const btn2d=el('button','2D Plan','secondary');btn2d.type='button';btn2d.setAttribute('aria-pressed',String(s.viewMode==='2d'));
     const btn3d=el('button','3D Önizleme','secondary');btn3d.type='button';btn3d.setAttribute('aria-pressed',String(s.viewMode==='3d'));
     const resetBtn=el('button','Varsayılana dön','secondary');resetBtn.type='button';
     btn2d.onclick=()=>{s.viewMode='2d';wApi.rerender();};
     btn3d.onclick=()=>{s.viewMode='3d';wApi.rerender();};
     resetBtn.onclick=async()=>{
      wApi.setBusy(true);
      try{
       const fresh=await api('admin/company/preview','POST',{templateId:s.templateId,name:s.name.trim()});
       if(!isCurrent())return;
       s.plan=fresh;s.overrides=toOverrides(fresh);wApi.rerender();
      }catch(err){toast?.warning(err.message);wApi.setError(err.message);}
      finally{wApi.setBusy(false);}
     };
     tabs.append(btn2d,btn3d,resetBtn);
     head.append(tabs);

     const remObjects=Math.max(0,40-(state.objects?.length||0)-(p.desks.length+1));
     const remAgents=Math.max(0,12-(state.agents?.length||0)-p.team.length);
     const cap=el('p',`Yeni: ${p.desks.length} masa, 1 bitki, 1 oda · Kalan kapasite: ${remObjects} / 40 obje · ${remAgents} / 12 ajan`,'company-capacity');

     const existingObjects=(state.objects||[]).map(o=>({...o,locked:true}));
     const existingRooms=(state.rooms||[]).map(r=>({...r,locked:true}));
     const previewObjects=[...p.desks.map((d,i)=>({...d,id:'preview-object-'+i})),{...p.decor,id:'preview-decor'}];
     const previewRoom={...p.room,id:'preview-room'};

     wrap.append(head,cap);

     async function applyMove(candidate,kind){
      const localErr=validatePreviewPlacement(candidate,kind,p,state);
      if(localErr){
       toast?.warning(localErr);
       wApi.setError(localErr);
       throw Error(localErr);
      }
      const nextOverrides=toOverrides(p);
      if(kind==='room')nextOverrides.room={x:candidate.x,z:candidate.z,width:candidate.width,depth:candidate.depth,doorSide:candidate.doorSide,doorOffset:candidate.doorOffset};
      else if(kind==='decor')nextOverrides.decor={x:candidate.x,z:candidate.z,rotation:candidate.rotation};
      else{const idx=Number(kind.slice(5));nextOverrides.desks[idx]={x:candidate.x,z:candidate.z,rotation:candidate.rotation};}
      try{
       const nextPlan=await api('admin/company/preview','POST',{templateId:s.templateId,name:s.name.trim(),overrides:nextOverrides});
       if(!isCurrent())return;
       s.overrides=nextOverrides;
       s.plan=nextPlan;
       wApi.clearError();
       wApi.rerender();
      }catch(err){
       toast?.warning(err.message);
       wApi.setError(err.message);
       throw err;
      }
     }

     if(s.viewMode==='3d'){
      const canvas=el('canvas',undefined,'company-snapshot-canvas');
      canvas.width=760;canvas.height=360;
      canvas.setAttribute('aria-label','3D yerleşim önizlemesi');
      drawSnapshot3d(canvas,[...existingObjects,...previewObjects],[...existingRooms,previewRoom]);
      wrap.append(canvas,el('p','Anlık 3D izometrik önizleme. Masaları taşımak için 2D Plan görünümünü kullanın.','subtle'));
     }else{
      wrap.append(layoutEditor(
       [...existingObjects,...previewObjects],
       o=>applyMove(o,o.id==='preview-decor'?'decor':'desk-'+o.id.slice('preview-object-'.length)),
       null,
       [...existingRooms,previewRoom],
       r=>applyMove(r,'room')
      ));
      wrap.append(el('p','Yeni şablon masalarını, bitkiyi veya odayı 1×1 kareye sürükleyip konumlandırabilirsiniz.','subtle'));
     }
     body.append(wrap);
    },
    validate(s){
     return s.plan?{valid:true}:{valid:false,message:'Önizleme oluşturulamadı.'};
    }
   },
   {
    id:'team',
    title:'Ekip & Model',
    render(body,s){
     const t=tplById(s.templateId);
     if(!t)return;
     body.append(teamView(t.team),el('p','Örnek başlangıç görevi: '+t.example));
    },
    advanced(box){
     const configured=(state.providers||[]).filter(p=>p.configured).map(p=>p.label).join(', ')||'Demo';
     box.append(el('p','Varsayılan model: Demo (ücretsiz yerel simülasyon; ağ çağrısı yapılmaz).'),el('p','Tanımlı sağlayıcılar: '+configured,'subtle'));
    }
   },
   {
    id:'summary',
    title:'Özet & Oluştur',
    render(body,s,wApi){
     const t=tplById(s.templateId),p=s.plan;
     if(!t||!p)return;
     const list=el('div',undefined,'company-team');
     const deskCoords=p.desks.map(d=>`${d.name.split('·').at(-1)?.trim()||d.name} (${d.x}, ${d.z})`).join(' · ');
     list.append(
      el('div',`Şirket: ${p.name} (${t.name})`,'company-member'),
      el('div',`Oda: ${p.room.name} · (${p.room.x}, ${p.room.z}) · kapı ${p.room.doorSide}`,'company-member'),
      el('div',`Masalar: ${deskCoords}`,'company-member'),
      el('div',`Ekip: ${p.team.length} ajan (1 CEO, 2 Uzman, 1 Kalite Denetçisi)`,'company-member')
     );
     const confirm=el('input');confirm.type='checkbox';confirm.id='company-confirm';confirm.checked=Boolean(s.confirm);
     confirm.onchange=()=>{s.confirm=confirm.checked;wApi.clearError();};
     const confirmLabel=el('label','Önizlemedeki eklemeleri onaylıyorum. Mevcut kayıtlar korunacak.','inline');
     confirmLabel.prepend(confirm);
     body.append(list,confirmLabel);
    },
    validate(s){
     if(!s.confirm)return {valid:false,message:'Kurulumu tamamlamak için onay kutusunu işaretleyin.'};
     return {valid:true};
    }
   }
  ],
  onStepChange(idx){
   const nextBtn=wizardHost.querySelector('.wizard-actions button:last-child');
   if(nextBtn){if(idx===3)nextBtn.id='company-install';else nextBtn.removeAttribute('id');}
  },
  async onComplete(s){
   const r=await api('admin/company/install','POST',{name:s.plan.name,templateId:s.plan.templateId,fingerprint:s.plan.fingerprint,confirm:true,...(s.overrides?{overrides:s.overrides}:{})});
   if(!isCurrent())return;
   const msg=`"${r.name||s.plan.name}" şirketi oluşturuldu (${r.agentCount||4} ajan ve ${r.roomCount||1} oda eklendi).`;
   if(toast)toast.success(msg);else notify(msg);
   await refresh();
  },
  onCancel(){
   notify('');
  }
 });

 panel.append(el('h2','Kurulu şirketler'));
 if(!state.companies?.length)panel.append(el('p','Henüz şablondan kurulan şirket bulunmuyor.'));
 for(const c of state.companies||[]){
  const section=el('section',undefined,'admin-card');
  section.append(el('h3',c.name),el('p',templates.find(t=>t.id===c.template_id)?.name||c.template_id));
  const members=c.members.map(m=>({...m,...state.agents.find(a=>a.id===m.agent_id)}));
  section.append(teamView(members));
  const ready=members.length===4&&members[0]?.role==='planner'&&members.at(-1)?.role==='reviewer'&&members.slice(1,-1).every(m=>m.role==='maker');
  const button=el('button','Bu ekiple görev oluştur');button.type='button';button.disabled=!ready;
  button.onclick=()=>launch(c,templates.find(t=>t.id===c.template_id)?.example||'');
  section.append(button);
  if(!ready)section.append(el('p','Şablon ekibi değiştirilmiş. Görevler sayfasından uygun ekibi elle seçin.'));
  panel.append(section);
 }
}
