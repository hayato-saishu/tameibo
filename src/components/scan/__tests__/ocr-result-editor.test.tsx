/**
 * Tests for src/components/scan/ocr-result-editor.tsx
 *
 * @vitest-environment jsdom
 *
 * Strategy
 * --------
 * - Uses React Testing Library in jsdom environment.
 * - Mock saveReceiptItemsAction server action.
 * - Tests: item list, edit amount, change category, delete, save, change date.
 *
 * TDD cycle: tests written BEFORE implementation.
 */

import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import '@testing-library/jest-dom'

// ---------------------------------------------------------------------------
// Mock server action
// ---------------------------------------------------------------------------

const mockSaveReceiptItemsAction = vi.fn()
vi.mock('@/app/actions/receipt-actions', () => ({
  saveReceiptItemsAction: mockSaveReceiptItemsAction,
}))

// ---------------------------------------------------------------------------
// Mock router
// ---------------------------------------------------------------------------

const mockPush = vi.fn()
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: mockPush }),
}))

// ---------------------------------------------------------------------------
// Fixtures
// ---------------------------------------------------------------------------

const RECEIPT_ID = '123e4567-e89b-42d3-a456-426614174001'
const CATEGORY_ID = '123e4567-e89b-42d3-a456-426614174002'

const sampleItems = [
  { name: 'おにぎり', amount: 130, category_id: CATEGORY_ID },
  { name: 'コーラ', amount: 162, category_id: null },
]

const sampleCategories = [
  { id: CATEGORY_ID, name: '食費', icon: null, color: null, sort_order: 1, created_at: '' },
  { id: 'cat-other', name: 'その他', icon: null, color: null, sort_order: 99, created_at: '' },
]

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe('OcrResultEditor', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockSaveReceiptItemsAction.mockResolvedValue({ success: true, data: [] })
  })

  it('shows list of extracted items', async () => {
    const { OcrResultEditor } = await import('../ocr-result-editor')

    render(
      <OcrResultEditor
        items={sampleItems}
        categories={sampleCategories}
        receiptId={RECEIPT_ID}
        receiptDate="2024-03-15"
      />
    )

    expect(screen.getByText('おにぎり')).toBeInTheDocument()
    expect(screen.getByText('コーラ')).toBeInTheDocument()
  })

  it('shows amounts for each item', async () => {
    const { OcrResultEditor } = await import('../ocr-result-editor')

    render(
      <OcrResultEditor
        items={sampleItems}
        categories={sampleCategories}
        receiptId={RECEIPT_ID}
        receiptDate="2024-03-15"
      />
    )

    expect(screen.getByDisplayValue('130')).toBeInTheDocument()
    expect(screen.getByDisplayValue('162')).toBeInTheDocument()
  })

  it('can edit each item amount', async () => {
    const { OcrResultEditor } = await import('../ocr-result-editor')

    render(
      <OcrResultEditor
        items={sampleItems}
        categories={sampleCategories}
        receiptId={RECEIPT_ID}
        receiptDate="2024-03-15"
      />
    )

    const amountInput = screen.getByDisplayValue('130') as HTMLInputElement
    await userEvent.clear(amountInput)
    await userEvent.type(amountInput, '200')

    expect(amountInput.value).toBe('200')
  })

  it('can change each item category via select', async () => {
    const { OcrResultEditor } = await import('../ocr-result-editor')

    render(
      <OcrResultEditor
        items={sampleItems}
        categories={sampleCategories}
        receiptId={RECEIPT_ID}
        receiptDate="2024-03-15"
      />
    )

    const selects = screen.getAllByRole('combobox')
    expect(selects.length).toBeGreaterThan(0)

    // Change first item's category
    await userEvent.selectOptions(selects[0], 'cat-other')
    expect((selects[0] as HTMLSelectElement).value).toBe('cat-other')
  })

  it('can delete items', async () => {
    const { OcrResultEditor } = await import('../ocr-result-editor')

    render(
      <OcrResultEditor
        items={sampleItems}
        categories={sampleCategories}
        receiptId={RECEIPT_ID}
        receiptDate="2024-03-15"
      />
    )

    // Count initial amount inputs
    const initialAmountInputs = screen.getAllByRole('spinbutton')
    expect(initialAmountInputs.length).toBe(sampleItems.length)

    // Find delete buttons by aria-label
    const deleteButtons = screen.getAllByRole('button', { name: /削除/i })
    expect(deleteButtons.length).toBeGreaterThan(0)

    await userEvent.click(deleteButtons[0])

    // One item should be gone — fewer amount inputs remain
    await waitFor(() => {
      const remainingAmountInputs = screen.queryAllByRole('spinbutton')
      expect(remainingAmountInputs.length).toBeLessThan(sampleItems.length)
    })
  })

  it('calls saveReceiptItemsAction when 明細として登録 button is clicked', async () => {
    const { OcrResultEditor } = await import('../ocr-result-editor')

    render(
      <OcrResultEditor
        items={sampleItems}
        categories={sampleCategories}
        receiptId={RECEIPT_ID}
        receiptDate="2024-03-15"
      />
    )

    const saveButton = screen.getByRole('button', { name: /明細として登録/ })
    await userEvent.click(saveButton)

    await waitFor(() => {
      expect(mockSaveReceiptItemsAction).toHaveBeenCalledWith(
        expect.any(Array),
        RECEIPT_ID,
        expect.any(String)
      )
    })
  })

  it('can change the date', async () => {
    const { OcrResultEditor } = await import('../ocr-result-editor')

    render(
      <OcrResultEditor
        items={sampleItems}
        categories={sampleCategories}
        receiptId={RECEIPT_ID}
        receiptDate="2024-03-15"
      />
    )

    const dateInput = screen.getByDisplayValue('2024-03-15') as HTMLInputElement
    await userEvent.clear(dateInput)
    await userEvent.type(dateInput, '2024-04-01')

    expect(dateInput.value).toBe('2024-04-01')
  })

  it('shows error message when save fails', async () => {
    mockSaveReceiptItemsAction.mockResolvedValueOnce({
      success: false,
      error: '保存に失敗しました',
    })

    const { OcrResultEditor } = await import('../ocr-result-editor')

    render(
      <OcrResultEditor
        items={sampleItems}
        categories={sampleCategories}
        receiptId={RECEIPT_ID}
        receiptDate="2024-03-15"
      />
    )

    const saveButton = screen.getByRole('button', { name: /明細として登録/ })
    await userEvent.click(saveButton)

    await waitFor(() => {
      expect(screen.getByText(/保存に失敗しました/)).toBeInTheDocument()
    })
  })
})
