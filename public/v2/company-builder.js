import {layoutEditor} from './layout.js';
const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n;};
const roleLabel={planner:'CEO',maker:'Uzman',reviewer:'Kalite'};
function teamView(team){const grid=el('div',undefined,'company-team');for(const m of team){const card=el('article',undefined,'company-member');card.append(el('small',roleLabel[m.role]||m.role||'Üye'),el('strong',m.title),el('span',m.department||''),el('p',m.brief));grid.append(card);}return grid;}
export async function renderCompanyBuilder({root,state,api,refresh,notify,isCurrent,launch}){
 const templates=await api('admin/company/templates');if(!isCurrent())return;
 const panel=el('section',undefined,'company-builder');root.append(panel);
 panel.append(el('p','Hazır bir yapay zekâ şirketini mevcut ofise ekleyin. Önizleme ve kurulum mevcut ekipleri silmez. Kurulum yalnızca demo modunda yapılır; model çağrısı başlatılmaz.'));
 const catalog=el('div',undefined,'company-catalog'),form=el('form',undefined,'admin-card'),name=el('input'),preview=el('div',undefined,'company-preview');let selected=null,plan=null,working=false,version=0;
 name.required=true;name.maxLength=40;name.placeholder='Örn. Acme Studio';name.name='companyName';
 const nameLabel=el('label','Şirket adı');nameLabel.append(name);const sector=el('h3','Sektör şablonu seçin');const team=el('div');
 const previewButton=el('button','Yerleşimi önizle');previewButton.disabled=true;const status=el('p','');status.setAttribute('role','status');
 function invalidate(){version++;plan=null;preview.replaceChildren();previewButton.disabled=working||!selected||!name.value.trim();}
 name.addEventListener('input',invalidate);
 for(const t of templates){const button=el('button',undefined,'company-template');button.type='button';button.dataset.template=t.id;button.setAttribute('aria-pressed','false');button.append(el('strong',t.name),el('span',t.description),el('small',t.team.length+' ajan · 1 oda'));button.onclick=()=>{selected=t;for(const b of catalog.children){b.classList.toggle('chosen',b===button);b.setAttribute('aria-pressed',String(b===button));}sector.textContent=t.name;team.replaceChildren(teamView(t.team),el('p','Örnek görev: '+t.example));invalidate();};catalog.append(button);}
 form.append(sector,team,nameLabel,previewButton,status,preview);panel.append(catalog,form);
 form.onsubmit=async e=>{e.preventDefault();if(working||!selected)return;working=true;invalidate();const requestVersion=version;status.textContent='Yerleşim doğrulanıyor…';try{
   const p=await api('admin/company/preview','POST',{templateId:selected.id,name:name.value});
   if(!isCurrent()||requestVersion!==version)return;plan=p;status.textContent='Önizleme hazır. Hiçbir kayıt değiştirilmedi.';
   preview.append(el('h3',p.name+' · Kurulum önizlemesi'),el('p','4 yeni ajan, 4 çalışma masası, 1 oda ve 1 dekoratif obje. Mevcut toplantı alanı ortak kullanılır.'));
   const newObjects=[...p.desks,p.decor].map((o,i)=>({...o,id:'preview-object-'+i}));const newRoom={...p.room,id:'preview-room'};
   preview.append(layoutEditor([...state.objects,...newObjects],null,null,[...(state.rooms||[]),newRoom]));
   const confirm=el('input');confirm.type='checkbox';confirm.id='company-confirm';const confirmLabel=el('label','Önizlemedeki eklemeleri onaylıyorum. Mevcut kayıtlar korunacak.','inline');confirmLabel.prepend(confirm);
   const install=el('button','Şirketi oluştur');install.type='button';install.id='company-install';install.disabled=true;confirm.onchange=()=>install.disabled=!confirm.checked||working;
   install.onclick=async()=>{if(!plan||!confirm.checked||working)return;working=true;install.disabled=true;previewButton.disabled=true;status.textContent='Kurulum yapılıyor…';try{
     const r=await api('admin/company/install','POST',{name:plan.name,templateId:plan.templateId,fingerprint:plan.fingerprint,confirm:true});
     if(!isCurrent())return;await refresh();notify('Şirket oluşturuldu. '+r.id);
   }catch(err){if(isCurrent()){status.textContent=err.message;plan=null;preview.replaceChildren();}}finally{working=false;previewButton.disabled=!selected||!name.value.trim();}};
   preview.append(confirmLabel,install);
 }catch(err){if(isCurrent()&&requestVersion===version)status.textContent=err.message;}finally{working=false;previewButton.disabled=!selected||!name.value.trim();}};
 panel.append(el('h2','Kurulu şirketler'));
 if(!state.companies?.length)panel.append(el('p','Henüz şablondan kurulan şirket bulunmuyor.'));
 for(const c of state.companies||[]){const section=el('section',undefined,'admin-card');section.append(el('h3',c.name),el('p',templates.find(t=>t.id===c.template_id)?.name||c.template_id));const members=c.members.map(m=>({...m,...state.agents.find(a=>a.id===m.agent_id)}));section.append(teamView(members));
  const ready=members.length===4&&members[0]?.role==='planner'&&members.at(-1)?.role==='reviewer'&&members.slice(1,-1).every(m=>m.role==='maker');
  const button=el('button','Bu ekiple görev oluştur');button.type='button';button.disabled=!ready;button.onclick=()=>launch(c,templates.find(t=>t.id===c.template_id)?.example||'');section.append(button);if(!ready)section.append(el('p','Şablon ekibi değiştirilmiş. Görevler sayfasından uygun ekibi elle seçin.'));panel.append(section);}
}
