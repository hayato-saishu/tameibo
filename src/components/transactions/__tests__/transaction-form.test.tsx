// @vitest-environment jsdom

/**
 * Tests for src/components/transactions/transaction-form.tsx
 *
 * Strategy
 * --------
 * - The component is a controlled React form for creating / editing a
 *   transaction.  It does NOT call server actions directly; instead it
 *   accepts `onSubmit` and `onCancel` callbacks so the parent can wire
 *   up whatever server action it needs.
 * - All server-action dependencies are therefore NOT imported here.
 * - Tests cover: rendering, field validation, submit path, cancel path,
 *   edit (pre-filled) mode, accessibility basics, and edge cases.
 *
 * TDD cycle: tests were written BEFORE the implementation file.
 */

import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import '@testing-library/jest-dom'
import { TransactionForm, type TransactionFormProps } from '../transaction-form'
import type { Transaction } from '@/lib/db/types'

// ---------------------------------------------------------------------------
// Fixtures
// ---------------------------------------------------------------------------

const CATEGORY_ID = '123e4567-e89b-42d3-a456-426614174003'

const sampleTransaction: Transaction = {
  id: '123e4567-e89b-42d3-a456-426614174002',
  type: 'expense',
  amount: 1000,
  description: 'コンビニ',
  category_id: CATEGORY_ID,
  transaction_date: '2024-01-15',
  receipt_id: null,
  source_fixed_income_id: null,
  source_fixed_expense_id: null,
  created_at: '2024-01-15T10:00:00Z',
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function renderForm(props: Partial<TransactionFormProps> = {}) {
  const onSubmit = props.onSubmit ?? vi.fn()
  const onCancel = props.onCancel ?? vi.fn()
  return {
    onSubmit,
    onCancel,
    ...render(
      <TransactionForm
        onSubmit={onSubmit}
        onCancel={onCancel}
        {...props}
      />
    ),
  }
}

// ---------------------------------------------------------------------------
// beforeEach
// ---------------------------------------------------------------------------

beforeEach(() => {
  vi.clearAllMocks()
})

// ===========================================================================
// Rendering — create mode (no initialValues)
// ===========================================================================

describe('TransactionForm — rendering (create mode)', () => {
  it('renders without crashing', () => {
    renderForm()
    expect(screen.getByRole('form')).toBeInTheDocument()
  })

  it('renders a type selector with income and expense options', () => {
    renderForm()
    expect(screen.getByRole('combobox', { name: /type/i })).toBeInTheDocument()
    expect(screen.getByRole('option', { name: /income/i })).toBeInTheDocument()
    expect(screen.getByRole('option', { name: /expense/i })).toBeInTheDocument()
  })

  it('renders an amount input', () => {
    renderForm()
    expect(screen.getByRole('spinbutton', { name: /amount/i })).toBeInTheDocument()
  })

  it('renders a description input', () => {
    renderForm()
    expect(screen.getByRole('textbox', { name: /description/i })).toBeInTheDocument()
  })

  it('renders a date input', () => {
    renderForm()
    expect(screen.getByLabelText(/date/i)).toBeInTheDocument()
  })

  it('renders a submit button', () => {
    renderForm()
    expect(screen.getByRole('button', { name: /save|submit|add/i })).toBeInTheDocument()
  })

  it('renders a cancel button', () => {
    renderForm()
    expect(screen.getByRole('button', { name: /cancel/i })).toBeInTheDocument()
  })

  it('defaults type to "expense"', () => {
    renderForm()
    const select = screen.getByRole('combobox', { name: /type/i }) as HTMLSelectElement
    expect(select.value).toBe('expense')
  })

  it('amount input starts empty', () => {
    renderForm()
    const input = screen.getByRole('spinbutton', { name: /amount/i }) as HTMLInputElement
    expect(input.value).toBe('')
  })

  it('description input starts empty', () => {
    renderForm()
    const input = screen.getByRole('textbox', { name: /description/i }) as HTMLInputElement
    expect(input.value).toBe('')
  })
})

// ===========================================================================
// Rendering — edit mode (initialValues provided)
// ===========================================================================

describe('TransactionForm — rendering (edit mode)', () => {
  it('pre-fills type from initialValues', () => {
    renderForm({ initialValues: sampleTransaction })
    const select = screen.getByRole('combobox', { name: /type/i }) as HTMLSelectElement
    expect(select.value).toBe('expense')
  })

  it('pre-fills amount from initialValues', () => {
    renderForm({ initialValues: sampleTransaction })
    const input = screen.getByRole('spinbutton', { name: /amount/i }) as HTMLInputElement
    expect(input.value).toBe('1000')
  })

  it('pre-fills description from initialValues', () => {
    renderForm({ initialValues: sampleTransaction })
    const input = screen.getByRole('textbox', { name: /description/i }) as HTMLInputElement
    expect(input.value).toBe('コンビニ')
  })

  it('pre-fills date from initialValues', () => {
    renderForm({ initialValues: sampleTransaction })
    const input = screen.getByLabelText(/date/i) as HTMLInputElement
    expect(input.value).toBe('2024-01-15')
  })

  it('renders "Update" or "Save" label on submit button in edit mode', () => {
    renderForm({ initialValues: sampleTransaction })
    expect(screen.getByRole('button', { name: /update|save/i })).toBeInTheDocument()
  })
})

// ===========================================================================
// Submit — happy path
// ===========================================================================

describe('TransactionForm — submit (happy path)', () => {
  it('calls onSubmit with correct payload when all fields are valid', async () => {
    const user = userEvent.setup()
    const { onSubmit } = renderForm()

    await user.selectOptions(screen.getByRole('combobox', { name: /type/i }), 'income')
    await user.clear(screen.getByRole('spinbutton', { name: /amount/i }))
    await user.type(screen.getByRole('spinbutton', { name: /amount/i }), '5000')
    await user.clear(screen.getByRole('textbox', { name: /description/i }))
    await user.type(screen.getByRole('textbox', { name: /description/i }), '給料')
    await user.clear(screen.getByLabelText(/date/i))
    await user.type(screen.getByLabelText(/date/i), '2024-03-01')

    await user.click(screen.getByRole('button', { name: /save|submit|add/i }))

    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledOnce()
    })

    const payload = onSubmit.mock.calls[0][0]
    expect(payload.type).toBe('income')
    expect(payload.amount).toBe(5000)
    expect(payload.description).toBe('給料')
    expect(payload.transaction_date).toBe('2024-03-01')
  })

  it('passes amount as a number, not a string', async () => {
    const user = userEvent.setup()
    const { onSubmit } = renderForm()

    await user.type(screen.getByRole('spinbutton', { name: /amount/i }), '1234')
    await user.type(screen.getByRole('textbox', { name: /description/i }), 'test')
    await user.type(screen.getByLabelText(/date/i), '2024-01-01')
    await user.click(screen.getByRole('button', { name: /save|submit|add/i }))

    await waitFor(() => expect(onSubmit).toHaveBeenCalledOnce())
    expect(typeof onSubmit.mock.calls[0][0].amount).toBe('number')
  })

  it('trims whitespace from description before calling onSubmit', async () => {
    const user = userEvent.setup()
    const { onSubmit } = renderForm()

    await user.type(screen.getByRole('spinbutton', { name: /amount/i }), '100')
    await user.type(screen.getByRole('textbox', { name: /description/i }), '  スーパー  ')
    await user.type(screen.getByLabelText(/date/i), '2024-01-01')
    await user.click(screen.getByRole('button', { name: /save|submit|add/i }))

    await waitFor(() => expect(onSubmit).toHaveBeenCalledOnce())
    expect(onSubmit.mock.calls[0][0].description).toBe('スーパー')
  })
})

