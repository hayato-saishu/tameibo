import { describe, it, expect, vi, beforeEach } from 'vitest'
import type { SupabaseClient } from '@supabase/supabase-js'
import type { Database } from '../../supabase/database.types'
import {
  createTransactionRepository,
  type MonthlyTrendItem,
} from '../transaction-repository'

// ---------------------------------------------------------------------------
// Mock Supabase client factory
// ---------------------------------------------------------------------------

type MockQueryBuilder = {
  select: ReturnType<typeof vi.fn>
  eq: ReturnType<typeof vi.fn>
  gte: ReturnType<typeof vi.fn>
  lt: ReturnType<typeof vi.fn>
  order: ReturnType<typeof vi.fn>
  insert: ReturnType<typeof vi.fn>
  update: ReturnType<typeof vi.fn>
  delete: ReturnType<typeof vi.fn>
  single: ReturnType<typeof vi.fn>
  not: ReturnType<typeof vi.fn>
}

function buildMockQueryBuilder(overrides: Partial<MockQueryBuilder> = {}): MockQueryBuilder {
  const builder: MockQueryBuilder = {
    select: vi.fn().mockReturnThis(),
    insert: vi.fn().mockReturnThis(),
    update: vi.fn().mockReturnThis(),
    delete: vi.fn().mockReturnThis(),
    eq: vi.fn().mockReturnThis(),
    single: vi.fn().mockReturnThis(),
    order: vi.fn().mockReturnThis(),
    gte: vi.fn().mockReturnThis(),
    lt: vi.fn().mockReturnThis(),
    not: vi.fn().mockReturnThis(),
    ...overrides,
  }
  return builder
}

function buildMockSupabaseClient(
  queryBuilder: MockQueryBuilder
): SupabaseClient<Database> {
  return {
    from: vi.fn().mockReturnValue(queryBuilder),
  } as unknown as SupabaseClient<Database>
}

// ---------------------------------------------------------------------------
// Fixtures
// ---------------------------------------------------------------------------

const USER_ID = '00000000-0000-0000-0000-000000000001'

type RawTransaction = {
  type: 'income' | 'expense'
  amount: number
  transaction_date: string
}

function makeRawTx(
  type: 'income' | 'expense',
  amount: number,
  date: string
): RawTransaction {
  return { type, amount, transaction_date: date }
}

// ---------------------------------------------------------------------------
// Helper: build a mock client whose .order() terminal resolves with given data
// ---------------------------------------------------------------------------

function buildClientWithTransactions(
  rows: RawTransaction[]
): SupabaseClient<Database> {
  const qb = buildMockQueryBuilder()
  qb.order = vi.fn().mockResolvedValue({ data: rows, error: null })
  return buildMockSupabaseClient(qb)
}

// ---------------------------------------------------------------------------
// getMonthlyTrend tests
// ---------------------------------------------------------------------------

