import { test, expect } from '@playwright/test'
import { TransactionFormPage } from './pages/transaction-form.page'

/**
 * E2E tests for the TransactionForm component.
 *
 * Tests are grouped by scenario and cover:
 *   - Happy path creation with all valid inputs
 *   - Happy path editing with pre-filled initial values
 *   - Client-side validation: required fields, invalid values, boundary values
 *   - Submitting state: disabled fields and button
 *   - Server error display
 *   - Cancel callback
 */

test.describe('TransactionForm — create mode', () => {
  let form: TransactionFormPage

  test.beforeEach(async ({ page }) => {
    form = new TransactionFormPage(page)
    await form.goto('form-create')
  })

  test('renders the form with default values', async () => {
    await expect(form.typeSelect).toBeVisible()
    await expect(form.amountInput).toBeVisible()
    await expect(form.descriptionInput).toBeVisible()
    await expect(form.dateInput).toBeVisible()
    await expect(form.submitButton).toBeVisible()
    await expect(form.cancelButton).toBeVisible()

    // Default type is 'expense'
    await expect(form.typeSelect).toHaveValue('expense')
    // Amount and description are empty
    await expect(form.amountInput).toHaveValue('')
    await expect(form.descriptionInput).toHaveValue('')
  })

  test('submit button shows "Save" label in create mode', async () => {
    await expect(form.submitButton).toHaveText('Save')
  })

  test('happy path: expense creation submits correct values', async () => {
    await form.fillValidForm({
      type: 'expense',
      amount: '3500',
      description: 'Train commute',
      date: '2026-03-10',
    })

    const result = await form.submitAndWaitForResult()

    expect(result.type).toBe('expense')
    expect(result.amount).toBe(3500)
    expect(result.description).toBe('Train commute')
    expect(result.transaction_date).toBe('2026-03-10')
  })

  test('happy path: income creation submits correct values', async () => {
    await form.fillValidForm({
      type: 'income',
      amount: '120000',
      description: 'Freelance payment',
      date: '2026-03-01',
    })

    const result = await form.submitAndWaitForResult()

    expect(result.type).toBe('income')
    expect(result.amount).toBe(120000)
    expect(result.description).toBe('Freelance payment')
    expect(result.transaction_date).toBe('2026-03-01')
  })

  test('validation: shows error when amount is empty', async () => {
    await form.descriptionInput.fill('Some expense')
    await form.dateInput.fill('2026-03-15')
    await form.submitButton.click()

    const alerts = await form.getAllAlertTexts()
    expect(alerts.some((t) => t.toLowerCase().includes('amount'))).toBe(true)
  })

  test('validation: shows error when description is empty', async () => {
    await form.amountInput.fill('1000')
    await form.dateInput.fill('2026-03-15')
    await form.submitButton.click()

    const alerts = await form.getAllAlertTexts()
    expect(alerts.some((t) => t.toLowerCase().includes('description'))).toBe(true)
  })

  test('validation: shows error when date is empty', async () => {
    await form.amountInput.fill('1000')
    await form.descriptionInput.fill('Test')
    await form.submitButton.click()

    const alerts = await form.getAllAlertTexts()
    expect(alerts.some((t) => t.toLowerCase().includes('date'))).toBe(true)
  })

  test('validation: shows error for zero amount', async () => {
    await form.amountInput.fill('0')
    await form.descriptionInput.fill('Test')
    await form.dateInput.fill('2026-03-15')
    await form.submitButton.click()

    const alerts = await form.getAllAlertTexts()
    expect(alerts.some((t) => t.toLowerCase().includes('amount'))).toBe(true)
  })

  test('validation: shows error for amount exceeding max', async () => {
    await form.amountInput.fill('1000000000')
    await form.descriptionInput.fill('Test')
    await form.dateInput.fill('2026-03-15')
    await form.submitButton.click()

    const alerts = await form.getAllAlertTexts()
    expect(alerts.some((t) => t.toLowerCase().includes('amount'))).toBe(true)
  })

  test('validation: accepts boundary amount of 1', async () => {
    await form.fillValidForm({ amount: '1', description: 'Minimum', date: '2026-03-15' })
    const result = await form.submitAndWaitForResult()
    expect(result.amount).toBe(1)
  })

  test('validation: accepts max boundary amount of 999999999', async () => {
    await form.fillValidForm({ amount: '999999999', description: 'Max', date: '2026-03-15' })
    const result = await form.submitAndWaitForResult()
    expect(result.amount).toBe(999999999)
  })

  test('validation: trims leading/trailing whitespace from description', async () => {
    await form.fillValidForm({ amount: '500', description: '  Trimmed  ', date: '2026-03-15' })
    const result = await form.submitAndWaitForResult()
    expect(result.description).toBe('Trimmed')
  })

  test('cancel: calls onCancel without submitting', async ({ page }) => {
    await form.fillValidForm({ amount: '500', description: 'To be cancelled', date: '2026-03-15' })
    await form.cancelButton.click()

    // The harness sets description to 'CANCELLED' on cancel
    await form.submitResult.waitFor({ state: 'visible', timeout: 3000 })
    const result = JSON.parse(await form.submitResult.textContent() ?? '{}')
    expect(result.description).toBe('CANCELLED')
  })

  test('validation: all errors clear after correcting fields', async () => {
    // Trigger all validation errors
    await form.submitButton.click()
    const alertsBefore = await form.getAllAlertTexts()
    expect(alertsBefore.length).toBeGreaterThan(0)

    // Fix all fields
    await form.amountInput.fill('1000')
    await form.descriptionInput.fill('Fixed')
    await form.dateInput.fill('2026-03-15')

    // Submit successfully — no alerts should block it
    const result = await form.submitAndWaitForResult()
    expect(result.description).toBe('Fixed')
  })
})

