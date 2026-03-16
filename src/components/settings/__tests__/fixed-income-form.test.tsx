// @vitest-environment jsdom

import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import '@testing-library/jest-dom'
import { FixedIncomeForm, type FixedIncomeFormProps } from '../fixed-income-form'

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function renderForm(props: Partial<FixedIncomeFormProps> = {}) {
  const onSubmit = props.onSubmit ?? vi.fn()
  const onCancel = props.onCancel ?? vi.fn()
  return {
    onSubmit,
    onCancel,
    ...render(
      <FixedIncomeForm
        onSubmit={onSubmit}
        onCancel={onCancel}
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

describe('FixedIncomeForm — rendering', () => {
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

  it('name input starts empty', () => {
    renderForm()
    const input = screen.getByRole('textbox', { name: /name|名前/i }) as HTMLInputElement
    expect(input.value).toBe('')
  })

  it('amount input starts empty', () => {
    renderForm()
    const input = screen.getByRole('spinbutton', { name: /amount|金額/i }) as HTMLInputElement
    expect(input.value).toBe('')
  })
})

// ===========================================================================
// Submit — happy path
// ===========================================================================

describe('FixedIncomeForm — submit (happy path)', () => {
  it('calls onSubmit with correct payload when all fields are valid', async () => {
    const user = userEvent.setup()
    const { onSubmit } = renderForm()

    await user.type(screen.getByRole('textbox', { name: /name|名前/i }), '給与')
    await user.type(screen.getByRole('spinbutton', { name: /amount|金額/i }), '250000')
    await user.type(screen.getByRole('spinbutton', { name: /day|日/i }), '25')
    await user.type(screen.getByLabelText(/start|開始/i), '2024-01-01')

    await user.click(screen.getByRole('button', { name: /save|add|register|登録/i }))

    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledOnce()
    })

    const payload = onSubmit.mock.calls[0][0]
    expect(payload.name).toBe('給与')
    expect(payload.amount).toBe(250000)
    expect(payload.day_of_month).toBe(25)
    expect(payload.start_date).toBe('2024-01-01')
  })

  it('passes amount as a number, not a string', async () => {
    const user = userEvent.setup()
    const { onSubmit } = renderForm()

    await user.type(screen.getByRole('textbox', { name: /name|名前/i }), '給与')
    await user.type(screen.getByRole('spinbutton', { name: /amount|金額/i }), '100000')
    await user.type(screen.getByRole('spinbutton', { name: /day|日/i }), '25')
    await user.type(screen.getByLabelText(/start|開始/i), '2024-01-01')
    await user.click(screen.getByRole('button', { name: /save|add|register|登録/i }))

    await waitFor(() => expect(onSubmit).toHaveBeenCalledOnce())
    expect(typeof onSubmit.mock.calls[0][0].amount).toBe('number')
  })

  it('passes day_of_month as a number, not a string', async () => {
    const user = userEvent.setup()
    const { onSubmit } = renderForm()

    await user.type(screen.getByRole('textbox', { name: /name|名前/i }), '給与')
    await user.type(screen.getByRole('spinbutton', { name: /amount|金額/i }), '250000')
    await user.type(screen.getByRole('spinbutton', { name: /day|日/i }), '25')
    await user.type(screen.getByLabelText(/start|開始/i), '2024-01-01')
    await user.click(screen.getByRole('button', { name: /save|add|register|登録/i }))

    await waitFor(() => expect(onSubmit).toHaveBeenCalledOnce())
    expect(typeof onSubmit.mock.calls[0][0].day_of_month).toBe('number')
  })
})

// ===========================================================================
// Validation
// ===========================================================================

describe('FixedIncomeForm — validation', () => {
  it('does not call onSubmit when name is empty', async () => {
    const user = userEvent.setup()
    const { onSubmit } = renderForm()

    await user.type(screen.getByRole('spinbutton', { name: /amount|金額/i }), '250000')
    await user.type(screen.getByRole('spinbutton', { name: /day|日/i }), '25')
    await user.type(screen.getByLabelText(/start|開始/i), '2024-01-01')
    await user.click(screen.getByRole('button', { name: /save|add|register|登録/i }))

    await waitFor(() => expect(onSubmit).not.toHaveBeenCalled())
  })

  it('does not call onSubmit when amount is 0', async () => {
    const user = userEvent.setup()
    const { onSubmit } = renderForm()

    await user.type(screen.getByRole('textbox', { name: /name|名前/i }), '給与')
    await user.type(screen.getByRole('spinbutton', { name: /amount|金額/i }), '0')
    await user.type(screen.getByRole('spinbutton', { name: /day|日/i }), '25')
    await user.type(screen.getByLabelText(/start|開始/i), '2024-01-01')
    await user.click(screen.getByRole('button', { name: /save|add|register|登録/i }))

    await waitFor(() => expect(onSubmit).not.toHaveBeenCalled())
  })

  it('does not call onSubmit when day_of_month is 0', async () => {
    const user = userEvent.setup()
    const { onSubmit } = renderForm()

    await user.type(screen.getByRole('textbox', { name: /name|名前/i }), '給与')
    await user.type(screen.getByRole('spinbutton', { name: /amount|金額/i }), '250000')
    await user.type(screen.getByRole('spinbutton', { name: /day|日/i }), '0')
    await user.type(screen.getByLabelText(/start|開始/i), '2024-01-01')
    await user.click(screen.getByRole('button', { name: /save|add|register|登録/i }))

    await waitFor(() => expect(onSubmit).not.toHaveBeenCalled())
  })

  it('does not call onSubmit when day_of_month exceeds 31', async () => {
    const user = userEvent.setup()
    const { onSubmit } = renderForm()

    await user.type(screen.getByRole('textbox', { name: /name|名前/i }), '給与')
    await user.type(screen.getByRole('spinbutton', { name: /amount|金額/i }), '250000')
    await user.type(screen.getByRole('spinbutton', { name: /day|日/i }), '32')
    await user.type(screen.getByLabelText(/start|開始/i), '2024-01-01')
    await user.click(screen.getByRole('button', { name: /save|add|register|登録/i }))

    await waitFor(() => expect(onSubmit).not.toHaveBeenCalled())
  })

  it('does not call onSubmit when start_date is empty', async () => {
    const user = userEvent.setup()
    const { onSubmit } = renderForm()

    await user.type(screen.getByRole('textbox', { name: /name|名前/i }), '給与')
    await user.type(screen.getByRole('spinbutton', { name: /amount|金額/i }), '250000')
    await user.type(screen.getByRole('spinbutton', { name: /day|日/i }), '25')
    await user.click(screen.getByRole('button', { name: /save|add|register|登録/i }))

    await waitFor(() => expect(onSubmit).not.toHaveBeenCalled())
  })
})

// ===========================================================================
// Cancel
// ===========================================================================

describe('FixedIncomeForm — cancel', () => {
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

describe('FixedIncomeForm — external error prop', () => {
  it('displays the external error message when error prop is provided', () => {
    renderForm({ error: 'Server error occurred' })
    expect(screen.getByText(/server error occurred/i)).toBeInTheDocument()
  })
})

// ===========================================================================
// Loading state
// ===========================================================================

describe('FixedIncomeForm — loading state', () => {
  it('disables the submit button while isSubmitting is true', () => {
    renderForm({ isSubmitting: true })
    const btn = screen.getByRole('button', { name: /save|add|register|登録|saving|loading/i })
    expect(btn).toBeDisabled()
  })
})
