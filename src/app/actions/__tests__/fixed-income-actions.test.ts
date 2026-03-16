import { describe, it, expect, vi, beforeEach } from 'vitest'
import type { FixedIncome } from '@/lib/db/types'

// ---------------------------------------------------------------------------
// Fixtures
// ---------------------------------------------------------------------------

const USER_ID = '123e4567-e89b-42d3-a456-426614174001'
const INCOME_ID = '123e4567-e89b-42d3-a456-426614174002'

const sampleFixedIncome: FixedIncome = {
  id: INCOME_ID,
  name: '給与',
  amount: 250000,
  start_date: '2024-01-01',
  end_date: null,
  day_of_month: 25,
  is_active: true,
  created_at: '2024-01-01T00:00:00Z',
}

// ---------------------------------------------------------------------------
// Mocks
// ---------------------------------------------------------------------------

const mockRepo = {
  getAll: vi.fn(),
  getActive: vi.fn(),
  create: vi.fn(),
  deactivate: vi.fn(),
}

vi.mock('@/lib/repositories/fixed-income-repository', () => ({
  createFixedIncomeRepository: vi.fn(() => mockRepo),
}))

const mockGetUser = vi.fn()
const mockSupabaseClient = { auth: { getUser: mockGetUser } }

vi.mock('@/lib/supabase/server', () => ({
  createServerComponentClient: vi.fn(async () => mockSupabaseClient),
}))

// ---------------------------------------------------------------------------
// Import SUT — must come after vi.mock() calls
// ---------------------------------------------------------------------------

import {
  createFixedIncomeAction,
  deactivateFixedIncomeAction,
  getFixedIncomesAction,
} from '../fixed-income-actions'

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function authenticatedUser() {
  mockGetUser.mockResolvedValue({ data: { user: { id: USER_ID } }, error: null })
}

function unauthenticatedUser() {
  mockGetUser.mockResolvedValue({ data: { user: null }, error: null })
}

// ---------------------------------------------------------------------------
// beforeEach
// ---------------------------------------------------------------------------

beforeEach(() => {
  vi.clearAllMocks()
})

// ===========================================================================
// getFixedIncomesAction
// ===========================================================================

describe('getFixedIncomesAction', () => {
  it('returns all fixed incomes for the authenticated user', async () => {
    authenticatedUser()
    mockRepo.getAll.mockResolvedValue([sampleFixedIncome])

    const result = await getFixedIncomesAction()

    expect(result.success).toBe(true)
    if (result.success) {
      expect(result.data).toEqual([sampleFixedIncome])
    }
  })

  it('returns auth error when user is not authenticated', async () => {
    unauthenticatedUser()

    const result = await getFixedIncomesAction()

    expect(result.success).toBe(false)
    if (!result.success) {
      expect(result.error).toMatch(/not authenticated/i)
    }
    expect(mockRepo.getAll).not.toHaveBeenCalled()
  })
})

// ===========================================================================
// createFixedIncomeAction
// ===========================================================================

describe('createFixedIncomeAction', () => {
  const validPayload = {
    name: '給与',
    amount: 250000,
    start_date: '2024-01-01',
    day_of_month: 25,
  }

  it('creates a fixed income and returns the created row', async () => {
    authenticatedUser()
    mockRepo.create.mockResolvedValue(sampleFixedIncome)

    const result = await createFixedIncomeAction(validPayload)

    expect(result.success).toBe(true)
    if (result.success) {
      expect(result.data).toEqual(sampleFixedIncome)
    }
    expect(mockRepo.create).toHaveBeenCalledWith(
      expect.objectContaining({ name: '給与', amount: 250000 })
    )
  })

  it('returns auth error when user is not authenticated', async () => {
    unauthenticatedUser()

    const result = await createFixedIncomeAction(validPayload)

    expect(result.success).toBe(false)
    if (!result.success) {
      expect(result.error).toMatch(/not authenticated/i)
    }
    expect(mockRepo.create).not.toHaveBeenCalled()
  })

  it('returns validation error when day_of_month is 0', async () => {
    authenticatedUser()

    const result = await createFixedIncomeAction({ ...validPayload, day_of_month: 0 })

    expect(result.success).toBe(false)
    expect(mockRepo.create).not.toHaveBeenCalled()
  })

  it('returns validation error when day_of_month is 32', async () => {
    authenticatedUser()

    const result = await createFixedIncomeAction({ ...validPayload, day_of_month: 32 })

    expect(result.success).toBe(false)
    expect(mockRepo.create).not.toHaveBeenCalled()
  })

  it('returns validation error when amount is 0', async () => {
    authenticatedUser()

    const result = await createFixedIncomeAction({ ...validPayload, amount: 0 })

    expect(result.success).toBe(false)
    expect(mockRepo.create).not.toHaveBeenCalled()
  })

  it('returns validation error when amount is negative', async () => {
    authenticatedUser()

    const result = await createFixedIncomeAction({ ...validPayload, amount: -1000 })

    expect(result.success).toBe(false)
    expect(mockRepo.create).not.toHaveBeenCalled()
  })

  it('returns validation error when name is empty', async () => {
    authenticatedUser()

    const result = await createFixedIncomeAction({ ...validPayload, name: '' })

    expect(result.success).toBe(false)
    expect(mockRepo.create).not.toHaveBeenCalled()
  })

  it('accepts day_of_month at boundary values (1 and 31)', async () => {
    authenticatedUser()
    mockRepo.create.mockResolvedValue(sampleFixedIncome)

    const result1 = await createFixedIncomeAction({ ...validPayload, day_of_month: 1 })
    const result31 = await createFixedIncomeAction({ ...validPayload, day_of_month: 31 })

    expect(result1.success).toBe(true)
    expect(result31.success).toBe(true)
  })

  it('returns error when repository throws', async () => {
    authenticatedUser()
    mockRepo.create.mockRejectedValue(new Error('DB error'))

    const result = await createFixedIncomeAction(validPayload)

    expect(result.success).toBe(false)
    if (!result.success) {
      expect(result.error).toBe('DB error')
    }
  })
})

// ===========================================================================
// deactivateFixedIncomeAction
// ===========================================================================

describe('deactivateFixedIncomeAction', () => {
  it('deactivates the specified fixed income', async () => {
    authenticatedUser()
    mockRepo.deactivate.mockResolvedValue(undefined)

    const result = await deactivateFixedIncomeAction(INCOME_ID)

    expect(result.success).toBe(true)
    expect(mockRepo.deactivate).toHaveBeenCalledWith(INCOME_ID)
  })

  it('returns auth error when user is not authenticated', async () => {
    unauthenticatedUser()

    const result = await deactivateFixedIncomeAction(INCOME_ID)

    expect(result.success).toBe(false)
    if (!result.success) {
      expect(result.error).toMatch(/not authenticated/i)
    }
    expect(mockRepo.deactivate).not.toHaveBeenCalled()
  })

  it('returns error when id is not a valid UUID', async () => {
    authenticatedUser()

    const result = await deactivateFixedIncomeAction('not-a-uuid')

    expect(result.success).toBe(false)
    if (!result.success) {
      expect(result.error).toMatch(/invalid/i)
    }
    expect(mockRepo.deactivate).not.toHaveBeenCalled()
  })

  it('returns error when repository throws', async () => {
    authenticatedUser()
    mockRepo.deactivate.mockRejectedValue(new Error('not found'))

    const result = await deactivateFixedIncomeAction(INCOME_ID)

    expect(result.success).toBe(false)
    if (!result.success) {
      expect(result.error).toBe('not found')
    }
  })
})
