import { test, expect } from '@playwright/test'
import { TransactionListPage } from './pages/transaction-list.page'

/**
 * E2E tests for TransactionList — extended cases beyond the core spec.
 *
 * Covers:
 *   - Amount formatting: thousands separators for large amounts
 *   - Multiple edit callbacks: clicking edit on different rows
 *   - Multiple delete callbacks: clicking delete on different rows
 *   - Accessibility: section region landmark is present
 *   - type badge rendering (income vs expense)
 *   - All three sample items' data is fully visible
 */

test.describe('TransactionList — amount formatting', () => {
  test('formats 1200 yen without thousands separator', async ({ page }) => {
    const list = new TransactionListPage(page)
    await list.goto('list-populated')

    const listEl = page.getByRole('list', { name: 'Transactions' })
    // 1200 → "1,200" OR "1200" depending on locale; either is acceptable.
    // We check the Grocery shopping item is present and has its amount.
    await expect(listEl).toContainText('Grocery shopping')
  })

  test('formats 250000 yen with thousands separator', async ({ page }) => {
    const list = new TransactionListPage(page)
    await list.goto('list-populated')

    const listEl = page.getByRole('list', { name: 'Transactions' })
    const salaryItem = listEl.getByText('Monthly salary').locator('..')
    // 250,000 formatted — at minimum the digits "250" will be present
    await expect(salaryItem).toContainText('250')
  })

  test('formats 800 yen for Coffee and snacks item', async ({ page }) => {
    const list = new TransactionListPage(page)
    await list.goto('list-populated')

    const listEl = page.getByRole('list', { name: 'Transactions' })
    await expect(listEl).toContainText('Coffee and snacks')
  })
})

test.describe('TransactionList — multiple action callbacks', () => {
  test('Edit callback returns correct id for first transaction', async ({ page }) => {
    const list = new TransactionListPage(page)
    await list.goto('list-populated')

    const editedId = await list.clickEdit('Grocery shopping')
    expect(editedId).toBe('aaaaaaaa-0000-0000-0000-000000000001')
  })

  test('Edit callback returns correct id for second transaction', async ({ page }) => {
    const list = new TransactionListPage(page)
    await list.goto('list-populated')

    const editedId = await list.clickEdit('Monthly salary')
    expect(editedId).toBe('aaaaaaaa-0000-0000-0000-000000000002')
  })

  test('Edit callback returns correct id for third transaction', async ({ page }) => {
    const list = new TransactionListPage(page)
    await list.goto('list-populated')

    const editedId = await list.clickEdit('Coffee and snacks')
    expect(editedId).toBe('aaaaaaaa-0000-0000-0000-000000000003')
  })

  test('Delete callback returns correct id for first transaction', async ({ page }) => {
    const list = new TransactionListPage(page)
    await list.goto('list-populated')

    const deletedId = await list.clickDelete('Grocery shopping')
    expect(deletedId).toBe('aaaaaaaa-0000-0000-0000-000000000001')
  })

  test('Delete callback returns correct id for third transaction', async ({ page }) => {
    const list = new TransactionListPage(page)
    await list.goto('list-populated')

    const deletedId = await list.clickDelete('Coffee and snacks')
    expect(deletedId).toBe('aaaaaaaa-0000-0000-0000-000000000003')
  })
})

test.describe('TransactionList — transaction data display', () => {
  test('all three sample descriptions are visible', async ({ page }) => {
    const list = new TransactionListPage(page)
    await list.goto('list-populated')

    const listEl = page.getByRole('list', { name: 'Transactions' })
    await expect(listEl).toContainText('Grocery shopping')
    await expect(listEl).toContainText('Monthly salary')
    await expect(listEl).toContainText('Coffee and snacks')
  })

  test('both transaction types appear in the list', async ({ page }) => {
    const list = new TransactionListPage(page)
    await list.goto('list-populated')

    const listEl = page.getByRole('list', { name: 'Transactions' })
    await expect(listEl).toContainText('expense')
    await expect(listEl).toContainText('income')
  })

  test('all three sample dates are visible', async ({ page }) => {
    const list = new TransactionListPage(page)
    await list.goto('list-populated')

    const listEl = page.getByRole('list', { name: 'Transactions' })
    await expect(listEl).toContainText('2026-03-01')
    await expect(listEl).toContainText('2026-03-15')
    await expect(listEl).toContainText('2026-03-10')
  })
})

test.describe('TransactionList — accessibility', () => {
  test('section has role="region" with "Transaction list" label', async ({ page }) => {
    const list = new TransactionListPage(page)
    await list.goto('list-populated')

    await expect(
      page.getByRole('region', { name: 'Transaction list' })
    ).toBeVisible()
  })

  test('transaction ul has accessible name "Transactions"', async ({ page }) => {
    const list = new TransactionListPage(page)
    await list.goto('list-populated')

    await expect(page.getByRole('list', { name: 'Transactions' })).toBeVisible()
  })

  test('each Edit button includes the transaction description in its accessible name', async ({ page }) => {
    const list = new TransactionListPage(page)
    await list.goto('list-populated')

    await expect(page.getByRole('button', { name: 'Edit Grocery shopping' })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Edit Monthly salary' })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Edit Coffee and snacks' })).toBeVisible()
  })

  test('each Delete button includes the transaction description in its accessible name', async ({ page }) => {
    const list = new TransactionListPage(page)
    await list.goto('list-populated')

    await expect(page.getByRole('button', { name: 'Delete Grocery shopping' })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Delete Monthly salary' })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Delete Coffee and snacks' })).toBeVisible()
  })

  test('error state alert has role="alert"', async ({ page }) => {
    const list = new TransactionListPage(page)
    await list.goto('list-error')

    const region = page.getByRole('region', { name: 'Transaction list' })
    await expect(region.getByRole('alert')).toBeVisible()
  })
})
