const { defineConfig, devices } = require('@playwright/test');

const localTLS = process.env.SITE_DIST_HTTPS === '1' && !process.env.SITE_TEST_URL;
const baseURL = process.env.SITE_TEST_URL || (localTLS ? 'https://127.0.0.1:8788' : process.env.SITE_DIST ? 'http://127.0.0.1:8787' : 'http://127.0.0.1:8766');
const projects = ['chromium', 'webkit'].flatMap(browserName =>
  ['pc', 'mobile'].map(size => ({
    name: browserName + '-' + size,
    testIgnore: browserName === 'chromium' && size === 'pc' ? [] : ['**/outgoing.spec.cjs'],
    use: {
      ...(size === 'pc' ? {viewport: {width: 1440, height: 900}} :
        devices[browserName === 'webkit' ? 'iPhone 13' : 'Pixel 7']),
      browserName,
      ...(browserName === "chromium" ? {channel: "chromium"} : {}),
      deviceScaleFactor: 1
    }
  }))
);

module.exports = defineConfig({
  testDir: './tests', workers: 4, forbidOnly: true, timeout: 90000,
  outputDir: '.verification/results',
  reporter: [['list'], ['html', {outputFolder: '.verification/report', open: 'never'}]],
  snapshotPathTemplate: '{testDir}/baselines/{projectName}/{arg}{ext}',
  updateSnapshots: 'none',
  use: {baseURL, ignoreHTTPSErrors: localTLS, screenshot: 'only-on-failure'},
  projects,
  webServer: process.env.SITE_TEST_URL ? undefined : {command: localTLS ? 'npx --no-install wrangler dev --local --ip 127.0.0.1 --port 8788 --local-protocol https' : process.env.SITE_DIST ? 'npx --no-install wrangler dev --local --ip 127.0.0.1 --port 8787' : 'npm run dev', url: baseURL, ignoreHTTPSErrors: localTLS, reuseExistingServer: true}
});
