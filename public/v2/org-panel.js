import {roomWalls,doorCenter,DOOR,SIZES} from './room-geometry.js';

const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n;};

function drawOfficePreview(canvas,objects=[],rooms=[],locked=false){
 const ctx=canvas.getContext?.('2d');
 if(!ctx)return;
 const w=canvas.width,h=canvas.height;
 ctx.clearRect(0,0,w,h);
 ctx.fillStyle='#101824';ctx.fillRect(0,0,w,h);
 const proj=(x,y,z)=>({x:w/2+(x-z)*9.5,y:h/2+(x+z)*4.8-y*8});
 const poly=(pts,fill,stroke)=>{ctx.beginPath();pts.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.closePath();if(fill){ctx.fillStyle=fill;ctx.fill();}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=1;ctx.stroke();}};
 poly([proj(-10,0,-8),proj(10,0,-8),proj(10,0,8),proj(-10,0,8)],locked?'#1a2430':'#203040','#43586c');
 poly([proj(-10,.02,-1),proj(10,.02,-1),proj(10,.02,1),proj(-10,.02,1)],locked?'#22303e':'#2d4657');
 for(const r of rooms){
  const hw=r.width/2,hd=r.depth/2;
  poly([proj(r.x-hw,.04,r.z-hd),proj(r.x+hw,.04,r.z-hd),proj(r.x+hw,.04,r.z+hd),proj(r.x-hw,.04,r.z+hd)],'#355b60','#8ce7d0');
  for(const wall of roomWalls(r)){
   const x1=wall.x-wall.w/2,x2=wall.x+wall.w/2,z1=wall.z-wall.d/2,z2=wall.z+wall.d/2;
   poly([proj(x1,0,z2),proj(x2,0,z2),proj(x2,1.2,z2),proj(x1,1.2,z2)],'#9cb7c0','#d5e5e8');
   poly([proj(x2,0,z1),proj(x2,0,z2),proj(x2,1.2,z2),proj(x2,1.2,z1)],'#b8cdd4','#d5e5e8');
  }
  const d=doorCenter(r);
  const dx=d.horizontal?DOOR/2:.15,dz=d.horizontal?.15:DOOR/2;
  poly([proj(d.x-dx,.06,d.z-dz),proj(d.x+dx,.06,d.z-dz),proj(d.x+dx,.06,d.z+dz),proj(d.x-dx,.06,d.z+dz)],'#efc88d');
 }
 const items=[...objects].sort((a,b)=>(a.x+a.z)-(b.x+b.z));
 for(const o of items){
  let [ow,od]=SIZES[o.type]||[1,1];
  if(o.rotation%180!==0)[ow,od]=[od,ow];
  const hw=ow/2,hd=od/2,top=o.type==='plant'?1.0:.6;
  const fill=o.type==='plant'?'#66b289':'#8ce7d0';
  poly([proj(o.x-hw,top,o.z-hd),proj(o.x+hw,top,o.z-hd),proj(o.x+hw,top,o.z+hd),proj(o.x-hw,top,o.z+hd)],fill,'#e6f5f2');
 }
}

function statusMeta(office,activeOfficeId,activeJob){
 if(office.status!=='active')return {label:'Arşivli',tone:'archived'};
 if(office.id===activeOfficeId&&activeJob)return {label:'Çalışıyor',tone:'running'};
 return {label:'Hazır',tone:'ready'};
}

