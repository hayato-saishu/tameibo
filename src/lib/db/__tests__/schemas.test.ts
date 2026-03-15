import { describe, it, expect } from 'vitest'
import {
  categoryInsertSchema,
  categoryKeywordInsertSchema,
  transactionInsertSchema,
  receiptInsertSchema,
  fixedIncomeInsertSchema,
  fixedExpenseInsertSchema,
  validateCategoryInsert,
  validateTransactionInsert,
  validateFixedIncomeInsert,
  validateFixedExpenseInsert,
} from '../schemas'

// ---------------------------------------------------------------------------
// categories
// ---------------------------------------------------------------------------
describe('categoryInsertSchema', () => {
  it('accepts valid category with all fields', () => {
    const result = categoryInsertSchema.safeParse({
      name: '食費',
      icon: '🍱',
      color: '#FF6B6B',
      sort_order: 1,
    })
    expect(result.success).toBe(true)
  })

  it('accepts category with only required field name', () => {
    const result = categoryInsertSchema.safeParse({ name: '食費' })
    expect(result.success).toBe(true)
  })

  it('rejects category with missing name', () => {
    const result = categoryInsertSchema.safeParse({ icon: '🍱' })
    expect(result.success).toBe(false)
  })

  it('rejects category with empty name', () => {
    const result = categoryInsertSchema.safeParse({ name: '' })
    expect(result.success).toBe(false)
  })

  it('rejects category with null name', () => {
    const result = categoryInsertSchema.safeParse({ name: null })
    expect(result.success).toBe(false)
  })

  it('rejects category with negative sort_order treated as invalid type when string', () => {
    const result = categoryInsertSchema.safeParse({ name: '食費', sort_order: 'abc' })
    expect(result.success).toBe(false)
  })
})

// ---------------------------------------------------------------------------
// category_keywords
// ---------------------------------------------------------------------------
describe('categoryKeywordInsertSchema', () => {
  it('accepts valid keyword with category_id', () => {
    const result = categoryKeywordInsertSchema.safeParse({
      keyword: '米',
      category_id: '123e4567-e89b-12d3-a456-426614174000',
    })
    expect(result.success).toBe(true)
  })

  it('rejects missing keyword', () => {
    const result = categoryKeywordInsertSchema.safeParse({
      category_id: '123e4567-e89b-12d3-a456-426614174000',
    })
    expect(result.success).toBe(false)
  })

  it('rejects empty keyword', () => {
    const result = categoryKeywordInsertSchema.safeParse({
      keyword: '',
      category_id: '123e4567-e89b-12d3-a456-426614174000',
    })
    expect(result.success).toBe(false)
  })

  it('rejects missing category_id', () => {
    const result = categoryKeywordInsertSchema.safeParse({ keyword: '米' })
    expect(result.success).toBe(false)
  })

  it('rejects invalid uuid for category_id', () => {
    const result = categoryKeywordInsertSchema.safeParse({
      keyword: '米',
      category_id: 'not-a-uuid',
    })
    expect(result.success).toBe(false)
  })
})

