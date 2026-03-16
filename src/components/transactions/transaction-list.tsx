'use client'

/**
 * transaction-list.tsx
 *
 * Displays a list of Transaction rows with edit and delete action buttons.
 *
 * Design decisions:
 * - Pure display component: no server actions imported. The parent wires
 *   onEdit and onDelete so this component stays fully testable in jsdom.
 * - Loading, error, and empty states are rendered exclusively — they never
 *   overlap with the transaction list.
 * - Immutable patterns: the transactions prop array is never mutated.
 * - Accessibility: the section landmark and list carry aria-labels; each
 *   row's action buttons carry descriptive names that include the description.
 */

import type { Transaction } from '@/lib/db/types'

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface TransactionListProps {
  /** The transactions to display, in the order they should appear. */
  transactions: Transaction[]
  /** Called with the full transaction object when the user clicks Edit. */
  onEdit: (transaction: Transaction) => void
  /** Called with the transaction id when the user clicks Delete. */
  onDelete: (id: string) => void
  /** When true, a loading indicator is shown instead of the list. */
  isLoading?: boolean
  /** An error string to display (replaces the list / empty state). */
  error?: string
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** Format a positive integer amount with locale-aware thousands separators. */
function formatAmount(amount: number): string {
  if (!Number.isFinite(amount)) return String(amount)
  return amount.toLocaleString()
}

// ---------------------------------------------------------------------------
// Sub-components — status views
// ---------------------------------------------------------------------------

function ListShell({ children }: { children: React.ReactNode }) {
  return <section aria-label="Transaction list">{children}</section>
}

function LoadingView() {
  return (
    <ListShell>
      <p>Loading...</p>
    </ListShell>
  )
}

function ErrorView({ message }: { message: string }) {
  return (
    <ListShell>
      <div role="alert" aria-live="assertive">
        {message}
      </div>
    </ListShell>
  )
}

function EmptyView() {
  return (
    <ListShell>
      <p>No transactions</p>
    </ListShell>
  )
}

// ---------------------------------------------------------------------------
// TransactionItem — single list row
// ---------------------------------------------------------------------------

interface TransactionItemProps {
  transaction: Transaction
  onEdit: (transaction: Transaction) => void
  onDelete: (id: string) => void
}

function TransactionItem({ transaction, onEdit, onDelete }: TransactionItemProps) {
  const { id, type, amount, description, transaction_date } = transaction

  return (
    <li>
      <span>{type}</span>
      <span>{description}</span>
      <span>{transaction_date}</span>
      <span>{formatAmount(amount)}</span>
      <button
        type="button"
        aria-label={`Edit ${description}`}
        onClick={() => onEdit(transaction)}
      >
        Edit
      </button>
      <button
        type="button"
        aria-label={`Delete ${description}`}
        onClick={() => onDelete(id)}
      >
        Delete
      </button>
    </li>
  )
}

// ---------------------------------------------------------------------------
// TransactionList — main export
// ---------------------------------------------------------------------------

export function TransactionList({
  transactions,
  onEdit,
  onDelete,
  isLoading = false,
  error,
}: TransactionListProps) {
  if (isLoading) return <LoadingView />
  if (error !== undefined) return <ErrorView message={error} />
  if (transactions.length === 0) return <EmptyView />

  return (
    <ListShell>
      <ul aria-label="Transactions">
        {transactions.map((tx) => (
          <TransactionItem
            key={tx.id}
            transaction={tx}
            onEdit={onEdit}
            onDelete={onDelete}
          />
        ))}
      </ul>
    </ListShell>
  )
}
