// @vitest-environment jsdom

import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import '@testing-library/jest-dom'
import { FixedIncomeList, type FixedIncomeListProps } from '../fixed-income-list'
import type { FixedIncome } from '@/lib/db/types'

// ---------------------------------------------------------------------------
// Fixtures
// ---------------------------------------------------------------------------

const INCOME_ID_1 = '123e4567-e89b-42d3-a456-426614174001'
const INCOME_ID_2 = '123e4567-e89b-42d3-a456-426614174002'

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

const INCOME_1 = makeFixedIncome()
const INCOME_2 = makeFixedIncome({ id: INCOME_ID_2, name: '副業', amount: 50000, day_of_month: 15 })

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function renderList(props: Partial<FixedIncomeListProps> = {}) {
  const onDeactivate = props.onDeactivate ?? vi.fn()
  return {
    onDeactivate,
    ...render(
      <FixedIncomeList
        incomes={props.incomes ?? []}
        onDeactivate={onDeactivate}
        {...props}
      />
    ),
  }
}

beforeEach(() => {
  vi.clearAllMocks()
  // Suppress window.confirm mock noise; we'll mock it per-test
  vi.spyOn(window, 'confirm').mockReturnValue(false)
})

// ===========================================================================
// Rendering
// ===========================================================================

describe('FixedIncomeList — rendering', () => {
  it('renders without crashing', () => {
    renderList()
    expect(screen.getByRole('list')).toBeInTheDocument()
  })

  it('shows an empty state when there are no incomes', () => {
    renderList({ incomes: [] })
    expect(screen.getByText(/no|empty|none|登録なし|登録されていません/i)).toBeInTheDocument()
  })

  it('renders a row for each income', () => {
    renderList({ incomes: [INCOME_1, INCOME_2] })
    expect(screen.getByText('給与')).toBeInTheDocument()
    expect(screen.getByText('副業')).toBeInTheDocument()
  })

  it('displays the income amount', () => {
    renderList({ incomes: [INCOME_1] })
    expect(screen.getByText(/250,000|250000/)).toBeInTheDocument()
  })

  it('displays the day_of_month', () => {
    renderList({ incomes: [INCOME_1] })
    expect(screen.getByText(/毎月25日/)).toBeInTheDocument()
  })

  it('renders a deactivate button for each active income', () => {
    renderList({ incomes: [INCOME_1, INCOME_2] })
    const buttons = screen.getAllByRole('button', { name: /deactivate|無効|stop|停止/i })
    expect(buttons).toHaveLength(2)
  })
})

// ===========================================================================
// Loading state
// ===========================================================================

describe('FixedIncomeList — loading state', () => {
  it('shows a loading indicator when isLoading is true', () => {
    renderList({ isLoading: true })
    expect(screen.getByText(/loading|読み込み/i)).toBeInTheDocument()
  })
})

// ===========================================================================
// Error state
// ===========================================================================

describe('FixedIncomeList — error state', () => {
  it('shows the error message when error prop is provided', () => {
    renderList({ error: 'Failed to load', incomes: [] })
    expect(screen.getByText(/failed to load/i)).toBeInTheDocument()
  })
})

// ===========================================================================
// Deactivate interaction
// ===========================================================================

describe('FixedIncomeList — deactivate', () => {
  it('calls onDeactivate with the income id after confirmation', async () => {
    const user = userEvent.setup()
    vi.spyOn(window, 'confirm').mockReturnValue(true)
    const { onDeactivate } = renderList({ incomes: [INCOME_1] })

    const btn = screen.getByRole('button', { name: /deactivate|無効|stop|停止/i })
    await user.click(btn)

    await waitFor(() => {
      expect(onDeactivate).toHaveBeenCalledWith(INCOME_ID_1)
    })
  })

  it('does not call onDeactivate when confirmation is cancelled', async () => {
    const user = userEvent.setup()
    vi.spyOn(window, 'confirm').mockReturnValue(false)
    const { onDeactivate } = renderList({ incomes: [INCOME_1] })

    const btn = screen.getByRole('button', { name: /deactivate|無効|stop|停止/i })
    await user.click(btn)

    expect(onDeactivate).not.toHaveBeenCalled()
  })
})
