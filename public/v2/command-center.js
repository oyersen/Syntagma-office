import {canOpenView} from './workspace-nav.js';
const actions=Object.freeze([
 Object.freeze({id:'tasks',label:'Yeni görev',roles:['ADMIN','OPERATOR'],focus:'jobtitle'}),
 Object.freeze({id:'tasks',label:'Görev geçmişi',roles:['VIEWER'],focus:'jobsearch'}),
 Object.freeze({id:'projects',label:'Projeler'}),Object.freeze({id:'workspace',label:'Dosyalar'}),Object.freeze({id:'dashboard',label:'Yönetici paneli'})
]);
export function quickActions(role){return actions.filter(a=>canOpenView(role,a.id)&&(!a.roles||a.roles.includes(role)));}
export function commandSummary(state){
 if(!state)return {agents:'—',active:'—',queued:'—',review:'—',job:'Veri bekleniyor',actor:'—'};
 const agents=state.agents||[],jobs=state.jobs||[],events=state.events||[],active=state.active;
 const job=active?jobs.find(j=>j.id===active):null;
 const last=active?[...events].reverse().find(e=>e.job===active&&e.actor):null;
 const actor=last?agents.find(a=>a.id===last.actor):null;
 return {agents:agents.length,active:active?1:0,queued:state.queued,review:jobs.filter(j=>j.status==='needs_review').length,
  job:active?(state.cancelling===active?'İptal bekleniyor · ':'')+(job?.title||'Aktif görev · başlık son kayıtlarda yok'):'Aktif görev yok',actor:actor?.name||'—'};
}
export function createCommandCenter({root,onNavigate}){
 const fields=new Map([...root.querySelectorAll('[data-command]')].map(n=>[n.dataset.command,n]));
 const buttons=root.querySelector('[data-command-actions]'),doc=root.ownerDocument;let role=null,available=false,hasData=false,generation=0;
 function set(key,value){const n=fields.get(key);if(n&&n.textContent!==String(value))n.textContent=String(value);}
 function syncActions(next){if(role===next)return;role=next;const token=++generation;buttons.replaceChildren(...quickActions(role).map(a=>{const b=doc.createElement('button');b.type='button';b.className='secondary';b.dataset.commandAction=a.id;b.textContent=a.label;b.addEventListener('click',()=>{if(available&&token===generation&&role===next&&canOpenView(role,a.id))onNavigate(a.id,a.focus);});return b;}));}
 function render(state,nextRole){syncActions(nextRole);available=hasData=!!state;for(const b of buttons.children)b.disabled=!available;for(const [key,value] of Object.entries(commandSummary(state)))set(key,value);root.dataset.connection=available?'online':'loading';set('connection',available?'Güncel yerel veri':'Veri bekleniyor');}
 function offline(){available=false;for(const b of buttons.children)b.disabled=true;root.dataset.connection='offline';set('connection',hasData?'Bağlantı yok · son alınan veri':'Bağlantı yok · veri alınamadı');}
 function reset(){render(null,null);}
 reset();return {render,offline,reset};
}
