import { describe, it, expect, vi, beforeEach } from 'vitest'
import type { SupabaseClient } from '@supabase/supabase-js'
import type { Database } from '../../supabase/database.types'
import type { FixedExpense } from '../../db/types'
import type { FixedExpenseWithCategory } from '../../repositories/fixed-expense-repository'

// ---------------------------------------------------------------------------
// Fixtures
// ---------------------------------------------------------------------------

const USER_ID = '123e4567-e89b-42d3-a456-426614174001'
const EXPENSE_ID_1 = '123e4567-e89b-42d3-a456-426614174002'
const EXPENSE_ID_2 = '123e4567-e89b-42d3-a456-426614174003'
const CATEGORY_ID = '123e4567-e89b-42d3-a456-426614174004'
const TX_ID = '123e4567-e89b-42d3-a456-426614174005'

const makeFixedExpense = (overrides: Partial<FixedExpense> = {}): FixedExpenseWithCategory => ({
  id: EXPENSE_ID_1,
  name: '家賃',
  amount: 80000,
  category_id: CATEGORY_ID,
  start_date: '2024-01-01',
  end_date: null,
  day_of_month: 27,
  is_active: true,
  created_at: '2024-01-01T00:00:00Z',
  category: { id: CATEGORY_ID, name: '住居費', icon: '🏠', color: '#4CAF50', sort_order: 1, created_at: '2024-01-01T00:00:00Z' },
  ...overrides,
})

// ---------------------------------------------------------------------------
// Mocks
// ---------------------------------------------------------------------------

const mockFixedExpenseRepo = {
  getAll: vi.fn(),
  getActive: vi.fn(),
  create: vi.fn(),
  deactivate: vi.fn(),
}

const mockTxRepo = {
  findAll: vi.fn(),
  findById: vi.fn(),
  create: vi.fn(),
  update: vi.fn(),
  delete: vi.fn(),
}

vi.mock('@/lib/repositories/fixed-expense-repository', () => ({
  createFixedExpenseRepository: vi.fn(() => mockFixedExpenseRepo),
}))

vi.mock('@/lib/repositories/transaction-repository', () => ({
  createTransactionRepository: vi.fn(() => mockTxRepo),
}))

// Mock supabase for idempotency check (direct .from() calls)
const mockLimit = vi.fn()
const mockLte = vi.fn().mockReturnValue({ limit: mockLimit })
const mockGte = vi.fn().mockReturnValue({ lte: mockLte })
const mockEqInner = vi.fn().mockReturnValue({ gte: mockGte })
const mockSelectIdempotency = vi.fn().mockReturnValue({ eq: mockEqInner })
const mockFromIdempotency = vi.fn().mockReturnValue({ select: mockSelectIdempotency })

const mockSupabase = {
  from: mockFromIdempotency,
} as unknown as SupabaseClient<Database>

// ---------------------------------------------------------------------------
// Import SUT — must come after vi.mock() calls
// ---------------------------------------------------------------------------

import { generateMonthlyExpense } from '../expense-generator'

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function mockNoExistingTransaction() {
  mockLimit.mockResolvedValue({ data: [], error: null })
}

function mockExistingTransaction() {
  mockLimit.mockResolvedValue({ data: [{ id: TX_ID }], error: null })
}

// ---------------------------------------------------------------------------
// beforeEach
// ---------------------------------------------------------------------------

beforeEach(() => {
  vi.clearAllMocks()
  mockLimit.mockResolvedValue({ data: [], error: null })
  mockLte.mockReturnValue({ limit: mockLimit })
  mockGte.mockReturnValue({ lte: mockLte })
  mockEqInner.mockReturnValue({ gte: mockGte })
  mockSelectIdempotency.mockReturnValue({ eq: mockEqInner })
  mockFromIdempotency.mockReturnValue({ select: mockSelectIdempotency })
})

// ===========================================================================
// generateMonthlyExpense
// ===========================================================================

