const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n;};
const labels={'key-reachable':'Anahtar metadata erişimi başarılı','model-listed':'Model yerel katalogda','worker-reachable':'Native worker erişilebilir','failed':'Bağlantı kontrolü başarısız'};
export async function renderProviderPanel({root,providers,api,isCurrent,notify}){
 const intro=el('p','Model profilleri yerel .env dosyasında tanımlanır ve ajan yönetiminde seçilir. Metadata kontrolü üretim yapmaz; model erişimi, kota veya fiyat garantisi değildir.');
 root.append(intro);
 const data=await api('admin/provider-health');if(!isCurrent())return;
 const records=new Map(data.map(p=>[p.id,p.last]));let busy=false;
 for(const p of providers){
  const row=el('section',undefined,'admin-card'),info=el('div');
  info.append(el('strong',p.label),el('p',p.configured?'Yapılandırılmış':'Kapalı'));if(p.model)info.append(el('p','Model: '+p.model));
  if(p.connection)info.append(el('small',p.connection==='native-worker'?'Ayrı worker gerekir; gerçek CLI ve izolasyon doğrulanmalı.':p.connection==='loopback'?'Yerel HTTP; gerçek çalışma ortamı ayrıca doğrulanmalı.':'Harici ücretsiz model varyantı; sağlayıcı koşulları geçerlidir.'));
  row.append(info);
  if(p.probeSupported&&p.configured){
   const state=el('p',undefined,'provider-health-status');state.setAttribute('role','status');const show=r=>{state.textContent=r?(labels[r.status]||'Bilinmiyor')+' · '+new Date(r.checkedAt).toLocaleString('tr-TR')+' · Üretim doğrulanmadı':'Henüz kontrol edilmedi.';};show(records.get(p.id));
   const consent=el('input');consent.type='checkbox';const label=el('label',' Metadata isteğini onaylıyorum','inline');label.prepend(consent);const button=el('button','Bağlantıyı kontrol et','secondary');button.type='button';button.disabled=true;consent.onchange=()=>{button.disabled=!consent.checked||busy;};
   button.onclick=async()=>{if(busy||!consent.checked||!isCurrent())return;busy=true;button.disabled=true;consent.disabled=true;state.textContent='Metadata kontrolü yapılıyor…';try{const r=await api('admin/provider-health','POST',{provider:p.id,confirm:true});if(isCurrent()){records.set(p.id,r);show(r);}}catch(e){if(isCurrent()){show(records.get(p.id));notify(e.message);}}finally{busy=false;consent.checked=false;consent.disabled=false;button.disabled=true;}};
   row.append(state,label,button);
  }else row.append(el('small','Bu sağlayıcı için panel metadata kontrolü yok.'));
  root.append(row);
 }
 root.append(el('p','Native Codex isteğe bağlıdır; Claude üyeliği zorunlu değildir. CLI yalnızca ayrı worker üzerinden çalıştırılır. İlk kurulum demo; gerçek model denemeleri ayrıca onaylanmalıdır. Katalog puanlama, bulut onayı ve günlük UTC kota yönetimi için Model Hub sekmesini kullanın.'));
}
