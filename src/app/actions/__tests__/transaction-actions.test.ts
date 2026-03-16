/**
 * Tests for src/app/actions/transaction-actions.ts
 *
 * Strategy
 * --------
 * - All external dependencies (Supabase auth + DB, repository) are mocked so
 *   these tests run in Node without a real database or Next.js runtime.
 * - Each test drives a single behaviour: happy path, auth failure, validation
 *   failure, repository error, or edge-case input.
 *
 * TDD cycle: tests were written BEFORE the implementation file.
 */

import { describe, it, expect, vi, beforeEach } from 'vitest'
import type { Transaction } from '@/lib/db/types'

// ---------------------------------------------------------------------------
// Fixtures
// ---------------------------------------------------------------------------

// Use well-formed UUIDs (v4 structure) so Zod's uuid() validator accepts them.
const USER_ID = '123e4567-e89b-42d3-a456-426614174001'
const TRANSACTION_ID = '123e4567-e89b-42d3-a456-426614174002'
const CATEGORY_ID = '123e4567-e89b-42d3-a456-426614174003'

const sampleTransaction: Transaction = {
  id: TRANSACTION_ID,
  type: 'expense',
  amount: 1000,
  description: 'コンビニ',
  category_id: CATEGORY_ID,
  transaction_date: '2024-01-15',
  receipt_id: null,
  source_fixed_income_id: null,
  source_fixed_expense_id: null,
  created_at: '2024-01-15T10:00:00Z',
}

// ---------------------------------------------------------------------------
// Mock: repository
// ---------------------------------------------------------------------------

const mockRepo = {
  findAll: vi.fn(),
  findById: vi.fn(),
  create: vi.fn(),
  update: vi.fn(),
  delete: vi.fn(),
}

vi.mock('@/lib/repositories/transaction-repository', () => ({
  createTransactionRepository: vi.fn(() => mockRepo),
}))

// ---------------------------------------------------------------------------
// Mock: Supabase server client
// ---------------------------------------------------------------------------

const mockGetUser = vi.fn()
const mockSupabaseClient = { auth: { getUser: mockGetUser } }

vi.mock('@/lib/supabase/server', () => ({
  createServerComponentClient: vi.fn(async () => mockSupabaseClient),
}))

// ---------------------------------------------------------------------------
// Mock: schema validation — so we can simulate a non-ZodError being thrown
// ---------------------------------------------------------------------------

vi.mock('@/lib/schemas/transaction-schema', async (importOriginal) => {
  const original = await importOriginal<typeof import('@/lib/schemas/transaction-schema')>()
  return {
    ...original,
    validateTransactionInsert: vi.fn(original.validateTransactionInsert),
    validateTransactionUpdate: vi.fn(original.validateTransactionUpdate),
  }
})

// ---------------------------------------------------------------------------
// Import SUT — must come AFTER vi.mock() calls
// ---------------------------------------------------------------------------

import {
  getTransactions,
  getTransactionById,
  createTransaction,
  updateTransaction,
  deleteTransaction,
} from '../transaction-actions'
import {
  validateTransactionInsert,
  validateTransactionUpdate,
} from '@/lib/schemas/transaction-schema'

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function authenticatedUser() {
  mockGetUser.mockResolvedValue({ data: { user: { id: USER_ID } }, error: null })
}

function unauthenticatedUser() {
  mockGetUser.mockResolvedValue({ data: { user: null }, error: null })
}

function authError() {
  mockGetUser.mockResolvedValue({ data: { user: null }, error: { message: 'Auth error' } })
}

// ---------------------------------------------------------------------------
// beforeEach: reset all mocks between tests
// ---------------------------------------------------------------------------

beforeEach(() => {
  vi.clearAllMocks()
})

// ===========================================================================
// getTransactions
// ===========================================================================

