import { describe, it, expect, vi, beforeEach } from 'vitest'
import type { SupabaseClient } from '@supabase/supabase-js'
import type { Database } from '../../supabase/database.types'
import type { FixedIncome, FixedIncomeInsert } from '../../db/types'
import {
  createFixedIncomeRepository,
  type FixedIncomeRepository,
} from '../fixed-income-repository'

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
const INCOME_ID = '123e4567-e89b-42d3-a456-426614174001'

const sampleFixedIncome: FixedIncome = {
  id: INCOME_ID,
  user_id: USER_ID,
  name: '給与',
  amount: 250000,
  start_date: '2024-01-01',
  end_date: null,
  day_of_month: 25,
  is_active: true,
  created_at: '2024-01-01T00:00:00Z',
}

const sampleInsert: FixedIncomeInsert = {
  name: '給与',
  amount: 250000,
  start_date: '2024-01-01',
  day_of_month: 25,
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

describe('FixedIncomeRepository.getAll', () => {
  it('returns all fixed incomes for a given user ordered by created_at ascending', async () => {
    const qb = buildMockQueryBuilder()
    qb.order = vi.fn().mockResolvedValue({ data: [sampleFixedIncome], error: null })
    const client = buildMockSupabaseClient(qb)
    const repo: FixedIncomeRepository = createFixedIncomeRepository(client)

    const result = await repo.getAll(USER_ID)

    expect(result).toEqual([sampleFixedIncome])
    expect(client.from).toHaveBeenCalledWith('fixed_incomes')
    expect(qb.eq).toHaveBeenCalledWith('user_id', USER_ID)
    expect(qb.order).toHaveBeenCalledWith('created_at', { ascending: true })
  })

  it('returns an empty array when the user has no fixed incomes', async () => {
    const qb = buildMockQueryBuilder()
    qb.order = vi.fn().mockResolvedValue({ data: [], error: null })
    const client = buildMockSupabaseClient(qb)
    const repo = createFixedIncomeRepository(client)

    const result = await repo.getAll(USER_ID)

    expect(result).toEqual([])
  })

  it('throws RepositoryError when Supabase returns an error', async () => {
    const qb = buildMockQueryBuilder()
    qb.order = vi.fn().mockResolvedValue({
      data: null,
      error: { message: 'DB failure', code: '42000' },
    })
    const client = buildMockSupabaseClient(qb)
    const repo = createFixedIncomeRepository(client)

    await expect(repo.getAll(USER_ID)).rejects.toThrow('DB failure')
  })
})

// ===========================================================================
// getActive
// ===========================================================================

describe('FixedIncomeRepository.getActive', () => {
  it('returns only is_active=true records for the given user', async () => {
    const qb = buildMockQueryBuilder()
    qb.order = vi.fn().mockResolvedValue({ data: [sampleFixedIncome], error: null })
    const client = buildMockSupabaseClient(qb)
    const repo = createFixedIncomeRepository(client)

    const result = await repo.getActive(USER_ID)

    expect(result).toEqual([sampleFixedIncome])
    expect(qb.eq).toHaveBeenCalledWith('user_id', USER_ID)
    expect(qb.eq).toHaveBeenCalledWith('is_active', true)
  })

  it('returns empty array when no active fixed incomes exist', async () => {
    const qb = buildMockQueryBuilder()
    qb.order = vi.fn().mockResolvedValue({ data: [], error: null })
    const client = buildMockSupabaseClient(qb)
    const repo = createFixedIncomeRepository(client)

    const result = await repo.getActive(USER_ID)

    expect(result).toEqual([])
  })

  it('throws RepositoryError when Supabase returns an error', async () => {
    const qb = buildMockQueryBuilder()
    qb.order = vi.fn().mockResolvedValue({
      data: null,
      error: { message: 'query failed', code: '42000' },
    })
    const client = buildMockSupabaseClient(qb)
    const repo = createFixedIncomeRepository(client)

    await expect(repo.getActive(USER_ID)).rejects.toThrow('query failed')
  })
})

// ===========================================================================
// create
// ===========================================================================

describe('FixedIncomeRepository.create', () => {
  it('inserts a new fixed income with user_id and returns the created row', async () => {
    const qb = buildMockQueryBuilder()
    qb.single = vi.fn().mockResolvedValue({ data: sampleFixedIncome, error: null })
    const client = buildMockSupabaseClient(qb)
    const repo = createFixedIncomeRepository(client)

    const result = await repo.create(USER_ID, sampleInsert)

    expect(result).toEqual(sampleFixedIncome)
    expect(client.from).toHaveBeenCalledWith('fixed_incomes')
    const insertedPayload = qb.insert.mock.calls[0][0]
    expect(insertedPayload.user_id).toBe(USER_ID)
  })

  it('defaults is_active to true when not provided', async () => {
    const qb = buildMockQueryBuilder()
    qb.single = vi.fn().mockResolvedValue({ data: sampleFixedIncome, error: null })
    const client = buildMockSupabaseClient(qb)
    const repo = createFixedIncomeRepository(client)

    await repo.create(USER_ID, sampleInsert)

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
    const repo = createFixedIncomeRepository(client)

    await expect(repo.create(USER_ID, sampleInsert)).rejects.toThrow('insert failed')
  })

  it('does not mutate the input data object', async () => {
    const qb = buildMockQueryBuilder()
    qb.single = vi.fn().mockResolvedValue({ data: sampleFixedIncome, error: null })
    const client = buildMockSupabaseClient(qb)
    const repo = createFixedIncomeRepository(client)
    const input = { ...sampleInsert }

    await repo.create(USER_ID, input)

    expect((input as Record<string, unknown>)['user_id']).toBeUndefined()
  })
})

// ===========================================================================
// deactivate
// ===========================================================================

describe('FixedIncomeRepository.deactivate', () => {
  it('sets is_active to false scoped to the user', async () => {
    const qb = buildMockQueryBuilder()
    qb.single = vi.fn().mockResolvedValue({ data: { id: INCOME_ID }, error: null })
    const client = buildMockSupabaseClient(qb)
    const repo = createFixedIncomeRepository(client)

    await expect(repo.deactivate(INCOME_ID, USER_ID)).resolves.toBeUndefined()

    expect(qb.update).toHaveBeenCalledWith({ is_active: false })
    expect(qb.eq).toHaveBeenCalledWith('id', INCOME_ID)
    expect(qb.eq).toHaveBeenCalledWith('user_id', USER_ID)
  })

  it('throws RepositoryError when the id does not exist', async () => {
    const qb = buildMockQueryBuilder()
    qb.single = vi.fn().mockResolvedValue({
      data: null,
      error: { code: 'PGRST116', message: 'No rows found' },
    })
    const client = buildMockSupabaseClient(qb)
    const repo = createFixedIncomeRepository(client)

    await expect(repo.deactivate('nonexistent-id', USER_ID)).rejects.toThrow()
  })

  it('throws RepositoryError for unexpected DB errors', async () => {
    const qb = buildMockQueryBuilder()
    qb.single = vi.fn().mockResolvedValue({
      data: null,
      error: { code: '42000', message: 'Unexpected error' },
    })
    const client = buildMockSupabaseClient(qb)
    const repo = createFixedIncomeRepository(client)

    await expect(repo.deactivate(INCOME_ID, USER_ID)).rejects.toThrow('Unexpected error')
  })
})
