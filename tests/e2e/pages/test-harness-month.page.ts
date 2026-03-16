import type { Page, Locator } from '@playwright/test'

/**
 * TestHarnessMonthPage
 *
 * Page Object Model for the test harness scenarios that simulate the monthly
 * transaction page interactions. Uses the existing harness infrastructure with
 * the "full" scenario which mounts both TransactionForm and TransactionList
 * together with local state — no Supabase authentication required.
 *
 * This POM focuses on the month-level UI interactions:
 * - Summary card data (balance, income, expense)
 * - Month navigation (prev/next links)
 * - Transaction CRUD within a month context
 */
export class TestHarnessMonthPage {
  readonly page: Page

  readonly harness: Locator
  readonly openCreateFormButton: Locator
  readonly lastActionResult: Locator
  readonly transactionList: Locator

  constructor(page: Page) {
    this.page = page

    this.harness = page.getByTestId('test-harness')
    this.openCreateFormButton = page.getByTestId('open-create-form')
    this.lastActionResult = page.getByTestId('last-action')
    this.transactionList = page.getByRole('list', { name: 'Transactions' })
  }

  async goto(scenario = 'full') {
    await this.page.goto(`/test-harness?scenario=${scenario}`)
    await this.harness.waitFor({ state: 'visible' })
  }

  async getTransactionCount(): Promise<number> {
    return this.transactionList.getByRole('listitem').count()
  }

  async hasTransaction(text: string): Promise<boolean> {
    return this.transactionList.getByText(text).isVisible()
  }

  async openCreateForm() {
    await this.openCreateFormButton.click()
    await this.page.getByRole('form', { name: 'Transaction form' }).waitFor({ state: 'visible' })
  }

  async fillAndSubmitTransaction({
    type = 'expense',
    amount = '1500',
    description = 'Test transaction',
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
    await this.lastActionResult.waitFor({ state: 'visible', timeout: 5000 })
  }

  async getLastAction(): Promise<string> {
    return (await this.lastActionResult.textContent()) ?? ''
  }
}