// ===========================================================================
// Validation — field errors shown without calling onSubmit
// ===========================================================================

describe('TransactionForm — client-side validation', () => {
  it('does not call onSubmit when amount is empty', async () => {
    const user = userEvent.setup()
    const { onSubmit } = renderForm()

    await user.type(screen.getByRole('textbox', { name: /description/i }), 'test')
    await user.type(screen.getByLabelText(/date/i), '2024-01-01')
    await user.click(screen.getByRole('button', { name: /save|submit|add/i }))

    await waitFor(() => {
      expect(onSubmit).not.toHaveBeenCalled()
    })
  })

  it('shows an error message when amount is empty on submit', async () => {
    const user = userEvent.setup()
    renderForm()

    await user.type(screen.getByRole('textbox', { name: /description/i }), 'test')
    await user.type(screen.getByLabelText(/date/i), '2024-01-01')
    await user.click(screen.getByRole('button', { name: /save|submit|add/i }))

    await waitFor(() => {
      expect(screen.getByText(/amount.*required|required.*amount|amount must/i)).toBeInTheDocument()
    })
  })

  it('does not call onSubmit when amount is 0', async () => {
    const user = userEvent.setup()
    const { onSubmit } = renderForm()

    await user.type(screen.getByRole('spinbutton', { name: /amount/i }), '0')
    await user.type(screen.getByRole('textbox', { name: /description/i }), 'test')
    await user.type(screen.getByLabelText(/date/i), '2024-01-01')
    await user.click(screen.getByRole('button', { name: /save|submit|add/i }))

    await waitFor(() => expect(onSubmit).not.toHaveBeenCalled())
  })

  it('shows an error when amount is 0', async () => {
    const user = userEvent.setup()
    renderForm()

    await user.type(screen.getByRole('spinbutton', { name: /amount/i }), '0')
    await user.type(screen.getByRole('textbox', { name: /description/i }), 'test')
    await user.type(screen.getByLabelText(/date/i), '2024-01-01')
    await user.click(screen.getByRole('button', { name: /save|submit|add/i }))

    await waitFor(() => {
      expect(screen.getByText(/greater than 0|positive|must be/i)).toBeInTheDocument()
    })
  })

  it('does not call onSubmit when description is empty', async () => {
    const user = userEvent.setup()
    const { onSubmit } = renderForm()

    await user.type(screen.getByRole('spinbutton', { name: /amount/i }), '100')
    await user.type(screen.getByLabelText(/date/i), '2024-01-01')
    await user.click(screen.getByRole('button', { name: /save|submit|add/i }))

    await waitFor(() => expect(onSubmit).not.toHaveBeenCalled())
  })

  it('shows an error when description is empty', async () => {
    const user = userEvent.setup()
    renderForm()

    await user.type(screen.getByRole('spinbutton', { name: /amount/i }), '100')
    await user.type(screen.getByLabelText(/date/i), '2024-01-01')
    await user.click(screen.getByRole('button', { name: /save|submit|add/i }))

    await waitFor(() => {
      expect(screen.getByText(/description.*required|required.*description|must not be empty/i)).toBeInTheDocument()
    })
  })

  it('does not call onSubmit when description is whitespace-only', async () => {
    const user = userEvent.setup()
    const { onSubmit } = renderForm()

    await user.type(screen.getByRole('spinbutton', { name: /amount/i }), '100')
    await user.type(screen.getByRole('textbox', { name: /description/i }), '   ')
    await user.type(screen.getByLabelText(/date/i), '2024-01-01')
    await user.click(screen.getByRole('button', { name: /save|submit|add/i }))

    await waitFor(() => expect(onSubmit).not.toHaveBeenCalled())
  })

  it('does not call onSubmit when date is empty', async () => {
    const user = userEvent.setup()
    const { onSubmit } = renderForm()

    await user.type(screen.getByRole('spinbutton', { name: /amount/i }), '100')
    await user.type(screen.getByRole('textbox', { name: /description/i }), 'test')
    await user.click(screen.getByRole('button', { name: /save|submit|add/i }))

    await waitFor(() => expect(onSubmit).not.toHaveBeenCalled())
  })

  it('shows an error when date is empty', async () => {
    const user = userEvent.setup()
    renderForm()

    await user.type(screen.getByRole('spinbutton', { name: /amount/i }), '100')
    await user.type(screen.getByRole('textbox', { name: /description/i }), 'test')
    await user.click(screen.getByRole('button', { name: /save|submit|add/i }))

    await waitFor(() => {
      expect(screen.getByText(/date.*required|required.*date|date must/i)).toBeInTheDocument()
    })
  })

  it('does not call onSubmit when amount exceeds the maximum', async () => {
    const user = userEvent.setup()
    const { onSubmit } = renderForm()

    await user.type(screen.getByRole('spinbutton', { name: /amount/i }), '1000000000')
    await user.type(screen.getByRole('textbox', { name: /description/i }), 'test')
    await user.type(screen.getByLabelText(/date/i), '2024-01-01')
    await user.click(screen.getByRole('button', { name: /save|submit|add/i }))

    await waitFor(() => expect(onSubmit).not.toHaveBeenCalled())
  })

  it('clears field error once the user corrects the input', async () => {
    const user = userEvent.setup()
    renderForm()

    // trigger amount error
    await user.type(screen.getByRole('textbox', { name: /description/i }), 'test')
    await user.type(screen.getByLabelText(/date/i), '2024-01-01')
    await user.click(screen.getByRole('button', { name: /save|submit|add/i }))

    await waitFor(() => {
      expect(screen.getByText(/amount.*required|required.*amount|amount must/i)).toBeInTheDocument()
    })

    // now fill the amount
    await user.type(screen.getByRole('spinbutton', { name: /amount/i }), '500')

    await waitFor(() => {
      expect(screen.queryByText(/amount.*required|required.*amount|amount must/i)).not.toBeInTheDocument()
    })
  })
})

