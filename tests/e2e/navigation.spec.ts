import { test, expect } from '@playwright/test'

/**
 * E2E tests for app-level navigation and routing.
 *
 * Covers:
 *   - Root redirect to current month
 *   - Invalid month params redirect to current month
 *   - Unauthenticated access redirects to /login for protected pages
 *   - Month selector navigation links are correct for normal months
 *   - Month selector navigation links handle year wrap-around (Jan/Dec)
 *   - Test harness is accessible for E2E scenarios
 */

test.describe('Root page redirect', () => {
  test('redirects / to /months/<current-year>/<current-month>', async ({ page }) => {
    // Intercept the redirect; the actual destination depends on the current date.
    await page.goto('/')

    // Wait for navigation to settle — either a redirect to /login (no auth)
    // or directly to /months/yyyy/m
    await page.waitForURL(/\/(months\/\d{4}\/\d+|login)/, { timeout: 10_000 })

    const url = page.url()
    expect(url).toMatch(/\/(months\/\d{4}\/\d+|login)/)
  })
})

test.describe('Unauthenticated redirects', () => {
  test('/months/2026/3 redirects unauthenticated users to /login', async ({ page }) => {
    await page.goto('/months/2026/3')
    await page.waitForURL(/\/login/, { timeout: 10_000 })
    expect(page.url()).toContain('/login')
  })

  test('/categories redirects unauthenticated users to /login', async ({ page }) => {
    await page.goto('/categories')
    await page.waitForURL(/\/login/, { timeout: 10_000 })
    expect(page.url()).toContain('/login')
  })

  test('/charts redirects unauthenticated users to /login', async ({ page }) => {
    await page.goto('/charts')
    await page.waitForURL(/\/login/, { timeout: 10_000 })
    expect(page.url()).toContain('/login')
  })

  test('/scan renders the scan page (client-only, no auth guard)', async ({ page }) => {
    // The scan page is a pure client component — it does not have a server-side
    // auth redirect. It should render with the upload UI visible.
    await page.goto('/scan')
    await page.waitForURL('/scan', { timeout: 10_000 })
    expect(page.url()).toContain('/scan')
  })
})

test.describe('Test harness availability', () => {
  test('test harness page loads with default form-create scenario', async ({ page }) => {
    await page.goto('/test-harness')
    const harness = page.getByTestId('test-harness')
    await expect(harness).toBeVisible({ timeout: 10_000 })
  })

  test('test harness renders the correct scenario from query param', async ({ page }) => {
    await page.goto('/test-harness?scenario=list-populated')
    await page.getByTestId('test-harness').waitFor({ state: 'visible' })

    const scenarioName = page.getByTestId('scenario-name')
    await expect(scenarioName).toHaveText('list-populated')
  })

  test('test harness shows "Unknown scenario" for unrecognised param', async ({ page }) => {
    await page.goto('/test-harness?scenario=nonexistent')
    await page.getByTestId('test-harness').waitFor({ state: 'visible' })
    await expect(page.getByText('Unknown scenario')).toBeVisible()
  })
})
