'use client'

/**
 * fixed-income-list.tsx
 *
 * Displays a list of fixed income templates with a deactivate button.
 * Pure display component — the parent wires onDeactivate.
 */

import type { FixedIncome } from '@/lib/db/types'

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface FixedIncomeListProps {
  incomes: FixedIncome[]
  onDeactivate: (id: string) => void
  isLoading?: boolean
  error?: string
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function formatAmount(amount: number): string {
  return amount.toLocaleString()
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export function FixedIncomeList({ incomes, onDeactivate, isLoading, error }: FixedIncomeListProps) {
  if (isLoading) {
    return <p>Loading...</p>
  }

  if (error) {
    return <p role="alert">{error}</p>
  }

  if (incomes.length === 0) {
    return (
      <section aria-label="Fixed income list">
        <ul role="list" />
        <p>登録されていません</p>
      </section>
    )
  }

  function handleDeactivate(income: FixedIncome) {
    const confirmed = window.confirm(
      `「${income.name}」を無効化しますか？`
    )
    if (confirmed) {
      onDeactivate(income.id)
    }
  }

  return (
    <section aria-label="Fixed income list">
      <ul role="list">
        {incomes.map((income) => (
          <li key={income.id}>
            <span>{income.name}</span>
            <span>¥{formatAmount(income.amount)}</span>
            <span>毎月{income.day_of_month}日</span>
            <button
              type="button"
              aria-label={`Deactivate ${income.name}`}
              onClick={() => handleDeactivate(income)}
            >
              無効化
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}
