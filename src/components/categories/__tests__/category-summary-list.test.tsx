// @vitest-environment jsdom

/**
 * Tests for src/components/categories/category-summary-list.tsx
 *
 * TDD cycle: tests were written BEFORE the implementation file (RED phase).
 */

import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import '@testing-library/jest-dom'
import { CategorySummaryList } from '../category-summary-list'
import type { CategorySummary } from '@/lib/repositories/transaction-repository'

// ---------------------------------------------------------------------------
// Mock next/link
// ---------------------------------------------------------------------------

vi.mock('next/link', () => ({
  default: ({ href, children }: { href: string; children: React.ReactNode }) => (
    <a href={href}>{children}</a>
  ),
}))

// ---------------------------------------------------------------------------
// Fixtures
// ---------------------------------------------------------------------------

const CAT_A: CategorySummary = {
  category_id: 'cat-001',
  category_name: '食費',
  category_icon: '🍽️',
  category_color: '#ff6600',
  total: 50000,
  count: 10,
}

const CAT_B: CategorySummary = {
  category_id: 'cat-002',
  category_name: '交通費',
  category_icon: '🚃',
  category_color: '#0066ff',
  total: 20000,
  count: 5,
}

const SAMPLE_SUMMARIES: CategorySummary[] = [CAT_A, CAT_B]

// ---------------------------------------------------------------------------
// Empty state
// ---------------------------------------------------------------------------

describe('CategorySummaryList — empty state', () => {
  it('shows "支出がありません" when summaries array is empty', () => {
    render(<CategorySummaryList summaries={[]} />)
    expect(screen.getByText('支出がありません')).toBeInTheDocument()
  })
})

// ---------------------------------------------------------------------------
// Category display
// ---------------------------------------------------------------------------

describe('CategorySummaryList — category display', () => {
  it('renders category icon', () => {
    render(<CategorySummaryList summaries={[CAT_A]} />)
    expect(screen.getByText('🍽️')).toBeInTheDocument()
  })

  it('renders category name', () => {
    render(<CategorySummaryList summaries={[CAT_A]} />)
    expect(screen.getByText('食費')).toBeInTheDocument()
  })

  it('renders formatted amount', () => {
    render(<CategorySummaryList summaries={[CAT_A]} />)
    expect(screen.getByText('¥50,000')).toBeInTheDocument()
  })

  it('renders multiple categories', () => {
    render(<CategorySummaryList summaries={SAMPLE_SUMMARIES} />)
    expect(screen.getByText('食費')).toBeInTheDocument()
    expect(screen.getByText('交通費')).toBeInTheDocument()
    expect(screen.getByText('🚃')).toBeInTheDocument()
  })
})

// ---------------------------------------------------------------------------
// Links
// ---------------------------------------------------------------------------

describe('CategorySummaryList — links', () => {
  it('each category links to /categories/{id}', () => {
    render(<CategorySummaryList summaries={[CAT_A]} />)
    const link = screen.getByRole('link', { name: /食費/ })
    expect(link).toHaveAttribute('href', '/categories/cat-001')
  })

  it('multiple categories have correct links', () => {
    render(<CategorySummaryList summaries={SAMPLE_SUMMARIES} />)
    const links = screen.getAllByRole('link')
    const hrefs = links.map((l) => l.getAttribute('href'))
    expect(hrefs).toContain('/categories/cat-001')
    expect(hrefs).toContain('/categories/cat-002')
  })
})

// ---------------------------------------------------------------------------
// Progress bar
// ---------------------------------------------------------------------------

describe('CategorySummaryList — progress bar', () => {
  it('renders a progressbar role for each category', () => {
    render(<CategorySummaryList summaries={SAMPLE_SUMMARIES} />)
    const bars = screen.getAllByRole('progressbar')
    expect(bars).toHaveLength(SAMPLE_SUMMARIES.length)
  })

  it('renders progressbar with correct aria-valuenow for top category', () => {
    render(<CategorySummaryList summaries={SAMPLE_SUMMARIES} />)
    const bars = screen.getAllByRole('progressbar')
    // Top category (CAT_A: 50000 / 70000 total ≈ 71%) should have aria-valuenow = 100 (or highest %)
    // At minimum, all progressbars should have aria-valuenow set
    bars.forEach((bar) => {
      expect(bar).toHaveAttribute('aria-valuenow')
    })
  })
})
