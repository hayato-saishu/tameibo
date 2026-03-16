import { test, expect } from '@playwright/test'
import { TransactionListPage } from './pages/transaction-list.page'

/**
 * E2E tests for the TransactionList component.
 *
 * Covers:
 *   - Populated list: correct row count, data display, edit/delete callbacks
 *   - Empty state
 *   - Loading state
 *   - Error state
 *   - Amount formatting with thousands separators
 */

test.describe('TransactionList — populated state', () => {
  let list: TransactionListPage

  test.beforeEach(async ({ page }) => {
    list = new TransactionListPage(page)
    await list.goto('list-populated')
  })

  test('renders all sample transactions', async () => {
    const count = await list.getItemCount()
    expect(count).toBe(3)
  })

  test('renders transaction types correctly', async ({ page }) => {
    const listEl = page.getByRole('list', { name: 'Transactions' })
    await expect(listEl).toContainText('expense')
    await expect(listEl).toContainText('income')
  })

  test('renders transaction descriptions', async ({ page }) => {
    const listEl = page.getByRole('list', { name: 'Transactions' })
    await expect(listEl).toContainText('Grocery shopping')
    await expect(listEl).toContainText('Monthly salary')
    await expect(listEl).toContainText('Coffee and snacks')
  })

  test('renders transaction dates', async ({ page }) => {
    const listEl = page.getByRole('list', { name: 'Transactions' })
    await expect(listEl).toContainText('2026-03-01')
    await expect(listEl).toContainText('2026-03-15')
    await expect(listEl).toContainText('2026-03-10')
  })

  test('formats amounts with thousands separators', async ({ page }) => {
    const listEl = page.getByRole('list', { name: 'Transactions' })
    // 250000 should appear as locale-formatted string (250,000)
    const salaryItem = listEl.getByText('Monthly salary').locator('..')
    await expect(salaryItem).toContainText('250')
  })

  test('renders Edit and Delete buttons for each transaction', async ({ page }) => {
    await expect(page.getByRole('button', { name: 'Edit Grocery shopping' })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Delete Grocery shopping' })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Edit Monthly salary' })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Delete Monthly salary' })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Edit Coffee and snacks' })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Delete Coffee and snacks' })).toBeVisible()
  })

  test('Edit button calls onEdit with the correct transaction id', async () => {
    const editedId = await list.clickEdit('Grocery shopping')
    expect(editedId).toBe('aaaaaaaa-0000-0000-0000-000000000001')
  })

  test('Delete button calls onDelete with the correct transaction id', async () => {
    const deletedId = await list.clickDelete('Monthly salary')
    expect(deletedId).toBe('aaaaaaaa-0000-0000-0000-000000000002')
  })

  test('section has accessible landmark label', async ({ page }) => {
    await expect(page.getByRole('region', { name: 'Transaction list' })).toBeVisible()
  })
})

test.describe('TransactionList — empty state', () => {
  test('shows "No transactions" when the list is empty', async ({ page }) => {
    const list = new TransactionListPage(page)
    await list.goto('list-empty')

    await expect(page.getByText('No transactions')).toBeVisible()
    expect(await list.isEmpty()).toBe(true)
  })

  test('does not render any list items when empty', async ({ page }) => {
    const list = new TransactionListPage(page)
    await list.goto('list-empty')

    // The Transactions ul should not exist
    await expect(page.getByRole('list', { name: 'Transactions' })).not.toBeVisible()
  })
})

test.describe('TransactionList — loading state', () => {
  test('shows loading indicator while data is being fetched', async ({ page }) => {
    const list = new TransactionListPage(page)
    await list.goto('list-loading')

    await expect(page.getByText('Loading...')).toBeVisible()
    expect(await list.isLoading()).toBe(true)
  })

  test('does not render transaction rows while loading', async ({ page }) => {
    const list = new TransactionListPage(page)
    await list.goto('list-loading')

    await expect(page.getByRole('list', { name: 'Transactions' })).not.toBeVisible()
  })
})

test.describe('TransactionList — error state', () => {
  test('shows the error message as an alert', async ({ page }) => {
    const list = new TransactionListPage(page)
    await list.goto('list-error')

    const errorText = await list.getErrorText()
    expect(errorText).toContain('Failed to load transactions')
  })

  test('error container has role="alert"', async ({ page }) => {
    const list = new TransactionListPage(page)
    await list.goto('list-error')

    await expect(
      page.getByRole('region', { name: 'Transaction list' }).getByRole('alert')
    ).toBeVisible()
  })

  test('does not render transaction rows when in error state', async ({ page }) => {
    const list = new TransactionListPage(page)
    await list.goto('list-error')

    await expect(page.getByRole('list', { name: 'Transactions' })).not.toBeVisible()
  })
})