// ---------------------------------------------------------------------------
// transactions
// ---------------------------------------------------------------------------
describe('transactionInsertSchema', () => {
  const validTransaction = {
    type: 'expense' as const,
    amount: 1000,
    description: 'コンビニ',
    transaction_date: '2024-01-15',
  }

  it('accepts valid expense transaction', () => {
    const result = transactionInsertSchema.safeParse(validTransaction)
    expect(result.success).toBe(true)
  })

  it('accepts valid income transaction', () => {
    const result = transactionInsertSchema.safeParse({
      ...validTransaction,
      type: 'income',
      description: '給料',
    })
    expect(result.success).toBe(true)
  })

  it('accepts transaction with optional category_id', () => {
    const result = transactionInsertSchema.safeParse({
      ...validTransaction,
      category_id: '123e4567-e89b-12d3-a456-426614174000',
    })
    expect(result.success).toBe(true)
  })

  it('rejects invalid type value', () => {
    const result = transactionInsertSchema.safeParse({
      ...validTransaction,
      type: 'other',
    })
    expect(result.success).toBe(false)
  })

  it('rejects type=transfer (not in enum)', () => {
    const result = transactionInsertSchema.safeParse({
      ...validTransaction,
      type: 'transfer',
    })
    expect(result.success).toBe(false)
  })

  it('rejects amount of zero', () => {
    const result = transactionInsertSchema.safeParse({
      ...validTransaction,
      amount: 0,
    })
    expect(result.success).toBe(false)
  })

  it('rejects negative amount', () => {
    const result = transactionInsertSchema.safeParse({
      ...validTransaction,
      amount: -500,
    })
    expect(result.success).toBe(false)
  })

  it('rejects non-integer amount', () => {
    const result = transactionInsertSchema.safeParse({
      ...validTransaction,
      amount: 100.5,
    })
    expect(result.success).toBe(false)
  })

  it('rejects missing description', () => {
    const { description: _, ...rest } = validTransaction
    const result = transactionInsertSchema.safeParse(rest)
    expect(result.success).toBe(false)
  })

  it('rejects empty description', () => {
    const result = transactionInsertSchema.safeParse({
      ...validTransaction,
      description: '',
    })
    expect(result.success).toBe(false)
  })

  it('rejects missing transaction_date', () => {
    const { transaction_date: _, ...rest } = validTransaction
    const result = transactionInsertSchema.safeParse(rest)
    expect(result.success).toBe(false)
  })

  it('rejects invalid date format', () => {
    const result = transactionInsertSchema.safeParse({
      ...validTransaction,
      transaction_date: '15-01-2024',
    })
    expect(result.success).toBe(false)
  })

  it('rejects invalid uuid for category_id', () => {
    const result = transactionInsertSchema.safeParse({
      ...validTransaction,
      category_id: 'invalid-id',
    })
    expect(result.success).toBe(false)
  })

  it('accepts null category_id (income may omit category)', () => {
    const result = transactionInsertSchema.safeParse({
      ...validTransaction,
      type: 'income',
      category_id: null,
    })
    expect(result.success).toBe(true)
  })
})

// ---------------------------------------------------------------------------
// receipts
// ---------------------------------------------------------------------------
describe('receiptInsertSchema', () => {
  it('accepts valid receipt with only required image_url', () => {
    const result = receiptInsertSchema.safeParse({
      image_url: 'https://example.com/receipt.jpg',
    })
    expect(result.success).toBe(true)
  })

  it('accepts receipt with all optional fields', () => {
    const result = receiptInsertSchema.safeParse({
      image_url: 'https://example.com/receipt.jpg',
      merchant_name: 'セブンイレブン',
      receipt_date: '2024-01-15',
      total_amount: 850,
      raw_ocr_text: 'おにぎり 150円\nコーヒー 130円',
    })
    expect(result.success).toBe(true)
  })

  it('rejects missing image_url', () => {
    const result = receiptInsertSchema.safeParse({
      merchant_name: 'セブンイレブン',
    })
    expect(result.success).toBe(false)
  })

  it('rejects empty image_url', () => {
    const result = receiptInsertSchema.safeParse({ image_url: '' })
    expect(result.success).toBe(false)
  })

  it('rejects negative total_amount', () => {
    const result = receiptInsertSchema.safeParse({
      image_url: 'https://example.com/receipt.jpg',
      total_amount: -100,
    })
    expect(result.success).toBe(false)
  })

  it('rejects invalid receipt_date format', () => {
    const result = receiptInsertSchema.safeParse({
      image_url: 'https://example.com/receipt.jpg',
      receipt_date: 'not-a-date',
    })
    expect(result.success).toBe(false)
  })
})

// ---------------------------------------------------------------------------
// fixed_incomes
// ---------------------------------------------------------------------------
describe('fixedIncomeInsertSchema', () => {
  const validFixedIncome = {
    name: '給料',
    amount: 300000,
    start_date: '2024-01-01',
    day_of_month: 25,
  }

  it('accepts valid fixed income', () => {
    const result = fixedIncomeInsertSchema.safeParse(validFixedIncome)
    expect(result.success).toBe(true)
  })

  it('accepts fixed income with end_date', () => {
    const result = fixedIncomeInsertSchema.safeParse({
      ...validFixedIncome,
      end_date: '2024-12-31',
    })
    expect(result.success).toBe(true)
  })

  it('rejects amount of zero', () => {
    const result = fixedIncomeInsertSchema.safeParse({ ...validFixedIncome, amount: 0 })
    expect(result.success).toBe(false)
  })

  it('rejects negative amount', () => {
    const result = fixedIncomeInsertSchema.safeParse({ ...validFixedIncome, amount: -1 })
    expect(result.success).toBe(false)
  })

  it('rejects day_of_month = 0 (below minimum)', () => {
    const result = fixedIncomeInsertSchema.safeParse({ ...validFixedIncome, day_of_month: 0 })
    expect(result.success).toBe(false)
  })

  it('rejects day_of_month = 32 (above maximum)', () => {
    const result = fixedIncomeInsertSchema.safeParse({ ...validFixedIncome, day_of_month: 32 })
    expect(result.success).toBe(false)
  })

  it('accepts day_of_month = 1 (minimum boundary)', () => {
    const result = fixedIncomeInsertSchema.safeParse({ ...validFixedIncome, day_of_month: 1 })
    expect(result.success).toBe(true)
  })

  it('accepts day_of_month = 31 (maximum boundary)', () => {
    const result = fixedIncomeInsertSchema.safeParse({ ...validFixedIncome, day_of_month: 31 })
    expect(result.success).toBe(true)
  })

  it('rejects non-integer day_of_month', () => {
    const result = fixedIncomeInsertSchema.safeParse({ ...validFixedIncome, day_of_month: 15.5 })
    expect(result.success).toBe(false)
  })

  it('rejects missing name', () => {
    const { name: _, ...rest } = validFixedIncome
    const result = fixedIncomeInsertSchema.safeParse(rest)
    expect(result.success).toBe(false)
  })

  it('rejects missing start_date', () => {
    const { start_date: _, ...rest } = validFixedIncome
    const result = fixedIncomeInsertSchema.safeParse(rest)
    expect(result.success).toBe(false)
  })

  it('rejects invalid start_date format', () => {
    const result = fixedIncomeInsertSchema.safeParse({ ...validFixedIncome, start_date: '2024/01/01' })
    expect(result.success).toBe(false)
  })
})

