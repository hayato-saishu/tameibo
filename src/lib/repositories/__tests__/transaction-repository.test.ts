import { describe, it, expect, vi, beforeEach } from 'vitest'
import type { SupabaseClient } from '@supabase/supabase-js'
import type { Database } from '../../supabase/database.types'
import type { Transaction, TransactionInsert, TransactionUpdate } from '../../db/types'
import {
  createTransactionRepository,
  type TransactionRepository,
  type CategorySummary,
} from '../transaction-repository'

// ---------------------------------------------------------------------------
// Mock Supabase client factory
// ---------------------------------------------------------------------------

type MockQueryBuilder = {
  select: ReturnType<typeof vi.fn>
  insert: ReturnType<typeof vi.fn>
  update: ReturnType<typeof vi.fn>
  delete: ReturnType<typeof vi.fn>
  eq: ReturnType<typeof vi.fn>
  single: ReturnType<typeof vi.fn>
  order: ReturnType<typeof vi.fn>
  gte: ReturnType<typeof vi.fn>
  lt: ReturnType<typeof vi.fn>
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
const TRANSACTION_ID = '00000000-0000-0000-0000-000000000002'
const CATEGORY_ID = '00000000-0000-0000-0000-000000000003'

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

const sampleInsert: TransactionInsert = {
  type: 'expense',
  amount: 1000,
  description: 'コンビニ',
  transaction_date: '2024-01-15',
  category_id: CATEGORY_ID,
}

// ---------------------------------------------------------------------------
// findAll
// ---------------------------------------------------------------------------

describe('TransactionRepository.findAll', () => {
  it('returns an array of transactions for a given user', async () => {
    const transactions = [sampleTransaction]
    const qb = buildMockQueryBuilder()
    qb.order = vi.fn().mockResolvedValue({ data: transactions, error: null })
    const client = buildMockSupabaseClient(qb)
    const repo: TransactionRepository = createTransactionRepository(client)

    const result = await repo.findAll(USER_ID)

    expect(result).toEqual(transactions)
    expect(client.from).toHaveBeenCalledWith('transactions')
    expect(qb.select).toHaveBeenCalled()
    expect(qb.eq).toHaveBeenCalledWith('user_id', USER_ID)
  })

  it('returns an empty array when the user has no transactions', async () => {
    const qb = buildMockQueryBuilder()
    qb.order = vi.fn().mockResolvedValue({ data: [], error: null })
    const client = buildMockSupabaseClient(qb)
    const repo = createTransactionRepository(client)

    const result = await repo.findAll(USER_ID)

    expect(result).toEqual([])
  })

  it('throws a RepositoryError when Supabase returns an error', async () => {
    const qb = buildMockQueryBuilder()
    qb.order = vi.fn().mockResolvedValue({
      data: null,
      error: { message: 'DB failure', code: '42000' },
    })
    const client = buildMockSupabaseClient(qb)
    const repo = createTransactionRepository(client)

    await expect(repo.findAll(USER_ID)).rejects.toThrow('DB failure')
  })

  it('orders results by transaction_date descending', async () => {
    const qb = buildMockQueryBuilder()
    qb.order = vi.fn().mockResolvedValue({ data: [], error: null })
    const client = buildMockSupabaseClient(qb)
    const repo = createTransactionRepository(client)

    await repo.findAll(USER_ID)

    expect(qb.order).toHaveBeenCalledWith('transaction_date', { ascending: false })
  })
})

// ---------------------------------------------------------------------------
// findById
// ---------------------------------------------------------------------------

describe('TransactionRepository.findById', () => {
  it('returns the transaction when it exists for that user', async () => {
    const qb = buildMockQueryBuilder()
    qb.single = vi.fn().mockResolvedValue({ data: sampleTransaction, error: null })
    const client = buildMockSupabaseClient(qb)
    const repo = createTransactionRepository(client)

    const result = await repo.findById(TRANSACTION_ID, USER_ID)

    expect(result).toEqual(sampleTransaction)
    expect(qb.eq).toHaveBeenCalledWith('id', TRANSACTION_ID)
    expect(qb.eq).toHaveBeenCalledWith('user_id', USER_ID)
  })

  it('returns null when the transaction does not exist', async () => {
    const qb = buildMockQueryBuilder()
    qb.single = vi.fn().mockResolvedValue({
      data: null,
      error: { code: 'PGRST116', message: 'No rows found' },
    })
    const client = buildMockSupabaseClient(qb)
    const repo = createTransactionRepository(client)

    const result = await repo.findById(TRANSACTION_ID, USER_ID)

    expect(result).toBeNull()
  })

  it('throws a RepositoryError for unexpected DB errors', async () => {
    const qb = buildMockQueryBuilder()
    qb.single = vi.fn().mockResolvedValue({
      data: null,
      error: { code: '42000', message: 'Unexpected error' },
    })
    const client = buildMockSupabaseClient(qb)
    const repo = createTransactionRepository(client)

    await expect(repo.findById(TRANSACTION_ID, USER_ID)).rejects.toThrow('Unexpected error')
  })
})

// ---------------------------------------------------------------------------
// create
// ---------------------------------------------------------------------------

describe('TransactionRepository.create', () => {
  it('inserts a transaction and returns the created row', async () => {
    const created = { ...sampleTransaction }
    const qb = buildMockQueryBuilder()
    qb.single = vi.fn().mockResolvedValue({ data: created, error: null })
    const client = buildMockSupabaseClient(qb)
    const repo = createTransactionRepository(client)

    const result = await repo.create(USER_ID, sampleInsert)

    expect(result).toEqual(created)
    expect(client.from).toHaveBeenCalledWith('transactions')
    expect(qb.insert).toHaveBeenCalledWith({ ...sampleInsert, user_id: USER_ID })
  })

  it('throws a RepositoryError when the insert fails', async () => {
    const qb = buildMockQueryBuilder()
    qb.single = vi.fn().mockResolvedValue({
      data: null,
      error: { message: 'insert failed', code: '23505' },
    })
    const client = buildMockSupabaseClient(qb)
    const repo = createTransactionRepository(client)

    await expect(repo.create(USER_ID, sampleInsert)).rejects.toThrow('insert failed')
  })

  it('does not mutate the input data object', async () => {
    const qb = buildMockQueryBuilder()
    qb.single = vi.fn().mockResolvedValue({ data: sampleTransaction, error: null })
    const client = buildMockSupabaseClient(qb)
    const repo = createTransactionRepository(client)
    const input = { ...sampleInsert }

    await repo.create(USER_ID, input)

    // The original input must not have been mutated with user_id
    expect((input as Record<string, unknown>)['user_id']).toBeUndefined()
  })
})

// ---------------------------------------------------------------------------
// update
// ---------------------------------------------------------------------------

describe('TransactionRepository.update', () => {
  const updateData: TransactionUpdate = { amount: 2000, description: '居酒屋' }

  it('updates a transaction and returns the updated row', async () => {
    const updated = { ...sampleTransaction, amount: 2000, description: '居酒屋' }
    const qb = buildMockQueryBuilder()
    qb.single = vi.fn().mockResolvedValue({ data: updated, error: null })
    const client = buildMockSupabaseClient(qb)
    const repo = createTransactionRepository(client)

    const result = await repo.update(TRANSACTION_ID, USER_ID, updateData)

    expect(result).toEqual(updated)
    expect(qb.update).toHaveBeenCalledWith(updateData)
    expect(qb.eq).toHaveBeenCalledWith('id', TRANSACTION_ID)
    expect(qb.eq).toHaveBeenCalledWith('user_id', USER_ID)
  })

  it('throws a RepositoryError when the update fails', async () => {
    const qb = buildMockQueryBuilder()
    qb.single = vi.fn().mockResolvedValue({
      data: null,
      error: { message: 'update failed', code: '42000' },
    })
    const client = buildMockSupabaseClient(qb)
    const repo = createTransactionRepository(client)

    await expect(repo.update(TRANSACTION_ID, USER_ID, updateData)).rejects.toThrow('update failed')
  })

  it('returns null when transaction to update does not exist', async () => {
    const qb = buildMockQueryBuilder()
    qb.single = vi.fn().mockResolvedValue({
      data: null,
      error: { code: 'PGRST116', message: 'No rows found' },
    })
    const client = buildMockSupabaseClient(qb)
    const repo = createTransactionRepository(client)

    const result = await repo.update(TRANSACTION_ID, USER_ID, updateData)

    expect(result).toBeNull()
  })
})

// ---------------------------------------------------------------------------
// delete
// ---------------------------------------------------------------------------

describe('TransactionRepository.delete', () => {
  it('deletes a transaction and returns true', async () => {
    const qb = buildMockQueryBuilder()
    const selectAfterDelete = vi.fn().mockResolvedValue({ data: [{ id: TRANSACTION_ID }], error: null })
    const innerEq = vi.fn().mockReturnValue({ select: selectAfterDelete })
    qb.eq = vi.fn().mockReturnValue({ eq: innerEq })
    const client = buildMockSupabaseClient(qb)
    const repo = createTransactionRepository(client)

    const result = await repo.delete(TRANSACTION_ID, USER_ID)

    expect(result).toBe(true)
    expect(qb.delete).toHaveBeenCalled()
    expect(qb.eq).toHaveBeenCalledWith('id', TRANSACTION_ID)
    expect(innerEq).toHaveBeenCalledWith('user_id', USER_ID)
  })

  it('returns false when no row matches (transaction not found)', async () => {
    const qb = buildMockQueryBuilder()
    const selectAfterDelete = vi.fn().mockResolvedValue({ data: [], error: null })
    const innerEq = vi.fn().mockReturnValue({ select: selectAfterDelete })
    qb.eq = vi.fn().mockReturnValue({ eq: innerEq })
    const client = buildMockSupabaseClient(qb)
    const repo = createTransactionRepository(client)

    const result = await repo.delete(TRANSACTION_ID, USER_ID)

    expect(result).toBe(false)
  })

  it('throws a RepositoryError when the delete fails', async () => {
    const qb = buildMockQueryBuilder()
    const selectAfterDelete = vi.fn().mockResolvedValue({
      data: null,
      error: { message: 'delete failed', code: '42000' },
    })
    const innerEq = vi.fn().mockReturnValue({ select: selectAfterDelete })
    qb.eq = vi.fn().mockReturnValue({ eq: innerEq })
    const client = buildMockSupabaseClient(qb)
    const repo = createTransactionRepository(client)

    await expect(repo.delete(TRANSACTION_ID, USER_ID)).rejects.toThrow('delete failed')
  })
})

// ---------------------------------------------------------------------------
// RepositoryError
// ---------------------------------------------------------------------------

describe('RepositoryError', () => {
  it('is thrown with the Supabase error message', async () => {
    const qb = buildMockQueryBuilder()
    qb.order = vi.fn().mockResolvedValue({
      data: null,
      error: { message: 'connection refused', code: '08001' },
    })
    const client = buildMockSupabaseClient(qb)
    const repo = createTransactionRepository(client)

    let thrown: unknown
    try {
      await repo.findAll(USER_ID)
    } catch (err) {
      thrown = err
    }

    expect(thrown).toBeInstanceOf(Error)
    expect((thrown as Error).message).toBe('connection refused')
    expect((thrown as { code?: string }).code).toBe('08001')
  })
})

// ---------------------------------------------------------------------------
// findByMonth
// ---------------------------------------------------------------------------

describe('TransactionRepository.findByMonth', () => {
  const YEAR = 2024
  const MONTH = 3

  it('returns transactions for the specified month', async () => {
    const transactions = [
      { ...sampleTransaction, transaction_date: '2024-03-15' },
    ]
    const qb = buildMockQueryBuilder()
    qb.order = vi.fn().mockResolvedValue({ data: transactions, error: null })
    const client = buildMockSupabaseClient(qb)
    const repo = createTransactionRepository(client)

    const result = await repo.findByMonth(USER_ID, YEAR, MONTH)

    expect(result).toEqual(transactions)
    expect(client.from).toHaveBeenCalledWith('transactions')
    expect(qb.eq).toHaveBeenCalledWith('user_id', USER_ID)
  })

  it('returns an empty array when no transactions exist for the month', async () => {
    const qb = buildMockQueryBuilder()
    qb.order = vi.fn().mockResolvedValue({ data: [], error: null })
    const client = buildMockSupabaseClient(qb)
    const repo = createTransactionRepository(client)

    const result = await repo.findByMonth(USER_ID, YEAR, MONTH)

    expect(result).toEqual([])
  })

  it('throws RepositoryError when Supabase returns an error', async () => {
    const qb = buildMockQueryBuilder()
    qb.order = vi.fn().mockResolvedValue({
      data: null,
      error: { message: 'DB failure', code: '42000' },
    })
    const client = buildMockSupabaseClient(qb)
    const repo = createTransactionRepository(client)

    await expect(repo.findByMonth(USER_ID, YEAR, MONTH)).rejects.toThrow('DB failure')
  })

  it('filters by correct date range for March', async () => {
    const qb = buildMockQueryBuilder()
    qb.order = vi.fn().mockResolvedValue({ data: [], error: null })
    const client = buildMockSupabaseClient(qb)
    const repo = createTransactionRepository(client)

    await repo.findByMonth(USER_ID, 2024, 3)

    expect(qb.gte).toHaveBeenCalledWith('transaction_date', '2024-03-01')
    expect(qb.lt).toHaveBeenCalledWith('transaction_date', '2024-04-01')
  })

  it('handles December to January year wrap correctly', async () => {
    const qb = buildMockQueryBuilder()
    qb.order = vi.fn().mockResolvedValue({ data: [], error: null })
    const client = buildMockSupabaseClient(qb)
    const repo = createTransactionRepository(client)

    await repo.findByMonth(USER_ID, 2024, 12)

    expect(qb.gte).toHaveBeenCalledWith('transaction_date', '2024-12-01')
    expect(qb.lt).toHaveBeenCalledWith('transaction_date', '2025-01-01')
  })

  it('orders results by transaction_date descending', async () => {
    const qb = buildMockQueryBuilder()
    qb.order = vi.fn().mockResolvedValue({ data: [], error: null })
    const client = buildMockSupabaseClient(qb)
    const repo = createTransactionRepository(client)

    await repo.findByMonth(USER_ID, YEAR, MONTH)

    expect(qb.order).toHaveBeenCalledWith('transaction_date', { ascending: false })
  })
})

// ---------------------------------------------------------------------------
// getCategorySummary
// ---------------------------------------------------------------------------

describe('TransactionRepository.getCategorySummary', () => {
  const YEAR = 2024
  const MONTH = 3
  const CAT_ID_A = '00000000-0000-0000-0000-000000000010'
  const CAT_ID_B = '00000000-0000-0000-0000-000000000011'

  type RawRow = {
    amount: number
    category_id: string | null
    categories: { name: string; icon: string | null; color: string | null } | null
  }

  const makeRawRow = (overrides: Partial<RawRow> = {}): RawRow => ({
    amount: 1000,
    category_id: CAT_ID_A,
    categories: { name: '食費', icon: '🍽️', color: '#ff6600' },
    ...overrides,
  })

  it('returns category summaries aggregated by category_id', async () => {
    const rows: RawRow[] = [
      makeRawRow({ amount: 3000 }),
      makeRawRow({ amount: 2000 }),
    ]
    const qb = buildMockQueryBuilder()
    qb.not = vi.fn().mockResolvedValue({ data: rows, error: null })
    const client = buildMockSupabaseClient(qb)
    const repo = createTransactionRepository(client)

    const result = await repo.getCategorySummary(USER_ID, YEAR, MONTH)

    expect(result).toHaveLength(1)
    expect(result[0].category_id).toBe(CAT_ID_A)
    expect(result[0].total).toBe(5000)
    expect(result[0].count).toBe(2)
    expect(result[0].category_name).toBe('食費')
  })

  it('sorts results by total amount descending', async () => {
    const rows: RawRow[] = [
      makeRawRow({ amount: 1000, category_id: CAT_ID_A, categories: { name: '食費', icon: null, color: null } }),
      makeRawRow({ amount: 5000, category_id: CAT_ID_B, categories: { name: '交通費', icon: null, color: null } }),
      makeRawRow({ amount: 2000, category_id: CAT_ID_A, categories: { name: '食費', icon: null, color: null } }),
    ]
    const qb = buildMockQueryBuilder()
    qb.not = vi.fn().mockResolvedValue({ data: rows, error: null })
    const client = buildMockSupabaseClient(qb)
    const repo = createTransactionRepository(client)

    const result = await repo.getCategorySummary(USER_ID, YEAR, MONTH)

    expect(result[0].category_id).toBe(CAT_ID_B)
    expect(result[0].total).toBe(5000)
    expect(result[1].category_id).toBe(CAT_ID_A)
    expect(result[1].total).toBe(3000)
  })

  it('filters by type=expense via eq call', async () => {
    const qb = buildMockQueryBuilder()
    qb.not = vi.fn().mockResolvedValue({ data: [], error: null })
    const client = buildMockSupabaseClient(qb)
    const repo = createTransactionRepository(client)

    await repo.getCategorySummary(USER_ID, YEAR, MONTH)

    expect(qb.eq).toHaveBeenCalledWith('type', 'expense')
  })

  it('excludes rows with null category_id', async () => {
    const rows: RawRow[] = [
      makeRawRow({ amount: 1000, category_id: null, categories: null }),
    ]
    const qb = buildMockQueryBuilder()
    qb.not = vi.fn().mockResolvedValue({ data: rows, error: null })
    const client = buildMockSupabaseClient(qb)
    const repo = createTransactionRepository(client)

    const result = await repo.getCategorySummary(USER_ID, YEAR, MONTH)

    expect(result).toHaveLength(0)
  })

  it('returns empty array when no expense transactions exist', async () => {
    const qb = buildMockQueryBuilder()
    qb.not = vi.fn().mockResolvedValue({ data: [], error: null })
    const client = buildMockSupabaseClient(qb)
    const repo = createTransactionRepository(client)

    const result = await repo.getCategorySummary(USER_ID, YEAR, MONTH)

    expect(result).toEqual([])
  })

  it('throws RepositoryError when Supabase returns an error', async () => {
    const qb = buildMockQueryBuilder()
    qb.not = vi.fn().mockResolvedValue({
      data: null,
      error: { message: 'DB failure', code: '42000' },
    })
    const client = buildMockSupabaseClient(qb)
    const repo = createTransactionRepository(client)

    await expect(repo.getCategorySummary(USER_ID, YEAR, MONTH)).rejects.toThrow('DB failure')
  })
})
