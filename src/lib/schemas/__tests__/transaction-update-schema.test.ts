import { describe, it, expect } from 'vitest'
import { ZodError } from 'zod'
import { transactionUpdateSchema, validateTransactionUpdate } from '../transaction-schema'
import type { TransactionUpdate } from '../../db/types'

// ---------------------------------------------------------------------------
// Shared fixture
// ---------------------------------------------------------------------------

// arbitrary fixture UUIDs — not real database rows
const VALID_UUID = '123e4567-e89b-12d3-a456-426614174000'
const ANOTHER_UUID = 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11'

// ---------------------------------------------------------------------------
// transactionUpdateSchema — accepts partial data
// ---------------------------------------------------------------------------

describe('transactionUpdateSchema — partial updates', () => {
  it('accepts empty object (no fields required)', () => {
    const result = transactionUpdateSchema.safeParse({})
    expect(result.success).toBe(true)
  })

  it('accepts updating only amount', () => {
    const result = transactionUpdateSchema.safeParse({ amount: 2000 })
    expect(result.success).toBe(true)
  })

  it('accepts updating only type', () => {
    const result = transactionUpdateSchema.safeParse({ type: 'income' })
    expect(result.success).toBe(true)
  })

  it('accepts updating only description', () => {
    const result = transactionUpdateSchema.safeParse({ description: 'Updated description' })
    expect(result.success).toBe(true)
  })

  it('accepts updating only transaction_date', () => {
    const result = transactionUpdateSchema.safeParse({ transaction_date: '2025-03-01' })
    expect(result.success).toBe(true)
  })

  it('accepts updating only category_id to a valid UUID', () => {
    const result = transactionUpdateSchema.safeParse({ category_id: VALID_UUID })
    expect(result.success).toBe(true)
  })

  it('accepts setting category_id to null', () => {
    const result = transactionUpdateSchema.safeParse({ category_id: null })
    expect(result.success).toBe(true)
  })

  it('accepts all fields (full update)', () => {
    const result = transactionUpdateSchema.safeParse({
      type: 'income',
      amount: 5000,
      description: '給料',
      transaction_date: '2024-12-01',
      category_id: VALID_UUID,
      receipt_id: ANOTHER_UUID,
      source_fixed_income_id: null,
      source_fixed_expense_id: null,
    })
    expect(result.success).toBe(true)
  })

  it('still rejects invalid amount when amount is present', () => {
    const result = transactionUpdateSchema.safeParse({ amount: -500 })
    expect(result.success).toBe(false)
  })

  it('still rejects zero amount when amount is present', () => {
    const result = transactionUpdateSchema.safeParse({ amount: 0 })
    expect(result.success).toBe(false)
  })

  it('still rejects float amount when amount is present', () => {
    const result = transactionUpdateSchema.safeParse({ amount: 1.5 })
    expect(result.success).toBe(false)
  })

  it('still rejects invalid type when type is present', () => {
    const result = transactionUpdateSchema.safeParse({ type: 'debit' })
    expect(result.success).toBe(false)
  })

  it('still rejects empty description when description is present', () => {
    const result = transactionUpdateSchema.safeParse({ description: '' })
    expect(result.success).toBe(false)
  })

  it('still rejects whitespace-only description when description is present', () => {
    const result = transactionUpdateSchema.safeParse({ description: '   ' })
    expect(result.success).toBe(false)
  })

  it('still rejects invalid date format when transaction_date is present', () => {
    const result = transactionUpdateSchema.safeParse({ transaction_date: '2024/01/15' })
    expect(result.success).toBe(false)
  })

  it('still rejects invalid UUID for category_id when present', () => {
    const result = transactionUpdateSchema.safeParse({ category_id: 'not-a-uuid' })
    expect(result.success).toBe(false)
  })

  it('rejects null input', () => {
    const result = transactionUpdateSchema.safeParse(null)
    expect(result.success).toBe(false)
  })

  it('rejects string input', () => {
    const result = transactionUpdateSchema.safeParse('update me')
    expect(result.success).toBe(false)
  })
})

// ---------------------------------------------------------------------------
// transactionUpdateSchema — output type compatibility
// ---------------------------------------------------------------------------

describe('transactionUpdateSchema — output type', () => {
  it('parsed result is assignable to TransactionUpdate', () => {
    const result = transactionUpdateSchema.safeParse({ amount: 1500 })
    expect(result.success).toBe(true)
    if (result.success) {
      const update: TransactionUpdate = result.data
      expect(update.amount).toBe(1500)
      expect(update.type).toBeUndefined()
    }
  })
})

// ---------------------------------------------------------------------------
// validateTransactionUpdate
// ---------------------------------------------------------------------------

describe('validateTransactionUpdate', () => {
  it('returns typed TransactionUpdate on empty object', () => {
    const data = validateTransactionUpdate({})
    const typed: TransactionUpdate = data
    expect(typed).toEqual({})
  })

  it('returns typed TransactionUpdate with partial fields', () => {
    const data = validateTransactionUpdate({ amount: 3000, type: 'income' })
    expect(data.amount).toBe(3000)
    expect(data.type).toBe('income')
    expect(data.description).toBeUndefined()
  })

  it('throws ZodError when provided amount is invalid', () => {
    expect(() => validateTransactionUpdate({ amount: -1 })).toThrow(ZodError)
  })

  it('throws ZodError when provided amount is zero', () => {
    expect(() => validateTransactionUpdate({ amount: 0 })).toThrow(ZodError)
  })

  it('throws ZodError when provided type is invalid', () => {
    expect(() => validateTransactionUpdate({ type: 'unknown' as never })).toThrow(ZodError)
  })

  it('throws ZodError when provided description is empty', () => {
    expect(() => validateTransactionUpdate({ description: '' })).toThrow(ZodError)
  })

  it('throws ZodError when provided description is whitespace-only', () => {
    expect(() => validateTransactionUpdate({ description: '\t\n' })).toThrow(ZodError)
  })

  it('throws ZodError when provided date is malformed', () => {
    expect(() => validateTransactionUpdate({ transaction_date: 'not-a-date' })).toThrow(ZodError)
  })

  it('throws ZodError on null input', () => {
    expect(() => validateTransactionUpdate(null)).toThrow(ZodError)
  })

  it('does not include unknown properties in returned value', () => {
    const data = validateTransactionUpdate({ amount: 100, extra: 'ignored' } as never)
    expect((data as Record<string, unknown>).extra).toBeUndefined()
  })
})
