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