// ===========================================================================
// Submit — async states (loading / disabled)
// ===========================================================================

describe('TransactionForm — submit loading state', () => {
  it('disables the submit button while isSubmitting is true', () => {
    renderForm({ isSubmitting: true })
    const btn = screen.getByRole('button', { name: /save|submit|add|saving|update/i })
    expect(btn).toBeDisabled()
  })

  it('disables the cancel button while isSubmitting is true', () => {
    renderForm({ isSubmitting: true })
    const btn = screen.getByRole('button', { name: /cancel/i })
    expect(btn).toBeDisabled()
  })

  it('shows a loading indicator when isSubmitting is true', () => {
    renderForm({ isSubmitting: true })
    // loading text or aria label on the submit button
    expect(screen.getByText(/saving|loading|processing/i)).toBeInTheDocument()
  })
})

// ===========================================================================
// Cancel button
// ===========================================================================

describe('TransactionForm — cancel', () => {
  it('calls onCancel when cancel button is clicked', async () => {
    const user = userEvent.setup()
    const { onCancel } = renderForm()

    await user.click(screen.getByRole('button', { name: /cancel/i }))

    expect(onCancel).toHaveBeenCalledOnce()
  })

  it('does not call onSubmit when cancel is clicked', async () => {
    const user = userEvent.setup()
    const { onSubmit, onCancel } = renderForm()

    await user.click(screen.getByRole('button', { name: /cancel/i }))

    expect(onSubmit).not.toHaveBeenCalled()
    expect(onCancel).toHaveBeenCalledOnce()
  })
})

