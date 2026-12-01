const {test,expect}=require('@playwright/test');
test('project creation, dependent Kanban and demo acceptance',async({page})=>{
 const errors=[];page.on('pageerror',e=>errors.push(e.message));await page.setViewportSize({width:1440,height:1000});await page.emulateMedia({reducedMotion:'reduce'});await page.goto('/');
 await page.locator('#username').fill('admin');await page.locator('#password').fill('test-only-project-password-123');await page.locator('#loginform button').click();await expect(page.locator('#labels .avatar-label')).toHaveCount(3);
 await page.locator('[data-view=projects]').click();await page.getByLabel('Proje adı',{exact:true}).fill('Test Project');await page.locator('.project-panel [data-id=atlas]').click();await page.getByRole('button',{name:'Proje oluştur'}).click();await expect(page.locator('.project-panel h2').filter({hasText:'Test Project'})).toBeVisible();
 await page.getByLabel('Görev adı',{exact:true}).fill('Design');await page.getByRole('button',{name:'Görev ekle'}).click();await expect(page.locator('.project-task')).toHaveCount(1);
 await page.getByLabel('Görev adı',{exact:true}).fill('Build');await page.getByLabel('Bağımlılıklar (mevcut görevler)').selectOption({label:'Design'});await page.getByRole('button',{name:'Görev ekle'}).click();await expect(page.locator('.project-task')).toHaveCount(2);
 await page.locator('.project-task').filter({hasText:'Design'}).getByRole('button',{name:'Başlat',exact:true}).click();
 await expect.poll(async()=>{await page.getByRole('button',{name:'Panoyu yenile'}).click();return page.getByRole('button',{name:'Demo teslimini kabul et'}).count();}).toBe(1);
 page.once('dialog',d=>d.accept());await page.getByRole('button',{name:'Demo teslimini kabul et'}).click();await expect(page.locator('.project-column').filter({has:page.getByRole('heading',{name:'Kabul edildi · 1'})}).locator('.project-task')).toHaveCount(1);
 await expect(page.locator('.project-task').filter({hasText:'Build'}).getByRole('button',{name:'Başlat',exact:true})).toBeVisible();await page.screenshot({path:'test-results-project/kanban.png',fullPage:true});expect(errors).toEqual([]);
});
