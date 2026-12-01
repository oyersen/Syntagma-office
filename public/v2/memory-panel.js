const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n;};
const option=(value,label)=>{const o=el('option',label);o.value=value;return o;};
const label=(name,control)=>{const l=el('label',name);control.setAttribute('aria-label',name);l.append(control);return l;};
export function memoryOptions(state,team){return (state.memories||[]).filter(m=>team.length&&(m.scope==='workspace'||m.scope==='agent'&&team.every(a=>a.id===m.scope_id)||m.scope==='company'&&team.every(a=>state.companies?.find(c=>c.id===m.scope_id)?.members.some(x=>x.agent_id===a.id))));}
export async function renderMemory({root,state,api,refresh,notify,isCurrent}){
 const rows=await api('admin/memory');if(!isCurrent())return;
 root.append(el('p','Yalnızca ortak kullanımına izin verilen, hassas olmayan bilgileri kaydedin. Ajan/şirket kapsamı model bağlamını sınırlar; bu sistem kullanıcı veya müşteri izolasyonu sağlamaz. Görev çıktıları diğer çalışma alanı kullanıcılarına görünebilir.'));
 const form=el('form',undefined,'admin-card'),title=el('input'),kind=el('select'),target=el('select'),content=el('textarea'),source=el('select'),shared=el('input'),save=el('button','Hafıza kaydet');let editing=null;
 title.required=true;title.maxLength=100;content.maxLength=8192;content.rows=6;content.required=true;shared.type='checkbox';shared.required=true;
 kind.append(option('workspace','Ortak çalışma alanı'),option('agent','Tek ajan'),option('company','Şirket ekibi'));
 source.append(option('','Elle gir'),...state.jobs.filter(j=>j.status==='completed').map(j=>option(j.id,j.title))); 
 function targets(){target.replaceChildren(...(kind.value==='agent'?state.agents:kind.value==='company'?state.companies||[]:[]).map(a=>option(a.id,a.name)));target.disabled=kind.value==='workspace';target.required=!target.disabled;}
 kind.onchange=targets;targets();source.onchange=()=>{content.disabled=!!source.value;content.required=!source.value;};
 const reset=el('button','Yeni kayıt','secondary');reset.type='button';reset.onclick=()=>{editing=null;form.reset();source.disabled=false;source.onchange();targets();save.textContent='Hafıza kaydet';};
 form.append(label('Başlık',title),label('Kapsam',kind),label('Kapsam hedefi',target),label('Tamamlanmış görevden aktar',source),label('Bilgi metni',content),label('Bilginin ortak çalışma alanında kullanılmasını onaylıyorum',shared),save,reset);
 form.onsubmit=async e=>{e.preventDefault();save.disabled=true;try{const body={title:title.value,scope:kind.value,scopeId:target.value,content:content.value,shared:shared.checked,...(source.value?{sourceJob:source.value}:{}),...(editing?{version:editing.version}:{})};await api('admin/memory'+(editing?'/'+editing.id:''),editing?'PUT':'POST',body);await refresh();notify('Hafıza kaydedildi.');}catch(err){notify(err.message);save.disabled=false;}};
 root.append(form);const search=el('input');search.placeholder='Başlık veya içerikte ara';search.maxLength=200;root.append(label('Hafıza ara',search));const results=el('div');root.append(results);
 function display(){const q=search.value.trim().toLocaleLowerCase('tr');results.replaceChildren();for(const m of rows.filter(m=>(m.title+' '+m.content).toLocaleLowerCase('tr').includes(q))){const row=el('div',undefined,'admin-card');row.append(el('strong',m.title),el('small',m.scope+' · v'+m.version+(m.source_job?' · Görev '+m.source_job:'')),el('p',m.content,'memory-content'));const edit=el('button','Düzenle','secondary');edit.type='button';edit.onclick=()=>{editing=m;title.value=m.title;kind.value=m.scope;targets();target.value=m.scope_id||'';content.value=m.content;source.value='';source.disabled=true;source.onchange();shared.checked=false;save.textContent='Yeni sürümü kaydet';};const del=el('button','Sil','danger');del.type='button';del.onclick=async()=>{if(!confirm('Bu hafıza kaydı silinsin mi? Önceki görev çıktıları silinmez.'))return;try{await api('admin/memory/'+m.id,'DELETE',{version:m.version});await refresh();notify('Hafıza silindi.');}catch(err){notify(err.message);}};row.append(edit,del);results.append(row);}}
 search.oninput=display;display();
}
export function renderMemoryChoice(select,confirmation,state,team){
 const selected=Array.from(select.selectedOptions,o=>o.value);const options=memoryOptions(state,team).map(m=>option(JSON.stringify({id:m.id,version:m.version}),m.title+' · '+m.scope+' · v'+m.version));select.replaceChildren(...options);
 for(const o of select.options)o.selected=selected.includes(o.value);
 const count=select.selectedOptions.length,changed=count!==selected.length;
 if(changed||!count)confirmation.checked=false;confirmation.disabled=!count;
 return {count,changed};
}
