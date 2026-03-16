// @vitest-environment jsdom

/**
 * Tests for src/components/charts/category-pie-chart.tsx
 *
 * Strategy
 * --------
 * - CategoryPieChart is a "use client" component using recharts PieChart.
 * - recharts is mocked so tests run in jsdom without SVG rendering issues.
 * - Tests cover: directive, props, chart rendering, cell colors, tooltip,
 *   center total display, empty state, and immutability.
 *
 * TDD cycle: tests written BEFORE implementation (RED phase).
 */

import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import '@testing-library/jest-dom'
import type { CategorySummary } from '@/lib/repositories/transaction-repository'

// ---------------------------------------------------------------------------
// Mock recharts
// ---------------------------------------------------------------------------

vi.mock('recharts', () => ({
  PieChart: ({ children }: { children: React.ReactNode }) => (
    <div data-testid="pie-chart">{children}</div>
  ),
  Pie: ({
    children,
    data,
    dataKey,
    nameKey,
  }: {
    children: React.ReactNode
    data: unknown[]
    dataKey: string
    nameKey: string
  }) => (
    <div
      data-testid="pie"
      data-item-count={data?.length ?? 0}
      data-data-key={dataKey}
      data-name-key={nameKey}
    >
      {children}
    </div>
  ),
  Cell: ({ fill, key }: { fill: string; key?: string }) => (
    <div data-testid="cell" data-fill={fill} />
  ),
  Tooltip: ({
    formatter,
  }: {
    formatter?: (value: number, name: string, entry: { payload: CategorySummary }) => [string, string]
  }) => {
    // Simulate calling the formatter so we can test it
    return <div data-testid="tooltip" data-has-formatter={formatter ? 'true' : 'false'} />
  },
  Legend: () => <div data-testid="legend" />,
  ResponsiveContainer: ({ children }: { children: React.ReactNode }) => (
    <div data-testid="responsive-container">{children}</div>
  ),
}))

// ---------------------------------------------------------------------------
// Import component AFTER mock setup
// ---------------------------------------------------------------------------

import { CategoryPieChart } from '../category-pie-chart'

// ---------------------------------------------------------------------------
// Fixtures
// ---------------------------------------------------------------------------

const makeSummary = (
  id: string,
  name: string,
  color: string | null,
  total: number,
  count = 1
): CategorySummary => ({
  category_id: id,
  category_name: name,
  category_icon: null,
  category_color: color,
  total,
  count,
})

const SAMPLE_DATA: CategorySummary[] = [
  makeSummary('cat-1', '食費', '#ff6600', 50_000, 10),
  makeSummary('cat-2', '交通費', '#0066ff', 20_000, 5),
  makeSummary('cat-3', '娯楽費', '#00cc44', 15_000, 3),
]

const TOTAL_EXPENSE = 85_000

// ---------------------------------------------------------------------------
// beforeEach
// ---------------------------------------------------------------------------

beforeEach(() => {
  vi.clearAllMocks()
})

// ===========================================================================
// "use client" directive
// ===========================================================================

