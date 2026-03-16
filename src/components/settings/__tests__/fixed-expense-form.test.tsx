// @vitest-environment jsdom

import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import '@testing-library/jest-dom'
import { FixedExpenseForm, type FixedExpenseFormProps } from '../fixed-expense-form'
import type { Category } from '@/lib/db/types'

// ---------------------------------------------------------------------------
// Fixtures
// ---------------------------------------------------------------------------

const CATEGORY_ID = '123e4567-e89b-42d3-a456-426614174001'

const sampleCategories: Category[] = [
  { id: CATEGORY_ID, name: '住居費', icon: '🏠', color: '#4CAF50', sort_order: 1, created_at: '2024-01-01T00:00:00Z' },
  { id: '123e4567-e89b-42d3-a456-426614174002', name: '食費', icon: '🍱', color: '#FF9800', sort_order: 2, created_at: '2024-01-01T00:00:00Z' },
]

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function renderForm(props: Partial<FixedExpenseFormProps> = {}) {
  const onSubmit = props.onSubmit ?? vi.fn()
  const onCancel = props.onCancel ?? vi.fn()
  return {
    onSubmit,
    onCancel,
    ...render(
      <FixedExpenseForm
        onSubmit={onSubmit}
        onCancel={onCancel}
        categories={props.categories ?? sampleCategories}
        {...props}
      />
    ),
  }
}

beforeEach(() => {
  vi.clearAllMocks()
})

// ===========================================================================
// Rendering
// ===========================================================================

describe('FixedExpenseForm — rendering', () => {
  it('renders without crashing', () => {
    renderForm()
    expect(screen.getByRole('form')).toBeInTheDocument()
  })

  it('renders a name input', () => {
    renderForm()
    expect(screen.getByRole('textbox', { name: /name|名前/i })).toBeInTheDocument()
  })

  it('renders an amount input', () => {
    renderForm()
    expect(screen.getByRole('spinbutton', { name: /amount|金額/i })).toBeInTheDocument()
  })

  it('renders a category selector', () => {
    renderForm()
    expect(screen.getByRole('combobox', { name: /category|カテゴリ/i })).toBeInTheDocument()
  })

  it('renders category options from the categories prop', () => {
    renderForm()
    expect(screen.getByRole('option', { name: /住居費/i })).toBeInTheDocument()
    expect(screen.getByRole('option', { name: /食費/i })).toBeInTheDocument()
  })

  it('renders a day_of_month input', () => {
    renderForm()
    expect(screen.getByRole('spinbutton', { name: /day|日/i })).toBeInTheDocument()
  })

  it('renders a start_date input', () => {
    renderForm()
    expect(screen.getByLabelText(/start|開始/i)).toBeInTheDocument()
  })

  it('renders a submit button', () => {
    renderForm()
    expect(screen.getByRole('button', { name: /save|add|register|登録/i })).toBeInTheDocument()
  })

  it('renders a cancel button', () => {
    renderForm()
    expect(screen.getByRole('button', { name: /cancel|キャンセル/i })).toBeInTheDocument()
  })
})

// ===========================================================================
// Submit — happy path
// ===========================================================================

