import type { Page, Locator } from '@playwright/test'

/**
 * FullFlowPage
 *
 * Page Object Model for the "full" interactive scenario in the test harness.
 * This scenario renders both TransactionForm and TransactionList together,
 * wiring create / edit / delete through local state — mirroring real usage.
 */
export class FullFlowPage {
  readonly page: Page

  readonly openCreateFormButton: Locator
  readonly lastActionResult: Locator

  constructor(page: Page) {
    this.page = page

    this.openCreateFormButton = page.getByTestId('open-create-form')
    this.lastActionResult     = page.getByTestId('last-action')
  }

  /** Navigate to the full interactive harness scenario. */
  async goto() {
    await this.page.goto('/test-harness?scenario=full')
    await this.page.getByTestId('test-harness').waitFor({ state: 'visible' })
  }

  /** Opens the create form. */
  async openCreateForm() {
    await this.openCreateFormButton.click()
    await this.page.getByRole('form', { name: 'Transaction form' }).waitFor({ state: 'visible' })
  }

  /** Fills and submits the create form. */
  async createTransaction({
    type = 'expense',
    amount = '1500',
    description = 'New test transaction',
    date = '2026-03-15',
  }: {
    type?: 'income' | 'expense'
    amount?: string
    description?: string
    date?: string
  } = {}) {
    await this.page.getByRole('combobox', { name: 'Type' }).selectOption(type)
    await this.page.getByRole('spinbutton', { name: 'Amount' }).fill(amount)
    await this.page.getByRole('textbox', { name: 'Description' }).fill(description)
    await this.page.locator('input[name="transaction_date"]').fill(date)
    await this.page.getByRole('button', { name: 'Save' }).click()

    // Wait for the last-action indicator to confirm the create went through
    await this.lastActionResult.waitFor({ state: 'visible', timeout: 5000 })
  }

  /** Clicks the Edit button for a transaction by description, then updates it. */
  async editTransaction(
    currentDescription: string,
    newValues: { amount?: string; description?: string; date?: string }
  ) {
    await this.page.getByRole('button', { name: `Edit ${currentDescription}` }).click()
    await this.page.getByRole('form', { name: 'Transaction form' }).waitFor({ state: 'visible' })

    if (newValues.amount !== undefined) {
      await this.page.getByRole('spinbutton', { name: 'Amount' }).fill(newValues.amount)
    }
    if (newValues.description !== undefined) {
      await this.page.getByRole('textbox', { name: 'Description' }).fill(newValues.description)
    }
    if (newValues.date !== undefined) {
      await this.page.locator('input[name="transaction_date"]').fill(newValues.date)
    }

    await this.page.getByRole('button', { name: 'Update' }).click()
    await this.lastActionResult.waitFor({ state: 'visible', timeout: 5000 })
  }

  /** Clicks the Delete button for a transaction by description. */
  async deleteTransaction(description: string) {
    await this.page.getByRole('button', { name: `Delete ${description}` }).click()
    await this.lastActionResult.waitFor({ state: 'visible', timeout: 5000 })
  }

  /** Returns the text of the last-action indicator. */
  async getLastAction(): Promise<string> {
    return (await this.lastActionResult.textContent()) ?? ''
  }

  /** Returns the count of transaction rows currently rendered. */
  async getTransactionCount(): Promise<number> {
    // Wait for the list to be present in the DOM before counting its items.
    // Without this wait, the count can return 0 when called immediately after
    // navigation before the client component has rendered.
    const list = this.page.getByRole('list', { name: 'Transactions' })
    await list.waitFor({ state: 'visible', timeout: 5000 })
    return list.getByRole('listitem').count()
  }

  /** Returns whether the transaction list contains an item with the given text. */
  async hasTransaction(text: string): Promise<boolean> {
    return this.page.getByRole('list', { name: 'Transactions' }).getByText(text).isVisible()
  }
}
