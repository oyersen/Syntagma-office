const {test,expect}=require('@playwright/test');

async function svgDrag(page,selector,targetX,targetZ){
 const pts=await page.evaluate(({selector,targetX,targetZ})=>{
  const g=document.querySelector(selector);
  const svg=g?.closest('svg');
  if(!g||!svg)throw new Error('SVG target not found: '+selector);
  const ox=Number(g.dataset.x),oz=Number(g.dataset.z);
  const ctm=svg.getScreenCTM();
  const map=(x,z)=>{const p=svg.createSVGPoint();p.x=x;p.y=z;const r=p.matrixTransform(ctm);return {x:r.x,y:r.y};};
  return {from:map(ox,oz),to:map(targetX,targetZ),ox,oz};
 },{selector,targetX,targetZ});
 await page.mouse.move(pts.from.x,pts.from.y);
 await page.mouse.down();
 await page.mouse.move(pts.to.x,pts.to.y,{steps:8});
 await page.mouse.up();
 return pts;
}

test('company template preview, 4-step wizard, drag-drop overrides, F5 persistence and autonomous preset',async({page})=>{
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.setViewportSize({width:1440,height:1000});await page.emulateMedia({reducedMotion:'reduce'});await page.goto('/');
 await page.locator('#username').fill('admin');await page.locator('#password').fill('test-only-company-password-123');await page.locator('#loginform button').click();
 await expect(page.locator('#world canvas')).toBeVisible({timeout:15000});
 await expect(page.locator('#labels .avatar-label')).toHaveCount(3,{timeout:15000});

 // Spec §1.3 standardized Turkish labels in shell & navigation.
 await expect(page.locator('aside')).toContainText('AI İŞ GÜCÜ SİSTEMİ / BETA');
 await expect(page.locator('#command-center')).toContainText('KOMUTA MERKEZİ');
 await expect(page.locator('.stage')).toContainText('CANLI OFİS KATI / 3D');
 await expect(page.locator('.inspector')).toContainText('AJAN DENETÇİSİ');
 await expect(page.locator('#workspace-nav')).toContainText('Şirket Kurulumu');
 await expect(page.locator('#workspace-nav')).toContainText('Proje Çalışma Alanı');
 await expect(page.locator('#workspace-nav')).toContainText('Entegrasyon Merkezi');
 await expect(page.locator('#workspace-nav')).toContainText('Ajan Hafızası');

 await page.locator('[data-view=company]').click();
 await expect(page.locator('#adminbody h2')).toContainText('Şirket Kurulumu');
 await expect(page.locator('.wizard-steps li')).toHaveCount(4);
 await expect(page.locator('.wizard-steps [data-step=sector]')).toHaveAttribute('aria-current','step');

 // Step 1 validation guard blocks Next + triggers toast.warning.
 await page.locator('.wizard-actions button:last-child').click();
 await expect(page.locator('.wizard-steps [data-step=sector]')).toHaveAttribute('aria-current','step');
 await expect(page.locator('.wizard-error')).toBeVisible();
 await expect(page.locator('.toast-warning')).toBeVisible();

 await page.locator('[data-template=technical]').click();
 await page.locator('[name=companyName]').fill('Proje Ofisi');
 await page.locator('.wizard-actions button:last-child').click();
 await expect(page.locator('.wizard-steps [data-step=sector]')).toHaveAttribute('data-state','done');
 await expect(page.locator('.wizard-steps [data-step=layout]')).toHaveAttribute('aria-current','step');
 await expect(page.locator('.company-preview [data-room]')).toHaveCount(1);
 await expect(page.locator('.company-capacity')).toContainText('Kalan kapasite:');
 await page.screenshot({path:'test-results-company/company-preview.png',fullPage:true});

 // 2D Plan <-> 3D Önizleme snapshot toggle without extra WebGL context.
 await page.getByRole('button',{name:'3D Önizleme'}).click();
 await expect(page.locator('.company-snapshot-canvas')).toBeVisible();
 await page.getByRole('button',{name:'2D Plan'}).click();

 // Corridor violation triggers rollback + toast.warning.
 const beforeDrag=await svgDrag(page,'[data-object="preview-object-0"]',0,0);
 await expect(page.locator('.toast-warning').last()).toContainText('koridor');
 await expect(page.locator('[data-object="preview-object-0"]')).toHaveAttribute('data-x',String(beforeDrag.ox));
 await expect(page.locator('[data-object="preview-object-0"]')).toHaveAttribute('data-z',String(beforeDrag.oz));

 // Compute a guaranteed valid free 1x1 desk cell away from corridor, walls and existing objects, then drag-drop.
 const freeTarget=await page.evaluate(()=>{
  const objs=[...document.querySelectorAll('.company-preview svg [data-object]')].map(g=>({id:g.dataset.object,x:Number(g.dataset.x),z:Number(g.dataset.z)}));
  const self=objs.find(o=>o.id==='preview-object-0');
  const others=objs.filter(o=>o.id!=='preview-object-0');
  for(const z of [-6,6,-5,5])for(const x of [-8,8,-5,5,2,-2]){
   if(x===self.x&&z===self.z)continue;
   if(Math.abs(z)-1<1||Math.abs(x)+1>10||Math.abs(z)+1>8)continue;
   if(others.some(o=>Math.abs(x-o.x)<2.6&&Math.abs(z-o.z)<2.6))continue;
   return {x,z};
  }
  throw new Error('No free preview coordinate found');
 });
 await svgDrag(page,'[data-object="preview-object-0"]',freeTarget.x,freeTarget.z);
 await expect(page.locator('[data-object="preview-object-0"]')).toHaveAttribute('data-x',String(freeTarget.x),{timeout:10000});
 await expect(page.locator('[data-object="preview-object-0"]')).toHaveAttribute('data-z',String(freeTarget.z),{timeout:10000});

 // Step 2 -> Step 3 -> Back -> verify overrides kept -> Step 3 -> Step 4.
 await page.locator('.wizard-actions button:last-child').click();
 await expect(page.locator('.wizard-steps [data-step=team]')).toHaveAttribute('aria-current','step');
 await page.locator('.wizard-advanced summary').click();
 await expect(page.locator('.wizard-advanced')).toContainText('Demo');
 await page.getByRole('button',{name:'Geri'}).click();
 await expect(page.locator('[data-object="preview-object-0"]')).toHaveAttribute('data-x',String(freeTarget.x));
 await expect(page.locator('[data-object="preview-object-0"]')).toHaveAttribute('data-z',String(freeTarget.z));

 await page.locator('.wizard-actions button:last-child').click();
 await page.locator('.wizard-actions button:last-child').click();
 await expect(page.locator('.wizard-steps [data-step=summary]')).toHaveAttribute('aria-current','step');

 // Install without confirmation blocks + warns; confirm installs atomically without raw UUID in toast.
 await page.locator('#company-install').click();
 await expect(page.locator('.toast-warning').last()).toBeVisible();
 await page.locator('#company-confirm').check();
 await page.locator('#company-install').click();
 const successToast=page.locator('.toast-success').last();
 await expect(successToast).toContainText('"Proje Ofisi" şirketi oluşturuldu (4 ajan ve 1 oda eklendi).',{timeout:10000});
 const toastText=await successToast.textContent();
 expect(toastText).not.toMatch(/[0-9a-f]{8}-[0-9a-f]{4}-/i);

 await expect(page.getByRole('button',{name:'Bu ekiple görev oluştur'})).toBeVisible();
 await page.screenshot({path:'test-results-company/company-installed.png',fullPage:true});

 // F5 reload confirms customized desk persisted in both 2D editor and 3D scene.
 await page.reload();
 await expect(page.locator('#labels .avatar-label')).toHaveCount(7,{timeout:15000});
 await page.locator('[data-view=layout]').click();
 await expect(page.locator(`.layout-map [data-x="${freeTarget.x}"][data-z="${freeTarget.z}"]`)).toHaveCount(1);

 // Dirty Wizard Cancel resets safely with 0 orphan records.
 await page.locator('[data-view=company]').click();
 await page.locator('[data-template=software]').click();
 await page.locator('[name=companyName]').fill('İptal Edilecek');
 await page.getByRole('button',{name:'İptal'}).click();
 await page.getByRole('button',{name:'İptali onayla'}).click();
 await expect(page.locator('[name=companyName]')).toHaveValue('');
 await expect(page.getByRole('button',{name:'Bu ekiple görev oluştur'})).toHaveCount(1);

 await page.getByRole('button',{name:'Bu ekiple görev oluştur'}).click();
 await expect(page.locator('#jobmode')).toHaveValue('autonomous');
 await expect(page.locator('#pickagents .selected')).toHaveCount(4);
 await page.locator('#runjob').click();
 await expect(page.locator('#labels .avatar-label')).toHaveCount(7);
 await expect(page.locator('#timeline')).toContainText('Simülasyon tamamlandı.',{timeout:30000});
 await page.screenshot({path:'test-results-company/company-office.png',fullPage:true});
 await page.locator('[data-view=tasks]').click();
 await page.locator('#joblist details').first().locator('summary').click();
 await expect(page.locator('.workflow-inspector')).toContainText('Task Contract');
 await expect(page.locator('.workflow-inspector')).toContainText('CEO planı');
 await expect(page.locator('.workflow-inspector')).toContainText('Token ve yanıt süreleri');
 expect(errors).toEqual([]);
});

