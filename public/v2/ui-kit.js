const SVG_NS='http://www.w3.org/2000/svg';

export function createIcon(pathD,size=16,doc=globalThis.document){
 const svg=typeof doc?.createElementNS==='function'
  ?doc.createElementNS(SVG_NS,'svg')
  :doc.createElement('svg');
 svg.setAttribute('viewBox','0 0 24 24');
 svg.setAttribute('width',String(size));
 svg.setAttribute('height',String(size));
 svg.setAttribute('fill','none');
 svg.setAttribute('stroke','currentColor');
 svg.setAttribute('stroke-width','2');
 svg.setAttribute('stroke-linecap','round');
 svg.setAttribute('stroke-linejoin','round');
 svg.setAttribute('aria-hidden','true');
 svg.setAttribute('class','nav-icon');
 const path=typeof doc?.createElementNS==='function'
  ?doc.createElementNS(SVG_NS,'path')
  :doc.createElement('path');
 path.setAttribute('d',pathD);
 svg.append(path);
 return svg;
}

export const NAV_ICONS=Object.freeze({
 office:'M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z',
 organizations:'M3 21h18M5 21V7l7-4 7 4v14M9 10h2M13 10h2M9 14h2M13 14h2',
 tasks:'M9 11l3 3L22 4M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11',
 projects:'M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z',
 workspace:'M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z',
 workflows:'M6 3v12M18 9a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM6 21a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM18 9a9 9 0 0 1-9 9',
 company:'M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5',
 agents:'M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2M9 7a4 4 0 1 0 0-8 4 4 0 0 0 0 8z',
 layout:'M3 3h18v18H3zM3 9h18M9 21V9',
 rooms:'M4 4h16v16H4zM4 12h8M12 4v16',
 integrations:'M12 2v6M12 16v6M4.93 4.93l4.24 4.24M14.83 14.83l4.24 4.24M2 12h6M16 12h6',
 modelhub:'M12 2a4 4 0 0 1 4 4v2h2a4 4 0 0 1 0 8h-2v2a4 4 0 0 1-8 0v-2H6a4 4 0 0 1 0-8h2V6a4 4 0 0 1 4-4z',
 providers:'M4 6h16M4 12h16M4 18h16',
 memory:'M12 3a9 9 0 1 0 9 9 9 9 0 0 0-9-9zm0 4v5l3 3',
 mcp:'M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z',
 execution:'M16 18l6-6-6-6M8 6l-6 6 6 6',
 dashboard:'M3 3v18h18M18 17V9M13 17V5M8 17v-3',
 usage:'M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6',
 users:'M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2M12 7a4 4 0 1 0 0-8 4 4 0 0 0 0 8z',
 audit:'M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z'
});

export function createStatusCard({title,subtitle='',badge='',tone='neutral',selected=false,onClick}={},doc=globalThis.document){
 const card=doc.createElement('article');
 card.className='status-card'+(selected?' selected':'');
 card.dataset.tone=tone;
 const head=doc.createElement('div');
 head.className='status-card-head';
 const h=doc.createElement('strong');
 h.textContent=title||'';
 head.append(h);
 if(badge){
  const b=doc.createElement('span');
  b.className='status-card-badge';
  b.textContent=badge;
  head.append(b);
 }
 card.append(head);
 if(subtitle){
  const p=doc.createElement('p');
  p.className='text-muted';
  p.textContent=subtitle;
  card.append(p);
 }
 if(typeof onClick==='function'){
  card.tabIndex=0;
  card.setAttribute('role','button');
  card.addEventListener('click',onClick);
 }
 return card;
}
