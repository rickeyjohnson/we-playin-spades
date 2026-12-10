import { defineConfig } from '@playwright/test';

// Runs against the production build, where the service worker exists.
export default defineConfig({
  testDir: 'tests/e2e-pwa',
  use: { baseURL: 'http://localhost:4173', viewport: { width: 390, height: 844 } },
  webServer: { command: 'npm run build && npm run preview -- --port 4173 --strictPort', port: 4173, reuseExistingServer: false, timeout: 120000 },
});