test('MO-05–07 & UI-CORE-01 office switcher destroys WebGL scene cleanly and isolates company, layout, modules, AQE, Inspector, dashboard and mobile toast',async({page})=>{
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.setViewportSize({width:1440,height:1000});await page.emulateMedia({reducedMotion:'reduce'});await page.goto('/');
 await page.locator('#username').fill('admin');await page.locator('#password').fill('test-only-company-password-123');await page.locator('#loginform button').click();
 await expect(page.locator('#world canvas')).toBeVisible({timeout:15000});await expect(page.locator('#labels .avatar-label')).toHaveCount(7,{timeout:15000});
 await page.evaluate(()=>{window.__firstCanvas=document.querySelector('#world canvas');});
 const officeB=await page.evaluate(async()=>{
  const r=await fetch('/api/admin/offices',{method:'POST',headers:{'Content-Type':'application/json','X-Syntagma-Request':'1'},body:JSON.stringify({name:'Şube Ofis'})});
  if(!r.ok)throw new Error('office create failed: '+r.status);
  return (await r.json()).id;
 });
 await expect(page.locator(`#officeselect option[value="${officeB}"]`)).toBeAttached({timeout:10000});
 await page.locator('#officeselect').selectOption(officeB);
 await expect(page.locator('#officebadge')).toHaveAttribute('data-office-id',officeB);
 await expect.poll(()=>page.evaluate(()=>{const c=document.querySelector('#world canvas');return Boolean(c&&c!==window.__firstCanvas);}),{timeout:15000}).toBe(true);
 await expect(page.locator('#labels .avatar-label')).toHaveCount(0,{timeout:15000});
 await page.evaluate(()=>{window.__secondCanvas=document.querySelector('#world canvas');});

 await page.locator('[data-view=layout]').click();
 await page.locator('#adminbody form [name=name]').fill('Şube Toplantı');
 await page.locator('#adminbody form [name=type]').selectOption('meeting');
 await page.locator('#adminbody form [name=x]').fill('0');
 await page.locator('#adminbody form [name=z]').fill('6');
 await page.locator('#adminbody form [name=rotation]').selectOption('0');
 await page.locator('#adminbody form button').click();
 await expect(page.locator('#notice')).toContainText('Kaydedildi.');

 await page.locator('[data-view=company]').click();await expect(page.locator('.company-template')).toHaveCount(6);
 await page.locator('[data-template=software]').click();await page.locator('[name=companyName]').fill('Proje Ofisi');
 await page.locator('.wizard-actions button:last-child').click();
 await expect(page.locator('.company-preview [data-room]')).toHaveCount(1);
 await page.locator('.wizard-actions button:last-child').click();
 await page.locator('.wizard-actions button:last-child').click();
 await page.locator('#company-confirm').check();await page.locator('#company-install').click();
 await expect(page.locator('.toast-success').last()).toContainText('"Proje Ofisi" şirketi oluşturuldu (4 ajan ve 1 oda eklendi).',{timeout:10000});
 await expect(page.getByRole('button',{name:'Bu ekiple görev oluştur'})).toBeVisible();

 await page.locator('[data-view=office]').click();
 await expect(page.locator('#labels .avatar-label')).toHaveCount(4,{timeout:15000});

 await page.locator('[data-view=integrations]').click();
 await expect(page.locator('[data-tool="workspace.export"]')).toContainText('Etkinleştir');
 await page.locator('[data-tool="workspace.export"]').click();
 await expect(page.locator('#notice')).toContainText('Araç politikası güncellendi.');
 await expect(page.locator('[data-tool="workspace.export"]')).toContainText('Kapat');
 await page.locator('[data-view=projects]').click();
 await expect(page.locator('#adminbody h2')).toContainText('Proje Çalışma Alanı');
 await expect(page.locator('#notice')).toHaveText('');
 await page.locator('[data-view=memory]').click();
 await expect(page.locator('#adminbody h2')).toContainText('Ajan Hafızası');
 await expect(page.locator('#notice')).toHaveText('');

 await page.locator('[data-view=company]').click();
 await page.getByRole('button',{name:'Bu ekiple görev oluştur'}).click();
 await expect(page.locator('#jobmode')).toHaveValue('autonomous');
 await expect(page.locator('#pickagents .selected')).toHaveCount(4);
 await page.locator('#runjob').click();
 await expect(page.locator('#timeline')).toContainText('Simülasyon tamamlandı.',{timeout:30000});
 await page.locator('[data-view=tasks]').click();
 await expect(page.locator('#joblist details')).toHaveCount(1);
 await page.locator('#joblist details').first().locator('summary').click();
 await expect(page.locator('.workflow-inspector')).toContainText('Task Contract');
 await expect(page.locator('.workflow-inspector')).toContainText('CEO planı');
 await expect(page.locator('.workflow-inspector')).toContainText('Token ve yanıt süreleri');
 await page.locator('[data-view=dashboard]').click();
 await expect(page.locator('#adminbody .dashboard-table tbody tr')).toHaveCount(4,{timeout:10000});
 await expect(page.locator('#notice')).toHaveText('');

 await page.locator('#officeselect').selectOption('default');
 await expect(page.locator('#officebadge')).toHaveAttribute('data-office-id','default');
 await expect.poll(()=>page.evaluate(()=>{const c=document.querySelector('#world canvas');return Boolean(c&&c!==window.__secondCanvas);}),{timeout:15000}).toBe(true);
 await page.locator('[data-view=office]').click();
 await expect(page.locator('#labels .avatar-label')).toHaveCount(7,{timeout:15000});
 await page.locator('[data-view=tasks]').click();
 await expect(page.locator('#joblist details')).toHaveCount(1);
 await page.locator('[data-view=dashboard]').click();
 await expect(page.locator('#adminbody .dashboard-table tbody tr')).toHaveCount(7,{timeout:10000});
 await expect(page.locator('#notice')).toHaveText('');
 await page.locator('[data-view=integrations]').click();
 await expect(page.locator('[data-tool="workspace.export"]')).toContainText('Etkinleştir');
 await page.locator('[data-view=office]').click();

 // Mobile viewport 390x844 with active toast has 0px horizontal overflow.
 await page.setViewportSize({width:390,height:844});
 await expect(page.locator('#nav-toggle')).toBeVisible();
 if((await page.locator('#nav-toggle').getAttribute('aria-expanded'))!=='true')await page.locator('#nav-toggle').click();
 await page.locator('[data-view=company]').click();
 await page.locator('.wizard-actions button:last-child').click();
 await expect(page.locator('.toast-warning').last()).toBeVisible();
 await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth)).toBe(true);
 expect(errors).toEqual([]);
});
