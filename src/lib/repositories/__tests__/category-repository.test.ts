import { describe, it, expect, vi } from 'vitest'
import type { SupabaseClient } from '@supabase/supabase-js'
import type { Database } from '../../supabase/database.types'
import type { Category } from '../../db/types'
import {
  createCategoryRepository,
  type CategoryRepository,
} from '../category-repository'
import { RepositoryError } from '../transaction-repository'

// ---------------------------------------------------------------------------
// Mock Supabase client factory
// ---------------------------------------------------------------------------

type MockQueryBuilder = {
  select: ReturnType<typeof vi.fn>
  eq: ReturnType<typeof vi.fn>
  single: ReturnType<typeof vi.fn>
  order: ReturnType<typeof vi.fn>
}

function buildMockQueryBuilder(overrides: Partial<MockQueryBuilder> = {}): MockQueryBuilder {
  const builder: MockQueryBuilder = {
    select: vi.fn().mockReturnThis(),
    eq: vi.fn().mockReturnThis(),
    single: vi.fn().mockReturnThis(),
    order: vi.fn().mockReturnThis(),
    ...overrides,
  }
  return builder
}

function buildMockSupabaseClient(queryBuilder: MockQueryBuilder): SupabaseClient<Database> {
  return { from: vi.fn().mockReturnValue(queryBuilder) } as unknown as SupabaseClient<Database>
}

// ---------------------------------------------------------------------------
// Fixtures
// ---------------------------------------------------------------------------

const sampleCategory: Category = {
  id: 'cat-001',
  name: '食費',
  icon: '🍽️',
  color: '#ff6600',
  sort_order: 1,
  created_at: '2024-01-01T00:00:00Z',
}

const sampleCategory2: Category = {
  id: 'cat-002',
  name: '交通費',
  icon: '🚃',
  color: '#0066ff',
  sort_order: 2,
  created_at: '2024-01-01T00:00:00Z',
}

// ---------------------------------------------------------------------------
// getAll
// ---------------------------------------------------------------------------

describe('CategoryRepository.getAll', () => {
  it('returns all categories ordered by sort_order ascending', async () => {
    const categories = [sampleCategory, sampleCategory2]
    const qb = buildMockQueryBuilder()
    qb.order = vi.fn().mockResolvedValue({ data: categories, error: null })
    const client = buildMockSupabaseClient(qb)
    const repo: CategoryRepository = createCategoryRepository(client)

    const result = await repo.getAll()

    expect(result).toEqual(categories)
    expect(client.from).toHaveBeenCalledWith('categories')
    expect(qb.order).toHaveBeenCalledWith('sort_order', { ascending: true })
  })

  it('returns an empty array when no categories exist', async () => {
    const qb = buildMockQueryBuilder()
    qb.order = vi.fn().mockResolvedValue({ data: [], error: null })
    const client = buildMockSupabaseClient(qb)
    const repo = createCategoryRepository(client)

    const result = await repo.getAll()

    expect(result).toEqual([])
  })

  it('throws RepositoryError when Supabase returns an error', async () => {
    const qb = buildMockQueryBuilder()
    qb.order = vi.fn().mockResolvedValue({
      data: null,
      error: { message: 'DB failure', code: '42000' },
    })
    const client = buildMockSupabaseClient(qb)
    const repo = createCategoryRepository(client)

    await expect(repo.getAll()).rejects.toThrow('DB failure')
    await expect(repo.getAll()).rejects.toBeInstanceOf(RepositoryError)
  })
})

// ---------------------------------------------------------------------------
// getById
// ---------------------------------------------------------------------------

describe('CategoryRepository.getById', () => {
  it('returns the category when it exists', async () => {
    const qb = buildMockQueryBuilder()
    qb.single = vi.fn().mockResolvedValue({ data: sampleCategory, error: null })
    const client = buildMockSupabaseClient(qb)
    const repo = createCategoryRepository(client)

    const result = await repo.getById('cat-001')

    expect(result).toEqual(sampleCategory)
    expect(qb.eq).toHaveBeenCalledWith('id', 'cat-001')
  })

  it('returns null when the category does not exist (PGRST116)', async () => {
    const qb = buildMockQueryBuilder()
    qb.single = vi.fn().mockResolvedValue({
      data: null,
      error: { code: 'PGRST116', message: 'No rows found' },
    })
    const client = buildMockSupabaseClient(qb)
    const repo = createCategoryRepository(client)

    const result = await repo.getById('non-existent-id')

    expect(result).toBeNull()
  })

  it('throws RepositoryError for unexpected DB errors', async () => {
    const qb = buildMockQueryBuilder()
    qb.single = vi.fn().mockResolvedValue({
      data: null,
      error: { code: '42000', message: 'Unexpected error' },
    })
    const client = buildMockSupabaseClient(qb)
    const repo = createCategoryRepository(client)

    await expect(repo.getById('cat-001')).rejects.toThrow('Unexpected error')
    await expect(repo.getById('cat-001')).rejects.toBeInstanceOf(RepositoryError)
  })
})
