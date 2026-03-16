import { describe, it, expect, vi, beforeEach } from 'vitest'
import type { SupabaseClient } from '@supabase/supabase-js'
import type { Database } from '../../supabase/database.types'
import type { FixedExpense, FixedExpenseInsert } from '../../db/types'
import {
  createFixedExpenseRepository,
  type FixedExpenseRepository,
  type FixedExpenseWithCategory,
} from '../fixed-expense-repository'

// ---------------------------------------------------------------------------
// Mock Supabase client factory
// ---------------------------------------------------------------------------

type MockQueryBuilder = {
  select: ReturnType<typeof vi.fn>
  insert: ReturnType<typeof vi.fn>
  update: ReturnType<typeof vi.fn>
  eq: ReturnType<typeof vi.fn>
  single: ReturnType<typeof vi.fn>
  order: ReturnType<typeof vi.fn>
}

function buildMockQueryBuilder(overrides: Partial<MockQueryBuilder> = {}): MockQueryBuilder {
  const builder: MockQueryBuilder = {
    select: vi.fn().mockReturnThis(),
    insert: vi.fn().mockReturnThis(),
    update: vi.fn().mockReturnThis(),
    eq: vi.fn().mockReturnThis(),
    single: vi.fn().mockReturnThis(),
    order: vi.fn().mockReturnThis(),
    ...overrides,
  }
  return builder
}

function buildMockSupabaseClient(queryBuilder: MockQueryBuilder): SupabaseClient<Database> {
  return {
    from: vi.fn().mockReturnValue(queryBuilder),
  } as unknown as SupabaseClient<Database>
}

// ---------------------------------------------------------------------------
// Fixtures
// ---------------------------------------------------------------------------

const USER_ID = '123e4567-e89b-42d3-a456-426614174000'
const EXPENSE_ID = '123e4567-e89b-42d3-a456-426614174001'
const CATEGORY_ID = '123e4567-e89b-42d3-a456-426614174002'

const sampleCategory = {
  id: CATEGORY_ID,
  name: '住居費',
  icon: '🏠',
  color: '#4CAF50',
  sort_order: 1,
  created_at: '2024-01-01T00:00:00Z',
}

const sampleFixedExpense: FixedExpense = {
  id: EXPENSE_ID,
  user_id: USER_ID,
  name: '家賃',
  amount: 80000,
  category_id: CATEGORY_ID,
  start_date: '2024-01-01',
  end_date: null,
  day_of_month: 27,
  is_active: true,
  created_at: '2024-01-01T00:00:00Z',
}

const sampleWithCategory: FixedExpenseWithCategory = {
  ...sampleFixedExpense,
  category: sampleCategory,
}

const sampleInsert: FixedExpenseInsert = {
  name: '家賃',
  amount: 80000,
  start_date: '2024-01-01',
  day_of_month: 27,
  category_id: CATEGORY_ID,
}

// ---------------------------------------------------------------------------
// beforeEach
// ---------------------------------------------------------------------------

beforeEach(() => {
  vi.clearAllMocks()
})

// ===========================================================================
// getAll
// ===========================================================================

describe('FixedExpenseRepository.getAll', () => {
  it('returns all fixed expenses for the user with category joined', async () => {
    const qb = buildMockQueryBuilder()
    qb.order = vi.fn().mockResolvedValue({ data: [sampleWithCategory], error: null })
    const client = buildMockSupabaseClient(qb)
    const repo: FixedExpenseRepository = createFixedExpenseRepository(client)

    const result = await repo.getAll(USER_ID)

    expect(result).toEqual([sampleWithCategory])
    expect(client.from).toHaveBeenCalledWith('fixed_expenses')
    expect(qb.eq).toHaveBeenCalledWith('user_id', USER_ID)
  })

  it('returns an empty array when there are no fixed expenses', async () => {
    const qb = buildMockQueryBuilder()
    qb.order = vi.fn().mockResolvedValue({ data: [], error: null })
    const client = buildMockSupabaseClient(qb)
    const repo = createFixedExpenseRepository(client)

    const result = await repo.getAll(USER_ID)

    expect(result).toEqual([])
  })

  it('handles expenses with null category', async () => {
    const withNullCategory: FixedExpenseWithCategory = {
      ...sampleFixedExpense,
      category_id: null,
      category: null,
    }
    const qb = buildMockQueryBuilder()
    qb.order = vi.fn().mockResolvedValue({ data: [withNullCategory], error: null })
    const client = buildMockSupabaseClient(qb)
    const repo = createFixedExpenseRepository(client)

    const result = await repo.getAll(USER_ID)

    expect(result[0].category).toBeNull()
  })

  it('throws RepositoryError when Supabase returns an error', async () => {
    const qb = buildMockQueryBuilder()
    qb.order = vi.fn().mockResolvedValue({
      data: null,
      error: { message: 'DB failure', code: '42000' },
    })
    const client = buildMockSupabaseClient(qb)
    const repo = createFixedExpenseRepository(client)

    await expect(repo.getAll(USER_ID)).rejects.toThrow('DB failure')
  })
})

