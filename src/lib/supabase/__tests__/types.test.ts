import { describe, it, expect } from 'vitest'
import type { Database } from '../database.types'

// ---------------------------------------------------------------------------
// Compile-time type tests: if the types are wrong these will fail at build.
// Runtime tests verify the shape of the type definitions via type assertions.
// ---------------------------------------------------------------------------

describe('Database type structure', () => {
  it('has public schema', () => {
    // This is a type-level test; we verify the import itself resolves.
    // If Database type is missing keys the tests below won't compile.
    type PublicSchema = Database['public']
    type Tables = PublicSchema['Tables']

    // Verify tables exist by constructing a partial row from each table.
    type CategoryRow = Tables['categories']['Row']
    type CategoryInsert = Tables['categories']['Insert']
    type CategoryUpdate = Tables['categories']['Update']

    type TransactionRow = Tables['transactions']['Row']
    type ReceiptRow = Tables['receipts']['Row']
    type FixedIncomeRow = Tables['fixed_incomes']['Row']
    type FixedExpenseRow = Tables['fixed_expenses']['Row']
    type CategoryKeywordRow = Tables['category_keywords']['Row']

    // If all type aliases are defined without error, the test passes.
    expect(true).toBe(true)
  })

  it('Category Row has expected fields as string types', () => {
    type CategoryRow = Database['public']['Tables']['categories']['Row']

    // Use a type assertion to verify fields exist and have correct types.
    // This will cause a TypeScript compile error if the types are wrong.
    const mockRow: CategoryRow = {
      id: '123e4567-e89b-12d3-a456-426614174000',
      name: '食費',
      icon: '🍱',
      color: '#FF6B6B',
      sort_order: 1,
      created_at: '2024-01-01T00:00:00Z',
    }

    expect(mockRow.name).toBe('食費')
    expect(typeof mockRow.id).toBe('string')
  })

  it('Category Insert omits auto-generated fields', () => {
    type CategoryInsert = Database['public']['Tables']['categories']['Insert']

    const insert: CategoryInsert = {
      name: '交通費',
    }

    expect(insert.name).toBe('交通費')
  })

  it('Transaction Row has type field constrained to income | expense', () => {
    type TransactionRow = Database['public']['Tables']['transactions']['Row']

    const mockRow: TransactionRow = {
      id: '123e4567-e89b-12d3-a456-426614174000',
      type: 'expense',
      amount: 1500,
      description: 'コンビニ',
      category_id: null,
      transaction_date: '2024-01-15',
      receipt_id: null,
      source_fixed_income_id: null,
      source_fixed_expense_id: null,
      created_at: '2024-01-15T12:00:00Z',
    }

    expect(mockRow.type).toBe('expense')
    expect(mockRow.amount).toBe(1500)
  })

  it('FixedIncome Row has day_of_month as number', () => {
    type FixedIncomeRow = Database['public']['Tables']['fixed_incomes']['Row']

    const mockRow: FixedIncomeRow = {
      id: '123e4567-e89b-12d3-a456-426614174000',
      name: '給料',
      amount: 300000,
      start_date: '2024-01-01',
      end_date: null,
      day_of_month: 25,
      is_active: true,
      created_at: '2024-01-01T00:00:00Z',
    }

    expect(mockRow.day_of_month).toBe(25)
    expect(typeof mockRow.day_of_month).toBe('number')
  })

  it('FixedExpense Row has category_id as nullable string', () => {
    type FixedExpenseRow = Database['public']['Tables']['fixed_expenses']['Row']

    const mockWithCategory: FixedExpenseRow = {
      id: '123e4567-e89b-12d3-a456-426614174000',
      name: '家賃',
      amount: 80000,
      category_id: '123e4567-e89b-12d3-a456-426614174001',
      start_date: '2024-01-01',
      end_date: null,
      day_of_month: 1,
      is_active: true,
      created_at: '2024-01-01T00:00:00Z',
    }

    const mockWithoutCategory: FixedExpenseRow = {
      ...mockWithCategory,
      category_id: null,
    }

    expect(mockWithCategory.category_id).toBeTruthy()
    expect(mockWithoutCategory.category_id).toBeNull()
  })

  it('Receipt Row has image_url as required string', () => {
    type ReceiptRow = Database['public']['Tables']['receipts']['Row']

    const mockRow: ReceiptRow = {
      id: '123e4567-e89b-12d3-a456-426614174000',
      image_url: 'https://example.com/receipt.jpg',
      merchant_name: null,
      receipt_date: null,
      total_amount: null,
      raw_ocr_text: null,
      created_at: '2024-01-01T00:00:00Z',
    }

    expect(mockRow.image_url).toBe('https://example.com/receipt.jpg')
  })

  it('CategoryKeyword Row has keyword and category_id as required', () => {
    type KeywordRow = Database['public']['Tables']['category_keywords']['Row']

    const mockRow: KeywordRow = {
      id: '123e4567-e89b-12d3-a456-426614174000',
      keyword: '米',
      category_id: '123e4567-e89b-12d3-a456-426614174001',
    }

    expect(mockRow.keyword).toBe('米')
    expect(mockRow.category_id).toBeTruthy()
  })

  it('Update types allow all fields to be optional', () => {
    type CategoryUpdate = Database['public']['Tables']['categories']['Update']

    // All fields should be optional for Update (partial update pattern)
    const partialUpdate: CategoryUpdate = { color: '#AAAAAA' }
    expect(partialUpdate.color).toBe('#AAAAAA')

    const emptyUpdate: CategoryUpdate = {}
    expect(emptyUpdate).toEqual({})
  })
})
