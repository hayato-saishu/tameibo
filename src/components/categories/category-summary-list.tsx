'use client'

import Link from 'next/link'
import type { CategorySummary } from '@/lib/repositories/transaction-repository'

interface CategorySummaryListProps {
  summaries: CategorySummary[]
}

export function CategorySummaryList({ summaries }: CategorySummaryListProps) {
  if (summaries.length === 0) {
    return <p>支出がありません</p>
  }

  const maxTotal = summaries[0]?.total ?? 1

  return (
    <ul className="space-y-3">
      {summaries.map((summary) => {
        const percentage = Math.round((summary.total / maxTotal) * 100)
        return (
          <li key={summary.category_id} className="space-y-1">
            <Link
              href={`/categories/${summary.category_id}`}
              className="flex items-center justify-between"
            >
              <span>
                {summary.category_icon && (
                  <span className="mr-1">{summary.category_icon}</span>
                )}
                <span>{summary.category_name}</span>
              </span>
              <span>¥{summary.total.toLocaleString()}</span>
            </Link>
            <div
              role="progressbar"
              aria-valuenow={percentage}
              aria-valuemin={0}
              aria-valuemax={100}
              className="h-2 rounded bg-gray-200"
            >
              <div
                className="h-full rounded bg-blue-500"
                style={{ width: `${percentage}%` }}
              />
            </div>
          </li>
        )
      })}
    </ul>
  )
}
