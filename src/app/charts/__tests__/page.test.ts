/**
 * Tests for src/app/charts/page.tsx
 *
 * Strategy
 * --------
 * - ChartsPage is a Next.js Server Component.
 * - All external dependencies (Supabase auth, repository) are mocked.
 * - Tests verify: correct data fetching (past 12 months trend, current month
 *   category summary), correct year/month passed to helpers, redirect on
 *   unauthenticated access.
 *
 * vi.mock factories are hoisted to the top of the file by Vitest, so they
 * cannot close over module-level variables. Instead we retrieve the mocked
 * functions via vi.mocked() after import, and configure them in beforeEach.
 *
 * TDD cycle: tests written BEFORE implementation (RED phase).
 */

import { describe, it, expect, vi, beforeEach } from 'vitest'
import type { MonthlyTrendItem, CategorySummary } from '@/lib/repositories/transaction-repository'

// ---------------------------------------------------------------------------
// Mock: next/navigation
// All factory code must be self-contained (no outer variable references).
// ---------------------------------------------------------------------------

vi.mock('next/navigation', () => ({
  redirect: vi.fn((url: string) => {
    throw new Error(`NEXT_REDIRECT:${url}`)
  }),
}))

// ---------------------------------------------------------------------------
// Mock: repository (factory must not reference outer variables)
// ---------------------------------------------------------------------------

vi.mock('@/lib/repositories/transaction-repository', () => ({
  createTransactionRepository: vi.fn(),
}))

// ---------------------------------------------------------------------------
// Mock: Supabase server client
// ---------------------------------------------------------------------------

vi.mock('@/lib/supabase/server', () => ({
  createServerComponentClient: vi.fn(),
}))

// ---------------------------------------------------------------------------
// Mock: child components (render nothing)
// ---------------------------------------------------------------------------

vi.mock('@/components/charts/monthly-trend-chart', () => ({
  MonthlyTrendChart: () => null,
}))

vi.mock('@/components/charts/category-pie-chart', () => ({
  CategoryPieChart: () => null,
}))

// ---------------------------------------------------------------------------
// Import the page and mocked modules AFTER vi.mock declarations
// ---------------------------------------------------------------------------

