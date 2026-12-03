const {test,expect}=require('@playwright/test');
test('company template preview, explicit installation and autonomous preset',async({page})=>{
 const errors=[];page.on('pageerror',e=>errors.push(e.message));await page.setViewportSize({width:1440,height:1000});await page.emulateMedia({reducedMotion:'reduce'});await page.goto('/');
 await page.locator('#username').fill('admin');await page.locator('#password').fill('test-only-company-password-123');await page.locator('#loginform button').click();await expect(page.locator('#world canvas')).toBeVisible({timeout:15000});await expect(page.locator('#labels .avatar-label')).toHaveCount(3,{timeout:15000});
 await page.locator('[data-view=company]').click();await expect(page.locator('.company-template')).toHaveCount(6);
 await page.locator('[data-template=technical]').click();await page.locator('[name=companyName]').fill('Proje Ofisi');await page.getByRole('button',{name:'Yerleşimi önizle'}).click();
 await expect(page.locator('#company-install')).toBeDisabled();await expect(page.locator('.company-preview [data-room]')).toHaveCount(1);
 await page.screenshot({path:'test-results-company/company-preview.png',fullPage:true});
 await page.locator('#company-confirm').check();await page.locator('#company-install').click();
 await expect(page.getByRole('button',{name:'Bu ekiple görev oluştur'})).toBeVisible();
 await page.screenshot({path:'test-results-company/company-installed.png',fullPage:true});
 await page.getByRole('button',{name:'Bu ekiple görev oluştur'}).click();await expect(page.locator('#jobmode')).toHaveValue('autonomous');await expect(page.locator('#pickagents .selected')).toHaveCount(4);
 await page.locator('#runjob').click();await expect(page.locator('#labels .avatar-label')).toHaveCount(7);await expect(page.locator('#timeline')).toContainText('Simülasyon tamamlandı.',{timeout:30000});await page.screenshot({path:'test-results-company/company-office.png',fullPage:true});
 await page.locator('[data-view=tasks]').click();await page.locator('#joblist details').first().locator('summary').click();await expect(page.locator('.workflow-inspector')).toContainText('Task Contract');await expect(page.locator('.workflow-inspector')).toContainText('CEO planı');await expect(page.locator('.workflow-inspector')).toContainText('Token ve yanıt süreleri');
 expect(errors).toEqual([]);
});
test('MO-05–07 office switcher destroys WebGL scene cleanly and isolates company, layout, modules, AQE, Inspector and dashboard across offices',async({page})=>{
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
 await page.getByRole('button',{name:'Yerleşimi önizle'}).click();
 await expect(page.locator('#company-install')).toBeDisabled();await expect(page.locator('.company-preview [data-room]')).toHaveCount(1);
 await page.locator('#company-confirm').check();await page.locator('#company-install').click();
 await expect(page.getByRole('button',{name:'Bu ekiple görev oluştur'})).toBeVisible();

 await page.locator('[data-view=office]').click();
 await expect(page.locator('#labels .avatar-label')).toHaveCount(4,{timeout:15000});

 await page.locator('[data-view=integrations]').click();
 await expect(page.locator('[data-tool="workspace.export"]')).toContainText('Etkinleştir');
 await page.locator('[data-tool="workspace.export"]').click();
 await expect(page.locator('#notice')).toContainText('Araç politikası güncellendi.');
 await expect(page.locator('[data-tool="workspace.export"]')).toContainText('Kapat');
 await page.locator('[data-view=projects]').click();
 await expect(page.locator('#adminbody h2')).toContainText('Project Workspace');
 await expect(page.locator('#notice')).toHaveText('');
 await page.locator('[data-view=memory]').click();
 await expect(page.locator('#adminbody h2')).toContainText('Agent Memory');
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

 await page.setViewportSize({width:390,height:844});
 await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth)).toBe(true);
 expect(errors).toEqual([]);
});