describe('getTransactions', () => {
  it('returns transactions for the authenticated user', async () => {
    authenticatedUser()
    mockRepo.findAll.mockResolvedValue([sampleTransaction])

    const result = await getTransactions()

    expect(result.success).toBe(true)
    if (result.success) {
      expect(result.data).toEqual([sampleTransaction])
    }
    expect(mockRepo.findAll).toHaveBeenCalledWith(USER_ID)
  })

  it('returns an empty array when the user has no transactions', async () => {
    authenticatedUser()
    mockRepo.findAll.mockResolvedValue([])

    const result = await getTransactions()

    expect(result.success).toBe(true)
    if (result.success) {
      expect(result.data).toEqual([])
    }
  })

  it('returns auth error when user is not logged in', async () => {
    unauthenticatedUser()

    const result = await getTransactions()

    expect(result.success).toBe(false)
    if (!result.success) {
      expect(result.error).toMatch(/not authenticated/i)
    }
    expect(mockRepo.findAll).not.toHaveBeenCalled()
  })

  it('returns auth error when getUser itself fails', async () => {
    authError()

    const result = await getTransactions()

    expect(result.success).toBe(false)
    if (!result.success) {
      expect(result.error).toMatch(/not authenticated/i)
    }
  })

  it('returns error when repository throws', async () => {
    authenticatedUser()
    mockRepo.findAll.mockRejectedValue(new Error('DB failure'))

    const result = await getTransactions()

    expect(result.success).toBe(false)
    if (!result.success) {
      expect(result.error).toBe('DB failure')
    }
  })

  it('returns a generic error message when repository throws a non-Error value', async () => {
    authenticatedUser()
    mockRepo.findAll.mockRejectedValue('string error')

    const result = await getTransactions()

    expect(result.success).toBe(false)
    if (!result.success) {
      expect(typeof result.error).toBe('string')
      expect(result.error.length).toBeGreaterThan(0)
    }
  })
})

// ===========================================================================
// getTransactionById
// ===========================================================================

describe('getTransactionById', () => {
  it('returns the transaction when found', async () => {
    authenticatedUser()
    mockRepo.findById.mockResolvedValue(sampleTransaction)

    const result = await getTransactionById(TRANSACTION_ID)

    expect(result.success).toBe(true)
    if (result.success) {
      expect(result.data).toEqual(sampleTransaction)
    }
    expect(mockRepo.findById).toHaveBeenCalledWith(TRANSACTION_ID, USER_ID)
  })

  it('returns not-found error when repository returns null', async () => {
    authenticatedUser()
    mockRepo.findById.mockResolvedValue(null)

    const result = await getTransactionById(TRANSACTION_ID)

    expect(result.success).toBe(false)
    if (!result.success) {
      expect(result.error).toMatch(/not found/i)
    }
  })

  it('returns auth error when user is not authenticated', async () => {
    unauthenticatedUser()

    const result = await getTransactionById(TRANSACTION_ID)

    expect(result.success).toBe(false)
    if (!result.success) {
      expect(result.error).toMatch(/not authenticated/i)
    }
  })

  it('returns error when id is an empty string', async () => {
    authenticatedUser()

    const result = await getTransactionById('')

    expect(result.success).toBe(false)
    if (!result.success) {
      expect(result.error).toMatch(/invalid/i)
    }
    expect(mockRepo.findById).not.toHaveBeenCalled()
  })

  it('returns error when id is not a valid UUID', async () => {
    authenticatedUser()

    const result = await getTransactionById('not-a-uuid')

    expect(result.success).toBe(false)
    if (!result.success) {
      expect(result.error).toMatch(/invalid/i)
    }
    expect(mockRepo.findById).not.toHaveBeenCalled()
  })

  it('returns error when repository throws', async () => {
    authenticatedUser()
    mockRepo.findById.mockRejectedValue(new Error('network timeout'))

    const result = await getTransactionById(TRANSACTION_ID)

    expect(result.success).toBe(false)
    if (!result.success) {
      expect(result.error).toBe('network timeout')
    }
  })
})

// ===========================================================================
// createTransaction
// ===========================================================================

