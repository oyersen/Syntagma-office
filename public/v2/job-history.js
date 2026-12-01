// Recent job history is presentation only; server permissions remain authoritative.
export const JOB_STATUS=Object.freeze({queued:'Kuyrukta',running:'Çalışıyor',completed:'Tamamlandı',failed:'Başarısız',cancelled:'İptal edildi',needs_review:'İnceleme bekliyor'});
export function statusLabel(status){return Object.hasOwn(JOB_STATUS,status)?JOB_STATUS[status]:'Bilinmeyen durum';}
function searchKey(text){return String(text??'').toLocaleLowerCase('tr-TR').normalize('NFD').replace(/\p{M}/gu,'').replace(/ı/g,'i').trim();}
export function filterJobs(jobs,query='',status='all'){const q=searchKey(query);return jobs.filter(j=>(status==='all'||j.status===status)&&searchKey(j.title).includes(q));}
export function mergeJobEvents(previous,incoming,id){const entries=new Map();for(const e of [...previous,...incoming])if(e.job===id&&Number.isSafeInteger(e.seq))entries.set(e.seq,e);return [...entries.values()].sort((a,b)=>a.seq-b.seq);}
export function canCancelJob(job,user){return ['queued','running'].includes(job.status)&&!!user&&(user.role==='ADMIN'||user.role==='OPERATOR'&&job.owner===user.id);}
export function createJobHistory({root,search,status,count,clear,eventRow,loadEvents,cancelJob,notify=()=>{}}){
 const doc=root.ownerDocument,rows=new Map();let current={jobs:[],events:[],user:null,cancelling:null};
 const el=(tag,cls)=>{const n=doc.createElement(tag);if(cls)n.className=cls;return n;};
 const text=(n,v)=>{if(n.textContent!==v)n.textContent=v;};
 function paintEvents(row){if(!row.node.open)return;const key=row.events.map(e=>e.seq).join(',');if(key!==row.eventKey){row.content.replaceChildren(...row.events.map(eventRow));row.eventKey=key;}}
 function filter(){const visible=new Set(filterJobs(current.jobs,search.value,status.value).map(j=>j.id));for(const [id,row] of rows)row.node.hidden=!visible.has(id);text(count,visible.size+' / '+current.jobs.length+' son görev'+(visible.size?'':' · Eşleşme bulunamadı'));}
 function create(job){const node=el('details','history-row'),summary=el('summary'),tag=el('span','history-status'),title=el('span','history-title'),body=el('div','history-body'),message=el('p','history-message'),content=el('div'),stop=el('button','danger');node.dataset.jobId=job.id;summary.append(tag,title);stop.type='button';stop.hidden=true;message.hidden=true;body.append(message,content,stop);node.append(summary,body);
  const row={node,tag,title,message,content,stop,events:[],eventKey:null,job,request:0,cancelling:false};
  node.addEventListener('toggle',async()=>{if(!node.open){row.request++;row.events=[];row.eventKey=null;content.replaceChildren();return;}row.events=mergeJobEvents(row.events,current.events,job.id);paintEvents(row);const request=++row.request;message.hidden=false;text(message,'Görev ayrıntıları yükleniyor…');try{const result=await loadEvents(job.id);if(rows.get(job.id)!==row||request!==row.request||!node.open)return;row.events=mergeJobEvents(result.events||[],row.events,job.id);paintEvents(row);message.hidden=true;}catch{if(rows.get(job.id)===row&&request===row.request&&node.open)text(message,'Tam geçmiş yüklenemedi. Ayrıntıyı kapatıp tekrar açabilirsiniz.');}});
  stop.addEventListener('click',async()=>{if(row.cancelling||!canCancelJob(row.job,current.user)||current.cancelling===job.id)return;row.cancelling=true;stop.disabled=true;try{await cancelJob(job.id);}catch(e){if(rows.get(job.id)===row)notify(e.message);}finally{row.cancelling=false;if(rows.get(job.id)===row)update(row,row.job);}});
  return row;
 }
 function update(row,job){row.job=job;row.node.dataset.jobStatus=job.status;text(row.tag,statusLabel(job.status));text(row.title,job.title);row.stop.hidden=!canCancelJob(job,current.user);row.stop.disabled=row.cancelling||current.cancelling===job.id;text(row.stop,row.stop.disabled?'İptal bekleniyor':'İptal et');if(row.node.open){row.events=mergeJobEvents(row.events,current.events,job.id);paintEvents(row);}}
 function render(next){current=next;const ids=new Set(current.jobs.map(j=>j.id));for(const [id,row] of rows)if(!ids.has(id)){row.request++;row.node.remove();rows.delete(id);}let cursor=root.firstChild;for(const job of current.jobs){let row=rows.get(job.id);if(!row){row=create(job);rows.set(job.id,row);}update(row,job);if(row.node!==cursor)root.insertBefore(row.node,cursor);cursor=row.node.nextSibling;}filter();}
 function reset(){for(const row of rows.values())row.request++;rows.clear();root.replaceChildren();current={jobs:[],events:[],user:null,cancelling:null};search.value='';status.value='all';filter();}
 search.addEventListener('input',filter);status.addEventListener('change',filter);clear.addEventListener('click',()=>{search.value='';status.value='all';filter();search.focus();});
 return {render,reset};
}
