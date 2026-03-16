// @vitest-environment jsdom

/**
 * Tests for src/components/months/month-selector.tsx
 *
 * TDD cycle: tests were written BEFORE the implementation file (RED phase).
 */

import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import '@testing-library/jest-dom'
import { MonthSelector } from '../month-selector'

// ---------------------------------------------------------------------------
// Mock next/link
// ---------------------------------------------------------------------------

vi.mock('next/link', () => ({
  default: ({
    href,
    children,
    'aria-label': ariaLabel,
  }: {
    href: string
    children: React.ReactNode
    'aria-label'?: string
  }) => (
    <a href={href} aria-label={ariaLabel}>
      {children}
    </a>
  ),
}))

// ---------------------------------------------------------------------------
// Display
// ---------------------------------------------------------------------------

describe('MonthSelector — display', () => {
  it('displays the current year and month', () => {
    render(<MonthSelector year={2024} month={6} />)
    expect(screen.getByText('2024年6月')).toBeInTheDocument()
  })

  it('displays month without zero-padding', () => {
    render(<MonthSelector year={2025} month={1} />)
    expect(screen.getByText('2025年1月')).toBeInTheDocument()
  })
})

// ---------------------------------------------------------------------------
// Navigation links
// ---------------------------------------------------------------------------

describe('MonthSelector — navigation links', () => {
  it('renders a previous month link with correct href', () => {
    render(<MonthSelector year={2024} month={6} />)
    const prevLink = screen.getByRole('link', { name: /前月/ })
    expect(prevLink).toHaveAttribute('href', '/months/2024/5')
  })

  it('renders a next month link with correct href', () => {
    render(<MonthSelector year={2024} month={6} />)
    const nextLink = screen.getByRole('link', { name: /翌月/ })
    expect(nextLink).toHaveAttribute('href', '/months/2024/7')
  })

  it('wraps from December to January of next year', () => {
    render(<MonthSelector year={2024} month={12} />)
    const nextLink = screen.getByRole('link', { name: /翌月/ })
    expect(nextLink).toHaveAttribute('href', '/months/2025/1')
  })

  it('wraps from January to December of previous year', () => {
    render(<MonthSelector year={2025} month={1} />)
    const prevLink = screen.getByRole('link', { name: /前月/ })
    expect(prevLink).toHaveAttribute('href', '/months/2024/12')
  })

  it('correctly handles February to March transition', () => {
    render(<MonthSelector year={2024} month={2} />)
    const nextLink = screen.getByRole('link', { name: /翌月/ })
    expect(nextLink).toHaveAttribute('href', '/months/2024/3')
    const prevLink = screen.getByRole('link', { name: /前月/ })
    expect(prevLink).toHaveAttribute('href', '/months/2024/1')
  })
})
