const {defineConfig}=require('@playwright/test');
module.exports=defineConfig({testDir:'./e2e',testMatch:'office.browser.cjs',workers:1,use:{baseURL:'http://127.0.0.1:4173',browserName:'chromium',screenshot:'only-on-failure'},webServer:{command:'node src/server.mjs',url:'http://127.0.0.1:4173/health',reuseExistingServer:false,env:{ENABLE_LIVE:'0',PORT:'4173'}}});
