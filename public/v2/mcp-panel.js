const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n;};
const option=(value,text)=>{const o=el('option',text);o.value=value;return o;};
const label=(title,input)=>{const l=el('label',title);input.setAttribute('aria-label',title);l.append(input);return l;};
export function renderMcpChoice(select,confirmation,state,team){
 const before=select.value,options=(state.mcpChoices||[]).filter(p=>team.length&&team.every(a=>p.agents.includes(a.id)));
 select.replaceChildren(option('','MCP aracı kullanma'),...options.map(p=>option(p.id,p.server_id+' / '+p.tool+' · '+JSON.stringify(p.args)+' · '+p.endpoint)));
 select.value=options.some(p=>p.id===before)?before:'';
 if(!select.value||select.value!==before)confirmation.checked=false;confirmation.disabled=!select.value;
 return {selected:!!select.value,changed:!!before&&before!==select.value};
}
export async function renderMcp({root,state,api,refresh,notify,isCurrent}){
 const data=await api('admin/mcp');if(!isCurrent())return;
 root.append(el('p','Yalnızca sunucu yöneticisinin SYNTAGMA_MCP_ENDPOINTS ile tanımladığı güvenilir yerel uç noktalar. Bir aracın readOnlyHint beyanı güvenlik garantisi değildir. Harici yan etkiler ve ücretler sunucuya bağlıdır. Gizli bilgi veya kişisel veri içeren parametre girmeyin.'));
 if(!data.servers.length)root.append(el('p','MCP sunucusu yapılandırılmadı. Sunucudaki ortam değişkenini tanımlayıp uygulamayı yeniden başlatın.'));
 for(const server of data.servers){const section=el('div',undefined,'admin-card');section.append(el('h3',server.id),el('p',server.url),el('p','İzinli araç adları: '+server.tools.join(', ')));
  const discover=el('button','Araçları keşfet','secondary');discover.type='button';discover.onclick=async()=>{discover.disabled=true;try{await api('admin/mcp/discover','POST',{serverId:server.id});if(isCurrent())await refresh();notify('Araç keşfi tamamlandı.');}catch(e){notify(e.message);discover.disabled=false;}};section.append(discover);
  for(const tool of server.discovered){const form=el('form',undefined,'admin-card'),args=el('textarea'),agents=el('select'),confirm=el('input'),save=el('button','Sabit MCP izni oluştur');
   args.rows=3;args.value='{}';args.required=true;agents.multiple=true;agents.size=4;agents.required=true;agents.append(...state.agents.map(a=>option(a.id,a.name)));confirm.type='checkbox';confirm.required=true;
   form.append(el('strong',tool.name),el('p',tool.description),el('pre',JSON.stringify(tool.inputSchema,null,2),'memory-content'),label('Sabit JSON parametreleri',args),label('Yetkili ajanlar (Ctrl ile çoklu seçim)',agents),label('Sunucu ve aracın güvenilirliğini, bu parametreleri ve sonuçların ortak görev bağlamına aktarılmasını onaylıyorum',confirm),save);
   form.onsubmit=async e=>{e.preventDefault();save.disabled=true;try{await api('admin/mcp/presets','POST',{serverId:server.id,tool:tool.name,fingerprint:tool.fingerprint,args:JSON.parse(args.value),agents:Array.from(agents.selectedOptions,o=>o.value),confirm:confirm.checked});if(isCurrent())await refresh();notify('MCP izni oluşturuldu.');}catch(e){notify(e.message);save.disabled=false;}};section.append(form);}
  if(!server.discovered.length)section.append(el('p','Henüz desteklenen araç keşfedilmedi.'));root.append(section);}
 root.append(el('h2','Onaylı araç izinleri'));
 for(const p of data.presets){const row=el('div',undefined,'entry'),info=el('div');info.append(el('strong',p.server_id+' / '+p.tool+(p.enabled?' · etkin':' · iptal')),el('p',JSON.stringify(p.args)),el('p',p.agents.map(id=>state.agents.find(a=>a.id===id)?.name||id).join(', ')));const revoke=el('button','İzni iptal et','danger');revoke.type='button';revoke.disabled=!p.enabled;revoke.onclick=async()=>{revoke.disabled=true;try{await api('admin/mcp/presets/'+p.id,'DELETE',{});if(isCurrent())await refresh();notify('MCP izni iptal edildi.');}catch(e){notify(e.message);revoke.disabled=false;}};row.append(info,revoke);root.append(row);}
 root.append(el('h2','Çağrı denetimi'),el('p','UTC gününde en fazla 20 araç çağrısı; başarısız denemeler de sayılır. Keşif istekleri ayrı işlemdir.'));
 for(const r of data.runs)root.append(el('p',new Date(r.created).toLocaleString('tr-TR')+' · '+r.server_id+' / '+r.tool+' · '+r.status+' · '+r.job));
}