describe('createTransaction', () => {
  const validInsertPayload = {
    type: 'expense' as const,
    amount: 1000,
    description: 'コンビニ',
    transaction_date: '2024-01-15',
    category_id: CATEGORY_ID,
  }

  it('creates a transaction and returns the created row', async () => {
    authenticatedUser()
    mockRepo.create.mockResolvedValue(sampleTransaction)

    const result = await createTransaction(validInsertPayload)

    expect(result.success).toBe(true)
    if (result.success) {
      expect(result.data).toEqual(sampleTransaction)
    }
    expect(mockRepo.create).toHaveBeenCalledWith(USER_ID, expect.objectContaining({
      type: 'expense',
      amount: 1000,
      description: 'コンビニ',
      transaction_date: '2024-01-15',
    }))
  })

  it('returns auth error when user is not authenticated', async () => {
    unauthenticatedUser()

    const result = await createTransaction(validInsertPayload)

    expect(result.success).toBe(false)
    if (!result.success) {
      expect(result.error).toMatch(/not authenticated/i)
    }
    expect(mockRepo.create).not.toHaveBeenCalled()
  })

  it('returns validation error when type is missing', async () => {
    authenticatedUser()
    const { type: _, ...rest } = validInsertPayload

    const result = await createTransaction(rest as unknown as typeof validInsertPayload)

    expect(result.success).toBe(false)
    if (!result.success) {
      expect(result.error).toBeDefined()
      expect(result.error.length).toBeGreaterThan(0)
    }
    expect(mockRepo.create).not.toHaveBeenCalled()
  })

  it('returns validation error when amount is 0', async () => {
    authenticatedUser()

    const result = await createTransaction({ ...validInsertPayload, amount: 0 })

    expect(result.success).toBe(false)
    expect(mockRepo.create).not.toHaveBeenCalled()
  })

  it('returns validation error when amount is negative', async () => {
    authenticatedUser()

    const result = await createTransaction({ ...validInsertPayload, amount: -500 })

    expect(result.success).toBe(false)
    expect(mockRepo.create).not.toHaveBeenCalled()
  })

  it('returns validation error when amount exceeds maximum', async () => {
    authenticatedUser()

    const result = await createTransaction({ ...validInsertPayload, amount: 1_000_000_000 })

    expect(result.success).toBe(false)
    expect(mockRepo.create).not.toHaveBeenCalled()
  })

  it('returns validation error when description is whitespace-only', async () => {
    authenticatedUser()

    const result = await createTransaction({ ...validInsertPayload, description: '   ' })

    expect(result.success).toBe(false)
    expect(mockRepo.create).not.toHaveBeenCalled()
  })

  it('returns validation error when description is empty', async () => {
    authenticatedUser()

    const result = await createTransaction({ ...validInsertPayload, description: '' })

    expect(result.success).toBe(false)
    expect(mockRepo.create).not.toHaveBeenCalled()
  })

  it('returns validation error when date format is invalid', async () => {
    authenticatedUser()

    const result = await createTransaction({
      ...validInsertPayload,
      transaction_date: '01/15/2024',
    })

    expect(result.success).toBe(false)
    expect(mockRepo.create).not.toHaveBeenCalled()
  })

  it('returns validation error for a calendar-invalid date (2024-02-30)', async () => {
    authenticatedUser()

    const result = await createTransaction({
      ...validInsertPayload,
      transaction_date: '2024-02-30',
    })

    expect(result.success).toBe(false)
    expect(mockRepo.create).not.toHaveBeenCalled()
  })

  it('returns validation error when category_id is not a valid UUID', async () => {
    authenticatedUser()

    const result = await createTransaction({
      ...validInsertPayload,
      category_id: 'not-a-uuid',
    })

    expect(result.success).toBe(false)
    expect(mockRepo.create).not.toHaveBeenCalled()
  })

  it('accepts category_id as null', async () => {
    authenticatedUser()
    mockRepo.create.mockResolvedValue({ ...sampleTransaction, category_id: null })

    const result = await createTransaction({ ...validInsertPayload, category_id: null })

    expect(result.success).toBe(true)
  })

  it('strips unknown fields before calling repository', async () => {
    authenticatedUser()
    mockRepo.create.mockResolvedValue(sampleTransaction)

    const result = await createTransaction({
      ...validInsertPayload,
      injected: 'evil',
    } as unknown as typeof validInsertPayload)

    expect(result.success).toBe(true)
    const calledWith = mockRepo.create.mock.calls[0][1] as Record<string, unknown>
    expect(calledWith['injected']).toBeUndefined()
  })

  it('returns error when repository throws', async () => {
    authenticatedUser()
    mockRepo.create.mockRejectedValue(new Error('constraint violation'))

    const result = await createTransaction(validInsertPayload)

    expect(result.success).toBe(false)
    if (!result.success) {
      expect(result.error).toBe('constraint violation')
    }
  })

  it('returns validation error when input is null', async () => {
    authenticatedUser()

    const result = await createTransaction(null as unknown as typeof validInsertPayload)

    expect(result.success).toBe(false)
    expect(mockRepo.create).not.toHaveBeenCalled()
  })
})