describe('TransactionRepository.getMonthlyTrend', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  // -------------------------------------------------------------------------
  // Return type & structure
  // -------------------------------------------------------------------------

  it('returns data for the past N months (default 12)', async () => {
    const client = buildClientWithTransactions([])
    const repo = createTransactionRepository(client)

    const result = await repo.getMonthlyTrend(USER_ID, 12, 2025, 3)

    expect(result).toHaveLength(12)
  })

  it('returns data for the past N months when N=3', async () => {
    const client = buildClientWithTransactions([])
    const repo = createTransactionRepository(client)

    const result = await repo.getMonthlyTrend(USER_ID, 3, 2025, 3)

    expect(result).toHaveLength(3)
  })

  it('each item has year, month, label, income, expense fields', async () => {
    const client = buildClientWithTransactions([])
    const repo = createTransactionRepository(client)

    const result = await repo.getMonthlyTrend(USER_ID, 1, 2025, 3)

    expect(result[0]).toMatchObject({
      year: expect.any(Number),
      month: expect.any(Number),
      label: expect.any(String),
      income: expect.any(Number),
      expense: expect.any(Number),
    })
  })

  // -------------------------------------------------------------------------
  // Correct income/expense totals per month
  // -------------------------------------------------------------------------

  it('returns correct income total and expense total per month', async () => {
    const rows: RawTransaction[] = [
      makeRawTx('income', 100_000, '2025-03-05'),
      makeRawTx('income', 50_000, '2025-03-15'),
      makeRawTx('expense', 20_000, '2025-03-10'),
      makeRawTx('expense', 5_000, '2025-03-20'),
    ]
    const client = buildClientWithTransactions(rows)
    const repo = createTransactionRepository(client)

    const result = await repo.getMonthlyTrend(USER_ID, 1, 2025, 3)

    const march = result.find((r) => r.year === 2025 && r.month === 3)
    expect(march).toBeDefined()
    expect(march!.income).toBe(150_000)
    expect(march!.expense).toBe(25_000)
  })

  it('sums only income transactions for income total', async () => {
    const rows: RawTransaction[] = [
      makeRawTx('income', 80_000, '2025-03-01'),
      makeRawTx('expense', 10_000, '2025-03-01'),
    ]
    const client = buildClientWithTransactions(rows)
    const repo = createTransactionRepository(client)

    const result = await repo.getMonthlyTrend(USER_ID, 1, 2025, 3)

    const march = result.find((r) => r.year === 2025 && r.month === 3)!
    expect(march.income).toBe(80_000)
    expect(march.expense).toBe(10_000)
  })

  // -------------------------------------------------------------------------
  // Gap filling — months with no transactions must be included as 0
  // -------------------------------------------------------------------------

  it('includes months with no transactions as zeros (no gaps)', async () => {
    // Only March transactions, but we request 3 months (Jan, Feb, Mar 2025)
    const rows: RawTransaction[] = [
      makeRawTx('income', 200_000, '2025-03-01'),
    ]
    const client = buildClientWithTransactions(rows)
    const repo = createTransactionRepository(client)

    const result = await repo.getMonthlyTrend(USER_ID, 3, 2025, 3)

    expect(result).toHaveLength(3)
    const jan = result.find((r) => r.year === 2025 && r.month === 1)
    const feb = result.find((r) => r.year === 2025 && r.month === 2)
    expect(jan).toBeDefined()
    expect(feb).toBeDefined()
    expect(jan!.income).toBe(0)
    expect(jan!.expense).toBe(0)
    expect(feb!.income).toBe(0)
    expect(feb!.expense).toBe(0)
  })

  it('all months have income=0 and expense=0 when no transactions exist', async () => {
    const client = buildClientWithTransactions([])
    const repo = createTransactionRepository(client)

    const result = await repo.getMonthlyTrend(USER_ID, 6, 2025, 3)

    for (const item of result) {
      expect(item.income).toBe(0)
      expect(item.expense).toBe(0)
    }
  })

  // -------------------------------------------------------------------------
  // Sorted ascending (oldest first)
  // -------------------------------------------------------------------------

  it('is sorted ascending by year/month (oldest first)', async () => {
    const client = buildClientWithTransactions([])
    const repo = createTransactionRepository(client)

    const result = await repo.getMonthlyTrend(USER_ID, 6, 2025, 3)

    for (let i = 1; i < result.length; i++) {
      const prev = result[i - 1]
      const curr = result[i]
      const prevVal = prev.year * 100 + prev.month
      const currVal = curr.year * 100 + curr.month
      expect(currVal).toBeGreaterThan(prevVal)
    }
  })

  it('last item in result is the reference month (current month)', async () => {
    const client = buildClientWithTransactions([])
    const repo = createTransactionRepository(client)

    const result = await repo.getMonthlyTrend(USER_ID, 6, 2025, 3)

    const last = result[result.length - 1]
    expect(last.year).toBe(2025)
    expect(last.month).toBe(3)
  })

  // -------------------------------------------------------------------------
  // Label format
  // -------------------------------------------------------------------------

  it('label is formatted as "M月" (e.g. "3月" for March)', async () => {
    const client = buildClientWithTransactions([])
    const repo = createTransactionRepository(client)

    const result = await repo.getMonthlyTrend(USER_ID, 1, 2025, 3)

    expect(result[0].label).toBe('3月')
  })

  it('label is "1月" for January', async () => {
    const client = buildClientWithTransactions([])
    const repo = createTransactionRepository(client)

    const result = await repo.getMonthlyTrend(USER_ID, 1, 2025, 1)

    expect(result[0].label).toBe('1月')
  })

  // -------------------------------------------------------------------------
  // Year boundary — wraps from December to January correctly
  // -------------------------------------------------------------------------

  it('handles year boundary (previous year months included)', async () => {
    // Requesting 3 months ending at 2025-01: should include 2024-11, 2024-12, 2025-01
    const client = buildClientWithTransactions([])
    const repo = createTransactionRepository(client)

    const result = await repo.getMonthlyTrend(USER_ID, 3, 2025, 1)

    expect(result[0]).toMatchObject({ year: 2024, month: 11 })
    expect(result[1]).toMatchObject({ year: 2024, month: 12 })
    expect(result[2]).toMatchObject({ year: 2025, month: 1 })
  })

  // -------------------------------------------------------------------------
  // Supabase query
  // -------------------------------------------------------------------------

  it('queries the transactions table for the correct user', async () => {
    const qb = buildMockQueryBuilder()
    qb.order = vi.fn().mockResolvedValue({ data: [], error: null })
    const client = buildMockSupabaseClient(qb)
    const repo = createTransactionRepository(client)

    await repo.getMonthlyTrend(USER_ID, 3, 2025, 3)

    expect(client.from).toHaveBeenCalledWith('transactions')
    expect(qb.eq).toHaveBeenCalledWith('user_id', USER_ID)
  })

  it('throws RepositoryError when Supabase returns an error', async () => {
    const qb = buildMockQueryBuilder()
    qb.order = vi.fn().mockResolvedValue({
      data: null,
      error: { message: 'DB failure', code: '42000' },
    })
    const client = buildMockSupabaseClient(qb)
    const repo = createTransactionRepository(client)

    await expect(repo.getMonthlyTrend(USER_ID, 3, 2025, 3)).rejects.toThrow('DB failure')
  })
})
