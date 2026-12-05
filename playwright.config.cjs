const { defineConfig, devices } = require('@playwright/test');
module.exports = defineConfig({
  testDir: './tests', workers: 3, forbidOnly: true, timeout: 60000,
  use: { baseURL: 'http://127.0.0.1:8766', screenshot: 'only-on-failure' },
  projects: [
    { name: 'PC', use: { viewport: { width: 1440, height: 900 } } },
    { name: 'Mobile', use: { ...devices['Pixel 7'] } }
  ],
  webServer: { command: 'npm run dev', url: 'http://127.0.0.1:8766/', reuseExistingServer: true }
});
