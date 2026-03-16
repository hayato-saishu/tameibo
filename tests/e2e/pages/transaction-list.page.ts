import type { Page, Locator } from '@playwright/test'

/**
 * TransactionListPage
 *
 * Page Object Model for the TransactionList component rendered via the test
 * harness at /test-harness.
 */
export class TransactionListPage {
  readonly page: Page

  // Section landmark wrapping all list states
  readonly listSection: Locator

  // Result containers set by the harness on action callbacks
  readonly editResult: Locator
  readonly deleteResult: Locator

  constructor(page: Page) {
    this.page = page

    this.listSection  = page.getByRole('region', { name: 'Transaction list' })
    this.editResult   = page.getByTestId('edit-result')
    this.deleteResult = page.getByTestId('delete-result')
  }

  /** Navigate to the test harness with the given scenario. */
  async goto(scenario: string) {
    await this.page.goto(`/test-harness?scenario=${scenario}`)
    await this.page.getByTestId('test-harness').waitFor({ state: 'visible' })
  }

  /** Returns the visible list items (li elements inside the transactions ul). */
  async getItems(): Promise<Locator[]> {
    const list = this.page.getByRole('list', { name: 'Transactions' })
    await list.waitFor({ state: 'visible', timeout: 5000 })
    const items = list.getByRole('listitem')
    const count = await items.count()
    return Array.from({ length: count }, (_, i) => items.nth(i))
  }

  /** Returns the count of rendered transaction rows. */
  async getItemCount(): Promise<number> {
    const list = this.page.getByRole('list', { name: 'Transactions' })
    await list.waitFor({ state: 'visible', timeout: 5000 })
    return list.getByRole('listitem').count()
  }

  /** Returns the text content of the Nth row (0-indexed). */
  async getItemText(index: number): Promise<string> {
    const items = await this.getItems()
    return (await items[index].textContent()) ?? ''
  }

  /** Clicks the Edit button for a transaction matching the given description. */
  async clickEdit(description: string) {
    await this.page.getByRole('button', { name: `Edit ${description}` }).click()
    await this.editResult.waitFor({ state: 'visible', timeout: 5000 })
    return (await this.editResult.textContent()) ?? ''
  }

  /** Clicks the Delete button for a transaction matching the given description. */
  async clickDelete(description: string) {
    await this.page.getByRole('button', { name: `Delete ${description}` }).click()
    await this.deleteResult.waitFor({ state: 'visible', timeout: 5000 })
    return (await this.deleteResult.textContent()) ?? ''
  }

  /** Returns whether the loading text is visible. */
  async isLoading(): Promise<boolean> {
    return this.listSection.getByText('Loading...').isVisible()
  }

  /** Returns whether the empty state text is visible. */
  async isEmpty(): Promise<boolean> {
    return this.listSection.getByText('No transactions').isVisible()
  }

  /** Returns the error alert text, if present. */
  async getErrorText(): Promise<string> {
    const alert = this.listSection.getByRole('alert')
    await alert.waitFor({ state: 'visible', timeout: 3000 })
    return (await alert.textContent()) ?? ''
  }
}
