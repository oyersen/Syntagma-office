const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n;};
export function renderIntegrationHub({root,tools,api,refresh,notify}){
 root.append(el('p','Araçlar varsayılan olarak kapalıdır. Dosya üretimi görev başına ayrıca seçilir; yeni model çağrısı yapılmaz.'));
 for(const tool of tools){
  const row=el('div',undefined,'entry'),info=el('div');info.append(el('strong',tool.name),el('p',tool.description));
  const control=el('button',tool.implemented?(tool.enabled?'Kapat':'Etkinleştir'):'Planlandı','secondary');control.type='button';control.disabled=!tool.implemented;
  control.dataset.tool=tool.id;
  control.onclick=async()=>{control.disabled=true;try{await api('admin/integrations','PUT',{enabled:!tool.enabled});await refresh();notify('Araç politikası güncellendi.');}catch(e){notify(e.message);control.disabled=false;}};
  row.append(info,control);root.append(row);
 }
 root.append(el('p','Dışa aktarım sınırı: dosya başına 128 KiB, toplam 200 dosya veya 10 MiB. Kapatma yeni dosya üretimini engeller; mevcut indirmeleri silmez. Dosyalar çalıştırılmaz.'));
}
export async function renderWorkspace({root,api,isCurrent}){
 const files=await api('artifacts');if(!isCurrent())return;
 root.append(el('p','Tamamlanmış görevlerden üretilen metin teslimleri. Yalnızca kendi dosyalarınızı görürsünüz; yönetici tüm dosyaları görebilir.'));
 if(!files.length){root.append(el('p','Henüz dosya yok. Integration Hub’da dosya üretimi etkinleştirildikten sonra görev oluştururken ilgili seçeneği işaretleyin.'));return;}
 for(const f of files){
  const row=el('div',undefined,'entry'),info=el('div');info.append(el('strong',f.title),el('p',f.filename+' · '+f.bytes+' bayt · '+new Date(f.created).toLocaleString('tr-TR')));const hash=el('small','SHA-256: '+f.sha256);hash.className='artifact-hash';info.append(hash);
  const download=el('a','İndir (.txt)','artifact-download');download.href='/api/artifacts/'+encodeURIComponent(f.id);download.download=f.filename;row.append(info,download);root.append(row);
 }
}
