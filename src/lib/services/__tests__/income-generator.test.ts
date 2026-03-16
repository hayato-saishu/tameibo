import { describe, it, expect, vi, beforeEach } from 'vitest'
import type { SupabaseClient } from '@supabase/supabase-js'
import type { Database } from '../../supabase/database.types'
import type { FixedIncome } from '../../db/types'

// ---------------------------------------------------------------------------
// Fixtures
// ---------------------------------------------------------------------------

const USER_ID = '123e4567-e89b-42d3-a456-426614174001'
const INCOME_ID_1 = '123e4567-e89b-42d3-a456-426614174002'
const INCOME_ID_2 = '123e4567-e89b-42d3-a456-426614174003'
const TX_ID = '123e4567-e89b-42d3-a456-426614174004'

const makeFixedIncome = (overrides: Partial<FixedIncome> = {}): FixedIncome => ({
  id: INCOME_ID_1,
  name: '給与',
  amount: 250000,
  start_date: '2024-01-01',
  end_date: null,
  day_of_month: 25,
  is_active: true,
  created_at: '2024-01-01T00:00:00Z',
  ...overrides,
})

// ---------------------------------------------------------------------------
// Mocks
// ---------------------------------------------------------------------------

const mockFixedIncomeRepo = {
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

vi.mock('@/lib/repositories/fixed-income-repository', () => ({
  createFixedIncomeRepository: vi.fn(() => mockFixedIncomeRepo),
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

import { generateMonthlyIncome } from '../income-generator'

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
  // Reset the chain mock to return proper values by default
  mockLimit.mockResolvedValue({ data: [], error: null })
  mockLte.mockReturnValue({ limit: mockLimit })
  mockGte.mockReturnValue({ lte: mockLte })
  mockEqInner.mockReturnValue({ gte: mockGte })
  mockSelectIdempotency.mockReturnValue({ eq: mockEqInner })
  mockFromIdempotency.mockReturnValue({ select: mockSelectIdempotency })
})

// ===========================================================================
// generateMonthlyIncome
// ===========================================================================

describe('generateMonthlyIncome', () => {
  it('generates a transaction for an active fixed income in the target month', async () => {
    const income = makeFixedIncome()
    mockFixedIncomeRepo.getActive.mockResolvedValue([income])
    mockNoExistingTransaction()
    mockTxRepo.create.mockResolvedValue({ id: TX_ID })

    await generateMonthlyIncome(mockSupabase, USER_ID, 2024, 3)

    expect(mockTxRepo.create).toHaveBeenCalledWith(
      USER_ID,
      expect.objectContaining({
        type: 'income',
        amount: 250000,
        description: '給与',
        transaction_date: '2024-03-25',
        source_fixed_income_id: INCOME_ID_1,
      })
    )
  })

  it('does not create a duplicate if transaction already exists for the month', async () => {
    const income = makeFixedIncome()
    mockFixedIncomeRepo.getActive.mockResolvedValue([income])
    mockExistingTransaction()

    await generateMonthlyIncome(mockSupabase, USER_ID, 2024, 3)

    expect(mockTxRepo.create).not.toHaveBeenCalled()
  })

  it('skips if start_date is after the target month', async () => {
    // start_date in April, generating for March
    const income = makeFixedIncome({ start_date: '2024-04-01' })
    mockFixedIncomeRepo.getActive.mockResolvedValue([income])

    await generateMonthlyIncome(mockSupabase, USER_ID, 2024, 3)

    expect(mockTxRepo.create).not.toHaveBeenCalled()
  })

  it('skips if end_date is before the target month', async () => {
    // end_date in February, generating for March
    const income = makeFixedIncome({ end_date: '2024-02-28' })
    mockFixedIncomeRepo.getActive.mockResolvedValue([income])

    await generateMonthlyIncome(mockSupabase, USER_ID, 2024, 3)

    expect(mockTxRepo.create).not.toHaveBeenCalled()
  })

  it('clamps day_of_month to the last day of the month (31 in Feb → 29 in leap year)', async () => {
    const income = makeFixedIncome({ day_of_month: 31 })
    mockFixedIncomeRepo.getActive.mockResolvedValue([income])
    mockNoExistingTransaction()
    mockTxRepo.create.mockResolvedValue({ id: TX_ID })

    // 2024 is a leap year
    await generateMonthlyIncome(mockSupabase, USER_ID, 2024, 2)

    expect(mockTxRepo.create).toHaveBeenCalledWith(
      USER_ID,
      expect.objectContaining({ transaction_date: '2024-02-29' })
    )
  })

  it('clamps day_of_month to last day for non-leap February (31 → 28)', async () => {
    const income = makeFixedIncome({ day_of_month: 31, start_date: '2023-01-01' })
    mockFixedIncomeRepo.getActive.mockResolvedValue([income])
    mockNoExistingTransaction()
    mockTxRepo.create.mockResolvedValue({ id: TX_ID })

    // 2023 is not a leap year
    await generateMonthlyIncome(mockSupabase, USER_ID, 2023, 2)

    expect(mockTxRepo.create).toHaveBeenCalledWith(
      USER_ID,
      expect.objectContaining({ transaction_date: '2023-02-28' })
    )
  })

  it('generates transactions for all active fixed incomes', async () => {
    const income1 = makeFixedIncome({ id: INCOME_ID_1, name: '給与', amount: 250000, day_of_month: 25 })
    const income2 = makeFixedIncome({ id: INCOME_ID_2, name: '副業', amount: 50000, day_of_month: 15 })
    mockFixedIncomeRepo.getActive.mockResolvedValue([income1, income2])
    mockNoExistingTransaction()
    mockTxRepo.create.mockResolvedValue({ id: TX_ID })

    await generateMonthlyIncome(mockSupabase, USER_ID, 2024, 3)

    expect(mockTxRepo.create).toHaveBeenCalledTimes(2)
    expect(mockTxRepo.create).toHaveBeenCalledWith(
      USER_ID,
      expect.objectContaining({ description: '給与', transaction_date: '2024-03-25' })
    )
    expect(mockTxRepo.create).toHaveBeenCalledWith(
      USER_ID,
      expect.objectContaining({ description: '副業', transaction_date: '2024-03-15' })
    )
  })

  it('includes start_date month (start_date = first day of target month)', async () => {
    const income = makeFixedIncome({ start_date: '2024-03-01' })
    mockFixedIncomeRepo.getActive.mockResolvedValue([income])
    mockNoExistingTransaction()
    mockTxRepo.create.mockResolvedValue({ id: TX_ID })

    await generateMonthlyIncome(mockSupabase, USER_ID, 2024, 3)

    expect(mockTxRepo.create).toHaveBeenCalledOnce()
  })

  it('includes end_date month (end_date = last day of target month)', async () => {
    const income = makeFixedIncome({ end_date: '2024-03-31' })
    mockFixedIncomeRepo.getActive.mockResolvedValue([income])
    mockNoExistingTransaction()
    mockTxRepo.create.mockResolvedValue({ id: TX_ID })

    await generateMonthlyIncome(mockSupabase, USER_ID, 2024, 3)

    expect(mockTxRepo.create).toHaveBeenCalledOnce()
  })

  it('does nothing when there are no active fixed incomes', async () => {
    mockFixedIncomeRepo.getActive.mockResolvedValue([])

    await generateMonthlyIncome(mockSupabase, USER_ID, 2024, 3)

    expect(mockTxRepo.create).not.toHaveBeenCalled()
  })
})