// ===========================================================================
// External error (passed via prop from server action response)
// ===========================================================================

describe('TransactionForm — external error prop', () => {
  it('displays the external error message when error prop is provided', () => {
    renderForm({ error: 'Server error: transaction not saved' })
    expect(screen.getByText(/server error: transaction not saved/i)).toBeInTheDocument()
  })

  it('does not show an error container when error prop is undefined', () => {
    renderForm()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })
})

// ===========================================================================
// Accessibility
// ===========================================================================

describe('TransactionForm — accessibility', () => {
  it('all inputs are associated with visible labels', () => {
    renderForm()
    expect(screen.getByRole('combobox', { name: /type/i })).toBeInTheDocument()
    expect(screen.getByRole('spinbutton', { name: /amount/i })).toBeInTheDocument()
    expect(screen.getByRole('textbox', { name: /description/i })).toBeInTheDocument()
    expect(screen.getByLabelText(/date/i)).toBeInTheDocument()
  })

  it('error messages are associated with their input via aria-describedby or rendered inline', async () => {
    const user = userEvent.setup()
    renderForm()

    // Submit with empty amount to trigger error
    await user.type(screen.getByRole('textbox', { name: /description/i }), 'test')
    await user.type(screen.getByLabelText(/date/i), '2024-01-01')
    await user.click(screen.getByRole('button', { name: /save|submit|add/i }))

    await waitFor(() => {
      const amountInput = screen.getByRole('spinbutton', { name: /amount/i })
      const describedBy = amountInput.getAttribute('aria-describedby') ?? amountInput.getAttribute('aria-errormessage')
      const inlineError = screen.queryByText(/amount.*required|required.*amount|amount must/i)
      // either aria-describedby wires the error or it is rendered inline next to the input
      expect(describedBy !== null || inlineError !== null).toBe(true)
    })
  })

  it('form has an accessible role', () => {
    renderForm()
    expect(screen.getByRole('form')).toBeInTheDocument()
  })
})

