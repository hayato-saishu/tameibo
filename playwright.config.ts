import { defineConfig, devices } from '@playwright/test'

/**
 * Playwright configuration for tameibo E2E tests.
 *
 * Tests run against the local Next.js dev server. The webServer block starts
 * the server automatically before the test run and stops it afterward.
 *
 * Trace is captured on first retry to aid debugging without slowing down the
 * happy path.
 */
export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: [
    ['html', { outputFolder: 'playwright-report', open: 'never' }],
    ['junit', { outputFile: 'test-results/junit.xml' }],
    ['list'],
  ],
  use: {
    baseURL: 'http://localhost:3000',
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
  outputDir: 'test-results/',
  webServer: {
    command: 'npm run dev',
    // Use /test-harness as the readiness URL — it returns 200 immediately.
    // The root / redirects (307) which would cause Playwright to time out.
    url: 'http://localhost:3000/test-harness',
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
})