// ===========================================================================
// updateTransaction
// ===========================================================================

describe('updateTransaction', () => {
  const validUpdatePayload = { amount: 2000, description: '居酒屋' }

  it('updates a transaction and returns the updated row', async () => {
    authenticatedUser()
    const updated = { ...sampleTransaction, amount: 2000, description: '居酒屋' }
    mockRepo.update.mockResolvedValue(updated)

    const result = await updateTransaction(TRANSACTION_ID, validUpdatePayload)

    expect(result.success).toBe(true)
    if (result.success) {
      expect(result.data).toEqual(updated)
    }
    expect(mockRepo.update).toHaveBeenCalledWith(
      TRANSACTION_ID,
      USER_ID,
      expect.objectContaining({ amount: 2000, description: '居酒屋' })
    )
  })

  it('returns auth error when user is not authenticated', async () => {
    unauthenticatedUser()

    const result = await updateTransaction(TRANSACTION_ID, validUpdatePayload)

    expect(result.success).toBe(false)
    if (!result.success) {
      expect(result.error).toMatch(/not authenticated/i)
    }
    expect(mockRepo.update).not.toHaveBeenCalled()
  })

  it('returns not-found error when repository returns null', async () => {
    authenticatedUser()
    mockRepo.update.mockResolvedValue(null)

    const result = await updateTransaction(TRANSACTION_ID, validUpdatePayload)

    expect(result.success).toBe(false)
    if (!result.success) {
      expect(result.error).toMatch(/not found/i)
    }
  })

  it('returns error when id is empty string', async () => {
    authenticatedUser()

    const result = await updateTransaction('', validUpdatePayload)

    expect(result.success).toBe(false)
    if (!result.success) {
      expect(result.error).toMatch(/invalid/i)
    }
    expect(mockRepo.update).not.toHaveBeenCalled()
  })

  it('returns validation error when amount is zero', async () => {
    authenticatedUser()

    const result = await updateTransaction(TRANSACTION_ID, { amount: 0 })

    expect(result.success).toBe(false)
    expect(mockRepo.update).not.toHaveBeenCalled()
  })

  it('returns validation error when amount is negative', async () => {
    authenticatedUser()

    const result = await updateTransaction(TRANSACTION_ID, { amount: -1 })

    expect(result.success).toBe(false)
    expect(mockRepo.update).not.toHaveBeenCalled()
  })

  it('returns validation error when description is whitespace-only', async () => {
    authenticatedUser()

    const result = await updateTransaction(TRANSACTION_ID, { description: '  ' })

    expect(result.success).toBe(false)
    expect(mockRepo.update).not.toHaveBeenCalled()
  })

  it('returns validation error when type is invalid', async () => {
    authenticatedUser()

    const result = await updateTransaction(TRANSACTION_ID, {
      type: 'transfer' as 'income',
    })

    expect(result.success).toBe(false)
    expect(mockRepo.update).not.toHaveBeenCalled()
  })

  it('allows partial update with only description', async () => {
    authenticatedUser()
    const updated = { ...sampleTransaction, description: '新しい説明' }
    mockRepo.update.mockResolvedValue(updated)

    const result = await updateTransaction(TRANSACTION_ID, { description: '新しい説明' })

    expect(result.success).toBe(true)
    if (result.success) {
      expect(result.data.description).toBe('新しい説明')
    }
  })

  it('allows partial update with only amount', async () => {
    authenticatedUser()
    const updated = { ...sampleTransaction, amount: 5000 }
    mockRepo.update.mockResolvedValue(updated)

    const result = await updateTransaction(TRANSACTION_ID, { amount: 5000 })

    expect(result.success).toBe(true)
    if (result.success) {
      expect(result.data.amount).toBe(5000)
    }
  })

  it('strips unknown fields before calling repository', async () => {
    authenticatedUser()
    const updated = { ...sampleTransaction, amount: 2000 }
    mockRepo.update.mockResolvedValue(updated)

    await updateTransaction(TRANSACTION_ID, {
      amount: 2000,
      injected: 'evil',
    } as unknown as typeof validUpdatePayload)

    const calledWith = mockRepo.update.mock.calls[0][2] as Record<string, unknown>
    expect(calledWith['injected']).toBeUndefined()
  })

  it('returns error when repository throws', async () => {
    authenticatedUser()
    mockRepo.update.mockRejectedValue(new Error('DB timeout'))

    const result = await updateTransaction(TRANSACTION_ID, validUpdatePayload)

    expect(result.success).toBe(false)
    if (!result.success) {
      expect(result.error).toBe('DB timeout')
    }
  })
})

