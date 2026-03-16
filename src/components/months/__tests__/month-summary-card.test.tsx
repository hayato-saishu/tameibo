// @vitest-environment jsdom

/**
 * Tests for src/components/months/month-summary-card.tsx
 *
 * TDD cycle: tests were written BEFORE the implementation file (RED phase).
 */

import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import '@testing-library/jest-dom'
import { MonthlySummaryCard } from '../month-summary-card'

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function renderCard(props: { year: number; month: number; income: number; expense: number }) {
  return render(<MonthlySummaryCard {...props} />)
}

// ---------------------------------------------------------------------------
// Header display
// ---------------------------------------------------------------------------

describe('MonthlySummaryCard — header', () => {
  it('displays the year and month in {year}年{month}月 format', () => {
    renderCard({ year: 2024, month: 3, income: 0, expense: 0 })
    expect(screen.getByText('2024年3月')).toBeInTheDocument()
  })

  it('displays month without zero-padding', () => {
    renderCard({ year: 2025, month: 1, income: 0, expense: 0 })
    expect(screen.getByText('2025年1月')).toBeInTheDocument()
  })
})

// ---------------------------------------------------------------------------
// Income / Expense display
// ---------------------------------------------------------------------------

describe('MonthlySummaryCard — amounts', () => {
  it('displays income total in ¥{amount} format', () => {
    renderCard({ year: 2024, month: 1, income: 350000, expense: 200000 })
    expect(screen.getAllByText('¥350,000').length).toBeGreaterThanOrEqual(1)
  })

  it('displays expense total', () => {
    renderCard({ year: 2024, month: 1, income: 350000, expense: 120000 })
    expect(screen.getByText('¥120,000')).toBeInTheDocument()
  })

  it('displays balance (income - expense)', () => {
    renderCard({ year: 2024, month: 1, income: 350000, expense: 120000 })
    expect(screen.getByTestId('balance')).toBeInTheDocument()
    expect(screen.getByTestId('balance')).toHaveTextContent('¥230,000')
  })
})

// ---------------------------------------------------------------------------
// Balance color
// ---------------------------------------------------------------------------

describe('MonthlySummaryCard — balance color', () => {
  it('balance element has "green" in className when balance > 0', () => {
    renderCard({ year: 2024, month: 1, income: 500000, expense: 100000 })
    const balance = screen.getByTestId('balance')
    expect(balance.className).toMatch(/green/)
  })

  it('balance element has "red" in className when balance < 0', () => {
    renderCard({ year: 2024, month: 1, income: 50000, expense: 100000 })
    const balance = screen.getByTestId('balance')
    expect(balance.className).toMatch(/red/)
  })

  it('balance element does not have "red" in className when balance = 0', () => {
    renderCard({ year: 2024, month: 1, income: 100000, expense: 100000 })
    const balance = screen.getByTestId('balance')
    expect(balance.className).not.toMatch(/red/)
  })
})
