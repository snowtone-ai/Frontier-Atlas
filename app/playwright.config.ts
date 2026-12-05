import { defineConfig } from '@playwright/test'

const target=process.env.ATLAS_URL
export default defineConfig({
  testDir:'tests', testMatch:'*.spec.ts', workers:1, timeout:55_000,
  expect:{timeout:8000},
  outputDir:process.env.ATLAS_QA_OUT||'test-results',
  reporter:'list',
  use:{baseURL:target||'http://127.0.0.1:4173',channel:'chrome',viewport:{width:1440,height:900},
    trace:'on',video:'on',screenshot:'only-on-failure'},
  webServer:target?undefined:{command:'npm run preview',port:4173,reuseExistingServer:true,timeout:25000},
})