// ---------------------------------------------------------------------------
// fixed_expenses
// ---------------------------------------------------------------------------
describe('fixedExpenseInsertSchema', () => {
  const validFixedExpense = {
    name: '家賃',
    amount: 80000,
    start_date: '2024-01-01',
    day_of_month: 1,
  }

  it('accepts valid fixed expense', () => {
    const result = fixedExpenseInsertSchema.safeParse(validFixedExpense)
    expect(result.success).toBe(true)
  })

  it('accepts fixed expense with category_id', () => {
    const result = fixedExpenseInsertSchema.safeParse({
      ...validFixedExpense,
      category_id: '123e4567-e89b-12d3-a456-426614174000',
    })
    expect(result.success).toBe(true)
  })

  it('rejects zero amount', () => {
    const result = fixedExpenseInsertSchema.safeParse({ ...validFixedExpense, amount: 0 })
    expect(result.success).toBe(false)
  })

  it('rejects day_of_month = 0', () => {
    const result = fixedExpenseInsertSchema.safeParse({ ...validFixedExpense, day_of_month: 0 })
    expect(result.success).toBe(false)
  })

  it('rejects day_of_month = 32', () => {
    const result = fixedExpenseInsertSchema.safeParse({ ...validFixedExpense, day_of_month: 32 })
    expect(result.success).toBe(false)
  })

  it('rejects invalid uuid for category_id', () => {
    const result = fixedExpenseInsertSchema.safeParse({
      ...validFixedExpense,
      category_id: 'bad-id',
    })
    expect(result.success).toBe(false)
  })
})

// ---------------------------------------------------------------------------
// validate helper functions
// ---------------------------------------------------------------------------
describe('validateCategoryInsert', () => {
  it('returns parsed data on valid input', () => {
    const data = validateCategoryInsert({ name: '食費', icon: '🍱', color: '#FF6B6B' })
    expect(data.name).toBe('食費')
  })

  it('throws on invalid input', () => {
    expect(() => validateCategoryInsert({ name: '' })).toThrow()
  })
})

describe('validateTransactionInsert', () => {
  it('returns parsed data on valid input', () => {
    const data = validateTransactionInsert({
      type: 'expense',
      amount: 500,
      description: 'test',
      transaction_date: '2024-06-01',
    })
    expect(data.amount).toBe(500)
  })

  it('throws on amount=0', () => {
    expect(() =>
      validateTransactionInsert({
        type: 'expense',
        amount: 0,
        description: 'test',
        transaction_date: '2024-06-01',
      })
    ).toThrow()
  })
})

describe('validateFixedIncomeInsert', () => {
  it('throws on day_of_month out of range', () => {
    expect(() =>
      validateFixedIncomeInsert({
        name: '給料',
        amount: 300000,
        start_date: '2024-01-01',
        day_of_month: 32,
      })
    ).toThrow()
  })
})

describe('validateFixedExpenseInsert', () => {
  it('throws on negative amount', () => {
    expect(() =>
      validateFixedExpenseInsert({
        name: '家賃',
        amount: -1,
        start_date: '2024-01-01',
        day_of_month: 1,
      })
    ).toThrow()
  })
})
