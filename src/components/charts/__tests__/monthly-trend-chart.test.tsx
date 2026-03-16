// @vitest-environment jsdom

/**
 * Tests for src/components/charts/monthly-trend-chart.tsx
 *
 * Strategy
 * --------
 * - MonthlyTrendChart is a "use client" component using recharts.
 * - recharts is mocked so tests run in jsdom without SVG rendering issues.
 * - Tests cover: directive, props, chart rendering, colors, legend, axes,
 *   empty state, and immutability.
 *
 * TDD cycle: tests written BEFORE implementation (RED phase).
 */

import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import '@testing-library/jest-dom'
import type { MonthlyTrendItem } from '@/lib/repositories/transaction-repository'

// ---------------------------------------------------------------------------
// Mock recharts — replace all charting primitives with simple HTML equivalents
// so we can assert on props without SVG environment.
// ---------------------------------------------------------------------------

vi.mock('recharts', () => ({
  LineChart: ({ children, data }: { children: React.ReactNode; data: unknown[] }) => (
    <div data-testid="line-chart" data-item-count={data?.length ?? 0}>
      {children}
    </div>
  ),
  Line: ({ stroke, dataKey, name }: { stroke: string; dataKey: string; name: string }) => (
    <div
      data-testid={`line-${dataKey}`}
      data-stroke={stroke}
      data-name={name}
    />
  ),
  XAxis: ({ dataKey }: { dataKey: string }) => (
    <div data-testid="x-axis" data-key={dataKey} />
  ),
  YAxis: ({ tickFormatter }: { tickFormatter?: (v: number) => string }) => (
    <div
      data-testid="y-axis"
      data-formatted={tickFormatter ? tickFormatter(1000) : ''}
    />
  ),
  CartesianGrid: () => <div data-testid="cartesian-grid" />,
  Tooltip: () => <div data-testid="tooltip" />,
  Legend: () => <div data-testid="legend" />,
  ResponsiveContainer: ({ children }: { children: React.ReactNode }) => (
    <div data-testid="responsive-container">{children}</div>
  ),
}))

// ---------------------------------------------------------------------------
// Import component AFTER mock setup
// ---------------------------------------------------------------------------

import { MonthlyTrendChart } from '../monthly-trend-chart'

// ---------------------------------------------------------------------------
// Fixtures
// ---------------------------------------------------------------------------

const makeItem = (
  year: number,
  month: number,
  income: number,
  expense: number
): MonthlyTrendItem => ({
  year,
  month,
  label: `${month}月`,
  income,
  expense,
})

const SAMPLE_DATA: MonthlyTrendItem[] = [
  makeItem(2025, 1, 300_000, 200_000),
  makeItem(2025, 2, 280_000, 150_000),
  makeItem(2025, 3, 320_000, 180_000),
]

// ---------------------------------------------------------------------------
// beforeEach
// ---------------------------------------------------------------------------

beforeEach(() => {
  vi.clearAllMocks()
})

// ===========================================================================
// "use client" directive
// ===========================================================================