test.describe('TransactionForm — edit mode', () => {
  let form: TransactionFormPage

  test.beforeEach(async ({ page }) => {
    form = new TransactionFormPage(page)
    await form.goto('form-edit')
  })

  test('renders pre-filled values from initialValues', async () => {
    await expect(form.typeSelect).toHaveValue('expense')
    await expect(form.amountInput).toHaveValue('3000')
    await expect(form.descriptionInput).toHaveValue('Existing transaction')
    await expect(form.dateInput).toHaveValue('2026-03-05')
  })

  test('submit button shows "Update" label in edit mode', async () => {
    await expect(form.submitButton).toHaveText('Update')
  })

  test('happy path: submits updated values', async () => {
    await form.amountInput.fill('5000')
    await form.descriptionInput.fill('Updated description')

    const result = await form.submitAndWaitForResult()

    expect(result.amount).toBe(5000)
    expect(result.description).toBe('Updated description')
    expect(result.transaction_date).toBe('2026-03-05')
  })
})

test.describe('TransactionForm — submitting state', () => {
  test('disables all form fields and submit button while submitting', async ({ page }) => {
    const form = new TransactionFormPage(page)
    await form.goto('form-submitting')

    await expect(form.submitButton).toBeDisabled()
    await expect(form.cancelButton).toBeDisabled()
    await expect(form.amountInput).toBeDisabled()
    await expect(form.descriptionInput).toBeDisabled()
    await expect(form.typeSelect).toBeDisabled()
    await expect(form.dateInput).toBeDisabled()
  })

  test('shows "Saving..." label on the submit button', async ({ page }) => {
    const form = new TransactionFormPage(page)
    await form.goto('form-submitting')

    await expect(form.page.getByRole('button', { name: 'Saving...' })).toBeVisible()
  })
})

test.describe('TransactionForm — server error display', () => {
  test('renders server error as an alert', async ({ page }) => {
    const form = new TransactionFormPage(page)
    await form.goto('form-error')

    const alert = page.getByRole('alert').first()
    await expect(alert).toBeVisible()
    await expect(alert).toContainText('Failed to save')
  })
})