// ===========================================================================
// Edge cases
// ===========================================================================

describe('TransactionForm — edge cases', () => {
  it('handles rapid re-renders without losing field values', async () => {
    const user = userEvent.setup()
    const { rerender, onSubmit, onCancel } = renderForm()

    await user.type(screen.getByRole('spinbutton', { name: /amount/i }), '999')

    // Force re-render with same props
    rerender(<TransactionForm onSubmit={onSubmit} onCancel={onCancel} />)

    const input = screen.getByRole('spinbutton', { name: /amount/i }) as HTMLInputElement
    expect(input.value).toBe('999')
  })

  it('accepts the minimum valid amount of 1', async () => {
    const user = userEvent.setup()
    const { onSubmit } = renderForm()

    await user.type(screen.getByRole('spinbutton', { name: /amount/i }), '1')
    await user.type(screen.getByRole('textbox', { name: /description/i }), 'test')
    await user.type(screen.getByLabelText(/date/i), '2024-01-01')
    await user.click(screen.getByRole('button', { name: /save|submit|add/i }))

    await waitFor(() => expect(onSubmit).toHaveBeenCalledOnce())
    expect(onSubmit.mock.calls[0][0].amount).toBe(1)
  })

  it('accepts the maximum valid amount of 999999999', async () => {
    const user = userEvent.setup()
    const { onSubmit } = renderForm()

    await user.type(screen.getByRole('spinbutton', { name: /amount/i }), '999999999')
    await user.type(screen.getByRole('textbox', { name: /description/i }), 'test')
    await user.type(screen.getByLabelText(/date/i), '2024-01-01')
    await user.click(screen.getByRole('button', { name: /save|submit|add/i }))

    await waitFor(() => expect(onSubmit).toHaveBeenCalledOnce())
    expect(onSubmit.mock.calls[0][0].amount).toBe(999_999_999)
  })

  it('handles Unicode characters in description', async () => {
    const user = userEvent.setup()
    const { onSubmit } = renderForm()

    const unicode = '🍣寿司🍜ラーメン'
    await user.type(screen.getByRole('spinbutton', { name: /amount/i }), '500')
    await user.type(screen.getByRole('textbox', { name: /description/i }), unicode)
    await user.type(screen.getByLabelText(/date/i), '2024-01-01')
    await user.click(screen.getByRole('button', { name: /save|submit|add/i }))

    await waitFor(() => expect(onSubmit).toHaveBeenCalledOnce())
    expect(onSubmit.mock.calls[0][0].description).toBe(unicode)
  })

  it('does not submit non-integer amount (decimal)', async () => {
    const user = userEvent.setup()
    const { onSubmit } = renderForm()

    await user.type(screen.getByRole('spinbutton', { name: /amount/i }), '10.5')
    await user.type(screen.getByRole('textbox', { name: /description/i }), 'test')
    await user.type(screen.getByLabelText(/date/i), '2024-01-01')
    await user.click(screen.getByRole('button', { name: /save|submit|add/i }))

    await waitFor(() => expect(onSubmit).not.toHaveBeenCalled())
  })

  it('shows both type options when editing an income transaction', () => {
    renderForm({ initialValues: { ...sampleTransaction, type: 'income' } })
    const select = screen.getByRole('combobox', { name: /type/i }) as HTMLSelectElement
    expect(select.value).toBe('income')
  })
})

