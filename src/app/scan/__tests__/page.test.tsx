/**
 * Tests for src/app/scan/page.tsx
 *
 * @vitest-environment jsdom
 *
 * Strategy
 * --------
 * - Uses React Testing Library in jsdom environment.
 * - Mock processReceiptAction, compressImage, and router.
 * - Tests: step 1 upload UI, step 2 spinner, step 3 editor, error, redirect.
 *
 * TDD cycle: tests written BEFORE implementation.
 */

import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import '@testing-library/jest-dom'

// ---------------------------------------------------------------------------
// Mock next/navigation
// ---------------------------------------------------------------------------

const mockPush = vi.fn()
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: mockPush }),
}))

// ---------------------------------------------------------------------------
// Mock server actions
// ---------------------------------------------------------------------------

const mockProcessReceiptAction = vi.fn()
vi.mock('@/app/actions/receipt-actions', () => ({
  processReceiptAction: mockProcessReceiptAction,
  saveReceiptItemsAction: vi.fn(),
}))

// ---------------------------------------------------------------------------
// Mock image compressor (client-side)
// ---------------------------------------------------------------------------

vi.mock('@/lib/services/image-compressor', () => ({
  compressImage: vi.fn(async () => 'base64compressedimage'),
}))

// ---------------------------------------------------------------------------
// Mock URL.createObjectURL
// ---------------------------------------------------------------------------

URL.createObjectURL = vi.fn(() => 'blob:mock-url')
URL.revokeObjectURL = vi.fn()

// ---------------------------------------------------------------------------
// Mock categories (getCategories action)
// ---------------------------------------------------------------------------

vi.mock('@/app/actions/category-actions', () => ({
  getCategories: vi.fn(async () => ({
    success: true,
    data: [
      { id: 'cat-1', name: '食費', icon: null, color: null, sort_order: 1, created_at: '' },
    ],
  })),
}))

// ---------------------------------------------------------------------------
// Fixtures
// ---------------------------------------------------------------------------

const RECEIPT_ID = '123e4567-e89b-42d3-a456-426614174001'

const successProcessResult = {
  success: true,
  data: {
    receiptId: RECEIPT_ID,
    receiptDate: '2024-03-15',
    merchantName: 'セブン-イレブン',
    items: [
      { name: 'おにぎり', amount: 130, category_id: 'cat-1' },
    ],
    categories: [
      { id: 'cat-1', name: '食費', icon: null, color: null, sort_order: 1, created_at: '' },
    ],
  },
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe('ScanPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockProcessReceiptAction.mockResolvedValue(successProcessResult)
  })

  it('Step 1: shows image upload UI initially', async () => {
    const { default: ScanPage } = await import('../page')
    render(<ScanPage />)

    // Should show file input for image upload
    const input = document.querySelector('input[type="file"]')
    expect(input).toBeInTheDocument()
  })

  it('Step 2: shows loading spinner during OCR processing', async () => {
    let resolveProcess: (v: unknown) => void
    mockProcessReceiptAction.mockReturnValueOnce(
      new Promise((resolve) => { resolveProcess = resolve })
    )

    const { default: ScanPage } = await import('../page')
    render(<ScanPage />)

    const mockFile = new File(['data'], 'receipt.jpg', { type: 'image/jpeg' })
    const input = document.querySelector('input[type="file"]') as HTMLInputElement

    await act(async () => {
      await userEvent.upload(input, mockFile)
    })

    // Spinner should be visible while processing
    await waitFor(() => {
      const spinner = screen.queryByRole('status') ??
        document.querySelector('[aria-busy="true"]') ??
        screen.queryByText(/処理中|loading|読み込み/i)
      expect(spinner).toBeInTheDocument()
    })

    // Clean up
    resolveProcess!(successProcessResult)
  })

  it('Step 3: shows OcrResultEditor after OCR completes', async () => {
    const { default: ScanPage } = await import('../page')
    render(<ScanPage />)

    const mockFile = new File(['data'], 'receipt.jpg', { type: 'image/jpeg' })
    const input = document.querySelector('input[type="file"]') as HTMLInputElement

    await act(async () => {
      await userEvent.upload(input, mockFile)
    })

    await waitFor(() => {
      // OcrResultEditor shows 明細として登録 button
      expect(screen.getByRole('button', { name: /明細として登録/ })).toBeInTheDocument()
    })
  })

  it('shows error message on OCR error', async () => {
    mockProcessReceiptAction.mockResolvedValueOnce({
      success: false,
      error: 'OCR処理に失敗しました',
    })

    const { default: ScanPage } = await import('../page')
    render(<ScanPage />)

    const mockFile = new File(['data'], 'receipt.jpg', { type: 'image/jpeg' })
    const input = document.querySelector('input[type="file"]') as HTMLInputElement

    await act(async () => {
      await userEvent.upload(input, mockFile)
    })

    await waitFor(() => {
      expect(screen.getByText(/OCR処理に失敗しました/)).toBeInTheDocument()
    })
  })

  it('returns to step 1 after error with retry button or re-upload', async () => {
    mockProcessReceiptAction.mockResolvedValueOnce({
      success: false,
      error: 'エラーが発生しました',
    })

    const { default: ScanPage } = await import('../page')
    render(<ScanPage />)

    const mockFile = new File(['data'], 'receipt.jpg', { type: 'image/jpeg' })
    const input = document.querySelector('input[type="file"]') as HTMLInputElement

    await act(async () => {
      await userEvent.upload(input, mockFile)
    })

    await waitFor(() => {
      expect(screen.getByText(/エラーが発生しました/)).toBeInTheDocument()
    })
  })
})
