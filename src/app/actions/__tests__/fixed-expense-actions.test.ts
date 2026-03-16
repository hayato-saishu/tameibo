import { describe, it, expect, vi, beforeEach } from 'vitest'
import type { FixedExpense } from '@/lib/db/types'

// ---------------------------------------------------------------------------
// Fixtures
// ---------------------------------------------------------------------------

const USER_ID = '123e4567-e89b-42d3-a456-426614174001'
const EXPENSE_ID = '123e4567-e89b-42d3-a456-426614174002'
const CATEGORY_ID = '123e4567-e89b-42d3-a456-426614174003'

const sampleFixedExpense: FixedExpense = {
  id: EXPENSE_ID,
  name: '家賃',
  amount: 80000,
  category_id: CATEGORY_ID,
  start_date: '2024-01-01',
  end_date: null,
  day_of_month: 27,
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

vi.mock('@/lib/repositories/fixed-expense-repository', () => ({
  createFixedExpenseRepository: vi.fn(() => mockRepo),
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
  createFixedExpenseAction,
  deactivateFixedExpenseAction,
  getFixedExpensesAction,
} from '../fixed-expense-actions'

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
// getFixedExpensesAction
// ===========================================================================

describe('getFixedExpensesAction', () => {
  it('returns all fixed expenses for the authenticated user', async () => {
    authenticatedUser()
    mockRepo.getAll.mockResolvedValue([sampleFixedExpense])

    const result = await getFixedExpensesAction()

    expect(result.success).toBe(true)
    if (result.success) {
      expect(result.data).toEqual([sampleFixedExpense])
    }
  })

  it('returns auth error when user is not authenticated', async () => {
    unauthenticatedUser()

    const result = await getFixedExpensesAction()

    expect(result.success).toBe(false)
    if (!result.success) {
      expect(result.error).toMatch(/not authenticated/i)
    }
    expect(mockRepo.getAll).not.toHaveBeenCalled()
  })
})

// ===========================================================================
// createFixedExpenseAction
// ===========================================================================

describe('createFixedExpenseAction', () => {
  const validPayload = {
    name: '家賃',
    amount: 80000,
    start_date: '2024-01-01',
    day_of_month: 27,
    category_id: CATEGORY_ID,
  }

  it('creates a fixed expense and returns the created row', async () => {
    authenticatedUser()
    mockRepo.create.mockResolvedValue(sampleFixedExpense)

    const result = await createFixedExpenseAction(validPayload)

    expect(result.success).toBe(true)
    if (result.success) {
      expect(result.data).toEqual(sampleFixedExpense)
    }
    expect(mockRepo.create).toHaveBeenCalledWith(
      expect.objectContaining({ name: '家賃', amount: 80000, category_id: CATEGORY_ID })
    )
  })

  it('sets category_id from the payload', async () => {
    authenticatedUser()
    mockRepo.create.mockResolvedValue(sampleFixedExpense)

    const result = await createFixedExpenseAction(validPayload)

    expect(result.success).toBe(true)
    const calledWith = mockRepo.create.mock.calls[0][0] as Record<string, unknown>
    expect(calledWith['category_id']).toBe(CATEGORY_ID)
  })

  it('accepts null category_id', async () => {
    authenticatedUser()
    mockRepo.create.mockResolvedValue({ ...sampleFixedExpense, category_id: null })

    const result = await createFixedExpenseAction({ ...validPayload, category_id: null })

    expect(result.success).toBe(true)
  })

  it('returns auth error when user is not authenticated', async () => {
    unauthenticatedUser()

    const result = await createFixedExpenseAction(validPayload)

    expect(result.success).toBe(false)
    if (!result.success) {
      expect(result.error).toMatch(/not authenticated/i)
    }
    expect(mockRepo.create).not.toHaveBeenCalled()
  })

  it('returns validation error when amount is 0', async () => {
    authenticatedUser()

    const result = await createFixedExpenseAction({ ...validPayload, amount: 0 })

    expect(result.success).toBe(false)
    expect(mockRepo.create).not.toHaveBeenCalled()
  })

  it('returns validation error when day_of_month is out of range', async () => {
    authenticatedUser()

    const result = await createFixedExpenseAction({ ...validPayload, day_of_month: 0 })

    expect(result.success).toBe(false)
    expect(mockRepo.create).not.toHaveBeenCalled()
  })

  it('returns error when repository throws', async () => {
    authenticatedUser()
    mockRepo.create.mockRejectedValue(new Error('constraint violation'))

    const result = await createFixedExpenseAction(validPayload)

    expect(result.success).toBe(false)
    if (!result.success) {
      expect(result.error).toBe('constraint violation')
    }
  })
})

// ===========================================================================
// deactivateFixedExpenseAction
// ===========================================================================

describe('deactivateFixedExpenseAction', () => {
  it('deactivates the specified fixed expense', async () => {
    authenticatedUser()
    mockRepo.deactivate.mockResolvedValue(undefined)

    const result = await deactivateFixedExpenseAction(EXPENSE_ID)

    expect(result.success).toBe(true)
    expect(mockRepo.deactivate).toHaveBeenCalledWith(EXPENSE_ID)
  })

  it('returns auth error when user is not authenticated', async () => {
    unauthenticatedUser()

    const result = await deactivateFixedExpenseAction(EXPENSE_ID)

    expect(result.success).toBe(false)
    if (!result.success) {
      expect(result.error).toMatch(/not authenticated/i)
    }
    expect(mockRepo.deactivate).not.toHaveBeenCalled()
  })

  it('returns error when id is not a valid UUID', async () => {
    authenticatedUser()

    const result = await deactivateFixedExpenseAction('invalid-id')

    expect(result.success).toBe(false)
    if (!result.success) {
      expect(result.error).toMatch(/invalid/i)
    }
    expect(mockRepo.deactivate).not.toHaveBeenCalled()
  })

  it('returns error when repository throws', async () => {
    authenticatedUser()
    mockRepo.deactivate.mockRejectedValue(new Error('not found'))

    const result = await deactivateFixedExpenseAction(EXPENSE_ID)

    expect(result.success).toBe(false)
    if (!result.success) {
      expect(result.error).toBe('not found')
    }
  })
})
