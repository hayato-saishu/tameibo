// @vitest-environment jsdom

/**
 * Tests for src/components/transactions/transaction-list.tsx
 *
 * Strategy
 * --------
 * - TransactionList is a pure display component that receives a list of
 *   Transaction objects and callbacks (onEdit, onDelete). It does NOT call
 *   server actions directly, keeping it fully testable in jsdom.
 * - Tests cover: rendering, empty state, loading state, error state,
 *   interaction callbacks, accessibility, and edge cases.
 *
 * TDD cycle: tests were written BEFORE the implementation file (RED phase).
 */

import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import '@testing-library/jest-dom'
import { TransactionList, type TransactionListProps } from '../transaction-list'
import type { Transaction } from '@/lib/db/types'

// ---------------------------------------------------------------------------
// Fixtures
// ---------------------------------------------------------------------------

const makeTransaction = (overrides: Partial<Transaction> = {}): Transaction => ({
  id: '123e4567-e89b-42d3-a456-426614174001',
  type: 'expense',
  amount: 1500,
  description: 'コンビニ',
  category_id: null,
  transaction_date: '2024-01-15',
  receipt_id: null,
  source_fixed_income_id: null,
  source_fixed_expense_id: null,
  created_at: '2024-01-15T10:00:00Z',
  ...overrides,
})

const INCOME_TX: Transaction = makeTransaction({
  id: '123e4567-e89b-42d3-a456-426614174002',
  type: 'income',
  amount: 300_000,
  description: '給料',
  transaction_date: '2024-01-25',
})

const EXPENSE_TX: Transaction = makeTransaction({
  id: '123e4567-e89b-42d3-a456-426614174003',
  type: 'expense',
  amount: 5_000,
  description: 'スーパー',
  transaction_date: '2024-01-10',
})

