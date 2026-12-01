const {test,expect}=require('@playwright/test');const {readFile}=require('node:fs/promises');const {createHash}=require('node:crypto');
test('workspace opt-in, tool policy and real TXT download',async({page})=>{
 const errors=[];page.on('pageerror',e=>errors.push(e.message));await page.setViewportSize({width:1440,height:1000});await page.emulateMedia({reducedMotion:'reduce'});await page.goto('/');
 await page.locator('#username').fill('admin');await page.locator('#password').fill('test-only-workspace-password-123');await page.locator('#loginform button').click();await expect(page.locator('#labels .avatar-label')).toHaveCount(3);
 await page.locator('[data-view=integrations]').click();await expect(page.locator('[data-tool="workspace.export"]')).toHaveText('Etkinleştir');
 await page.locator('[data-tool="workspace.export"]').click();await expect(page.locator('[data-tool="workspace.export"]')).toHaveText('Kapat');await page.screenshot({path:'test-results-integration/integration-hub.png',fullPage:true});
 await page.locator('[data-view=tasks]').click();await page.locator('#jobtitle').fill('Türkçe rapor');await page.locator('#pickagents button').filter({hasText:'Atlas'}).click();await page.locator('#exportfile').check();await page.locator('#runjob').click();await expect(page.locator('#timeline')).toContainText('Dosya üretildi');
 await page.locator('[data-view=workspace]').click();await expect(page.locator('.artifact-download')).toHaveCount(1);await page.screenshot({path:'test-results-integration/workspace.png',fullPage:true});
 const [download]=await Promise.all([page.waitForEvent('download'),page.locator('.artifact-download').click()]);expect(download.suggestedFilename()).toMatch(/^syntagma-[a-f0-9-]+\.txt$/);const bytes=await readFile(await download.path());expect(bytes.toString()).toContain('SİMÜLASYON');expect(await page.locator('.artifact-hash').innerText()).toContain(createHash('sha256').update(bytes).digest('hex'));expect(errors).toEqual([]);
});
