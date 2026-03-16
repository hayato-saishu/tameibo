import { describe, it, expect } from 'vitest'
import { ZodError } from 'zod'
import { transactionInsertSchema, validateTransactionInsert } from '../transaction-schema'
import type { TransactionInsert } from '../../db/types'

// ---------------------------------------------------------------------------
// Shared fixture
// ---------------------------------------------------------------------------

// arbitrary fixture UUIDs — not real database rows
const VALID_UUID = '123e4567-e89b-12d3-a456-426614174000'
const ANOTHER_UUID = 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11'

const minimalValid: TransactionInsert = {
  type: 'expense',
  amount: 1000,
  description: 'コンビニ',
  transaction_date: '2024-01-15',
}

// ---------------------------------------------------------------------------
// transactionInsertSchema — type field
// ---------------------------------------------------------------------------

describe('transactionInsertSchema — type field', () => {
  it('accepts "income"', () => {
    const result = transactionInsertSchema.safeParse({ ...minimalValid, type: 'income' })
    expect(result.success).toBe(true)
  })

  it('accepts "expense"', () => {
    const result = transactionInsertSchema.safeParse(minimalValid)
    expect(result.success).toBe(true)
  })

  it('rejects missing type', () => {
    const { type: _, ...rest } = minimalValid
    const result = transactionInsertSchema.safeParse(rest)
    expect(result.success).toBe(false)
  })

  it('rejects null type', () => {
    const result = transactionInsertSchema.safeParse({ ...minimalValid, type: null })
    expect(result.success).toBe(false)
  })

  it('rejects "transfer" type', () => {
    const result = transactionInsertSchema.safeParse({ ...minimalValid, type: 'transfer' })
    expect(result.success).toBe(false)
  })

  it('rejects "INCOME" (case-sensitive)', () => {
    const result = transactionInsertSchema.safeParse({ ...minimalValid, type: 'INCOME' })
    expect(result.success).toBe(false)
  })

  it('rejects numeric type', () => {
    const result = transactionInsertSchema.safeParse({ ...minimalValid, type: 1 })
    expect(result.success).toBe(false)
  })

  it('rejects empty string type', () => {
    const result = transactionInsertSchema.safeParse({ ...minimalValid, type: '' })
    expect(result.success).toBe(false)
  })
})

// ---------------------------------------------------------------------------
// transactionInsertSchema — amount field
// ---------------------------------------------------------------------------

describe('transactionInsertSchema — amount field', () => {
  it('accepts amount = 1 (minimum positive integer)', () => {
    const result = transactionInsertSchema.safeParse({ ...minimalValid, amount: 1 })
    expect(result.success).toBe(true)
  })

  it('accepts a very large amount', () => {
    const result = transactionInsertSchema.safeParse({ ...minimalValid, amount: 999_999_999 })
    expect(result.success).toBe(true)
  })

  it('rejects amount = 0', () => {
    const result = transactionInsertSchema.safeParse({ ...minimalValid, amount: 0 })
    expect(result.success).toBe(false)
  })

  it('rejects negative amount', () => {
    const result = transactionInsertSchema.safeParse({ ...minimalValid, amount: -1 })
    expect(result.success).toBe(false)
  })

  it('rejects float amount (non-integer)', () => {
    const result = transactionInsertSchema.safeParse({ ...minimalValid, amount: 100.5 })
    expect(result.success).toBe(false)
  })

  it('rejects string amount', () => {
    const result = transactionInsertSchema.safeParse({ ...minimalValid, amount: '1000' })
    expect(result.success).toBe(false)
  })

  it('rejects NaN as amount', () => {
    const result = transactionInsertSchema.safeParse({ ...minimalValid, amount: NaN })
    expect(result.success).toBe(false)
  })

  it('rejects null amount', () => {
    const result = transactionInsertSchema.safeParse({ ...minimalValid, amount: null })
    expect(result.success).toBe(false)
  })

  it('rejects missing amount', () => {
    const { amount: _, ...rest } = minimalValid
    const result = transactionInsertSchema.safeParse(rest)
    expect(result.success).toBe(false)
  })

  it('rejects amount exceeding max (1_000_000_000)', () => {
    const result = transactionInsertSchema.safeParse({ ...minimalValid, amount: 1_000_000_000 })
    expect(result.success).toBe(false)
  })
})

// ---------------------------------------------------------------------------
// transactionInsertSchema — description field
// ---------------------------------------------------------------------------

