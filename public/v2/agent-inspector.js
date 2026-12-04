import {departmentTone} from './department-tone.js';

const ROLE_LABELS={planner:'Planlama',maker:'Üretim',reviewer:'Denetim'};
const EVENT_STATUS={
 'agent.working':{label:'Çalışıyor',tone:'working'},
 'execution.started':{label:'Kod Çalıştırıyor',tone:'working'},
 'mcp.started':{label:'MCP Çağrısı',tone:'working'},
 'research.started':{label:'Araştırma',tone:'working'},
 'meeting.started':{label:'Toplantıda',tone:'meeting'},
 'consult.requested':{label:'Destek İstedi',tone:'consult'},
 'task.needs_review':{label:'İnceleme Bekliyor',tone:'review'}
};

const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n;};

export function resolveAgentLiveStatus(agent,state){
 if(!agent)return {label:'Hazır',tone:'ready'};
 const events=Array.isArray(state?.events)?state.events:[];
 const related=events.filter(e=>e.actor===agent.id||e.target===agent.id);
 const last=related.at(-1);
 if(!last)return {label:'Hazır',tone:'ready'};
 if(state?.active&&last.job===state.active&&Object.hasOwn(EVENT_STATUS,last.kind))return EVENT_STATUS[last.kind];
 if(last.kind==='task.needs_review')return EVENT_STATUS['task.needs_review'];
 return {label:'Hazır',tone:'ready'};
}

export function prototypeBadgeText(agent){
 if(agent?.prototypeId&&agent?.prototypeVersion!=null)return 'v'+String(agent.prototypeVersion);
 return 'Yerel Ajan';
}

export function renderAgentInspector({
 nameNode,
 infoNode,
 metaNode,
 actionsNode,
 messagesNode,
 rosterNode,
 cameraFocusBtn,
 agent,
 state,
 hasScene,
 eventRow,
 onFocusCamera,
 onAddToTask
}){
 if(cameraFocusBtn)cameraFocusBtn.disabled=!hasScene||!agent;
 if(rosterNode){
  for(const b of rosterNode.children)b.setAttribute('aria-pressed',String(b.dataset.agent===agent?.id));
 }
 if(!agent){
  nameNode.textContent='Ajan seçin';
  infoNode.textContent='3D sahnedeki bir karaktere tıklayın.';
  if(metaNode)metaNode.replaceChildren();
  if(actionsNode)actionsNode.replaceChildren();
  messagesNode.replaceChildren();
  return;
 }

 const roleText=ROLE_LABELS[agent.role]||agent.role||'Uzman';
 const versionText=prototypeBadgeText(agent);
 const liveStatus=resolveAgentLiveStatus(agent,state);
 const deskObj=(state?.objects||[]).find(o=>o.id===agent.desk);
 const deskName=deskObj?.name||'Atanmamış';

 nameNode.textContent=agent.name;
 infoNode.textContent=agent.department+' · '+roleText+' · '+agent.provider;

 if(metaNode){
  const card=el('div',undefined,'inspector-card');
  card.dataset.departmentTone=departmentTone(agent.department);

  const head=el('div',undefined,'inspector-card-head');
  head.append(el('span',agent.department,'department-chip'));
  const ver=el('span',versionText,'pill inspector-version');
  ver.title=agent.prototypeId?'Prototip: '+agent.prototypeId:'Yerel tanımlı ajan';
  head.append(ver);
  card.append(head);

  const statusLine=el('div',undefined,'inspector-row');
  statusLine.append(el('small','Durum: '),el('span',liveStatus.label,'inspector-status inspector-status-'+liveStatus.tone));
  card.append(statusLine);

  const locLine=el('div',undefined,'inspector-row');
  locLine.append(el('small','Masa: '+deskName+' · Model: '+agent.provider));
  card.append(locLine);

  metaNode.replaceChildren(card);
 }

 if(actionsNode){
  const focusBtn=el('button','Kamerayı Odakla','secondary');
  focusBtn.type='button';
  focusBtn.disabled=!hasScene;
  focusBtn.addEventListener('click',()=>onFocusCamera?.(agent));

  const addBtn=el('button','Göreve Ekle');
  addBtn.type='button';
  addBtn.addEventListener('click',()=>onAddToTask?.(agent));

  actionsNode.replaceChildren(focusBtn,addBtn);
 }

 const recent=(state?.events||[]).filter(e=>e.actor===agent.id||e.target===agent.id).slice(-12).reverse();
 messagesNode.replaceChildren(...recent.map(eventRow));
}