// ===========================================================================
// deleteTransaction
// ===========================================================================

describe('deleteTransaction', () => {
  it('deletes a transaction and returns success', async () => {
    authenticatedUser()
    mockRepo.delete.mockResolvedValue(true)

    const result = await deleteTransaction(TRANSACTION_ID)

    expect(result.success).toBe(true)
    if (result.success) {
      expect(result.data).toBe(true)
    }
    expect(mockRepo.delete).toHaveBeenCalledWith(TRANSACTION_ID, USER_ID)
  })

  it('returns auth error when user is not authenticated', async () => {
    unauthenticatedUser()

    const result = await deleteTransaction(TRANSACTION_ID)

    expect(result.success).toBe(false)
    if (!result.success) {
      expect(result.error).toMatch(/not authenticated/i)
    }
    expect(mockRepo.delete).not.toHaveBeenCalled()
  })

  it('returns error when id is an empty string', async () => {
    authenticatedUser()

    const result = await deleteTransaction('')

    expect(result.success).toBe(false)
    if (!result.success) {
      expect(result.error).toMatch(/invalid/i)
    }
    expect(mockRepo.delete).not.toHaveBeenCalled()
  })

  it('returns error when id is not a valid UUID', async () => {
    authenticatedUser()

    const result = await deleteTransaction('not-a-uuid')

    expect(result.success).toBe(false)
    if (!result.success) {
      expect(result.error).toMatch(/invalid/i)
    }
    expect(mockRepo.delete).not.toHaveBeenCalled()
  })

  it('returns not found error when transaction does not exist', async () => {
    authenticatedUser()
    mockRepo.delete.mockResolvedValue(false)

    const result = await deleteTransaction(TRANSACTION_ID)

    expect(result.success).toBe(false)
    if (!result.success) {
      expect(result.error).toMatch(/not found/i)
    }
  })

  it('returns error when repository throws', async () => {
    authenticatedUser()
    mockRepo.delete.mockRejectedValue(new Error('permission denied'))

    const result = await deleteTransaction(TRANSACTION_ID)

    expect(result.success).toBe(false)
    if (!result.success) {
      expect(result.error).toBe('permission denied')
    }
  })

  it('returns a generic error string when a non-Error is thrown', async () => {
    authenticatedUser()
    mockRepo.delete.mockRejectedValue({ code: 'UNKNOWN' })

    const result = await deleteTransaction(TRANSACTION_ID)

    expect(result.success).toBe(false)
    if (!result.success) {
      expect(typeof result.error).toBe('string')
    }
  })
})

// ===========================================================================
// Non-ZodError thrown from schema validators (branch coverage for lines 147, 185)
// ===========================================================================

describe('createTransaction — non-ZodError thrown by validator', () => {
  it('returns a generic error message when validateTransactionInsert throws a plain Error', async () => {
    authenticatedUser()
    vi.mocked(validateTransactionInsert).mockImplementationOnce(() => {
      throw new Error('unexpected schema crash')
    })

    const result = await createTransaction({ type: 'expense', amount: 100, description: 'x', transaction_date: '2024-01-01' })

    expect(result.success).toBe(false)
    if (!result.success) {
      expect(result.error).toBe('unexpected schema crash')
    }
    expect(mockRepo.create).not.toHaveBeenCalled()
  })
})

describe('updateTransaction — non-ZodError thrown by validator', () => {
  it('returns a generic error message when validateTransactionUpdate throws a plain Error', async () => {
    authenticatedUser()
    vi.mocked(validateTransactionUpdate).mockImplementationOnce(() => {
      throw new Error('unexpected update schema crash')
    })

    const result = await updateTransaction(TRANSACTION_ID, { amount: 500 })

    expect(result.success).toBe(false)
    if (!result.success) {
      expect(result.error).toBe('unexpected update schema crash')
    }
    expect(mockRepo.update).not.toHaveBeenCalled()
  })
})
