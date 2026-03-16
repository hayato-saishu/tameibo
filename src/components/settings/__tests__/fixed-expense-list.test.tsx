// @vitest-environment jsdom

import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import '@testing-library/jest-dom'
import { FixedExpenseList, type FixedExpenseListProps } from '../fixed-expense-list'
import type { FixedExpenseWithCategory } from '@/lib/repositories/fixed-expense-repository'

// ---------------------------------------------------------------------------
// Fixtures
// ---------------------------------------------------------------------------

const EXPENSE_ID_1 = '123e4567-e89b-42d3-a456-426614174001'
const EXPENSE_ID_2 = '123e4567-e89b-42d3-a456-426614174002'
const CATEGORY_ID = '123e4567-e89b-42d3-a456-426614174003'

const makeExpense = (overrides: Partial<FixedExpenseWithCategory> = {}): FixedExpenseWithCategory => ({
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

const EXPENSE_1 = makeExpense()
const EXPENSE_2 = makeExpense({
  id: EXPENSE_ID_2,
  name: 'Netflix',
  amount: 1490,
  day_of_month: 8,
  category_id: null,
  category: null,
})

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function renderList(props: Partial<FixedExpenseListProps> = {}) {
  const onDeactivate = props.onDeactivate ?? vi.fn()
  return {
    onDeactivate,
    ...render(
      <FixedExpenseList
        expenses={props.expenses ?? []}
        onDeactivate={onDeactivate}
        {...props}
      />
    ),
  }
}

beforeEach(() => {
  vi.clearAllMocks()
  vi.spyOn(window, 'confirm').mockReturnValue(false)
})

// ===========================================================================
// Rendering
// ===========================================================================

describe('FixedExpenseList — rendering', () => {
  it('renders without crashing', () => {
    renderList()
    expect(screen.getByRole('list')).toBeInTheDocument()
  })

  it('shows an empty state when there are no expenses', () => {
    renderList({ expenses: [] })
    expect(screen.getByText(/no|empty|none|登録なし|登録されていません/i)).toBeInTheDocument()
  })

  it('renders a row for each expense', () => {
    renderList({ expenses: [EXPENSE_1, EXPENSE_2] })
    expect(screen.getByText('家賃')).toBeInTheDocument()
    expect(screen.getByText('Netflix')).toBeInTheDocument()
  })

  it('displays the expense amount', () => {
    renderList({ expenses: [EXPENSE_1] })
    const matches = screen.getAllByText(/80,000|80000/)
    expect(matches.length).toBeGreaterThan(0)
  })

  it('displays the category badge when category is set', () => {
    renderList({ expenses: [EXPENSE_1] })
    expect(screen.getByText(/住居費/i)).toBeInTheDocument()
  })

  it('handles expense with no category', () => {
    renderList({ expenses: [EXPENSE_2] })
    expect(screen.getByText('Netflix')).toBeInTheDocument()
  })

  it('displays the monthly total', () => {
    renderList({ expenses: [EXPENSE_1, EXPENSE_2] })
    // 80000 + 1490 = 81490
    expect(screen.getByText(/81,490|81490|total|合計/i)).toBeInTheDocument()
  })

  it('renders a deactivate button for each expense', () => {
    renderList({ expenses: [EXPENSE_1, EXPENSE_2] })
    const buttons = screen.getAllByRole('button', { name: /deactivate|無効|stop|停止/i })
    expect(buttons).toHaveLength(2)
  })
})

// ===========================================================================
// Loading / error states
// ===========================================================================

describe('FixedExpenseList — loading state', () => {
  it('shows a loading indicator when isLoading is true', () => {
    renderList({ isLoading: true })
    expect(screen.getByText(/loading|読み込み/i)).toBeInTheDocument()
  })
})

describe('FixedExpenseList — error state', () => {
  it('shows the error message when error prop is provided', () => {
    renderList({ error: 'Failed to load', expenses: [] })
    expect(screen.getByText(/failed to load/i)).toBeInTheDocument()
  })
})

// ===========================================================================
// Deactivate interaction
// ===========================================================================

describe('FixedExpenseList — deactivate', () => {
  it('calls onDeactivate with the expense id after confirmation', async () => {
    const user = userEvent.setup()
    vi.spyOn(window, 'confirm').mockReturnValue(true)
    const { onDeactivate } = renderList({ expenses: [EXPENSE_1] })

    const btn = screen.getByRole('button', { name: /deactivate|無効|stop|停止/i })
    await user.click(btn)

    await waitFor(() => {
      expect(onDeactivate).toHaveBeenCalledWith(EXPENSE_ID_1)
    })
  })

  it('does not call onDeactivate when confirmation is cancelled', async () => {
    const user = userEvent.setup()
    vi.spyOn(window, 'confirm').mockReturnValue(false)
    const { onDeactivate } = renderList({ expenses: [EXPENSE_1] })

    const btn = screen.getByRole('button', { name: /deactivate|無効|stop|停止/i })
    await user.click(btn)

    expect(onDeactivate).not.toHaveBeenCalled()
  })
})
