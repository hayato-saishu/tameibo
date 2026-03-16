import { test, expect } from '@playwright/test'
import { TestHarnessMonthPage } from './pages/test-harness-month.page'

/**
 * E2E tests for additional test harness scenarios not covered by the
 * existing transaction-*.spec.ts files.
 *
 * Covers:
 *   - All 9 harness scenarios are accessible and render without error
 *   - Scenario indicator shows the correct name in each case
 *   - Switching between scenarios via URL updates the rendered content
 *   - Loading / error / empty states render their respective indicators
 */

const ALL_SCENARIOS = [
  'form-create',
  'form-edit',
  'form-submitting',
  'form-error',
  'list-populated',
  'list-empty',
  'list-loading',
  'list-error',
  'full',
] as const

test.describe('Test harness — all scenarios load without crash', () => {
  for (const scenario of ALL_SCENARIOS) {
    test(`scenario "${scenario}" renders without error`, async ({ page }) => {
      await page.goto(`/test-harness?scenario=${scenario}`)
      const harness = page.getByTestId('test-harness')
      await expect(harness).toBeVisible({ timeout: 10_000 })
      await expect(page.getByTestId('scenario-name')).toHaveText(scenario)
    })
  }
})

test.describe('Test harness — loading state scenario', () => {
  test('list-loading shows "Loading..." text', async ({ page }) => {
    await page.goto('/test-harness?scenario=list-loading')
    await page.getByTestId('test-harness').waitFor({ state: 'visible' })
    await expect(page.getByText('Loading...')).toBeVisible()
  })

  test('list-loading does not render any transaction list items', async ({ page }) => {
    await page.goto('/test-harness?scenario=list-loading')
    await page.getByTestId('test-harness').waitFor({ state: 'visible' })
    await expect(page.getByRole('list', { name: 'Transactions' })).not.toBeVisible()
  })
})

test.describe('Test harness — empty state scenario', () => {
  test('list-empty shows "No transactions" message', async ({ page }) => {
    await page.goto('/test-harness?scenario=list-empty')
    await page.getByTestId('test-harness').waitFor({ state: 'visible' })
    await expect(page.getByText('No transactions')).toBeVisible()
  })

  test('list-empty does not render the transaction list element', async ({ page }) => {
    await page.goto('/test-harness?scenario=list-empty')
    await page.getByTestId('test-harness').waitFor({ state: 'visible' })
    await expect(page.getByRole('list', { name: 'Transactions' })).not.toBeVisible()
  })
})

test.describe('Test harness — error state scenario', () => {
  test('list-error shows the error alert with "Failed to load" text', async ({ page }) => {
    await page.goto('/test-harness?scenario=list-error')
    await page.getByTestId('test-harness').waitFor({ state: 'visible' })

    const alert = page
      .getByRole('region', { name: 'Transaction list' })
      .getByRole('alert')
    await expect(alert).toBeVisible()
    await expect(alert).toContainText('Failed to load transactions')
  })
})

test.describe('Test harness — form-submitting scenario', () => {
  test('all form controls are disabled in submitting state', async ({ page }) => {
    await page.goto('/test-harness?scenario=form-submitting')
    await page.getByTestId('test-harness').waitFor({ state: 'visible' })

    await expect(page.getByRole('combobox', { name: 'Type' })).toBeDisabled()
    await expect(page.getByRole('spinbutton', { name: 'Amount' })).toBeDisabled()
    await expect(page.getByRole('textbox', { name: 'Description' })).toBeDisabled()
    await expect(page.locator('input[name="transaction_date"]')).toBeDisabled()
  })

  test('submit button shows "Saving..." text', async ({ page }) => {
    await page.goto('/test-harness?scenario=form-submitting')
    await page.getByTestId('test-harness').waitFor({ state: 'visible' })
    await expect(page.getByRole('button', { name: 'Saving...' })).toBeVisible()
  })
})

test.describe('Test harness — form-error scenario', () => {
  test('server error is displayed as an alert', async ({ page }) => {
    await page.goto('/test-harness?scenario=form-error')
    await page.getByTestId('test-harness').waitFor({ state: 'visible' })

    const alert = page.getByRole('alert').first()
    await expect(alert).toBeVisible()
    await expect(alert).toContainText('Failed to save')
  })
})

test.describe('Test harness — full interactive scenario extended', () => {
  test('transaction count starts at 3', async ({ page }) => {
    const harness = new TestHarnessMonthPage(page)
    await harness.goto('full')
    expect(await harness.getTransactionCount()).toBe(3)
  })

  test('adding income and expense transactions both appear in list', async ({ page }) => {
    const harness = new TestHarnessMonthPage(page)
    await harness.goto('full')

    // Add expense
    await harness.openCreateForm()
    await harness.fillAndSubmitTransaction({
      type: 'expense',
      amount: '3000',
      description: 'Electricity bill',
      date: '2026-03-20',
    })

    const afterFirst = await harness.getTransactionCount()
    expect(afterFirst).toBe(4)
    expect(await harness.hasTransaction('Electricity bill')).toBe(true)

    // Add income
    await harness.openCreateForm()
    await harness.fillAndSubmitTransaction({
      type: 'income',
      amount: '50000',
      description: 'Side project payment',
      date: '2026-03-21',
    })

    const afterSecond = await harness.getTransactionCount()
    expect(afterSecond).toBe(5)
    expect(await harness.hasTransaction('Side project payment')).toBe(true)
  })

  test('last-action reflects the most recent operation', async ({ page }) => {
    const harness = new TestHarnessMonthPage(page)
    await harness.goto('full')

    await harness.openCreateForm()
    await harness.fillAndSubmitTransaction({
      description: 'Tracking action',
      amount: '100',
    })

    const action = await harness.getLastAction()
    expect(action).toBe('created:Tracking action')
  })

  test('deleting then adding keeps the count correct', async ({ page }) => {
    const harness = new TestHarnessMonthPage(page)
    await harness.goto('full')

    // Delete one
    await page.getByRole('button', { name: 'Delete Grocery shopping' }).click()
    await harness.lastActionResult.waitFor({ state: 'visible', timeout: 5000 })

    const afterDelete = await harness.getTransactionCount()
    expect(afterDelete).toBe(2)

    // Add one back
    await harness.openCreateForm()
    await harness.fillAndSubmitTransaction({
      description: 'Replacement item',
      amount: '500',
    })

    const afterAdd = await harness.getTransactionCount()
    expect(afterAdd).toBe(3)
  })
})