// ===========================================================================
// getActive
// ===========================================================================

describe('FixedExpenseRepository.getActive', () => {
  it('returns only is_active=true records for the given user with category', async () => {
    const qb = buildMockQueryBuilder()
    qb.order = vi.fn().mockResolvedValue({ data: [sampleWithCategory], error: null })
    const client = buildMockSupabaseClient(qb)
    const repo = createFixedExpenseRepository(client)

    const result = await repo.getActive(USER_ID)

    expect(result).toEqual([sampleWithCategory])
    expect(qb.eq).toHaveBeenCalledWith('user_id', USER_ID)
    expect(qb.eq).toHaveBeenCalledWith('is_active', true)
  })

  it('returns empty array when no active fixed expenses exist', async () => {
    const qb = buildMockQueryBuilder()
    qb.order = vi.fn().mockResolvedValue({ data: [], error: null })
    const client = buildMockSupabaseClient(qb)
    const repo = createFixedExpenseRepository(client)

    const result = await repo.getActive(USER_ID)

    expect(result).toEqual([])
  })
})

// ===========================================================================
// create
// ===========================================================================

describe('FixedExpenseRepository.create', () => {
  it('inserts a new fixed expense with user_id and returns the created row', async () => {
    const qb = buildMockQueryBuilder()
    qb.single = vi.fn().mockResolvedValue({ data: sampleFixedExpense, error: null })
    const client = buildMockSupabaseClient(qb)
    const repo = createFixedExpenseRepository(client)

    const result = await repo.create(USER_ID, sampleInsert)

    expect(result).toEqual(sampleFixedExpense)
    const insertedPayload = qb.insert.mock.calls[0][0]
    expect(insertedPayload.user_id).toBe(USER_ID)
    expect(insertedPayload.category_id).toBe(CATEGORY_ID)
  })

  it('defaults is_active to true when not provided', async () => {
    const qb = buildMockQueryBuilder()
    qb.single = vi.fn().mockResolvedValue({ data: sampleFixedExpense, error: null })
    const client = buildMockSupabaseClient(qb)
    const repo = createFixedExpenseRepository(client)

    await repo.create(USER_ID, { name: '家賃', amount: 80000, start_date: '2024-01-01', day_of_month: 27 })

    const insertedPayload = qb.insert.mock.calls[0][0]
    expect(insertedPayload.is_active).toBe(true)
  })

  it('throws RepositoryError when the insert fails', async () => {
    const qb = buildMockQueryBuilder()
    qb.single = vi.fn().mockResolvedValue({
      data: null,
      error: { message: 'insert failed', code: '23505' },
    })
    const client = buildMockSupabaseClient(qb)
    const repo = createFixedExpenseRepository(client)

    await expect(repo.create(USER_ID, sampleInsert)).rejects.toThrow('insert failed')
  })
})

// ===========================================================================
// deactivate
// ===========================================================================

describe('FixedExpenseRepository.deactivate', () => {
  it('sets is_active to false scoped to the user', async () => {
    const qb = buildMockQueryBuilder()
    qb.single = vi.fn().mockResolvedValue({ data: { id: EXPENSE_ID }, error: null })
    const client = buildMockSupabaseClient(qb)
    const repo = createFixedExpenseRepository(client)

    await expect(repo.deactivate(EXPENSE_ID, USER_ID)).resolves.toBeUndefined()

    expect(qb.update).toHaveBeenCalledWith({ is_active: false })
    expect(qb.eq).toHaveBeenCalledWith('id', EXPENSE_ID)
    expect(qb.eq).toHaveBeenCalledWith('user_id', USER_ID)
  })

  it('throws RepositoryError when the id does not exist', async () => {
    const qb = buildMockQueryBuilder()
    qb.single = vi.fn().mockResolvedValue({
      data: null,
      error: { code: 'PGRST116', message: 'No rows found' },
    })
    const client = buildMockSupabaseClient(qb)
    const repo = createFixedExpenseRepository(client)

    await expect(repo.deactivate('nonexistent-id', USER_ID)).rejects.toThrow()
  })

  it('throws RepositoryError for unexpected DB errors', async () => {
    const qb = buildMockQueryBuilder()
    qb.single = vi.fn().mockResolvedValue({
      data: null,
      error: { code: '42000', message: 'Unexpected error' },
    })
    const client = buildMockSupabaseClient(qb)
    const repo = createFixedExpenseRepository(client)

    await expect(repo.deactivate(EXPENSE_ID, USER_ID)).rejects.toThrow('Unexpected error')
  })
})
