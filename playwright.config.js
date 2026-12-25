const { defineConfig, devices } = require('@playwright/test');

module.exports = defineConfig({
  testDir: './tests/e2e',
  projects: [
    {
      name: 'Desktop Edge',
      // Edge ships with Windows, so no `playwright install` download is needed.
      use: { ...devices['Desktop Edge'], channel: 'msedge' },
    },
  ],
});