export function renderOrganizationPanel({root,catalog=[],state=null,projects=[],activeOfficeId='default',user=null,onOpenOffice,onCreateCompany}){
 const panel=el('section',undefined,'org-panel');
 const offices=Array.isArray(catalog)?catalog:[];
 const activeOffice=offices.find(o=>o.id===activeOfficeId)||{id:activeOfficeId,name:activeOfficeId,status:'active',schema:state?.schema||null};
 const activeCount=offices.filter(o=>o.status==='active').length;
 const agentCount=Array.isArray(state?.agents)?state.agents.length:0;
 const projectCount=Array.isArray(projects)?projects.length:0;

 const contextBar=el('div',undefined,'org-context-bar');
 const contextInfo=el('div');
 contextInfo.append(el('small','Aktif Çalışma Bağlamı'),el('strong',activeOffice.name+' ('+activeOffice.id+')'));
 contextBar.append(contextInfo);
 const schema=state?.schema||activeOffice.schema;
 if(schema){
  const schemaText=schema.bounds.width+'×'+schema.bounds.depth+' ofis · Koridor Z ['+schema.corridor.min+'..'+schema.corridor.max+'] · Kapasite '+schema.capacity.maxAgents+' ajan / '+schema.capacity.maxRooms+' oda / '+schema.capacity.maxObjects+' obje';
  contextBar.append(el('span',schemaText,'pill org-schema-pill'));
 }
 panel.append(contextBar);

 const kpis=el('div',undefined,'org-kpis');
 const addKpi=(label,value,sub)=>{
  const card=el('article',undefined,'org-kpi');
  card.append(el('small',label),el('strong',String(value)),el('p',sub));
  kpis.append(card);
 };
 addKpi('Şirketler / Ofisler',activeCount,offices.length+' toplam kayıt');
 addKpi('AI Ajanlar',agentCount,'Aktif ofis kadrosu');
 addKpi('Aktif Projeler',projectCount,'Aktif ofis projeleri');
 panel.append(kpis);

 const grid=el('div',undefined,'org-grid');
 for(const office of offices){
  const isCurrent=office.id===activeOfficeId;
  const card=el('article',undefined,'org-card'+(isCurrent?' current':''));
  card.dataset.officeId=office.id;

  const canvas=document.createElement('canvas');
  canvas.className='org-preview';
  canvas.width=320;canvas.height=150;
  canvas.setAttribute('aria-label',office.name+' izometrik önizleme');
  drawOfficePreview(canvas,isCurrent?(state?.objects||[]):[],isCurrent?(state?.rooms||[]):[],office.status!=='active');
  card.append(canvas);

  const meta=statusMeta(office,activeOfficeId,state?.active);
  const head=el('div',undefined,'org-card-head');
  head.append(el('h3',office.name));
  const badge=el('span',meta.label,'org-status org-status-'+meta.tone);
  head.append(badge);
  card.append(head);

  const detailText=isCurrent
   ? agentCount+' Ajan · '+(state?.rooms?.length||0)+' Oda · '+(state?.objects?.length||0)+' Obje'
   : office.schema
    ? office.schema.bounds.width+'×'+office.schema.bounds.depth+' Şema · En fazla '+office.schema.capacity.maxAgents+' ajan'
    : 'Arşivlenmiş ofis (salt okunur)';
  card.append(el('p',detailText,'subtle'));

  const btn=el('button',office.status==='active'?(isCurrent?'Çalışma Alanındasın':'Çalışma Alanını Aç →'):'Arşivli');
  btn.type='button';
  btn.disabled=office.status!=='active';
  if(isCurrent)btn.className='secondary';
  btn.addEventListener('click',()=>{if(office.status==='active')onOpenOffice?.(office.id);});
  card.append(btn);
  grid.append(card);
 }

 if(user?.role==='ADMIN'){
  const createCard=el('article',undefined,'org-card org-create-card');
  createCard.append(el('h3','+ Şirket Oluştur'),el('p','4 adımlı kurulum sihirbazı ile yeni AI şirketi ekleyin.','subtle'));
  const createBtn=el('button','Sihirbazı Aç','secondary');
  createBtn.type='button';
  createBtn.addEventListener('click',()=>onCreateCompany?.());
  createCard.append(createBtn);
  grid.append(createCard);
 }

 panel.append(grid);
 root.append(panel);
 return panel;
}
