'use client'

import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts'
import type { MonthlyTrendItem } from '@/lib/repositories/transaction-repository'

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const COLOR_INCOME = '#22c55e'
const COLOR_EXPENSE = '#ef4444'

// ---------------------------------------------------------------------------
// Props
// ---------------------------------------------------------------------------

export interface MonthlyTrendChartProps {
  data: MonthlyTrendItem[]
}

// ---------------------------------------------------------------------------
// Formatter helpers (pure, no mutation)
// ---------------------------------------------------------------------------

function formatYen(value: number): string {
  return `¥${value.toLocaleString('ja-JP')}`
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export function MonthlyTrendChart({ data }: MonthlyTrendChartProps) {
  if (data.length === 0) {
    return (
      <div className="flex items-center justify-center h-48 text-muted-foreground">
        データがありません
      </div>
    )
  }

  return (
    <ResponsiveContainer width="100%" height={300}>
      <LineChart data={data}>
        <CartesianGrid strokeDasharray="3 3" />
        <XAxis dataKey="label" />
        <YAxis tickFormatter={formatYen} />
        <Tooltip formatter={(value: number) => formatYen(value)} />
        <Legend />
        <Line
          type="monotone"
          dataKey="income"
          stroke={COLOR_INCOME}
          name="収入"
          dot={false}
          strokeWidth={2}
        />
        <Line
          type="monotone"
          dataKey="expense"
          stroke={COLOR_EXPENSE}
          name="支出"
          dot={false}
          strokeWidth={2}
        />
      </LineChart>
    </ResponsiveContainer>
  )
}
