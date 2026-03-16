/**
 * Tests for src/components/scan/receipt-preview.tsx
 *
 * @vitest-environment jsdom
 */

import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import '@testing-library/jest-dom'

describe('ReceiptPreview', () => {
  it('renders the receipt image with the provided URL', async () => {
    const { ReceiptPreview } = await import('../receipt-preview')
    render(<ReceiptPreview imageUrl="https://example.com/receipt.jpg" />)

    const img = screen.getByRole('img')
    expect(img).toBeInTheDocument()
    expect(img).toHaveAttribute('src', 'https://example.com/receipt.jpg')
  })

  it('uses default alt text when not provided', async () => {
    const { ReceiptPreview } = await import('../receipt-preview')
    render(<ReceiptPreview imageUrl="https://example.com/receipt.jpg" />)

    const img = screen.getByRole('img')
    expect(img).toHaveAttribute('alt', 'レシート画像')
  })

  it('uses provided alt text', async () => {
    const { ReceiptPreview } = await import('../receipt-preview')
    render(
      <ReceiptPreview imageUrl="https://example.com/receipt.jpg" alt="テストレシート" />
    )

    const img = screen.getByRole('img')
    expect(img).toHaveAttribute('alt', 'テストレシート')
  })
})
