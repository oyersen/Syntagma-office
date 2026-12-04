const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n;};

const FILTERS=[
 ['all','Tümü'],
 ['local','Yerel'],
 ['free_cloud','Ücretsiz Bulut'],
 ['measured','Ölçülmüş']
];

export function formatScoreCell(metric){
 if(!metric||!Number.isFinite(metric.score)||!metric.sampleCount)return 'Ölçülmedi';
 return String(metric.score)+' (n='+String(metric.sampleCount)+')';
}

function modelStatus(m){
 if(!m.enabled)return {label:'Kapalı',tone:'closed'};
 if(m.configured)return {label:'Hazır',tone:'ready'};
 return {label:'Onaylı',tone:'approved'};
}

export function renderModelHubPanel({root,data,user=null,api,notify,refresh,isCurrent=()=>true}){
 const panel=el('section',undefined,'mh-panel');
 const quota=data?.quota||{liveCallsToday:0,dailyLiveLimit:20};
 const models=Array.isArray(data?.models)?data.models:[];
 let activeFilter='all';

 const header=el('div',undefined,'mh-header');
 header.append(el('div',undefined,'mh-title-wrap'));
 header.firstChild.append(el('div','AI RESOURCE MANAGEMENT','eyebrow'),el('h3','Model Hub · Sıfır Maliyet & Kanıta Dayalı Katalog'));
 const headerRight=el('div',undefined,'mh-header-actions');
 headerRight.append(el('span','Günlük UTC Kota: '+quota.liveCallsToday+' / '+quota.dailyLiveLimit+' Canlı Çağrı','pill mh-quota'));
 const syncStatus=el('p','','subtle mh-sync-status');
 if(user?.role==='ADMIN'){
  const syncBtn=el('button','Senkronize Et (Metadata)','secondary');
  syncBtn.type='button';
  syncBtn.className='secondary mh-sync-btn';
  syncBtn.addEventListener('click',async()=>{
   syncBtn.disabled=true;
   syncStatus.textContent='Katalog metadata senkronize ediliyor…';
   try{
    const res=await api('models/sync','POST',{source:'local-catalog'});
    if(isCurrent()){
     syncStatus.textContent='Senkronizasyon ('+res.source+'): +'+res.added.length+' eklendi, '+res.changed.length+' değişti, '+res.removed.length+' kaldırıldı.';
     notify?.('Katalog metadata senkronize edildi.');
    }
   }catch(e){
    if(isCurrent()){syncStatus.textContent=e.message;notify?.(e.message);}
   }finally{syncBtn.disabled=false;}
  });
  headerRight.append(syncBtn);
 }
 header.append(headerRight);
 panel.append(header,syncStatus);

 const routerBox=el('section',undefined,'mh-router-box');
 const routerHead=el('div',undefined,'mh-router-head');
 routerHead.append(el('strong','Akıllı Model Önerisi (MH-06)'));
 const roleGroup=el('div',undefined,'mh-router-roles');
 const routerOut=el('p','Rol seçerek kanıtlı model önerisi alın (kanıtsız modelde puan uydurulmaz).','subtle mh-router-result');
 for(const [rId,rLabel] of [['planner','Planlama'],['maker','Üretim'],['reviewer','Denetim']]){
  const rb=el('button',rLabel,'secondary');
  rb.type='button';
  rb.dataset.role=rId;
  rb.addEventListener('click',async()=>{
   for(const btn of roleGroup.children)btn.setAttribute('aria-pressed',String(btn.dataset.role===rId));
   routerOut.textContent='Öneri hesaplanıyor…';
   try{
    const rec=await api('models/recommend?role='+encodeURIComponent(rId));
    if(isCurrent()){
     routerOut.textContent=rec.recommended
      ? 'Önerilen ('+rLabel+'): '+rec.recommended.label+' · '+rec.reason
      : 'Öneri yok ('+rLabel+'): '+rec.reason;
    }
   }catch(e){
    if(isCurrent())routerOut.textContent=e.message;
   }
  });
  roleGroup.append(rb);
 }
 routerHead.append(roleGroup);
 routerBox.append(routerHead,routerOut);
 panel.append(routerBox);

 const filterBar=el('div',undefined,'mh-filters');
 filterBar.setAttribute('role','group');
 filterBar.setAttribute('aria-label','Model filtreleri');

 const listHost=el('div',undefined,'mh-list');

 function matches(m){
  if(activeFilter==='local')return m.accessType==='local';
  if(activeFilter==='free_cloud')return m.accessType==='free_cloud';
  if(activeFilter==='measured')return m.measuredCount>0;
  return true;
 }

 function drawList(){
  for(const b of filterBar.children)b.setAttribute('aria-pressed',String(b.dataset.filter===activeFilter));
  const filtered=models.filter(matches);
  if(!filtered.length){
   listHost.replaceChildren(el('p','Bu filtreye uygun model kaydı bulunamadı.','subtle'));
   return;
  }

  const scroll=el('div',undefined,'dashboard-table-scroll');
  const table=el('table',undefined,'dashboard-table mh-table');
  const thead=el('thead');
  const headRow=el('tr');
  for(const h of ['Model / Sağlayıcı','Tür','Planlama','Üretim','Denetim','Kullanım','Durum'])headRow.append(el('th',h));
  thead.append(headRow);
  table.append(thead);

  const tbody=el('tbody');
  for(const m of filtered){
   const tr=el('tr');
   const nameTd=el('td');
   nameTd.append(el('strong',m.label),el('small',' ('+m.id+(m.modelName?' · '+m.modelName:'')+')'));
   tr.append(nameTd);
   tr.append(el('td',m.costLabel));
   tr.append(el('td',formatScoreCell(m.scores?.planner)));
   tr.append(el('td',formatScoreCell(m.scores?.maker)));
   tr.append(el('td',formatScoreCell(m.scores?.reviewer)));

   const usageText=m.usage?.calls
    ? m.usage.calls+' çağrı · '+(m.usage.inputTokens!==null&&m.usage.outputTokens!==null?(m.usage.inputTokens+'/' +m.usage.outputTokens+' tok'):'Bilinmiyor')
    : 'Ölçülmedi';
   tr.append(el('td',usageText));

   const st=modelStatus(m);
   const stTd=el('td');
   stTd.append(el('span',st.label,'mh-status mh-status-'+st.tone));
   tr.append(stTd);
   tbody.append(tr);
  }
  table.append(tbody);
  scroll.append(table);

  const controlsWrap=el('div',undefined,'mh-controls-grid');
  if(user?.role==='ADMIN'){
   for(const m of filtered){
    if(m.id==='demo')continue;
    const card=el('article',undefined,'mh-policy-card');
    card.dataset.modelId=m.id;
    card.append(el('strong',m.label),el('small',m.costLabel+' · Mevcut: '+(m.enabled?'Etkin':'Kapalı')));

    if(m.requiresConsent){
     card.append(el('p','[!] Bulut Onayı: '+(m.dataWarning||'Görev bağlamı harici sağlayıcıya gönderilir.'),'mh-warning'));
     const warnBox=el('input');warnBox.type='checkbox';warnBox.checked=!!m.dataWarningAck;
     const warnLbl=el('label',' Veri aktarımı uyarısını okudum ve onaylıyorum','inline');
     warnLbl.prepend(warnBox);

     const consentBox=el('input');consentBox.type='checkbox';consentBox.checked=!!m.cloudConsent;
     const consentLbl=el('label',' Ücretsiz bulut erişimini açıkça onaylıyorum','inline');
     consentLbl.prepend(consentBox);

     const btn=el('button',m.enabled?'Devre Dışı Bırak':'Etkinleştir',m.enabled?'secondary':'');
     btn.type='button';
     const syncBtn=()=>{btn.disabled=!m.enabled&&!(warnBox.checked&&consentBox.checked);};
     syncBtn();
     warnBox.addEventListener('change',syncBtn);
     consentBox.addEventListener('change',syncBtn);

     btn.addEventListener('click',async()=>{
      const nextEnabled=!m.enabled;
      if(nextEnabled&&!(warnBox.checked&&consentBox.checked))return;
      btn.disabled=true;
      try{
       await api('admin/models/policy','PUT',{
        modelId:m.id,
        enabled:nextEnabled,
        cloudConsent:consentBox.checked,
        dataWarningAck:warnBox.checked
       });
       if(isCurrent()){notify?.('Model politikası güncellendi.');await refresh?.();}
      }catch(e){
       if(isCurrent())notify?.(e.message);
      }finally{syncBtn();}
     });
     card.append(warnLbl,consentLbl,btn);
    }else{
     const btn=el('button',m.enabled?'Devre Dışı Bırak':'Etkinleştir',m.enabled?'secondary':'');
     btn.type='button';
     btn.addEventListener('click',async()=>{
      btn.disabled=true;
      try{
       await api('admin/models/policy','PUT',{modelId:m.id,enabled:!m.enabled,cloudConsent:false,dataWarningAck:false});
       if(isCurrent()){notify?.('Model politikası güncellendi.');await refresh?.();}
      }catch(e){
       if(isCurrent())notify?.(e.message);
       btn.disabled=false;
      }
     });
     card.append(btn);
    }
    controlsWrap.append(card);
   }
  }

  const noticeBox=el('p','Not: Kanıt kaydı olmayan modeller için tahmini 0–100 puan üretilmez; "Ölçülmedi" gösterilir. Ücretli sağlayıcılar ve otomatik ücretli fallback ADR-010 gereği kapalıdır.','subtle');
  listHost.replaceChildren(scroll,controlsWrap,noticeBox);
 }

 for(const [id,label] of FILTERS){
  const b=el('button',label,'secondary');
  b.type='button';
  b.dataset.filter=id;
  b.setAttribute('aria-pressed',String(id===activeFilter));
  b.addEventListener('click',()=>{activeFilter=id;drawList();});
  filterBar.append(b);
 }

 panel.append(filterBar,listHost);
 drawList();
 root.append(panel);
 return panel;
}
