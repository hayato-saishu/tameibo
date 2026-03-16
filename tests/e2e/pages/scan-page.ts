import type { Page, Locator } from '@playwright/test'

/**
 * ScanPage
 *
 * Page Object Model for the /scan page (receipt OCR flow).
 *
 * The scan page is a client-side 3-step flow:
 *   Step 1: upload  — ImageUploader visible
 *   Step 2: processing — spinner visible
 *   Step 3: review — OcrResultEditor visible
 */
export class ScanPage {
  readonly page: Page

  // Step 1: Upload
  readonly uploadLabel: Locator
  readonly fileInput: Locator

  // Step 2: Processing
  readonly processingStatus: Locator

  // Step 3: Review
  readonly saveButton: Locator
  readonly dateInput: Locator

  constructor(page: Page) {
    this.page = page

    this.uploadLabel = page.getByText('レシートを撮影・選択')
    this.fileInput = page.locator('#receipt-image-input')

    this.processingStatus = page.getByRole('status', { name: '処理中' })

    this.saveButton = page.getByRole('button', { name: '明細として登録' })
    this.dateInput = page.locator('#receipt-date')
  }

  /** Navigate to the scan page. */
  async goto() {
    await this.page.goto('/scan')
  }

  /** Returns whether the upload step UI is visible. */
  async isUploadStepVisible(): Promise<boolean> {
    return this.uploadLabel.isVisible()
  }

  /** Returns whether the processing spinner is visible. */
  async isProcessingVisible(): Promise<boolean> {
    return this.processingStatus.isVisible()
  }

  /** Returns whether the review/save step is visible. */
  async isReviewStepVisible(): Promise<boolean> {
    return this.saveButton.isVisible()
  }

  /** Returns the page heading text. */
  async getHeadingText(): Promise<string> {
    const h1 = this.page.getByRole('heading', { level: 1 })
    return (await h1.textContent()) ?? ''
  }

  /** Returns the error alert text if displayed. */
  async getErrorText(): Promise<string | null> {
    const alert = this.page.getByRole('alert')
    const visible = await alert.isVisible()
    if (!visible) return null
    return alert.textContent()
  }
}
