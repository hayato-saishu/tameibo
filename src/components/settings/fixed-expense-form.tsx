'use client'

/**
 * fixed-expense-form.tsx
 *
 * A controlled React form for registering a fixed expense template.
 *
 * - Does NOT import server actions; the parent wires onSubmit.
 * - Accepts categories as a prop for the category selector.
 * - Immutable state updates throughout.
 */

import { useState } from 'react'
import type { Category } from '@/lib/db/types'

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export type FixedExpenseFormValues = {
  name: string
  amount: number
  day_of_month: number
  start_date: string
  category_id: string | null
}

export interface FixedExpenseFormProps {
  onSubmit: (values: FixedExpenseFormValues) => void
  onCancel: () => void
  categories: Category[]
  isSubmitting?: boolean
  error?: string
}

// ---------------------------------------------------------------------------
// Validation helpers
// ---------------------------------------------------------------------------

type FieldErrors = {
  name?: string
  amount?: string
  day_of_month?: string
  start_date?: string
}

function validateFields(
  name: string,
  rawAmount: string,
  rawDay: string,
  startDate: string
): FieldErrors {
  const errors: FieldErrors = {}

  if (name.trim().length === 0) {
    errors.name = 'Name must not be empty.'
  }

  if (!rawAmount || rawAmount.trim() === '') {
    errors.amount = 'Amount is required.'
  } else {
    const amt = Number(rawAmount)
    if (!Number.isInteger(amt) || amt <= 0) {
      errors.amount = 'Amount must be a positive integer.'
    }
  }

  if (!rawDay || rawDay.trim() === '') {
    errors.day_of_month = 'Day is required.'
  } else {
    const day = Number(rawDay)
    if (!Number.isInteger(day) || day < 1 || day > 31) {
      errors.day_of_month = 'Day must be between 1 and 31.'
    }
  }

  if (!startDate || startDate.trim() === '') {
    errors.start_date = 'Start date is required.'
  }

  return errors
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export function FixedExpenseForm({
  onSubmit,
  onCancel,
  categories,
  isSubmitting,
  error,
}: FixedExpenseFormProps) {
  const [name, setName] = useState('')
  const [rawAmount, setRawAmount] = useState('')
  const [categoryId, setCategoryId] = useState('')
  const [rawDay, setRawDay] = useState('')
  const [startDate, setStartDate] = useState('')
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({})
  const [submitted, setSubmitted] = useState(false)

  function revalidateField(
    field: keyof FieldErrors,
    nextName: string,
    nextAmount: string,
    nextDay: string,
    nextStart: string
  ) {
    if (!submitted) return
    const errs = validateFields(nextName, nextAmount, nextDay, nextStart)
    setFieldErrors((prev) => ({ ...prev, [field]: errs[field] }))
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setSubmitted(true)
    const errors = validateFields(name, rawAmount, rawDay, startDate)
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors)
      return
    }
    onSubmit({
      name: name.trim(),
      amount: Number(rawAmount),
      day_of_month: Number(rawDay),
      start_date: startDate,
      category_id: categoryId || null,
    })
  }

  return (
    <form role="form" onSubmit={handleSubmit} aria-label="Fixed expense form" noValidate>
      {error && <div role="alert">{error}</div>}

      {/* Name */}
      <div>
        <label htmlFor="fe-name">Name</label>
        <input
          id="fe-name"
          type="text"
          value={name}
          onChange={(e) => {
            setName(e.target.value)
            revalidateField('name', e.target.value, rawAmount, rawDay, startDate)
          }}
          aria-describedby={fieldErrors.name ? 'fe-name-error' : undefined}
        />
        {fieldErrors.name && <span id="fe-name-error">{fieldErrors.name}</span>}
      </div>

      {/* Amount */}
      <div>
        <label htmlFor="fe-amount">Amount</label>
        <input
          id="fe-amount"
          type="number"
          value={rawAmount}
          onChange={(e) => {
            setRawAmount(e.target.value)
            revalidateField('amount', name, e.target.value, rawDay, startDate)
          }}
          aria-describedby={fieldErrors.amount ? 'fe-amount-error' : undefined}
        />
        {fieldErrors.amount && <span id="fe-amount-error">{fieldErrors.amount}</span>}
      </div>

      {/* Category */}
      <div>
        <label htmlFor="fe-category">Category</label>
        <select
          id="fe-category"
          value={categoryId}
          onChange={(e) => setCategoryId(e.target.value)}
        >
          <option value="">-- カテゴリなし --</option>
          {categories.map((cat) => (
            <option key={cat.id} value={cat.id}>
              {cat.name}
            </option>
          ))}
        </select>
      </div>

      {/* Day of month */}
      <div>
        <label htmlFor="fe-day">Day of month</label>
        <input
          id="fe-day"
          type="number"
          min={1}
          max={31}
          value={rawDay}
          onChange={(e) => {
            setRawDay(e.target.value)
            revalidateField('day_of_month', name, rawAmount, e.target.value, startDate)
          }}
          aria-describedby={fieldErrors.day_of_month ? 'fe-day-error' : undefined}
        />
        {fieldErrors.day_of_month && <span id="fe-day-error">{fieldErrors.day_of_month}</span>}
      </div>

      {/* Start date */}
      <div>
        <label htmlFor="fe-start">Start date</label>
        <input
          id="fe-start"
          type="date"
          value={startDate}
          onChange={(e) => {
            setStartDate(e.target.value)
            revalidateField('start_date', name, rawAmount, rawDay, e.target.value)
          }}
          aria-describedby={fieldErrors.start_date ? 'fe-start-error' : undefined}
        />
        {fieldErrors.start_date && <span id="fe-start-error">{fieldErrors.start_date}</span>}
      </div>

      <button type="submit" disabled={isSubmitting}>
        {isSubmitting ? 'Saving...' : '登録'}
      </button>
      <button type="button" onClick={onCancel} disabled={isSubmitting}>
        Cancel
      </button>
    </form>
  )
}