import ChartsPage from '../page'
import { createTransactionRepository } from '@/lib/repositories/transaction-repository'
import { createServerComponentClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'

// ---------------------------------------------------------------------------
// Fixtures
// ---------------------------------------------------------------------------

const USER_ID = '123e4567-e89b-42d3-a456-426614174001'

const TREND_DATA: MonthlyTrendItem[] = Array.from({ length: 12 }, (_, i) => ({
  year: 2025,
  month: i + 1,
  label: `${i + 1}月`,
  income: 300_000,
  expense: 200_000,
}))

const CATEGORY_DATA: CategorySummary[] = [
  {
    category_id: 'cat-1',
    category_name: '食費',
    category_icon: null,
    category_color: '#ff6600',
    total: 50_000,
    count: 10,
  },
]

// ---------------------------------------------------------------------------
// Helpers — build a mock repo and supabase client for each test
// ---------------------------------------------------------------------------

function buildMockRepo(overrides: Record<string, ReturnType<typeof vi.fn>> = {}) {
  return {
    findAll: vi.fn(),
    findById: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
    findByMonth: vi.fn(),
    getCategorySummary: vi.fn().mockResolvedValue(CATEGORY_DATA),
    getMonthlyTrend: vi.fn().mockResolvedValue(TREND_DATA),
    ...overrides,
  }
}

function setupAuthenticatedUser(mockRepo: ReturnType<typeof buildMockRepo>) {
  const mockGetUser = vi.fn().mockResolvedValue({ data: { user: { id: USER_ID } } })
  const mockClient = { auth: { getUser: mockGetUser } }
  vi.mocked(createServerComponentClient).mockResolvedValue(
    mockClient as unknown as Awaited<ReturnType<typeof createServerComponentClient>>
  )
  vi.mocked(createTransactionRepository).mockReturnValue(
    mockRepo as unknown as ReturnType<typeof createTransactionRepository>
  )
  return { mockGetUser, mockClient }
}

function setupUnauthenticatedUser() {
  const mockGetUser = vi.fn().mockResolvedValue({ data: { user: null } })
  const mockClient = { auth: { getUser: mockGetUser } }
  vi.mocked(createServerComponentClient).mockResolvedValue(
    mockClient as unknown as Awaited<ReturnType<typeof createServerComponentClient>>
  )
}

// ---------------------------------------------------------------------------
// beforeEach
// ---------------------------------------------------------------------------

beforeEach(() => {
  vi.clearAllMocks()
})

// ===========================================================================
// Authentication guard
// ===========================================================================

describe('ChartsPage — authentication', () => {
  it('redirects to /login when user is not authenticated', async () => {
    setupUnauthenticatedUser()

    await expect(ChartsPage()).rejects.toThrow('NEXT_REDIRECT:/login')
    expect(vi.mocked(redirect)).toHaveBeenCalledWith('/login')
  })

  it('does not redirect when user is authenticated', async () => {
    const mockRepo = buildMockRepo()
    setupAuthenticatedUser(mockRepo)

    await ChartsPage()

    expect(vi.mocked(redirect)).not.toHaveBeenCalled()
  })
})

// ===========================================================================
// Data fetching — getMonthlyTrend
// ===========================================================================

describe('ChartsPage — getMonthlyTrend', () => {
  it('calls getMonthlyTrend for the authenticated user', async () => {
    const mockRepo = buildMockRepo()
    setupAuthenticatedUser(mockRepo)

    await ChartsPage()

    expect(mockRepo.getMonthlyTrend).toHaveBeenCalledWith(
      USER_ID,
      expect.any(Number),
      expect.any(Number),
      expect.any(Number)
    )
  })

  it('requests past 12 months of trend data', async () => {
    const mockRepo = buildMockRepo()
    setupAuthenticatedUser(mockRepo)

    await ChartsPage()

    const [, months] = mockRepo.getMonthlyTrend.mock.calls[0]
    expect(months).toBe(12)
  })

  it('passes the current year to getMonthlyTrend', async () => {
    const mockRepo = buildMockRepo()
    setupAuthenticatedUser(mockRepo)
    const now = new Date()

    await ChartsPage()

    const [, , year] = mockRepo.getMonthlyTrend.mock.calls[0]
    expect(year).toBe(now.getFullYear())
  })

  it('passes the current month to getMonthlyTrend', async () => {
    const mockRepo = buildMockRepo()
    setupAuthenticatedUser(mockRepo)
    const now = new Date()

    await ChartsPage()

    const [, , , month] = mockRepo.getMonthlyTrend.mock.calls[0]
    expect(month).toBe(now.getMonth() + 1)
  })
})

// ===========================================================================
// Data fetching — getCategorySummary
// ===========================================================================

describe('ChartsPage — getCategorySummary', () => {
  it('calls getCategorySummary for the authenticated user', async () => {
    const mockRepo = buildMockRepo()
    setupAuthenticatedUser(mockRepo)

    await ChartsPage()

    expect(mockRepo.getCategorySummary).toHaveBeenCalledWith(
      USER_ID,
      expect.any(Number),
      expect.any(Number)
    )
  })

  it('requests category summary for the current year', async () => {
    const mockRepo = buildMockRepo()
    setupAuthenticatedUser(mockRepo)
    const now = new Date()

    await ChartsPage()

    const [, year] = mockRepo.getCategorySummary.mock.calls[0]
    expect(year).toBe(now.getFullYear())
  })

  it('requests category summary for the current month', async () => {
    const mockRepo = buildMockRepo()
    setupAuthenticatedUser(mockRepo)
    const now = new Date()

    await ChartsPage()

    const [, , month] = mockRepo.getCategorySummary.mock.calls[0]
    expect(month).toBe(now.getMonth() + 1)
  })
})

// ===========================================================================
// Return value — page renders without throwing
// ===========================================================================

describe('ChartsPage — rendering', () => {
  it('returns JSX without throwing when user is authenticated', async () => {
    const mockRepo = buildMockRepo()
    setupAuthenticatedUser(mockRepo)

    const result = await ChartsPage()

    expect(result).toBeTruthy()
  })

  it('renders without throwing even when trend data is empty', async () => {
    const mockRepo = buildMockRepo({
      getMonthlyTrend: vi.fn().mockResolvedValue([]),
    })
    setupAuthenticatedUser(mockRepo)

    const result = await ChartsPage()

    expect(result).toBeTruthy()
  })

  it('renders without throwing even when category data is empty', async () => {
    const mockRepo = buildMockRepo({
      getCategorySummary: vi.fn().mockResolvedValue([]),
    })
    setupAuthenticatedUser(mockRepo)

    const result = await ChartsPage()

    expect(result).toBeTruthy()
  })
})
