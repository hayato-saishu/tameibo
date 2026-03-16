'use client'

/**
 * transaction-form.tsx
 *
 * A controlled React form for creating or editing a transaction.
 *
 * Design decisions:
 * - Does NOT import server actions. The parent component wires onSubmit to
 *   createTransaction / updateTransaction so this component stays testable in
 *   a pure jsdom environment.
 * - Client-side validation mirrors the Zod rules in transaction-schema.ts so
 *   the user gets instant feedback before a round-trip to the server.
 * - Immutable state updates throughout (no mutation of existing objects).
 * - All public-facing text is kept simple; i18n can be layered on top later.
 */

import { useState, useId } from 'react'
import type { Transaction, TransactionType } from '@/lib/db/types'

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export type TransactionFormValues = {
  type: TransactionType
  amount: number
  description: string
  transaction_date: string
}

export interface TransactionFormProps {
  /** Called with validated form data on successful submit. */
  onSubmit: (values: TransactionFormValues) => void
  /** Called when the user clicks Cancel. */
  onCancel: () => void
  /** Pre-fill all fields when editing an existing transaction. */
  initialValues?: Pick<Transaction, 'type' | 'amount' | 'description' | 'transaction_date'>
  /** Set to true while the parent is awaiting the server action. */
  isSubmitting?: boolean
  /** An error string returned by the server action; displayed as an alert. */
  error?: string
}

// ---------------------------------------------------------------------------
// Validation helpers — mirrors transaction-schema.ts rules
// ---------------------------------------------------------------------------

const MAX_AMOUNT = 999_999_999

type FieldErrors = {
  type?: string
  amount?: string
  description?: string
  transaction_date?: string
}

function validateFields(
  type: string,
  rawAmount: string,
  description: string,
  transaction_date: string
): FieldErrors {
  const errors: FieldErrors = {}

  if (type !== 'income' && type !== 'expense') {
    errors.type = 'Type must be income or expense.'
  }

  const trimmed = description.trim()
  if (trimmed.length === 0) {
    errors.description = 'Description must not be empty or whitespace.'
  }

  if (!transaction_date || transaction_date.trim().length === 0) {
    errors.transaction_date = 'Date is required.'
  } else if (!/^\d{4}-\d{2}-\d{2}$/.test(transaction_date)) {
    errors.transaction_date = 'Date must be in YYYY-MM-DD format.'
  } else {
    const [y, m, d] = transaction_date.split('-').map(Number)
    const date = new Date(Date.UTC(y, m - 1, d))
    const isCalendarValid =
      date.getUTCFullYear() === y &&
      date.getUTCMonth() + 1 === m &&
      date.getUTCDate() === d
    if (!isCalendarValid) {
      errors.transaction_date = 'Date must be a valid calendar date.'
    }
  }

  if (rawAmount.trim().length === 0) {
    errors.amount = 'Amount is required.'
  } else {
    const num = Number(rawAmount)
    if (!Number.isFinite(num)) {
      errors.amount = 'Amount must be a number.'
    } else if (!Number.isInteger(num)) {
      errors.amount = 'Amount must be an integer.'
    } else if (num <= 0) {
      errors.amount = 'Amount must be greater than 0.'
    } else if (num > MAX_AMOUNT) {
      errors.amount = `Amount must not exceed ${MAX_AMOUNT.toLocaleString()}.`
    }
  }

  return errors
}

