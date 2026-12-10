import {defineConfig,devices} from '@playwright/test';

export default defineConfig({
 testDir:'./tests/e2e',
 timeout:20000,
 expect:{timeout:6000},
 fullyParallel:false,
 retries:process.env.CI?1:0,
 reporter:process.env.CI?[['list'],['html',{open:'never',outputFolder:'playwright-report'}]]:'list',
 use:{
  baseURL:'http://127.0.0.1:4179',
  trace:'retain-on-failure',
  screenshot:'only-on-failure',
  video:'off'
 },
 projects:[
  {name:'desktop-chromium',use:{...devices['Desktop Chrome']}},
  {name:'android-chromium',use:{...devices['Pixel 7'],browserName:'chromium'}}
 ],
 webServer:{
  command:'python3 -m http.server 4179 --bind 127.0.0.1',
  url:'http://127.0.0.1:4179/ai-core/demo.html',
  timeout:30000,
  reuseExistingServer:!process.env.CI
 }
});
