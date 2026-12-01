import {departmentTone} from './department-tone.js';
const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n;};
const fmt=n=>Number(n).toLocaleString('tr-TR');
const statusNames={queued:'Kuyrukta',running:'Yürütülüyor',completed:'Tamamlandı',failed:'Başarısız',cancelled:'İptal',interrupted:'Kesildi',needs_review:'İnceleme gerekli'};
const option=(v,t)=>{const o=el('option',t);o.value=v;return o;};
function metric(title,value,detail){const c=el('article',undefined,'dashboard-kpi');c.append(el('small',title),el('strong',fmt(value)),el('p',detail));return c;}
function section(title,detail){const c=el('section',undefined,'dashboard-card');c.append(el('h3',title),el('p',detail));return c;}
function meter(value,max,label){const m=el('meter');m.min=0;m.max=Math.max(1,max);m.value=value;m.setAttribute('aria-label',label);m.textContent=fmt(value)+' / '+fmt(max);return m;}
function rowBar(label,value,max,detail){const row=el('div',undefined,'dashboard-bar'),head=el('div',undefined,'dashboard-bar-head');head.append(el('span',label),el('strong',detail??fmt(value)));row.append(head,meter(value,max,label));return row;}
function table(headers,rows){const scroll=el('div',undefined,'dashboard-table-scroll'),t=el('table',undefined,'dashboard-table'),head=el('thead'),r=el('tr');for(const h of headers){const th=el('th',h);th.scope='col';r.append(th);}head.append(r);t.append(head);const body=el('tbody');for(const cells of rows){const tr=el('tr');for(const cell of cells){const td=el('td');if(typeof cell==='string'||typeof cell==='number')td.textContent=cell;else td.append(cell);tr.append(td);}body.append(tr);}t.append(body);scroll.append(t);return scroll;}
function dept(name){const b=el('span',name,'department-chip');b.dataset.departmentTone=departmentTone(name);return b;}
function paint(root,d){
 const total=d.jobs.reduce((s,x)=>s+x.n,0),completed=d.jobs.find(x=>x.status==='completed')?.n||0,accepted=d.projects.reduce((s,x)=>s+x.accepted,0),tasks=d.projects.reduce((s,x)=>s+x.total,0);
 const metrics=el('div',undefined,'dashboard-kpis');
 metrics.append(metric('Oluşturulan görev',total,'Seçili UTC dönemi'),metric('Tamamlanan görev',completed,'Dönemde açılmış görevlerin güncel durumu'),metric('Model çağrısı',d.calls.attempts,fmt(d.calls.live)+' canlı · '+fmt(d.calls.demo)+' demo'),metric('Kabul edilen proje görevi',accepted,fmt(tasks)+' toplam · tüm zamanlar'),metric('Dosya çıktısı',d.artifacts,'Dönemde üretilen'),metric('Kayıtlı ajan',d.agents.length,fmt(d.departments.length)+' departman · güncel'));
 const grid=el('div',undefined,'dashboard-grid'),trend=section('Görev hacmi','UTC takvim gününe göre oluşturulan görev sayısı.'),status=section('Görev dağılımı','Dönemde açılan görevlerin mevcut durumları.');
 const max=Math.max(1,...d.series.map(x=>x.created));for(const x of d.series)trend.append(rowBar(x.date.slice(5),x.created,max));if(!d.jobs.length)status.append(el('p','Bu dönemde görev yok.','dashboard-empty'));for(const x of d.jobs)status.append(rowBar(statusNames[x.status]||x.status,x.n,total,fmt(x.n)+' / '+fmt(total)));
 const projects=section('Proje ilerlemesi','Yönetici tarafından kabul edilen görevler · tüm zamanlar. Demo kabulü gerçek üretim doğrulaması değildir.');
 if(!d.projects.length)projects.append(el('p','Henüz proje yok.','dashboard-empty'));for(const p of d.projects){projects.append(rowBar(p.name,p.accepted,p.total,fmt(p.accepted)+' / '+fmt(p.total)),el('small',fmt(p.demoAccepted)+' demo kabulü'));}
 const departments=section('Departmanlar','Mevcut ajan kadrosu. Renkler görsel kimliktir, yetki belirtmez.');for(const x of d.departments){const row=el('div',undefined,'dashboard-department');row.append(dept(x.department),el('strong',fmt(x.agents)+' ajan'));departments.append(row);}
 const agents=section('Ajan çalışma kayıtları','Çağrı denemeleri ve tamamlanan çağrılar · seçili dönem. Kalite, süre veya insan performansı puanı değildir. Toplam çağrılar silinmiş ajan kayıtlarını da içerebilir.');
 agents.classList.add('dashboard-wide');agents.append(table(['Ajan','Departman','Mevcut model','Deneme','Tamamlanan','Canlı','Demo'],d.agents.map(a=>[a.name,dept(a.department),a.provider,fmt(a.attempts),fmt(a.completed),fmt(a.live),fmt(a.demo)])));
 grid.append(trend,status,projects,departments,agents);root.replaceChildren(metrics,grid);
}
export function renderDashboard({root,api,isCurrent,notify}){
 const controls=el('div',undefined,'dashboard-controls'),period=el('select'),refresh=el('button','Raporu yenile','secondary'),stamp=el('p','Rapor yükleniyor…','dashboard-stamp'),content=el('div',undefined,'dashboard-content');
 period.setAttribute('aria-label','Rapor dönemi');period.append(option('7','Son 7 UTC günü'),option('30','Son 30 UTC günü'));refresh.type='button';controls.append(period,refresh);root.append(controls,stamp,content);
 let version=0;async function load(){const ticket=++version,days=period.value;refresh.disabled=true;content.setAttribute('aria-busy','true');content.replaceChildren();stamp.textContent='Rapor yükleniyor…';try{const d=await api('admin/dashboard?days='+days);if(!isCurrent()||ticket!==version)return;paint(content,d);stamp.textContent='UTC: '+new Date(d.start).toISOString().slice(0,10)+' — '+new Date(d.asOf).toISOString().slice(0,19).replace('T',' ')+' · Anlık veritabanı raporu';}catch(e){if(isCurrent()&&ticket===version){stamp.textContent='Rapor alınamadı. Yeniden deneyin.';notify(e.message);}}finally{if(isCurrent()&&ticket===version){refresh.disabled=false;content.removeAttribute('aria-busy');}}}
 period.onchange=load;refresh.onclick=load;return load();
}
