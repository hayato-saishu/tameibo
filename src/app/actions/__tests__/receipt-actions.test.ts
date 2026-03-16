/**
 * Tests for src/app/actions/receipt-actions.ts
 *
 * Strategy
 * --------
 * - Mock all external services (OCR, storage, parser, classifier, Supabase).
 * - Tests: processReceiptAction happy path, DB save, saveReceiptItemsAction bulk save.
 *
 * TDD cycle: tests written BEFORE implementation.
 */

import { describe, it, expect, vi, beforeEach } from 'vitest'

// ---------------------------------------------------------------------------
// Fixtures
// ---------------------------------------------------------------------------

const USER_ID = '123e4567-e89b-42d3-a456-426614174001'
const RECEIPT_ID = '123e4567-e89b-42d3-a456-426614174002'
const CATEGORY_ID = '123e4567-e89b-42d3-a456-426614174003'

// ---------------------------------------------------------------------------
// Mock services
// ---------------------------------------------------------------------------

vi.mock('@/lib/services/receipt-storage', () => ({
  uploadReceiptImage: vi.fn(async () => 'https://storage.example.com/receipt.jpg'),
}))

vi.mock('@/lib/services/ocr-service', () => ({
  performOcr: vi.fn(async () => 'おにぎり ¥130\n合計 ¥130'),
}))

vi.mock('@/lib/services/receipt-parser', () => ({
  parseReceipt: vi.fn(() => ({
    merchantName: 'セブン-イレブン',
    receiptDate: '2024-03-15',
    items: [{ name: 'おにぎり', amount: 130 }],
    totalAmount: 130,
    rawText: 'おにぎり ¥130\n合計 ¥130',
  })),
}))

vi.mock('@/lib/services/category-classifier', () => ({
  classifyItems: vi.fn((items: Array<{ name: string; amount: number }>) =>
    items.map((item) => ({ ...item, category_id: CATEGORY_ID }))
  ),
}))

vi.mock('@/lib/services/llm-classifier', () => ({
  classifyWithLlm: vi.fn(async (items: Array<{ name: string; amount: number }>) =>
    items.map((item) => ({ ...item, category_id: CATEGORY_ID }))
  ),
}))

// ---------------------------------------------------------------------------
// Mock Supabase
// ---------------------------------------------------------------------------

const mockInsert = vi.fn()
const mockSelect = vi.fn()
const mockSingle = vi.fn()
const mockUpsert = vi.fn()

const mockReceiptsTable = {
  insert: vi.fn().mockReturnThis(),
  select: vi.fn().mockReturnThis(),
  single: vi.fn(),
}

const mockTransactionsTable = {
  insert: vi.fn().mockReturnThis(),
  select: vi.fn().mockReturnThis(),
}

const mockCategoryKeywordsTable = {
  select: vi.fn(),
}

const mockCategoriesTable = {
  select: vi.fn(),
}

const mockFromImpl = vi.fn((table: string) => {
  switch (table) {
    case 'receipts': return mockReceiptsTable
    case 'transactions': return mockTransactionsTable
    case 'category_keywords': return mockCategoryKeywordsTable
    case 'categories': return mockCategoriesTable
    default: return { insert: vi.fn(), select: vi.fn().mockReturnThis(), single: vi.fn() }
  }
})

const mockGetUser = vi.fn()
const mockSupabaseClient = {
  auth: { getUser: mockGetUser },
  from: mockFromImpl,
}

