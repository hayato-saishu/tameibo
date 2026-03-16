import type { Page, Locator } from '@playwright/test'

/**
 * MonthPage
 *
 * Page Object Model for the /months/[year]/[month] page.
 *
 * This page requires authentication. Tests that exercise the real month page
 * must either be authenticated via cookies or use the test harness for
 * component-level checks. These selectors target elements the server renders
 * regardless of data (navigation, headings, buttons).
 */
export class MonthPage {
  readonly page: Page

  // Month navigation
  readonly monthNav: Locator
  readonly prevMonthLink: Locator
  readonly nextMonthLink: Locator

  // Add transaction button
  readonly addTransactionButton: Locator

  constructor(page: Page) {
    this.page = page

    this.monthNav = page.getByRole('navigation', { name: '月選択' })
    this.prevMonthLink = page.getByRole('link', { name: '前月' })
    this.nextMonthLink = page.getByRole('link', { name: '翌月' })
    this.addTransactionButton = page.getByRole('button', { name: '収支を追加' })
  }

  /** Navigate to a specific month page. */
  async goto(year: number, month: number) {
    await this.page.goto(`/months/${year}/${month}`)
  }

  /** Returns the current URL's pathname. */
  currentPath(): string {
    return new URL(this.page.url()).pathname
  }

  /** Returns the visible month heading text (e.g. "2026年3月"). */
  async getMonthHeadingText(): Promise<string> {
    const heading = this.page.getByRole('heading', { level: 2 }).first()
    return (await heading.textContent()) ?? ''
  }

  /** Returns the href of the previous month link. */
  async getPrevMonthHref(): Promise<string | null> {
    return this.prevMonthLink.getAttribute('href')
  }

  /** Returns the href of the next month link. */
  async getNextMonthHref(): Promise<string | null> {
    return this.nextMonthLink.getAttribute('href')
  }
}
