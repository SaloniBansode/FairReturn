import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: './e2e',
  use: {
    baseURL: 'http://127.0.0.1:4173',
    headless: true,
  },
  reporter: [
    ['list'],
    ['html', { outputFolder: 'playwright-report', open: 'never' }],
    ['json', { outputFile: 'playwright-report/results.json' }],
  ],
  projects: [
    {
      name: 'mocked',
      testMatch: '**/*.mock.spec.js',
    },
    {
      name: 'real-readonly',
      testMatch: '**/*.real.spec.js',
    },
  ],
  webServer: {
    command: 'npm run dev --workspace frontend -- --host 127.0.0.1 --port 4173 --strictPort',
    url: 'http://127.0.0.1:4173',
    reuseExistingServer: !process.env.CI,
    timeout: 30_000,
  },
})