function hasErrors(errors: FieldErrors): boolean {
  return Object.values(errors).some((v) => v !== undefined)
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export function TransactionForm({
  onSubmit,
  onCancel,
  initialValues,
  isSubmitting = false,
  error,
}: TransactionFormProps) {
  const id = useId()

  const [type, setType] = useState<TransactionType>(initialValues?.type ?? 'expense')
  const [rawAmount, setRawAmount] = useState<string>(
    initialValues?.amount !== undefined ? String(initialValues.amount) : ''
  )
  const [description, setDescription] = useState<string>(initialValues?.description ?? '')
  const [transactionDate, setTransactionDate] = useState<string>(
    initialValues?.transaction_date ?? ''
  )
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({})
  const [touched, setTouched] = useState<Record<string, boolean>>({})

  const typeId = `${id}-type`
  const amountId = `${id}-amount`
  const amountErrorId = `${id}-amount-error`
  const descriptionId = `${id}-description`
  const descriptionErrorId = `${id}-description-error`
  const dateId = `${id}-date`
  const dateErrorId = `${id}-date-error`

  const isEditMode = initialValues !== undefined

  // Re-validate a single field on change so errors clear immediately.
  function revalidateField(
    field: keyof FieldErrors,
    nextType: string,
    nextAmount: string,
    nextDescription: string,
    nextDate: string
  ) {
    const fresh = validateFields(nextType, nextAmount, nextDescription, nextDate)
    setFieldErrors((prev) => ({
      ...prev,
      [field]: fresh[field],
    }))
  }

  function handleTypeChange(e: React.ChangeEvent<HTMLSelectElement>) {
    const v = e.target.value as TransactionType
    setType(v)
    if (touched.type) {
      revalidateField('type', v, rawAmount, description, transactionDate)
    }
  }

  function handleAmountChange(e: React.ChangeEvent<HTMLInputElement>) {
    const v = e.target.value
    setRawAmount(v)
    if (touched.amount) {
      revalidateField('amount', type, v, description, transactionDate)
    }
  }

  function handleDescriptionChange(e: React.ChangeEvent<HTMLInputElement>) {
    const v = e.target.value
    setDescription(v)
    if (touched.description) {
      revalidateField('description', type, rawAmount, v, transactionDate)
    }
  }

  function handleDateChange(e: React.ChangeEvent<HTMLInputElement>) {
    const v = e.target.value
    setTransactionDate(v)
    if (touched.transaction_date) {
      revalidateField('transaction_date', type, rawAmount, description, v)
    }
  }

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()

    setTouched({ type: true, amount: true, description: true, transaction_date: true })

    const errors = validateFields(type, rawAmount, description, transactionDate)
    setFieldErrors(errors)

    if (hasErrors(errors)) {
      return
    }

    onSubmit({
      type,
      amount: Number(rawAmount),
      description: description.trim(),
      transaction_date: transactionDate,
    })
  }

  const submitLabel = isSubmitting ? 'Saving...' : isEditMode ? 'Update' : 'Save'

  return (
    <form
      aria-label="Transaction form"
      onSubmit={handleSubmit}
      noValidate
    >
      {/* External server-action error */}
      {error !== undefined && (
        <div role="alert" aria-live="assertive">
          {error}
        </div>
      )}

      {/* Type */}
      <div>
        <label htmlFor={typeId}>Type</label>
        <select
          id={typeId}
          name="type"
          value={type}
          onChange={handleTypeChange}
          disabled={isSubmitting}
          aria-label="Type"
        >
          <option value="expense">Expense</option>
          <option value="income">Income</option>
        </select>
        {fieldErrors.type && (
          <span id={`${id}-type-error`} role="alert">
            {fieldErrors.type}
          </span>
        )}
      </div>

      {/* Amount */}
      <div>
        <label htmlFor={amountId}>Amount</label>
        <input
          id={amountId}
          name="amount"
          type="number"
          inputMode="numeric"
          min={1}
          max={MAX_AMOUNT}
          step={1}
          value={rawAmount}
          onChange={handleAmountChange}
          disabled={isSubmitting}
          aria-label="Amount"
          aria-describedby={fieldErrors.amount ? amountErrorId : undefined}
          aria-invalid={fieldErrors.amount !== undefined}
        />
        {fieldErrors.amount && (
          <span id={amountErrorId} role="alert">
            {fieldErrors.amount}
          </span>
        )}
      </div>

      {/* Description */}
      <div>
        <label htmlFor={descriptionId}>Description</label>
        <input
          id={descriptionId}
          name="description"
          type="text"
          value={description}
          onChange={handleDescriptionChange}
          disabled={isSubmitting}
          aria-label="Description"
          aria-describedby={fieldErrors.description ? descriptionErrorId : undefined}
          aria-invalid={fieldErrors.description !== undefined}
        />
        {fieldErrors.description && (
          <span id={descriptionErrorId} role="alert">
            {fieldErrors.description}
          </span>
        )}
      </div>

      {/* Date */}
      <div>
        <label htmlFor={dateId}>Date</label>
        <input
          id={dateId}
          name="transaction_date"
          type="date"
          value={transactionDate}
          onChange={handleDateChange}
          disabled={isSubmitting}
          aria-label="Date"
          aria-describedby={fieldErrors.transaction_date ? dateErrorId : undefined}
          aria-invalid={fieldErrors.transaction_date !== undefined}
        />
        {fieldErrors.transaction_date && (
          <span id={dateErrorId} role="alert">
            {fieldErrors.transaction_date}
          </span>
        )}
      </div>

      {/* Actions */}
      <div>
        <button type="submit" disabled={isSubmitting}>
          {submitLabel}
        </button>
        <button type="button" onClick={onCancel} disabled={isSubmitting}>
          Cancel
        </button>
      </div>
    </form>
  )
}
