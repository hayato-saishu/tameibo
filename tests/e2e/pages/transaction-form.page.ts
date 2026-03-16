import type { Page, Locator } from '@playwright/test'

/**
 * TransactionFormPage
 *
 * Page Object Model for the TransactionForm component rendered via the test
 * harness at /test-harness.
 *
 * Selectors prefer ARIA roles and labels (which the component already provides)
 * over CSS classes or XPath, matching the semantic selectors principle.
 */
export class TransactionFormPage {
  readonly page: Page

  // Form fields
  readonly typeSelect: Locator
  readonly amountInput: Locator
  readonly descriptionInput: Locator
  readonly dateInput: Locator

  // Buttons
  readonly submitButton: Locator
  readonly cancelButton: Locator

  // Result and error containers
  readonly submitResult: Locator
  readonly serverErrorAlert: Locator

  constructor(page: Page) {
    this.page = page

    this.typeSelect      = page.getByRole('combobox', { name: 'Type' })
    this.amountInput     = page.getByRole('spinbutton', { name: 'Amount' })
    this.descriptionInput = page.getByRole('textbox', { name: 'Description' })
    this.dateInput       = page.locator('input[name="transaction_date"]')

    // Submit button text varies: 'Save', 'Update', 'Saving...'
    this.submitButton    = page.getByRole('button', { name: /^(Save|Update|Saving\.\.\.)$/ })
    this.cancelButton    = page.getByRole('button', { name: 'Cancel' })

    this.submitResult    = page.getByTestId('submit-result')
    this.serverErrorAlert = page.getByRole('alert').first()
  }

  /** Navigate to the test harness with the given scenario. */
  async goto(scenario: string) {
    await this.page.goto(`/test-harness?scenario=${scenario}`)
    await this.page.getByTestId('test-harness').waitFor({ state: 'visible' })
  }

  /** Fill the form with valid transaction data. */
  async fillValidForm({
    type = 'expense',
    amount = '1000',
    description = 'Test transaction',
    date = '2026-03-15',
  }: {
    type?: 'income' | 'expense'
    amount?: string
    description?: string
    date?: string
  } = {}) {
    await this.typeSelect.selectOption(type)
    await this.amountInput.fill(amount)
    await this.descriptionInput.fill(description)
    await this.dateInput.fill(date)
  }

  /** Submit the form and wait for the result element to appear. */
  async submitAndWaitForResult() {
    await this.submitButton.click()
    await this.submitResult.waitFor({ state: 'visible', timeout: 5000 })
    return JSON.parse(await this.submitResult.textContent() ?? '{}')
  }

  /** Returns the text of the first visible ARIA alert on the page. */
  async getAlertText(): Promise<string> {
    await this.serverErrorAlert.waitFor({ state: 'visible', timeout: 3000 })
    return (await this.serverErrorAlert.textContent()) ?? ''
  }

  /** Returns all alert texts currently visible. */
  async getAllAlertTexts(): Promise<string[]> {
    const alerts = this.page.getByRole('alert')
    const count = await alerts.count()
    const texts: string[] = []
    for (let i = 0; i < count; i++) {
      const text = await alerts.nth(i).textContent()
      if (text) texts.push(text.trim())
    }
    return texts
  }

  /** Returns whether the submit button is disabled. */
  async isSubmitDisabled(): Promise<boolean> {
    return this.submitButton.isDisabled()
  }

  /** Returns whether the form inputs are disabled (submitting state). */
  async areFieldsDisabled(): Promise<boolean> {
    const amountDisabled = await this.amountInput.isDisabled()
    const descDisabled   = await this.descriptionInput.isDisabled()
    return amountDisabled && descDisabled
  }
}
