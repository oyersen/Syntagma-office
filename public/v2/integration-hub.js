const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n;};
export function renderIntegrationHub({root,tools,api,refresh,notify}){
 root.append(el('p','Araçlar varsayılan olarak kapalıdır. Dosya üretimi görev başına ayrıca seçilir; yeni model çağrısı yapılmaz.'));
 for(const tool of tools){
  const row=el('div',undefined,'entry'),info=el('div');
  const badge=el('span',tool.implemented?(tool.enabled?'Etkin':'Kapalı'):'Planlandı','status-card-badge');
  info.append(el('strong',tool.name),badge,el('p',tool.description));
  const control=el('button',tool.perAgent?'Ajan bazlı izin':tool.implemented?(tool.enabled?'Kapat':'Etkinleştir'):'Planlandı','secondary');control.type='button';control.disabled=!tool.implemented||!!tool.perAgent;
  control.dataset.tool=tool.id;
  control.onclick=async()=>{control.disabled=true;try{await api('admin/integrations','PUT',{enabled:!tool.enabled});await refresh();notify('Araç politikası güncellendi.');}catch(e){notify(e.message);control.disabled=false;}};
  row.append(info,control);root.append(row);
 }
 root.append(el('p','Dışa aktarım sınırı: dosya başına 128 KiB, toplam 200 dosya veya 10 MiB. Kapatma yeni dosya üretimini engeller; mevcut indirmeleri silmez. Dosyalar çalıştırılmaz.'));
}
export async function renderWorkspace({root,api,officeId='default',isCurrent}){
 const files=await api('artifacts');if(!isCurrent())return;
 root.append(el('p','Tamamlanmış görevlerden üretilen metin teslimleri. Yalnızca kendi dosyalarınızı görürsünüz; yönetici tüm dosyaları görebilir.'));
 if(!files.length){root.append(el('p','Henüz dosya yok. Entegrasyon Merkezi’nde dosya üretimi etkinleştirildikten sonra görev oluştururken ilgili seçeneği işaretleyin.'));return;}
 for(const f of files){
  const row=el('div',undefined,'entry'),info=el('div');info.append(el('strong',f.title),el('p',f.filename+' · '+f.bytes+' bayt · '+new Date(f.created).toLocaleString('tr-TR')));const hash=el('small','SHA-256: '+f.sha256);hash.className='artifact-hash';info.append(hash);
  const download=el('a','İndir (.txt)','artifact-download');download.href='/api/artifacts/'+encodeURIComponent(f.id)+(officeId&&officeId!=='default'?'?officeId='+encodeURIComponent(officeId):'');download.download=f.filename;row.append(info,download);root.append(row);
 }
}

export function renderResearchGrants({root,agents,grants,api,refresh,notify}){
 root.append(el('h3','GitHub kaynak izinleri'),el('p','Her ajan için tek açık repository, dosya ve 40 karakterli commit SHA tanımlanabilir. Seçilen ekibin tamamı aynı kaynağa izinli olmalıdır. Bu ayar GitHub yazma yetkisi vermez.'));
 const form=el('form',undefined,'admin-card'),select=el('select');
 for(const a of agents){const o=el('option',a.name);o.value=a.id;select.append(o);}
 function field(label,placeholder){const l=el('label',label),input=el('input');input.placeholder=placeholder;input.required=true;l.append(input);form.append(l);return input;}
 const agent=el('label','Ajan');agent.append(select);form.append(agent);
 const repo=field('Repository','owner/repository'),path=field('Dosya yolu','README.md'),ref=field('Commit SHA (40 karakter)','Commit kimliği');ref.minLength=40;ref.maxLength=40;
 const save=el('button','İzin kaydet');form.append(save);
 function fill(){const g=grants.find(g=>g.agent_id===select.value);repo.value=g?.repo||'';path.value=g?.path||'';ref.value=g?.ref||'';}select.onchange=fill;fill();
 form.onsubmit=async e=>{e.preventDefault();save.disabled=true;try{await api('admin/research','PUT',{agentId:select.value,enabled:true,source:{repo:repo.value,path:path.value,ref:ref.value}});await refresh();notify('Kaynak izni kaydedildi.');}catch(err){notify(err.message);save.disabled=false;}};
 root.append(form);
 for(const g of grants){const row=el('div',undefined,'entry'),info=el('div');info.append(el('strong',agents.find(a=>a.id===g.agent_id)?.name||g.agent_id),el('p',g.repo+'/'+g.path),el('small',g.ref));const revoke=el('button','İzni kaldır','danger');revoke.type='button';revoke.onclick=async()=>{revoke.disabled=true;try{await api('admin/research','PUT',{agentId:g.agent_id,enabled:false});await refresh();notify('Kaynak izni kaldırıldı.');}catch(err){notify(err.message);revoke.disabled=false;}};row.append(info,revoke);root.append(row);}
}
