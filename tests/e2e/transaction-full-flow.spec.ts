import { test, expect } from '@playwright/test'
import { FullFlowPage } from './pages/full-flow.page'

/**
 * E2E tests for the full transaction CRUD flow.
 *
 * The "full" harness scenario mounts TransactionForm and TransactionList
 * together with local state — simulating real application usage without
 * requiring a live Supabase backend.
 *
 * Covers:
 *   - Complete create flow: open form, fill, submit, list updates
 *   - Complete edit flow: click edit, update values, list reflects changes
 *   - Complete delete flow: click delete, item removed from list
 *   - Cancel create: form closes, list unchanged
 *   - Cancel edit: form closes, list unchanged
 */

test.describe('Full transaction CRUD flow', () => {
  let flow: FullFlowPage

  test.beforeEach(async ({ page }) => {
    flow = new FullFlowPage(page)
    await flow.goto()
  })

  test('initial state shows the list with 3 sample transactions and no form', async ({ page }) => {
    const count = await flow.getTransactionCount()
    expect(count).toBe(3)

    // The form should not be visible yet
    await expect(page.getByRole('form', { name: 'Transaction form' })).not.toBeVisible()
  })

  test('"Add Transaction" button opens the create form', async ({ page }) => {
    await flow.openCreateFormButton.click()
    await expect(page.getByRole('form', { name: 'Transaction form' })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Save' })).toBeVisible()
  })

  test('creating a transaction adds it to the list', async () => {
    await flow.openCreateForm()
    await flow.createTransaction({
      type: 'expense',
      amount: '800',
      description: 'Lunch at restaurant',
      date: '2026-03-14',
    })

    const lastAction = await flow.getLastAction()
    expect(lastAction).toBe('created:Lunch at restaurant')

    const count = await flow.getTransactionCount()
    expect(count).toBe(4)

    const hasNew = await flow.hasTransaction('Lunch at restaurant')
    expect(hasNew).toBe(true)
  })

  test('creating an income transaction adds it with correct type', async ({ page }) => {
    await flow.openCreateForm()
    await flow.createTransaction({
      type: 'income',
      amount: '50000',
      description: 'Bonus payment',
      date: '2026-03-20',
    })

    const lastAction = await flow.getLastAction()
    expect(lastAction).toBe('created:Bonus payment')

    const listEl = page.getByRole('list', { name: 'Transactions' })
    await expect(listEl).toContainText('income')
    await expect(listEl).toContainText('Bonus payment')
  })

  test('form closes after successful creation and "Add Transaction" button reappears', async ({ page }) => {
    await flow.openCreateForm()
    await flow.createTransaction({ description: 'Quick test' })

    // Form should be hidden
    await expect(page.getByRole('form', { name: 'Transaction form' })).not.toBeVisible()
    // Button should reappear
    await expect(flow.openCreateFormButton).toBeVisible()
  })

  test('editing a transaction updates the list', async () => {
    const initialCount = await flow.getTransactionCount()

    await flow.editTransaction('Grocery shopping', {
      amount: '2000',
      description: 'Supermarket run',
    })

    const lastAction = await flow.getLastAction()
    expect(lastAction).toBe('updated:Supermarket run')

    // Item count stays the same after an edit
    const afterCount = await flow.getTransactionCount()
    expect(afterCount).toBe(initialCount)

    const hasUpdated = await flow.hasTransaction('Supermarket run')
    expect(hasUpdated).toBe(true)
  })

  test('editing opens form pre-filled with existing values', async ({ page }) => {
    await page.getByRole('button', { name: 'Edit Grocery shopping' }).click()
    await page.getByRole('form', { name: 'Transaction form' }).waitFor({ state: 'visible' })

    await expect(page.getByRole('spinbutton', { name: 'Amount' })).toHaveValue('1200')
    await expect(page.getByRole('textbox', { name: 'Description' })).toHaveValue('Grocery shopping')
    await expect(page.getByRole('button', { name: 'Update' })).toBeVisible()
  })

  test('deleting a transaction removes it from the list', async () => {
    const initialCount = await flow.getTransactionCount()

    await flow.deleteTransaction('Coffee and snacks')

    const lastAction = await flow.getLastAction()
    expect(lastAction).toMatch(/^deleted:/)

    const afterCount = await flow.getTransactionCount()
    expect(afterCount).toBe(initialCount - 1)

    const stillVisible = await flow.hasTransaction('Coffee and snacks')
    expect(stillVisible).toBe(false)
  })

  test('deleting all transactions shows empty state', async () => {
    await flow.deleteTransaction('Grocery shopping')
    await flow.deleteTransaction('Monthly salary')
    await flow.deleteTransaction('Coffee and snacks')

    await expect(flow.page.getByText('No transactions')).toBeVisible()
  })

  test('cancel on create form closes form without adding transaction', async ({ page }) => {
    const initialCount = await flow.getTransactionCount()

    await flow.openCreateForm()
    await page.getByRole('textbox', { name: 'Description' }).fill('Will be cancelled')
    await page.getByRole('button', { name: 'Cancel' }).click()

    // Form closes
    await expect(page.getByRole('form', { name: 'Transaction form' })).not.toBeVisible()

    // List unchanged
    const afterCount = await flow.getTransactionCount()
    expect(afterCount).toBe(initialCount)

    const hasCancelled = await flow.hasTransaction('Will be cancelled')
    expect(hasCancelled).toBe(false)
  })

  test('cancel on edit form closes form without changing transaction', async ({ page }) => {
    await page.getByRole('button', { name: 'Edit Monthly salary' }).click()
    await page.getByRole('form', { name: 'Transaction form' }).waitFor({ state: 'visible' })

    // Modify but then cancel
    await page.getByRole('spinbutton', { name: 'Amount' }).fill('999')
    await page.getByRole('button', { name: 'Cancel' }).click()

    // Form closes
    await expect(page.getByRole('form', { name: 'Transaction form' })).not.toBeVisible()

    // Original data still present
    const hasOriginal = await flow.hasTransaction('Monthly salary')
    expect(hasOriginal).toBe(true)
  })

  test('validation prevents creation with invalid data', async ({ page }) => {
    await flow.openCreateForm()

    // Submit without filling anything
    await page.getByRole('button', { name: 'Save' }).click()

    // Form should still be visible (not submitted)
    await expect(page.getByRole('form', { name: 'Transaction form' })).toBeVisible()

    // Alert errors should appear
    const alerts = page.getByRole('alert')
    await expect(alerts.first()).toBeVisible()

    // List count must not change
    const count = await flow.getTransactionCount()
    expect(count).toBe(3)
  })
})

test.describe('Transaction CRUD — accessibility checks', () => {
  test('transaction list section has proper ARIA landmark', async ({ page }) => {
    const flow = new FullFlowPage(page)
    await flow.goto()
    await expect(page.getByRole('region', { name: 'Transaction list' })).toBeVisible()
  })

  test('transaction form has accessible form role', async ({ page }) => {
    const flow = new FullFlowPage(page)
    await flow.goto()
    await flow.openCreateForm()
    await expect(page.getByRole('form', { name: 'Transaction form' })).toBeVisible()
  })

  test('edit buttons include description in their accessible name', async ({ page }) => {
    const flow = new FullFlowPage(page)
    await flow.goto()
    await expect(page.getByRole('button', { name: 'Edit Grocery shopping' })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Edit Monthly salary' })).toBeVisible()
  })

  test('delete buttons include description in their accessible name', async ({ page }) => {
    const flow = new FullFlowPage(page)
    await flow.goto()
    await expect(page.getByRole('button', { name: 'Delete Coffee and snacks' })).toBeVisible()
  })
})
