'use client'

/**
 * fixed-expense-list.tsx
 *
 * Displays a list of fixed expense templates with category badges,
 * monthly total, and a deactivate button.
 * Pure display component — the parent wires onDeactivate.
 */

import type { FixedExpenseWithCategory } from '@/lib/repositories/fixed-expense-repository'

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface FixedExpenseListProps {
  expenses: FixedExpenseWithCategory[]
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

export function FixedExpenseList({
  expenses,
  onDeactivate,
  isLoading,
  error,
}: FixedExpenseListProps) {
  if (isLoading) {
    return <p>Loading...</p>
  }

  if (error) {
    return <p role="alert">{error}</p>
  }

  if (expenses.length === 0) {
    return (
      <section aria-label="Fixed expense list">
        <ul role="list" />
        <p>登録されていません</p>
      </section>
    )
  }

  const monthlyTotal = expenses.reduce((sum, e) => sum + e.amount, 0)

  function handleDeactivate(expense: FixedExpenseWithCategory) {
    const confirmed = window.confirm(`「${expense.name}」を無効化しますか？`)
    if (confirmed) {
      onDeactivate(expense.id)
    }
  }

  return (
    <section aria-label="Fixed expense list">
      <p aria-label="Monthly total">月額合計: ¥{formatAmount(monthlyTotal)}</p>
      <ul role="list">
        {expenses.map((expense) => (
          <li key={expense.id}>
            <span>{expense.name}</span>
            <span>¥{formatAmount(expense.amount)}</span>
            {expense.category && (
              <span aria-label="category badge">
                {expense.category.icon} {expense.category.name}
              </span>
            )}
            <span>毎月{expense.day_of_month}日</span>
            <button
              type="button"
              aria-label={`Deactivate ${expense.name}`}
              onClick={() => handleDeactivate(expense)}
            >
              無効化
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}