describe('transactionInsertSchema — description field', () => {
  it('accepts a normal description string', () => {
    const result = transactionInsertSchema.safeParse({ ...minimalValid, description: 'スーパー買い物' })
    expect(result.success).toBe(true)
  })

  it('accepts a description with special characters', () => {
    const result = transactionInsertSchema.safeParse({
      ...minimalValid,
      description: "Café & Résumé <test> 'quotes' \"double\"",
    })
    expect(result.success).toBe(true)
  })

  it('accepts a description with multi-byte characters', () => {
    const result = transactionInsertSchema.safeParse({ ...minimalValid, description: 'ランチ (ramen)' })
    expect(result.success).toBe(true)
  })

  it('rejects empty description', () => {
    const result = transactionInsertSchema.safeParse({ ...minimalValid, description: '' })
    expect(result.success).toBe(false)
  })

  it('rejects whitespace-only description', () => {
    const result = transactionInsertSchema.safeParse({ ...minimalValid, description: '   ' })
    expect(result.success).toBe(false)
  })

  it('rejects null description', () => {
    const result = transactionInsertSchema.safeParse({ ...minimalValid, description: null })
    expect(result.success).toBe(false)
  })

  it('rejects missing description', () => {
    const { description: _, ...rest } = minimalValid
    const result = transactionInsertSchema.safeParse(rest)
    expect(result.success).toBe(false)
  })
})

// ---------------------------------------------------------------------------
// transactionInsertSchema — transaction_date field
// ---------------------------------------------------------------------------

describe('transactionInsertSchema — transaction_date field', () => {
  it('accepts a valid YYYY-MM-DD date', () => {
    const result = transactionInsertSchema.safeParse({ ...minimalValid, transaction_date: '2024-06-30' })
    expect(result.success).toBe(true)
  })

  it('accepts a future date (future dates are allowed)', () => {
    const result = transactionInsertSchema.safeParse({ ...minimalValid, transaction_date: '2099-12-31' })
    expect(result.success).toBe(true)
  })

  it('accepts a past date', () => {
    const result = transactionInsertSchema.safeParse({ ...minimalValid, transaction_date: '2000-01-01' })
    expect(result.success).toBe(true)
  })

  it('rejects DD-MM-YYYY format', () => {
    const result = transactionInsertSchema.safeParse({ ...minimalValid, transaction_date: '15-01-2024' })
    expect(result.success).toBe(false)
  })

  it('rejects MM/DD/YYYY format', () => {
    const result = transactionInsertSchema.safeParse({ ...minimalValid, transaction_date: '01/15/2024' })
    expect(result.success).toBe(false)
  })

  it('rejects ISO datetime string (extra characters)', () => {
    const result = transactionInsertSchema.safeParse({
      ...minimalValid,
      transaction_date: '2024-01-15T00:00:00Z',
    })
    expect(result.success).toBe(false)
  })

  it('rejects empty string date', () => {
    const result = transactionInsertSchema.safeParse({ ...minimalValid, transaction_date: '' })
    expect(result.success).toBe(false)
  })

  it('rejects missing transaction_date', () => {
    const { transaction_date: _, ...rest } = minimalValid
    const result = transactionInsertSchema.safeParse(rest)
    expect(result.success).toBe(false)
  })

  it('rejects null transaction_date', () => {
    const result = transactionInsertSchema.safeParse({ ...minimalValid, transaction_date: null })
    expect(result.success).toBe(false)
  })

  it('rejects structurally-valid but semantically-invalid date "2024-02-30"', () => {
    const result = transactionInsertSchema.safeParse({ ...minimalValid, transaction_date: '2024-02-30' })
    expect(result.success).toBe(false)
  })

  it('rejects month 13 "2024-13-01"', () => {
    const result = transactionInsertSchema.safeParse({ ...minimalValid, transaction_date: '2024-13-01' })
    expect(result.success).toBe(false)
  })

  it('rejects day 00 "2024-01-00"', () => {
    const result = transactionInsertSchema.safeParse({ ...minimalValid, transaction_date: '2024-01-00' })
    expect(result.success).toBe(false)
  })
})

// ---------------------------------------------------------------------------
// transactionInsertSchema — optional UUID fields
// ---------------------------------------------------------------------------

describe('transactionInsertSchema — optional UUID fields', () => {
  it('accepts all optional UUID fields as valid UUIDs', () => {
    const result = transactionInsertSchema.safeParse({
      ...minimalValid,
      category_id: VALID_UUID,
      receipt_id: ANOTHER_UUID,
      source_fixed_income_id: VALID_UUID,
      source_fixed_expense_id: ANOTHER_UUID,
    })
    expect(result.success).toBe(true)
  })

  it('accepts all optional UUID fields as null', () => {
    const result = transactionInsertSchema.safeParse({
      ...minimalValid,
      category_id: null,
      receipt_id: null,
      source_fixed_income_id: null,
      source_fixed_expense_id: null,
    })
    expect(result.success).toBe(true)
  })

  it('accepts omitting all optional UUID fields', () => {
    const result = transactionInsertSchema.safeParse(minimalValid)
    expect(result.success).toBe(true)
  })

  it('rejects invalid category_id format', () => {
    const result = transactionInsertSchema.safeParse({ ...minimalValid, category_id: 'not-a-uuid' })
    expect(result.success).toBe(false)
  })

  it('rejects invalid receipt_id format', () => {
    const result = transactionInsertSchema.safeParse({ ...minimalValid, receipt_id: 'not-a-uuid' })
    expect(result.success).toBe(false)
  })

  it('rejects invalid source_fixed_income_id format', () => {
    const result = transactionInsertSchema.safeParse({
      ...minimalValid,
      source_fixed_income_id: 'bad',
    })
    expect(result.success).toBe(false)
  })

  it('rejects invalid source_fixed_expense_id format', () => {
    const result = transactionInsertSchema.safeParse({
      ...minimalValid,
      source_fixed_expense_id: 'bad',
    })
    expect(result.success).toBe(false)
  })

  it('rejects numeric category_id', () => {
    const result = transactionInsertSchema.safeParse({ ...minimalValid, category_id: 42 })
    expect(result.success).toBe(false)
  })
})