describe('MonthlyTrendChart — "use client" directive', () => {
  it('the source file starts with "use client" directive', async () => {
    // Dynamic import of the raw source to verify directive presence
    const src = await import('../monthly-trend-chart?raw').catch(() => null)
    // If raw import not supported, read via fs
    const { readFileSync } = await import('fs')
    const { resolve } = await import('path')
    const filePath = resolve(
      __dirname,
      '../monthly-trend-chart.tsx'
    )
    let content: string
    try {
      content = readFileSync(filePath, 'utf-8')
    } catch {
      // File not created yet — test will fail which is expected in RED phase
      content = ''
    }
    expect(content.trimStart()).toMatch(/^['"]use client['"]/)
  })
})

// ===========================================================================
// Rendering — recharts LineChart
// ===========================================================================

describe('MonthlyTrendChart — chart rendering', () => {
  it('renders a LineChart when data is provided', () => {
    render(<MonthlyTrendChart data={SAMPLE_DATA} />)
    expect(screen.getByTestId('line-chart')).toBeInTheDocument()
  })

  it('renders inside a ResponsiveContainer', () => {
    render(<MonthlyTrendChart data={SAMPLE_DATA} />)
    expect(screen.getByTestId('responsive-container')).toBeInTheDocument()
  })

  it('passes data array to the LineChart', () => {
    render(<MonthlyTrendChart data={SAMPLE_DATA} />)
    const chart = screen.getByTestId('line-chart')
    expect(chart.getAttribute('data-item-count')).toBe(String(SAMPLE_DATA.length))
  })
})

// ===========================================================================
// Line colors
// ===========================================================================

describe('MonthlyTrendChart — line colors', () => {
  it('income line is green (#22c55e)', () => {
    render(<MonthlyTrendChart data={SAMPLE_DATA} />)
    const incomeLine = screen.getByTestId('line-income')
    expect(incomeLine.getAttribute('data-stroke')).toBe('#22c55e')
  })

  it('expense line is red (#ef4444)', () => {
    render(<MonthlyTrendChart data={SAMPLE_DATA} />)
    const expenseLine = screen.getByTestId('line-expense')
    expect(expenseLine.getAttribute('data-stroke')).toBe('#ef4444')
  })
})

// ===========================================================================
// Legend
// ===========================================================================

describe('MonthlyTrendChart — legend', () => {
  it('renders a Legend component', () => {
    render(<MonthlyTrendChart data={SAMPLE_DATA} />)
    expect(screen.getByTestId('legend')).toBeInTheDocument()
  })
})

// ===========================================================================
// Axes
// ===========================================================================

describe('MonthlyTrendChart — axes', () => {
  it('renders an XAxis using the label field', () => {
    render(<MonthlyTrendChart data={SAMPLE_DATA} />)
    const xAxis = screen.getByTestId('x-axis')
    expect(xAxis).toBeInTheDocument()
    expect(xAxis.getAttribute('data-key')).toBe('label')
  })

  it('renders a YAxis that formats ticks with ¥ prefix', () => {
    render(<MonthlyTrendChart data={SAMPLE_DATA} />)
    const yAxis = screen.getByTestId('y-axis')
    expect(yAxis).toBeInTheDocument()
    // Our mock calls tickFormatter(1000) and stores result in data-formatted
    expect(yAxis.getAttribute('data-formatted')).toMatch(/¥/)
  })
})

// ===========================================================================
// Empty state
// ===========================================================================

describe('MonthlyTrendChart — empty state', () => {
  it('shows an empty state message when data is empty', () => {
    render(<MonthlyTrendChart data={[]} />)
    expect(screen.getByText(/データがありません|no data/i)).toBeInTheDocument()
  })

  it('does not render the LineChart when data is empty', () => {
    render(<MonthlyTrendChart data={[]} />)
    expect(screen.queryByTestId('line-chart')).not.toBeInTheDocument()
  })
})

// ===========================================================================
// Edge cases
// ===========================================================================

describe('MonthlyTrendChart — edge cases', () => {
  it('renders without crashing when all income and expense values are 0', () => {
    const data = [makeItem(2025, 3, 0, 0)]
    render(<MonthlyTrendChart data={data} />)
    expect(screen.getByTestId('line-chart')).toBeInTheDocument()
  })

  it('handles large data set (12 months) without crashing', () => {
    const data = Array.from({ length: 12 }, (_, i) =>
      makeItem(2025, i + 1, 100_000 * (i + 1), 50_000 * (i + 1))
    )
    render(<MonthlyTrendChart data={data} />)
    const chart = screen.getByTestId('line-chart')
    expect(chart.getAttribute('data-item-count')).toBe('12')
  })

  it('does not mutate the data prop array', () => {
    const original = [...SAMPLE_DATA]
    render(<MonthlyTrendChart data={SAMPLE_DATA} />)
    expect(SAMPLE_DATA).toEqual(original)
  })
})