describe('FixedExpenseForm — submit (happy path)', () => {
  it('calls onSubmit with correct payload when all fields are valid', async () => {
    const user = userEvent.setup()
    const { onSubmit } = renderForm()

    await user.type(screen.getByRole('textbox', { name: /name|名前/i }), '家賃')
    await user.type(screen.getByRole('spinbutton', { name: /amount|金額/i }), '80000')
    await user.selectOptions(screen.getByRole('combobox', { name: /category|カテゴリ/i }), CATEGORY_ID)
    await user.type(screen.getByRole('spinbutton', { name: /day|日/i }), '27')
    await user.type(screen.getByLabelText(/start|開始/i), '2024-01-01')

    await user.click(screen.getByRole('button', { name: /save|add|register|登録/i }))

    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledOnce()
    })

    const payload = onSubmit.mock.calls[0][0]
    expect(payload.name).toBe('家賃')
    expect(payload.amount).toBe(80000)
    expect(payload.category_id).toBe(CATEGORY_ID)
    expect(payload.day_of_month).toBe(27)
    expect(payload.start_date).toBe('2024-01-01')
  })

  it('allows submitting with no category selected (null)', async () => {
    const user = userEvent.setup()
    const { onSubmit } = renderForm()

    await user.type(screen.getByRole('textbox', { name: /name|名前/i }), 'Netflix')
    await user.type(screen.getByRole('spinbutton', { name: /amount|金額/i }), '1490')
    await user.type(screen.getByRole('spinbutton', { name: /day|日/i }), '8')
    await user.type(screen.getByLabelText(/start|開始/i), '2024-01-01')
    // Don't select category — leave as empty/null

    await user.click(screen.getByRole('button', { name: /save|add|register|登録/i }))

    await waitFor(() => expect(onSubmit).toHaveBeenCalledOnce())

    const payload = onSubmit.mock.calls[0][0]
    expect(payload.category_id == null || payload.category_id === '').toBe(true)
  })
})

// ===========================================================================
// Validation
// ===========================================================================

describe('FixedExpenseForm — validation', () => {
  it('does not call onSubmit when name is empty', async () => {
    const user = userEvent.setup()
    const { onSubmit } = renderForm()

    await user.type(screen.getByRole('spinbutton', { name: /amount|金額/i }), '80000')
    await user.type(screen.getByRole('spinbutton', { name: /day|日/i }), '27')
    await user.type(screen.getByLabelText(/start|開始/i), '2024-01-01')
    await user.click(screen.getByRole('button', { name: /save|add|register|登録/i }))

    await waitFor(() => expect(onSubmit).not.toHaveBeenCalled())
  })

  it('does not call onSubmit when amount is 0', async () => {
    const user = userEvent.setup()
    const { onSubmit } = renderForm()

    await user.type(screen.getByRole('textbox', { name: /name|名前/i }), '家賃')
    await user.type(screen.getByRole('spinbutton', { name: /amount|金額/i }), '0')
    await user.type(screen.getByRole('spinbutton', { name: /day|日/i }), '27')
    await user.type(screen.getByLabelText(/start|開始/i), '2024-01-01')
    await user.click(screen.getByRole('button', { name: /save|add|register|登録/i }))

    await waitFor(() => expect(onSubmit).not.toHaveBeenCalled())
  })

  it('does not call onSubmit when day_of_month is out of range', async () => {
    const user = userEvent.setup()
    const { onSubmit } = renderForm()

    await user.type(screen.getByRole('textbox', { name: /name|名前/i }), '家賃')
    await user.type(screen.getByRole('spinbutton', { name: /amount|金額/i }), '80000')
    await user.type(screen.getByRole('spinbutton', { name: /day|日/i }), '32')
    await user.type(screen.getByLabelText(/start|開始/i), '2024-01-01')
    await user.click(screen.getByRole('button', { name: /save|add|register|登録/i }))

    await waitFor(() => expect(onSubmit).not.toHaveBeenCalled())
  })
})

// ===========================================================================
// Cancel
// ===========================================================================

describe('FixedExpenseForm — cancel', () => {
  it('calls onCancel when cancel button is clicked', async () => {
    const user = userEvent.setup()
    const { onCancel } = renderForm()

    await user.click(screen.getByRole('button', { name: /cancel|キャンセル/i }))

    expect(onCancel).toHaveBeenCalledOnce()
  })
})

// ===========================================================================
// External error prop
// ===========================================================================

describe('FixedExpenseForm — external error prop', () => {
  it('displays the external error message when error prop is provided', () => {
    renderForm({ error: 'Server error occurred' })
    expect(screen.getByText(/server error occurred/i)).toBeInTheDocument()
  })
})

// ===========================================================================
// Loading state
// ===========================================================================

describe('FixedExpenseForm — loading state', () => {
  it('disables the submit button while isSubmitting is true', () => {
    renderForm({ isSubmitting: true })
    const btn = screen.getByRole('button', { name: /save|add|register|登録|saving|loading/i })
    expect(btn).toBeDisabled()
  })
})