// ---------------------------------------------------------------------------
// transactionInsertSchema — unknown fields are stripped (not included in output)
// ---------------------------------------------------------------------------

describe('transactionInsertSchema — extra fields', () => {
  it('strips unknown fields from parsed output', () => {
    const result = transactionInsertSchema.safeParse({
      ...minimalValid,
      unknownField: 'surprise',
    })
    expect(result.success).toBe(true)
    if (result.success) {
      expect((result.data as Record<string, unknown>).unknownField).toBeUndefined()
    }
  })
})

// ---------------------------------------------------------------------------
// transactionInsertSchema — whole-object edge cases
// ---------------------------------------------------------------------------

describe('transactionInsertSchema — whole-object edge cases', () => {
  it('rejects null input', () => {
    const result = transactionInsertSchema.safeParse(null)
    expect(result.success).toBe(false)
  })

  it('rejects undefined input', () => {
    const result = transactionInsertSchema.safeParse(undefined)
    expect(result.success).toBe(false)
  })

  it('rejects array input', () => {
    const result = transactionInsertSchema.safeParse([])
    expect(result.success).toBe(false)
  })

  it('rejects string input', () => {
    const result = transactionInsertSchema.safeParse('not an object')
    expect(result.success).toBe(false)
  })

  it('rejects empty object', () => {
    const result = transactionInsertSchema.safeParse({})
    expect(result.success).toBe(false)
  })
})

// ---------------------------------------------------------------------------
// validateTransactionInsert
// ---------------------------------------------------------------------------

describe('validateTransactionInsert', () => {
  it('returns a typed TransactionInsert on valid data', () => {
    const data = validateTransactionInsert({
      type: 'expense',
      amount: 500,
      description: 'lunch',
      transaction_date: '2024-06-01',
    })
    const typed: TransactionInsert = data
    expect(typed.type).toBe('expense')
    expect(typed.amount).toBe(500)
    expect(typed.description).toBe('lunch')
    expect(typed.transaction_date).toBe('2024-06-01')
  })

  it('returns TransactionInsert with optional fields when provided', () => {
    const data = validateTransactionInsert({
      type: 'income',
      amount: 250000,
      description: '給料',
      transaction_date: '2024-07-25',
      category_id: VALID_UUID,
      receipt_id: null,
      source_fixed_income_id: ANOTHER_UUID,
      source_fixed_expense_id: null,
    })
    expect(data.category_id).toBe(VALID_UUID)
    expect(data.receipt_id).toBeNull()
    expect(data.source_fixed_income_id).toBe(ANOTHER_UUID)
  })

  it('throws ZodError when amount is zero', () => {
    expect(() =>
      validateTransactionInsert({
        type: 'expense',
        amount: 0,
        description: 'test',
        transaction_date: '2024-06-01',
      })
    ).toThrow(ZodError)
  })

  it('throws ZodError when amount is negative', () => {
    expect(() =>
      validateTransactionInsert({
        type: 'expense',
        amount: -100,
        description: 'test',
        transaction_date: '2024-06-01',
      })
    ).toThrow(ZodError)
  })

  it('throws ZodError when type is invalid', () => {
    expect(() =>
      validateTransactionInsert({
        type: 'credit',
        amount: 100,
        description: 'test',
        transaction_date: '2024-06-01',
      })
    ).toThrow(ZodError)
  })

  it('throws ZodError when description is whitespace-only', () => {
    expect(() =>
      validateTransactionInsert({
        type: 'expense',
        amount: 100,
        description: '  ',
        transaction_date: '2024-06-01',
      })
    ).toThrow(ZodError)
  })

  it('throws ZodError when date format is wrong', () => {
    expect(() =>
      validateTransactionInsert({
        type: 'expense',
        amount: 100,
        description: 'test',
        transaction_date: '06/01/2024',
      })
    ).toThrow(ZodError)
  })

  it('throws ZodError on null input', () => {
    expect(() => validateTransactionInsert(null)).toThrow(ZodError)
  })

  it('throws ZodError on empty object', () => {
    expect(() => validateTransactionInsert({})).toThrow(ZodError)
  })

  it('does not include unknown properties in returned value', () => {
    const data = validateTransactionInsert({
      type: 'expense',
      amount: 100,
      description: 'test',
      transaction_date: '2024-01-01',
      injected: 'evil',
    })
    expect((data as Record<string, unknown>).injected).toBeUndefined()
  })
})