describe('generateMonthlyExpense', () => {
  it('generates a transaction for an active fixed expense in the target month', async () => {
    const expense = makeFixedExpense()
    mockFixedExpenseRepo.getActive.mockResolvedValue([expense])
    mockNoExistingTransaction()
    mockTxRepo.create.mockResolvedValue({ id: TX_ID })

    await generateMonthlyExpense(mockSupabase, USER_ID, 2024, 3)

    expect(mockTxRepo.create).toHaveBeenCalledWith(
      USER_ID,
      expect.objectContaining({
        type: 'expense',
        amount: 80000,
        description: '家賃',
        transaction_date: '2024-03-27',
        source_fixed_expense_id: EXPENSE_ID_1,
        category_id: CATEGORY_ID,
      })
    )
  })

  it('does not create a duplicate if transaction already exists for the month', async () => {
    const expense = makeFixedExpense()
    mockFixedExpenseRepo.getActive.mockResolvedValue([expense])
    mockExistingTransaction()

    await generateMonthlyExpense(mockSupabase, USER_ID, 2024, 3)

    expect(mockTxRepo.create).not.toHaveBeenCalled()
  })

  it('skips if start_date is after the target month', async () => {
    const expense = makeFixedExpense({ start_date: '2024-04-01' })
    mockFixedExpenseRepo.getActive.mockResolvedValue([expense])

    await generateMonthlyExpense(mockSupabase, USER_ID, 2024, 3)

    expect(mockTxRepo.create).not.toHaveBeenCalled()
  })

  it('skips if end_date is before the target month', async () => {
    const expense = makeFixedExpense({ end_date: '2024-02-28' })
    mockFixedExpenseRepo.getActive.mockResolvedValue([expense])

    await generateMonthlyExpense(mockSupabase, USER_ID, 2024, 3)

    expect(mockTxRepo.create).not.toHaveBeenCalled()
  })

  it('clamps day_of_month to last day of month (31 → 29 in leap year Feb)', async () => {
    const expense = makeFixedExpense({ day_of_month: 31 })
    mockFixedExpenseRepo.getActive.mockResolvedValue([expense])
    mockNoExistingTransaction()
    mockTxRepo.create.mockResolvedValue({ id: TX_ID })

    await generateMonthlyExpense(mockSupabase, USER_ID, 2024, 2)

    expect(mockTxRepo.create).toHaveBeenCalledWith(
      USER_ID,
      expect.objectContaining({ transaction_date: '2024-02-29' })
    )
  })

  it('clamps day_of_month to 28 in non-leap February', async () => {
    const expense = makeFixedExpense({ day_of_month: 31, start_date: '2023-01-01' })
    mockFixedExpenseRepo.getActive.mockResolvedValue([expense])
    mockNoExistingTransaction()
    mockTxRepo.create.mockResolvedValue({ id: TX_ID })

    await generateMonthlyExpense(mockSupabase, USER_ID, 2023, 2)

    expect(mockTxRepo.create).toHaveBeenCalledWith(
      USER_ID,
      expect.objectContaining({ transaction_date: '2023-02-28' })
    )
  })

  it('generates transactions for all active fixed expenses', async () => {
    const expense1 = makeFixedExpense({ id: EXPENSE_ID_1, name: '家賃', amount: 80000, day_of_month: 27 })
    const expense2 = makeFixedExpense({
      id: EXPENSE_ID_2,
      name: 'Netflix',
      amount: 1490,
      day_of_month: 8,
      category_id: null,
      category: null,
    })
    mockFixedExpenseRepo.getActive.mockResolvedValue([expense1, expense2])
    mockNoExistingTransaction()
    mockTxRepo.create.mockResolvedValue({ id: TX_ID })

    await generateMonthlyExpense(mockSupabase, USER_ID, 2024, 3)

    expect(mockTxRepo.create).toHaveBeenCalledTimes(2)
    expect(mockTxRepo.create).toHaveBeenCalledWith(
      USER_ID,
      expect.objectContaining({ description: '家賃', transaction_date: '2024-03-27' })
    )
    expect(mockTxRepo.create).toHaveBeenCalledWith(
      USER_ID,
      expect.objectContaining({ description: 'Netflix', transaction_date: '2024-03-08' })
    )
  })

  it('sets category_id to null when expense has no category', async () => {
    const expense = makeFixedExpense({ category_id: null, category: null })
    mockFixedExpenseRepo.getActive.mockResolvedValue([expense])
    mockNoExistingTransaction()
    mockTxRepo.create.mockResolvedValue({ id: TX_ID })

    await generateMonthlyExpense(mockSupabase, USER_ID, 2024, 3)

    expect(mockTxRepo.create).toHaveBeenCalledWith(
      USER_ID,
      expect.objectContaining({ category_id: null })
    )
  })

  it('does nothing when there are no active fixed expenses', async () => {
    mockFixedExpenseRepo.getActive.mockResolvedValue([])

    await generateMonthlyExpense(mockSupabase, USER_ID, 2024, 3)

    expect(mockTxRepo.create).not.toHaveBeenCalled()
  })
})
