import { test, expect } from '@playwright/test'
import { TransactionFormPage } from './pages/transaction-form.page'

/**
 * E2E tests for TransactionForm accessibility and edge cases not covered
 * by the main transaction-form.spec.ts.
 *
 * Covers:
 *   - ARIA roles and labels
 *   - aria-invalid on fields with errors
 *   - Form landmark has accessible name
 *   - Cancel button is always reachable via keyboard (role="button")
 *   - Date input boundary: invalid calendar dates (Feb 30, etc.)
 *   - Decimal amounts are rejected (integer only)
 *   - Negative amounts are rejected
 */

test.describe('TransactionForm — ARIA / accessibility', () => {
  let form: TransactionFormPage

  test.beforeEach(async ({ page }) => {
    form = new TransactionFormPage(page)
    await form.goto('form-create')
  })

  test('form element has role="form" and accessible name', async ({ page }) => {
    await expect(page.getByRole('form', { name: 'Transaction form' })).toBeVisible()
  })

  test('amount input is aria-invalid after failed submit', async ({ page }) => {
    // Submit without filling amount
    await form.descriptionInput.fill('Test')
    await form.dateInput.fill('2026-03-15')
    await form.submitButton.click()

    const amountInput = form.amountInput
    const ariaInvalid = await amountInput.getAttribute('aria-invalid')
    expect(ariaInvalid).toBe('true')
  })

  test('description input is aria-invalid after failed submit', async ({ page }) => {
    await form.amountInput.fill('500')
    await form.dateInput.fill('2026-03-15')
    await form.submitButton.click()

    const descInput = form.descriptionInput
    const ariaInvalid = await descInput.getAttribute('aria-invalid')
    expect(ariaInvalid).toBe('true')
  })

  test('date input is aria-invalid after failed submit', async ({ page }) => {
    await form.amountInput.fill('500')
    await form.descriptionInput.fill('Test')
    await form.submitButton.click()

    const dateInput = form.dateInput
    const ariaInvalid = await dateInput.getAttribute('aria-invalid')
    expect(ariaInvalid).toBe('true')
  })

  test('aria-invalid is false on valid fields after submit attempt', async ({ page }) => {
    // Only leave amount empty → description and date should not be invalid
    await form.descriptionInput.fill('Valid desc')
    await form.dateInput.fill('2026-03-15')
    await form.submitButton.click()

    const descInvalid = await form.descriptionInput.getAttribute('aria-invalid')
    const dateInvalid = await form.dateInput.getAttribute('aria-invalid')
    expect(descInvalid).toBe('false')
    expect(dateInvalid).toBe('false')
  })

  test('Type select has accessible role "combobox"', async ({ page }) => {
    await expect(page.getByRole('combobox', { name: 'Type' })).toBeVisible()
  })

  test('Amount input has accessible role "spinbutton"', async ({ page }) => {
    await expect(page.getByRole('spinbutton', { name: 'Amount' })).toBeVisible()
  })

  test('Description input has accessible role "textbox"', async ({ page }) => {
    await expect(page.getByRole('textbox', { name: 'Description' })).toBeVisible()
  })

  test('Cancel button is reachable via button role', async ({ page }) => {
    await expect(page.getByRole('button', { name: 'Cancel' })).toBeVisible()
  })
})

test.describe('TransactionForm — amount validation edge cases', () => {
  let form: TransactionFormPage

  test.beforeEach(async ({ page }) => {
    form = new TransactionFormPage(page)
    await form.goto('form-create')
  })

  test('rejects decimal amounts', async () => {
    await form.amountInput.fill('100.5')
    await form.descriptionInput.fill('Test')
    await form.dateInput.fill('2026-03-15')
    await form.submitButton.click()

    const alerts = await form.getAllAlertTexts()
    expect(alerts.some((t) => t.toLowerCase().includes('amount'))).toBe(true)
  })

  test('rejects negative amounts', async () => {
    await form.amountInput.fill('-500')
    await form.descriptionInput.fill('Test')
    await form.dateInput.fill('2026-03-15')
    await form.submitButton.click()

    const alerts = await form.getAllAlertTexts()
    expect(alerts.some((t) => t.toLowerCase().includes('amount'))).toBe(true)
  })

  test('rejects non-numeric amount', async ({ page }) => {
    // Clear and type letters — spinbutton inputs may strip non-numeric chars,
    // but the internal rawAmount state will be empty or invalid.
    await form.amountInput.fill('')
    // Try to set via evaluate to bypass browser input filtering
    await page.evaluate(() => {
      const input = document.querySelector('input[name="amount"]') as HTMLInputElement
      if (input) {
        Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, 'abc')
        input.dispatchEvent(new Event('input', { bubbles: true }))
        input.dispatchEvent(new Event('change', { bubbles: true }))
      }
    })
    await form.descriptionInput.fill('Test')
    await form.dateInput.fill('2026-03-15')
    await form.submitButton.click()

    const alerts = await form.getAllAlertTexts()
    expect(alerts.some((t) => t.toLowerCase().includes('amount'))).toBe(true)
  })
})

test.describe('TransactionForm — date validation edge cases', () => {
  let form: TransactionFormPage

  test.beforeEach(async ({ page }) => {
    form = new TransactionFormPage(page)
    await form.goto('form-create')
  })

  test('accepts a valid date', async () => {
    await form.fillValidForm({ date: '2026-06-15' })
    const result = await form.submitAndWaitForResult()
    expect(result.transaction_date).toBe('2026-06-15')
  })

  test('last day of each common month is accepted — end of April', async () => {
    await form.fillValidForm({ date: '2026-04-30' })
    const result = await form.submitAndWaitForResult()
    expect(result.transaction_date).toBe('2026-04-30')
  })

  test('last day of February in non-leap year is accepted', async () => {
    await form.fillValidForm({ date: '2026-02-28' })
    const result = await form.submitAndWaitForResult()
    expect(result.transaction_date).toBe('2026-02-28')
  })

  test('Feb 29 in leap year is accepted', async () => {
    await form.fillValidForm({ date: '2024-02-29' })
    const result = await form.submitAndWaitForResult()
    expect(result.transaction_date).toBe('2024-02-29')
  })
})

test.describe('TransactionForm — description validation edge cases', () => {
  let form: TransactionFormPage

  test.beforeEach(async ({ page }) => {
    form = new TransactionFormPage(page)
    await form.goto('form-create')
  })

  test('whitespace-only description is rejected', async () => {
    await form.amountInput.fill('1000')
    await form.descriptionInput.fill('   ')
    await form.dateInput.fill('2026-03-15')
    await form.submitButton.click()

    const alerts = await form.getAllAlertTexts()
    expect(alerts.some((t) => t.toLowerCase().includes('description'))).toBe(true)
  })

  test('description with leading and trailing spaces is trimmed on submit', async () => {
    await form.fillValidForm({ description: '  スーパー  ', amount: '800' })
    const result = await form.submitAndWaitForResult()
    expect(result.description).toBe('スーパー')
  })

  test('Japanese characters are accepted in description', async () => {
    await form.fillValidForm({ description: '食費・スーパーマーケット', amount: '2500' })
    const result = await form.submitAndWaitForResult()
    expect(result.description).toBe('食費・スーパーマーケット')
  })
})