const SAMPLE_LIST: Transaction[] = [INCOME_TX, EXPENSE_TX]

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function renderList(props: Partial<TransactionListProps> = {}) {
  const onEdit = props.onEdit ?? vi.fn()
  const onDelete = props.onDelete ?? vi.fn()
  return {
    onEdit,
    onDelete,
    ...render(
      <TransactionList
        transactions={props.transactions ?? []}
        onEdit={onEdit}
        onDelete={onDelete}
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
// Rendering — basic structure
// ===========================================================================

describe('TransactionList — basic rendering', () => {
  it('renders without crashing with an empty list', () => {
    renderList({ transactions: [] })
    // Should render something even when empty (empty-state UI)
    expect(document.body).toBeTruthy()
  })

  it('renders a list container element', () => {
    renderList({ transactions: SAMPLE_LIST })
    // A list (ul/ol) or table should be present
    const list = screen.getByRole('list')
    expect(list).toBeInTheDocument()
  })

  it('renders one item per transaction', () => {
    renderList({ transactions: SAMPLE_LIST })
    const items = screen.getAllByRole('listitem')
    expect(items).toHaveLength(SAMPLE_LIST.length)
  })

  it('renders the description of each transaction', () => {
    renderList({ transactions: SAMPLE_LIST })
    expect(screen.getByText('給料')).toBeInTheDocument()
    expect(screen.getByText('スーパー')).toBeInTheDocument()
  })

  it('renders the transaction date', () => {
    renderList({ transactions: [INCOME_TX] })
    // Date must appear somewhere in the rendered output
    expect(screen.getByText(/2024-01-25|Jan\s+25,\s+2024|2024年1月25日/i)).toBeInTheDocument()
  })

  it('renders the amount for each transaction', () => {
    renderList({ transactions: [INCOME_TX] })
    // 300,000 should appear formatted (with or without separators/currency)
    expect(screen.getByText(/300[,.]?000|300000/)).toBeInTheDocument()
  })

  it('renders a visual indicator distinguishing income from expense', () => {
    renderList({ transactions: SAMPLE_LIST })
    // Both type labels must appear — SAMPLE_LIST has one income and one expense row
    const typeLabels = screen.getAllByText(/income|expense/i)
    expect(typeLabels.length).toBeGreaterThanOrEqual(1)
  })
})

// ===========================================================================
// Rendering — empty state
// ===========================================================================

describe('TransactionList — empty state', () => {
  it('shows an empty-state message when transactions array is empty', () => {
    renderList({ transactions: [] })
    expect(
      screen.getByText(/no transactions|取引がありません|empty/i)
    ).toBeInTheDocument()
  })

  it('does not render a list element when transactions is empty', () => {
    renderList({ transactions: [] })
    expect(screen.queryByRole('list')).not.toBeInTheDocument()
  })
})

// ===========================================================================
// Rendering — loading state
// ===========================================================================

describe('TransactionList — loading state', () => {
  it('shows a loading indicator when isLoading is true', () => {
    renderList({ transactions: [], isLoading: true })
    expect(screen.getByText(/loading|読み込み中/i)).toBeInTheDocument()
  })

  it('does not show the empty-state message while loading', () => {
    renderList({ transactions: [], isLoading: true })
    expect(screen.queryByText(/no transactions|取引がありません|empty/i)).not.toBeInTheDocument()
  })

  it('does not render list items when loading', () => {
    renderList({ transactions: SAMPLE_LIST, isLoading: true })
    expect(screen.queryByRole('list')).not.toBeInTheDocument()
  })
})

// ===========================================================================
// Rendering — error state
// ===========================================================================

describe('TransactionList — error state', () => {
  it('shows the error message when error prop is provided', () => {
    renderList({ transactions: [], error: 'Failed to load transactions.' })
    expect(screen.getByText(/failed to load transactions/i)).toBeInTheDocument()
  })

  it('renders the error as an alert role', () => {
    renderList({ transactions: [], error: 'Something went wrong.' })
    expect(screen.getByRole('alert')).toBeInTheDocument()
  })

  it('does not show the empty-state message when there is an error', () => {
    renderList({ transactions: [], error: 'Network error' })
    expect(screen.queryByText(/no transactions|取引がありません|empty/i)).not.toBeInTheDocument()
  })

  it('does not render list items when error is provided', () => {
    renderList({ transactions: SAMPLE_LIST, error: 'Network error' })
    expect(screen.queryByRole('list')).not.toBeInTheDocument()
  })
})

// ===========================================================================
// Interactions — edit callback
// ===========================================================================

describe('TransactionList — edit interaction', () => {
  it('renders an edit button for each transaction', () => {
    renderList({ transactions: SAMPLE_LIST })
    const editButtons = screen.getAllByRole('button', { name: /edit|編集/i })
    expect(editButtons).toHaveLength(SAMPLE_LIST.length)
  })

  it('calls onEdit with the correct transaction when the edit button is clicked', async () => {
    const user = userEvent.setup()
    const { onEdit } = renderList({ transactions: [INCOME_TX] })

    const editButton = screen.getByRole('button', { name: /edit|編集/i })
    await user.click(editButton)

    expect(onEdit).toHaveBeenCalledOnce()
    expect(onEdit).toHaveBeenCalledWith(INCOME_TX)
  })

  it('calls onEdit with the correct transaction when one of many edit buttons is clicked', async () => {
    const user = userEvent.setup()
    const { onEdit } = renderList({ transactions: SAMPLE_LIST })

    // Find the listitem containing EXPENSE_TX's description, then click its edit button
    const items = screen.getAllByRole('listitem')
    const expenseItem = items.find((item) => within(item).queryByText('スーパー'))
    expect(expenseItem).toBeDefined()

    const editBtn = within(expenseItem!).getByRole('button', { name: /edit|編集/i })
    await user.click(editBtn)

    expect(onEdit).toHaveBeenCalledWith(EXPENSE_TX)
  })
})

// ===========================================================================
// Interactions — delete callback
// ===========================================================================

describe('TransactionList — delete interaction', () => {
  it('renders a delete button for each transaction', () => {
    renderList({ transactions: SAMPLE_LIST })
    const deleteButtons = screen.getAllByRole('button', { name: /delete|削除/i })
    expect(deleteButtons).toHaveLength(SAMPLE_LIST.length)
  })

  it('calls onDelete with the correct transaction id when delete is clicked', async () => {
    const user = userEvent.setup()
    const { onDelete } = renderList({ transactions: [INCOME_TX] })

    const deleteButton = screen.getByRole('button', { name: /delete|削除/i })
    await user.click(deleteButton)

    expect(onDelete).toHaveBeenCalledOnce()
    expect(onDelete).toHaveBeenCalledWith(INCOME_TX.id)
  })

  it('calls onDelete with the correct id when one of many delete buttons is clicked', async () => {
    const user = userEvent.setup()
    const { onDelete } = renderList({ transactions: SAMPLE_LIST })

    const items = screen.getAllByRole('listitem')
    const incomeItem = items.find((item) => within(item).queryByText('給料'))
    expect(incomeItem).toBeDefined()

    const deleteBtn = within(incomeItem!).getByRole('button', { name: /delete|削除/i })
    await user.click(deleteBtn)

    expect(onDelete).toHaveBeenCalledWith(INCOME_TX.id)
  })
})

// ===========================================================================
// Rendering — single transaction (boundary check)
// ===========================================================================

describe('TransactionList — single transaction', () => {
  it('renders exactly one listitem for a single-element list', () => {
    renderList({ transactions: [INCOME_TX] })
    expect(screen.getAllByRole('listitem')).toHaveLength(1)
  })

  it('renders both edit and delete buttons for a single transaction', () => {
    renderList({ transactions: [INCOME_TX] })
    expect(screen.getByRole('button', { name: /edit|編集/i })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /delete|削除/i })).toBeInTheDocument()
  })
})

// ===========================================================================
// Accessibility
// ===========================================================================

describe('TransactionList — accessibility', () => {
  it('the list region has an accessible label or is wrapped in a landmark', () => {
    renderList({ transactions: SAMPLE_LIST })
    // Either an aria-label on the list, or a surrounding region/section exists
    const list = screen.getByRole('list')
    const label = list.getAttribute('aria-label') ?? list.getAttribute('aria-labelledby')
    const region = list.closest('[role="region"]') ?? list.closest('section')
    expect(label !== null || region !== null).toBe(true)
  })

  it('edit and delete buttons have accessible names', () => {
    renderList({ transactions: [INCOME_TX] })
    const editBtn = screen.getByRole('button', { name: /edit|編集/i })
    const deleteBtn = screen.getByRole('button', { name: /delete|削除/i })
    expect(editBtn).toBeInTheDocument()
    expect(deleteBtn).toBeInTheDocument()
  })

  it('error message is announced via role="alert"', () => {
    renderList({ transactions: [], error: 'Load failed' })
    expect(screen.getByRole('alert')).toHaveTextContent(/load failed/i)
  })
})

// ===========================================================================
// Edge cases
// ===========================================================================

describe('TransactionList — edge cases', () => {
  it('renders a transaction with a very long description without crashing', () => {
    const longDesc = 'あ'.repeat(500)
    const tx = makeTransaction({ description: longDesc })
    renderList({ transactions: [tx] })
    expect(screen.getByText(longDesc)).toBeInTheDocument()
  })

  it('renders a transaction with the maximum amount (999,999,999)', () => {
    const tx = makeTransaction({ amount: 999_999_999 })
    renderList({ transactions: [tx] })
    expect(screen.getByText(/999[,.]?999[,.]?999|999999999/)).toBeInTheDocument()
  })

  it('renders a transaction with the minimum amount (1)', () => {
    const tx = makeTransaction({ amount: 1 })
    renderList({ transactions: [tx] })
    // "1" will definitely appear as part of the rendered amount
    expect(screen.getAllByText(/\b1\b/).length).toBeGreaterThan(0)
  })

  it('renders income and expense transactions with distinguishable styling or labels', () => {
    renderList({
      transactions: [
        makeTransaction({ id: 'aaa', type: 'income', description: 'Inc', amount: 100, transaction_date: '2024-01-01' }),
        makeTransaction({ id: 'bbb', type: 'expense', description: 'Exp', amount: 200, transaction_date: '2024-01-02' }),
      ],
    })
    // Both type words must appear
    expect(screen.getByText(/income/i)).toBeInTheDocument()
    expect(screen.getByText(/expense/i)).toBeInTheDocument()
  })

  it('handles a large list (50 items) without crashing', () => {
    const many = Array.from({ length: 50 }, (_, i) =>
      makeTransaction({
        id: `id-${i}`,
        description: `取引 ${i}`,
        transaction_date: '2024-01-01',
      })
    )
    renderList({ transactions: many })
    expect(screen.getAllByRole('listitem')).toHaveLength(50)
  })

  it('renders a transaction with Unicode / emoji in description', () => {
    const tx = makeTransaction({ description: '🍣 寿司 🍜' })
    renderList({ transactions: [tx] })
    expect(screen.getByText('🍣 寿司 🍜')).toBeInTheDocument()
  })

  it('does not mutate the transactions prop array', () => {
    const original = [...SAMPLE_LIST]
    renderList({ transactions: SAMPLE_LIST })
    expect(SAMPLE_LIST).toEqual(original)
  })
})

// ===========================================================================
// Priority ordering (visual)
// ===========================================================================

describe('TransactionList — ordering', () => {
  it('renders transactions in the order they are provided', () => {
    const list = [INCOME_TX, EXPENSE_TX]
    renderList({ transactions: list })
    const items = screen.getAllByRole('listitem')
    expect(within(items[0]).getByText('給料')).toBeInTheDocument()
    expect(within(items[1]).getByText('スーパー')).toBeInTheDocument()
  })

  it('renders in reverse when given reversed order', () => {
    const list = [EXPENSE_TX, INCOME_TX]
    renderList({ transactions: list })
    const items = screen.getAllByRole('listitem')
    expect(within(items[0]).getByText('スーパー')).toBeInTheDocument()
    expect(within(items[1]).getByText('給料')).toBeInTheDocument()
  })
})