// ===========================================================================
// Live re-validation — branches that fire only after the user has submitted
// once (touched state is set) and then changes the field again.
// These cover the revalidateField() call-sites inside each change handler.
// ===========================================================================

describe('TransactionForm — live re-validation after first submit', () => {
  it('clears the description error when the user types a valid description after a failed submit', async () => {
    const user = userEvent.setup()
    renderForm()

    // Trigger description error by submitting with empty description
    await user.type(screen.getByRole('spinbutton', { name: /amount/i }), '100')
    await user.type(screen.getByLabelText(/date/i), '2024-01-01')
    await user.click(screen.getByRole('button', { name: /save|submit|add/i }))

    await waitFor(() => {
      expect(screen.getByText(/description.*required|required.*description|must not be empty/i)).toBeInTheDocument()
    })

    // Now type a valid description — error should clear immediately
    await user.type(screen.getByRole('textbox', { name: /description/i }), 'valid')

    await waitFor(() => {
      expect(screen.queryByText(/description.*required|required.*description|must not be empty/i)).not.toBeInTheDocument()
    })
  })

  it('clears the date error when the user enters a valid date after a failed submit', async () => {
    const user = userEvent.setup()
    renderForm()

    // Trigger date error by submitting with empty date
    await user.type(screen.getByRole('spinbutton', { name: /amount/i }), '100')
    await user.type(screen.getByRole('textbox', { name: /description/i }), 'test')
    await user.click(screen.getByRole('button', { name: /save|submit|add/i }))

    await waitFor(() => {
      expect(screen.getByText(/date.*required|required.*date|date must/i)).toBeInTheDocument()
    })

    // Now enter a valid date — error should clear
    await user.type(screen.getByLabelText(/date/i), '2024-06-15')

    await waitFor(() => {
      expect(screen.queryByText(/date.*required|required.*date|date must/i)).not.toBeInTheDocument()
    })
  })

  it('re-validates type field live after the user changes it post-submit', async () => {
    const user = userEvent.setup()
    renderForm()

    // First, trigger a submit so all fields get marked as touched
    await user.type(screen.getByRole('spinbutton', { name: /amount/i }), '100')
    await user.type(screen.getByRole('textbox', { name: /description/i }), 'test')
    await user.type(screen.getByLabelText(/date/i), '2024-01-01')
    await user.click(screen.getByRole('button', { name: /save|submit|add/i }))

    // All fields valid so onSubmit fires. Now change type — live re-validation runs without error.
    await user.selectOptions(screen.getByRole('combobox', { name: /type/i }), 'income')

    // No type error should appear
    expect(screen.queryByText(/type must be/i)).not.toBeInTheDocument()
  })
})