describe('CategoryPieChart — "use client" directive', () => {
  it('the source file starts with "use client" directive', async () => {
    const { readFileSync } = await import('fs')
    const { resolve } = await import('path')
    const filePath = resolve(__dirname, '../category-pie-chart.tsx')
    let content: string
    try {
      content = readFileSync(filePath, 'utf-8')
    } catch {
      content = ''
    }
    expect(content.trimStart()).toMatch(/^['"]use client['"]/)
  })
})

// ===========================================================================
// Rendering — recharts PieChart
// ===========================================================================

describe('CategoryPieChart — chart rendering', () => {
  it('renders a PieChart when data is provided', () => {
    render(<CategoryPieChart data={SAMPLE_DATA} totalExpense={TOTAL_EXPENSE} />)
    expect(screen.getByTestId('pie-chart')).toBeInTheDocument()
  })

  it('renders inside a ResponsiveContainer', () => {
    render(<CategoryPieChart data={SAMPLE_DATA} totalExpense={TOTAL_EXPENSE} />)
    expect(screen.getByTestId('responsive-container')).toBeInTheDocument()
  })

  it('passes data array with correct length to the Pie', () => {
    render(<CategoryPieChart data={SAMPLE_DATA} totalExpense={TOTAL_EXPENSE} />)
    const pie = screen.getByTestId('pie')
    expect(pie.getAttribute('data-item-count')).toBe(String(SAMPLE_DATA.length))
  })
})

// ===========================================================================
// Cell colors
// ===========================================================================

describe('CategoryPieChart — cell colors', () => {
  it('renders a Cell for each category', () => {
    render(<CategoryPieChart data={SAMPLE_DATA} totalExpense={TOTAL_EXPENSE} />)
    const cells = screen.getAllByTestId('cell')
    expect(cells).toHaveLength(SAMPLE_DATA.length)
  })

  it('colors the first cell using the category color property', () => {
    render(<CategoryPieChart data={SAMPLE_DATA} totalExpense={TOTAL_EXPENSE} />)
    const cells = screen.getAllByTestId('cell')
    expect(cells[0].getAttribute('data-fill')).toBe('#ff6600')
  })

  it('colors the second cell using the second category color', () => {
    render(<CategoryPieChart data={SAMPLE_DATA} totalExpense={TOTAL_EXPENSE} />)
    const cells = screen.getAllByTestId('cell')
    expect(cells[1].getAttribute('data-fill')).toBe('#0066ff')
  })

  it('uses a fallback color when category_color is null', () => {
    const dataWithNullColor: CategorySummary[] = [
      makeSummary('cat-null', 'その他', null, 10_000),
    ]
    render(<CategoryPieChart data={dataWithNullColor} totalExpense={10_000} />)
    const cells = screen.getAllByTestId('cell')
    // Should not be empty or null — some fallback color must be used
    const fill = cells[0].getAttribute('data-fill')
    expect(fill).toBeTruthy()
    expect(fill).not.toBe('null')
  })
})

// ===========================================================================
// Tooltip
// ===========================================================================

describe('CategoryPieChart — tooltip', () => {
  it('renders a Tooltip component', () => {
    render(<CategoryPieChart data={SAMPLE_DATA} totalExpense={TOTAL_EXPENSE} />)
    expect(screen.getByTestId('tooltip')).toBeInTheDocument()
  })

  it('provides a custom formatter to the Tooltip', () => {
    render(<CategoryPieChart data={SAMPLE_DATA} totalExpense={TOTAL_EXPENSE} />)
    const tooltip = screen.getByTestId('tooltip')
    expect(tooltip.getAttribute('data-has-formatter')).toBe('true')
  })
})

// ===========================================================================
// Center total display (donut chart)
// ===========================================================================

describe('CategoryPieChart — center total expense', () => {
  it('shows the total expense amount in the center', () => {
    render(<CategoryPieChart data={SAMPLE_DATA} totalExpense={TOTAL_EXPENSE} />)
    // ¥85,000 or 85,000 or 85000 — any format containing the number
    expect(screen.getByText(/85[,.]?000|85000/)).toBeInTheDocument()
  })

  it('shows ¥ symbol with the total expense', () => {
    render(<CategoryPieChart data={SAMPLE_DATA} totalExpense={TOTAL_EXPENSE} />)
    expect(screen.getByText(/¥/)).toBeInTheDocument()
  })
})

// ===========================================================================
// Empty state
// ===========================================================================

describe('CategoryPieChart — empty state', () => {
  it('shows an empty state message when data is empty', () => {
    render(<CategoryPieChart data={[]} totalExpense={0} />)
    expect(screen.getByText(/データがありません|no data/i)).toBeInTheDocument()
  })

  it('does not render PieChart when data is empty', () => {
    render(<CategoryPieChart data={[]} totalExpense={0} />)
    expect(screen.queryByTestId('pie-chart')).not.toBeInTheDocument()
  })
})

// ===========================================================================
// Edge cases
// ===========================================================================

describe('CategoryPieChart — edge cases', () => {
  it('renders without crashing when only one category exists', () => {
    const singleData = [makeSummary('cat-1', '食費', '#ff0000', 30_000)]
    render(<CategoryPieChart data={singleData} totalExpense={30_000} />)
    expect(screen.getByTestId('pie-chart')).toBeInTheDocument()
  })

  it('handles large number of categories (10) without crashing', () => {
    const manyData = Array.from({ length: 10 }, (_, i) =>
      makeSummary(`cat-${i}`, `カテゴリ${i}`, `#${i.toString().repeat(6).slice(0, 6)}`, 10_000 * (i + 1))
    )
    render(<CategoryPieChart data={manyData} totalExpense={550_000} />)
    const cells = screen.getAllByTestId('cell')
    expect(cells).toHaveLength(10)
  })

  it('does not mutate the data prop array', () => {
    const original = [...SAMPLE_DATA]
    render(<CategoryPieChart data={SAMPLE_DATA} totalExpense={TOTAL_EXPENSE} />)
    expect(SAMPLE_DATA).toEqual(original)
  })

  it('renders total expense of 0 without crashing', () => {
    const singleData = [makeSummary('cat-1', '食費', '#ff0000', 0)]
    render(<CategoryPieChart data={singleData} totalExpense={0} />)
    expect(screen.getByTestId('pie-chart')).toBeInTheDocument()
  })
})
