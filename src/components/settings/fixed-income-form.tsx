'use client'

/**
 * fixed-income-form.tsx
 *
 * A controlled React form for registering a fixed income template.
 *
 * - Does NOT import server actions; the parent wires onSubmit.
 * - Client-side validation mirrors the Zod rules in schemas.ts.
 * - Immutable state updates throughout.
 */

import { useState } from 'react'

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export type FixedIncomeFormValues = {
  name: string
  amount: number
  day_of_month: number
  start_date: string
}

export interface FixedIncomeFormProps {
  onSubmit: (values: FixedIncomeFormValues) => void
  onCancel: () => void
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

export function FixedIncomeForm({ onSubmit, onCancel, isSubmitting, error }: FixedIncomeFormProps) {
  const [name, setName] = useState('')
  const [rawAmount, setRawAmount] = useState('')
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
    })
  }

  return (
    <form role="form" onSubmit={handleSubmit} aria-label="Fixed income form" noValidate>
      {error && <div role="alert">{error}</div>}

      {/* Name */}
      <div>
        <label htmlFor="fi-name">Name</label>
        <input
          id="fi-name"
          type="text"
          value={name}
          onChange={(e) => {
            setName(e.target.value)
            revalidateField('name', e.target.value, rawAmount, rawDay, startDate)
          }}
          aria-describedby={fieldErrors.name ? 'fi-name-error' : undefined}
        />
        {fieldErrors.name && <span id="fi-name-error">{fieldErrors.name}</span>}
      </div>

      {/* Amount */}
      <div>
        <label htmlFor="fi-amount">Amount</label>
        <input
          id="fi-amount"
          type="number"
          value={rawAmount}
          onChange={(e) => {
            setRawAmount(e.target.value)
            revalidateField('amount', name, e.target.value, rawDay, startDate)
          }}
          aria-describedby={fieldErrors.amount ? 'fi-amount-error' : undefined}
        />
        {fieldErrors.amount && <span id="fi-amount-error">{fieldErrors.amount}</span>}
      </div>

      {/* Day of month */}
      <div>
        <label htmlFor="fi-day">Day of month</label>
        <input
          id="fi-day"
          type="number"
          min={1}
          max={31}
          value={rawDay}
          onChange={(e) => {
            setRawDay(e.target.value)
            revalidateField('day_of_month', name, rawAmount, e.target.value, startDate)
          }}
          aria-describedby={fieldErrors.day_of_month ? 'fi-day-error' : undefined}
        />
        {fieldErrors.day_of_month && <span id="fi-day-error">{fieldErrors.day_of_month}</span>}
      </div>

      {/* Start date */}
      <div>
        <label htmlFor="fi-start">Start date</label>
        <input
          id="fi-start"
          type="date"
          value={startDate}
          onChange={(e) => {
            setStartDate(e.target.value)
            revalidateField('start_date', name, rawAmount, rawDay, e.target.value)
          }}
          aria-describedby={fieldErrors.start_date ? 'fi-start-error' : undefined}
        />
        {fieldErrors.start_date && <span id="fi-start-error">{fieldErrors.start_date}</span>}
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
