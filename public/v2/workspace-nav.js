// Local presentation/navigation policy. Server authorization remains authoritative.
import {createIcon,NAV_ICONS} from './ui-kit.js';
const group=(title,items)=>Object.freeze({title,items:Object.freeze(items.map(([id,label,heading=label,admin=false])=>Object.freeze({id,label,heading,admin})))});
export const NAV_GROUPS=Object.freeze([
 group('Operasyon',[['office','Canlı ofis'],['organizations','Organizasyonlarım'],['tasks','Görevler'],['projects','Proje Çalışma Alanı'],['workspace','Dosya çalışma alanı'],['workflows','İş Akışı Stüdyosu']]),
 group('Organizasyon',[['company','Şirket Kurulumu','Şirket Kurulumu',true],['agents','Ajan yönetimi','Ajan yönetimi',true],['layout','Ofis tasarımı','Ofis tasarımı',true],['rooms','Oda tasarımı','Oda tasarımı',true]]),
 group('Entegrasyon',[['integrations','Entegrasyon Merkezi','Entegrasyon Merkezi',true],['modelhub','Model Hub','Model Hub',true],['providers','Model sağlayıcıları','Model sağlayıcıları',true],['memory','Ajan Hafızası','Ajan Hafızası',true],['mcp','MCP Araçları','MCP Araçları',true],['execution','Güvenli Kod Yürütme','Güvenli Kod Yürütme',true]]),
 group('Yönetim',[['dashboard','Yönetici paneli','Yönetici kontrol paneli',true],['usage','Kullanım & limitler','Kullanım ve limitler',true],['users','Kullanıcılar','Kullanıcılar',true],['audit','Denetim kayıtları','Denetim kayıtları',true]])
]);
const views=new Map(NAV_GROUPS.flatMap(g=>g.items.map(v=>[v.id,v])));
export function canOpenView(role,id){const v=views.get(id);return !!v&&['ADMIN','OPERATOR','VIEWER'].includes(role)&&(!v.admin||role==='ADMIN');}
export function viewTitle(id){return views.get(id)?.heading??null;}
export function createWorkspaceNav({root,toggle,collapseBtn,asideEl,currentLabel,heading,mobile,onNavigate}){
 const doc=root.ownerDocument,buttons=new Map(),groups=[];let role=null,current=null,expanded=false,collapsed=false;
 function setExpanded(value){expanded=Boolean(value);root.dataset.expanded=String(expanded);toggle.setAttribute('aria-expanded',String(expanded));}
 function setCollapsed(value){collapsed=Boolean(value);if(asideEl)asideEl.dataset.collapsed=String(collapsed);if(collapseBtn){collapseBtn.setAttribute('aria-expanded',String(!collapsed));collapseBtn.setAttribute('aria-label',collapsed?'Menüyü genişlet':'Menüyü daralt');}}
 for(const group of NAV_GROUPS){const section=doc.createElement('section');section.className='workspace-nav-group';section.setAttribute('aria-label',group.title);const title=doc.createElement('h2');title.className='workspace-nav-title';title.textContent=group.title;section.append(title);
  for(const v of group.items){const b=doc.createElement('button');b.type='button';b.dataset.view=v.id;b.title=v.label;b.setAttribute('aria-label',v.label);const icon=createIcon(NAV_ICONS[v.id]||'M4 4h16v16H4z',16,doc);const lbl=doc.createElement('span');lbl.className='nav-label';lbl.textContent=v.label;b.append(icon,lbl);b.addEventListener('click',()=>{if(!canOpenView(role,v.id))return;if(onNavigate(v.id)===true&&mobile.matches){setExpanded(false);heading.focus();}});section.append(b);buttons.set(v.id,b);}groups.push({section,items:group.items});root.append(section);
 }
 function sync(nextRole,nextView){role=nextRole;current=canOpenView(role,nextView)?nextView:null;for(const [id,b] of buttons){const allowed=canOpenView(role,id),active=allowed&&id===current;b.hidden=!allowed;b.classList.toggle('selected',active);if(active)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');}for(const g of groups)g.section.hidden=!g.items.some(v=>canOpenView(role,v.id));currentLabel.textContent=views.get(current)?.label??'Menü';}
 function reset(){setExpanded(false);setCollapsed(false);sync(null,null);}
 toggle.addEventListener('click',()=>{if(role)setExpanded(!expanded);});
 if(collapseBtn)collapseBtn.addEventListener('click',()=>{if(role)setCollapsed(!collapsed);});
 root.addEventListener('keydown',e=>{if(e.key==='Escape'&&mobile.matches&&expanded){e.preventDefault();setExpanded(false);toggle.focus();}});
 mobile.addEventListener('change',()=>{if(mobile.matches&&root.contains(doc.activeElement))setExpanded(true);});
 reset();return {sync,reset,setCollapsed};
}
