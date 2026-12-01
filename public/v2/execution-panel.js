const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n;};
const opt=(v,t)=>{const n=el('option',t);n.value=v;return n;};
const label=(t,n)=>{const l=el('label',t);n.setAttribute('aria-label',t);l.append(n);return l;};
export function renderExecutionChoice(select,confirm,preview,state,team){
 const before=select.value,choices=(state.executionChoices||[]).filter(p=>team.length&&team.every(a=>p.agents.includes(a.id)));
 select.replaceChildren(opt('','Kod çalıştırma'),...choices.map(p=>opt(p.id,p.title+' · '+p.sha.slice(0,12))));
 const selected=choices.find(p=>p.id===before);select.value=selected?.id||'';preview.textContent=selected?selected.code+'\n\nSHA-256: '+selected.sha+'\nImage: '+selected.image:'';preview.hidden=!selected;
 if(!selected)confirm.checked=false;confirm.disabled=!selected;return selected||null;
}
export async function renderExecution({root,state,api,refresh,notify,isCurrent}){
 const data=await api('admin/execution');if(!isCurrent())return;
 root.append(el('p','Sadece yönetici tarafından incelenmiş JavaScript kodu. Güvenilir yerel Linux Docker ortamı gerekli; ana makinede çalışma, ağ, proje dosyası bağlantısı veya otomatik image indirme yok. Kod ve sonuçlar hassas bilgi içermemeli.'));
 root.append(el('p',data.blocked?'Temizlik doğrulanmadı: yeni yürütmeler engellendi.':data.configured?'Yapılandırıldı; gerçek Docker kabul testi gerekli.':'Varsayılan olarak kapalı.'));
 if(data.configured&&!data.blocked){root.append(el('p',data.image));const form=el('form',undefined,'admin-card'),title=el('input'),code=el('textarea'),agents=el('select'),confirm=el('input'),save=el('button','Kodu onayla');title.required=true;title.maxLength=80;code.required=true;code.maxLength=4096;code.rows=8;code.placeholder='import assert from "node:assert/strict";\nassert.equal(2+2,4);';agents.multiple=true;agents.required=true;agents.size=4;agents.append(...state.agents.map(a=>opt(a.id,a.name)));confirm.type='checkbox';confirm.required=true;form.append(label('Test adı',title),label('Sabit JavaScript kodu',code),label('Yetkili ajanlar',agents),label('Kodu inceledim ve güvenilir çalışma ortamında yürütülmesini onaylıyorum',confirm),save);
 form.onsubmit=async e=>{e.preventDefault();save.disabled=true;try{await api('admin/execution/presets','POST',{title:title.value,code:code.value,agents:Array.from(agents.selectedOptions,o=>o.value),confirm:confirm.checked});if(isCurrent())await refresh();notify('Kod izni oluşturuldu.');}catch(err){notify(err.message);save.disabled=false;}};root.append(form);}
 root.append(el('h2','Kod izinleri'));
 for(const p of data.presets){const row=el('div',undefined,'admin-card'),revoke=el('button','İzni iptal et','danger');row.append(el('strong',p.title+(p.enabled?' · etkin':' · iptal')),el('pre',p.code,'memory-content'),el('small',p.sha));revoke.disabled=!p.enabled;revoke.onclick=async()=>{revoke.disabled=true;try{await api('admin/execution/presets/'+p.id,'DELETE',{});if(isCurrent())await refresh();notify('İzin iptal edildi.');}catch(e){notify(e.message);revoke.disabled=false;}};row.append(revoke);root.append(row);}
 root.append(el('h2','Yürütme kayıtları'),el('p','Günde en fazla 10 işlem; 500 toplam kayıt. Son 50 işlem gösterilir.'));
 for(const r of data.runs){const row=el('details',undefined,'admin-card');row.append(el('summary',new Date(r.created).toLocaleString('tr-TR')+' · '+r.status+' · '+r.job),el('p','Çıkış: '+(r.exit_code??'—')+' · '+r.container),el('pre',r.stdout+'\n'+r.stderr,'memory-content'));root.append(row);}
}