vi.mock('@/lib/supabase/server', () => ({
  createServerComponentClient: vi.fn(async () => mockSupabaseClient),
  createAdminClient: vi.fn(() => mockSupabaseClient),
}))

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe('processReceiptAction', () => {
  beforeEach(() => {
    vi.clearAllMocks()

    mockGetUser.mockResolvedValue({
      data: { user: { id: USER_ID } },
      error: null,
    })

    // Receipts insert → returns inserted receipt
    mockReceiptsTable.single.mockResolvedValue({
      data: {
        id: RECEIPT_ID,
        image_url: 'https://storage.example.com/receipt.jpg',
        merchant_name: 'セブン-イレブン',
        receipt_date: '2024-03-15',
        total_amount: 130,
        raw_ocr_text: 'おにぎり ¥130\n合計 ¥130',
        created_at: '2024-03-15T00:00:00Z',
      },
      error: null,
    })

    // category_keywords select — returns a thenable that resolves with data
    mockCategoryKeywordsTable.select.mockResolvedValue({
      data: [],
      error: null,
    })

    // categories select — returns a thenable (mocks .order() chain)
    const categoriesSelectResult = {
      order: vi.fn().mockResolvedValue({
        data: [{ id: CATEGORY_ID, name: 'その他', icon: null, color: null, sort_order: 99, created_at: '' }],
        error: null,
      }),
    }
    mockCategoriesTable.select.mockReturnValue(categoriesSelectResult)
  })

  it('returns error when not authenticated', async () => {
    mockGetUser.mockResolvedValueOnce({ data: { user: null }, error: new Error('Not authenticated') })

    const { processReceiptAction } = await import('../receipt-actions')
    const result = await processReceiptAction('base64image')

    expect(result.success).toBe(false)
    expect(result.error).toMatch(/auth/i)
  })

  it('performs OCR, parse, and classify, returning results', async () => {
    const { processReceiptAction } = await import('../receipt-actions')
    const result = await processReceiptAction('base64image')

    expect(result.success).toBe(true)
    if (result.success) {
      expect(result.data.items).toHaveLength(1)
      expect(result.data.items[0].name).toBe('おにぎり')
      expect(result.data.receiptId).toBe(RECEIPT_ID)
    }
  })

  it('saves receipt record to DB', async () => {
    const { processReceiptAction } = await import('../receipt-actions')
    await processReceiptAction('base64image')

    expect(mockFromImpl).toHaveBeenCalledWith('receipts')
    expect(mockReceiptsTable.insert).toHaveBeenCalled()
  })

  it('returns error when OCR service fails', async () => {
    const { performOcr } = await import('@/lib/services/ocr-service')
    vi.mocked(performOcr).mockRejectedValueOnce(new Error('OCR failed'))

    const { processReceiptAction } = await import('../receipt-actions')
    const result = await processReceiptAction('base64image')

    expect(result.success).toBe(false)
    expect(result.error).toContain('OCR failed')
  })
})

describe('saveReceiptItemsAction', () => {
  beforeEach(() => {
    vi.clearAllMocks()

    mockGetUser.mockResolvedValue({
      data: { user: { id: USER_ID } },
      error: null,
    })

    mockTransactionsTable.select.mockResolvedValue({
      data: [
        {
          id: '123e4567-e89b-42d3-a456-426614174004',
          type: 'expense',
          amount: 130,
          description: 'おにぎり',
          category_id: CATEGORY_ID,
          transaction_date: '2024-03-15',
          receipt_id: RECEIPT_ID,
          source_fixed_income_id: null,
          source_fixed_expense_id: null,
          created_at: '2024-03-15T00:00:00Z',
        },
      ],
      error: null,
    })
  })

  it('bulk saves classified items as transactions', async () => {
    const { saveReceiptItemsAction } = await import('../receipt-actions')

    const items = [
      { name: 'おにぎり', amount: 130, category_id: CATEGORY_ID },
    ]

    const result = await saveReceiptItemsAction(items, RECEIPT_ID, '2024-03-15')

    expect(result.success).toBe(true)
    expect(mockFromImpl).toHaveBeenCalledWith('transactions')
    expect(mockTransactionsTable.insert).toHaveBeenCalledWith(
      expect.arrayContaining([
        expect.objectContaining({
          description: 'おにぎり',
          amount: 130,
          category_id: CATEGORY_ID,
          receipt_id: RECEIPT_ID,
          type: 'expense',
          transaction_date: '2024-03-15',
        }),
      ])
    )
  })

  it('returns error when not authenticated', async () => {
    mockGetUser.mockResolvedValueOnce({ data: { user: null }, error: new Error('Not auth') })

    const { saveReceiptItemsAction } = await import('../receipt-actions')
    const result = await saveReceiptItemsAction(
      [{ name: 'テスト', amount: 100, category_id: null }],
      RECEIPT_ID,
      '2024-03-15'
    )

    expect(result.success).toBe(false)
  })

  it('includes user_id in transaction insert', async () => {
    const { saveReceiptItemsAction } = await import('../receipt-actions')

    await saveReceiptItemsAction(
      [{ name: 'テスト', amount: 100, category_id: null }],
      RECEIPT_ID,
      '2024-03-15'
    )

    const insertCall = mockTransactionsTable.insert.mock.calls[0][0]
    expect(insertCall[0]).toHaveProperty('user_id', USER_ID)
  })
})
