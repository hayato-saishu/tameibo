'use client'

import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts'
import type { CategorySummary } from '@/lib/repositories/transaction-repository'

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const FALLBACK_COLOR = '#6b7280'

// ---------------------------------------------------------------------------
// Props
// ---------------------------------------------------------------------------

export interface CategoryPieChartProps {
  data: CategorySummary[]
  totalExpense: number
}

// ---------------------------------------------------------------------------
// Formatter helpers (pure, no mutation)
// ---------------------------------------------------------------------------

function formatYen(value: number): string {
  return `¥${value.toLocaleString('ja-JP')}`
}

function getColor(category: CategorySummary): string {
  return category.category_color ?? FALLBACK_COLOR
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export function CategoryPieChart({ data, totalExpense }: CategoryPieChartProps) {
  if (data.length === 0) {
    return (
      <div className="flex items-center justify-center h-48 text-muted-foreground">
        データがありません
      </div>
    )
  }

  return (
    <div className="relative">
      <ResponsiveContainer width="100%" height={300}>
        <PieChart>
          <Pie
            data={data}
            dataKey="total"
            nameKey="category_name"
            cx="50%"
            cy="50%"
            innerRadius={60}
            outerRadius={100}
          >
            {data.map((entry, index) => (
              <Cell key={`cell-${index}`} fill={getColor(entry)} />
            ))}
          </Pie>
          <Tooltip
            formatter={(value: number, name: string) => [
              formatYen(value),
              name,
            ]}
          />
          <Legend />
        </PieChart>
      </ResponsiveContainer>
      <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
        <span className="text-sm text-muted-foreground">合計</span>
        <span className="text-lg font-bold">{formatYen(totalExpense)}</span>
      </div>
    </div>
  )
}
