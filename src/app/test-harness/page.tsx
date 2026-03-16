'use client'

/**
 * test-harness/page.tsx
 *
 * A client-side test harness page that mounts TransactionForm and
 * TransactionList in isolation without requiring Supabase authentication.
 *
 * This page is ONLY intended for E2E testing. It should never appear in
 * production navigation.
 *
 * URL: /test-harness
 * Query params:
 *   ?scenario=form-create        Render TransactionForm in create mode
 *   ?scenario=form-edit          Render TransactionForm pre-filled for editing
 *   ?scenario=form-submitting    Render TransactionForm in loading state
 *   ?scenario=form-error         Render TransactionForm with a server error
 *   ?scenario=list-populated     Render TransactionList with sample data
 *   ?scenario=list-empty         Render TransactionList with no transactions
 *   ?scenario=list-loading       Render TransactionList in loading state
 *   ?scenario=list-error         Render TransactionList with an error
 *   ?scenario=full               Render both form and list together (interactive)
 */

import { useState, useEffect } from 'react'
import { TransactionForm, type TransactionFormValues } from '@/components/transactions/transaction-form'
import { TransactionList } from '@/components/transactions/transaction-list'
import type { Transaction } from '@/lib/db/types'

// ---------------------------------------------------------------------------
// Sample data
// ---------------------------------------------------------------------------

const SAMPLE_TRANSACTIONS: Transaction[] = [
  {
    id: 'aaaaaaaa-0000-0000-0000-000000000001',
    type: 'expense',
    amount: 1200,
    description: 'Grocery shopping',
    category_id: null,
    transaction_date: '2026-03-01',
    receipt_id: null,
    source_fixed_income_id: null,
    source_fixed_expense_id: null,
    created_at: '2026-03-01T10:00:00Z',
  },
  {
    id: 'aaaaaaaa-0000-0000-0000-000000000002',
    type: 'income',
    amount: 250000,
    description: 'Monthly salary',
    category_id: null,
    transaction_date: '2026-03-15',
    receipt_id: null,
    source_fixed_income_id: null,
    source_fixed_expense_id: null,
    created_at: '2026-03-15T08:00:00Z',
  },
  {
    id: 'aaaaaaaa-0000-0000-0000-000000000003',
    type: 'expense',
    amount: 800,
    description: 'Coffee and snacks',
    category_id: null,
    transaction_date: '2026-03-10',
    receipt_id: null,
    source_fixed_income_id: null,
    source_fixed_expense_id: null,
    created_at: '2026-03-10T14:30:00Z',
  },
]

const EDIT_INITIAL_VALUES = {
  type: 'expense' as const,
  amount: 3000,
  description: 'Existing transaction',
  transaction_date: '2026-03-05',
}

// ---------------------------------------------------------------------------
// Scenario renderers
// ---------------------------------------------------------------------------

function FormCreateScenario() {
  const [lastSubmit, setLastSubmit] = useState<TransactionFormValues | null>(null)

  return (
    <div>
      <h2>Scenario: form-create</h2>
      <TransactionForm
        onSubmit={(values) => setLastSubmit(values)}
        onCancel={() => setLastSubmit({ type: 'expense', amount: 0, description: 'CANCELLED', transaction_date: '' })}
      />
      {lastSubmit && (
        <div data-testid="submit-result">
          {JSON.stringify(lastSubmit)}
        </div>
      )}
    </div>
  )
}

function FormEditScenario() {
  const [lastSubmit, setLastSubmit] = useState<TransactionFormValues | null>(null)

  return (
    <div>
      <h2>Scenario: form-edit</h2>
      <TransactionForm
        initialValues={EDIT_INITIAL_VALUES}
        onSubmit={(values) => setLastSubmit(values)}
        onCancel={() => setLastSubmit({ type: 'expense', amount: 0, description: 'CANCELLED', transaction_date: '' })}
      />
      {lastSubmit && (
        <div data-testid="submit-result">
          {JSON.stringify(lastSubmit)}
        </div>
      )}
    </div>
  )
}

function FormSubmittingScenario() {
  return (
    <div>
      <h2>Scenario: form-submitting</h2>
      <TransactionForm
        isSubmitting={true}
        onSubmit={() => undefined}
        onCancel={() => undefined}
      />
    </div>
  )
}

function FormErrorScenario() {
  return (
    <div>
      <h2>Scenario: form-error</h2>
      <TransactionForm
        error="Failed to save: database connection error"
        onSubmit={() => undefined}
        onCancel={() => undefined}
      />
    </div>
  )
}

function ListPopulatedScenario() {
  const [editedId, setEditedId] = useState<string | null>(null)
  const [deletedId, setDeletedId] = useState<string | null>(null)

  return (
    <div>
      <h2>Scenario: list-populated</h2>
      <TransactionList
        transactions={SAMPLE_TRANSACTIONS}
        onEdit={(tx) => setEditedId(tx.id)}
        onDelete={(id) => setDeletedId(id)}
      />
      {editedId && <div data-testid="edit-result">{editedId}</div>}
      {deletedId && <div data-testid="delete-result">{deletedId}</div>}
    </div>
  )
}

function ListEmptyScenario() {
  return (
    <div>
      <h2>Scenario: list-empty</h2>
      <TransactionList
        transactions={[]}
        onEdit={() => undefined}
        onDelete={() => undefined}
      />
    </div>
  )
}

function ListLoadingScenario() {
  return (
    <div>
      <h2>Scenario: list-loading</h2>
      <TransactionList
        transactions={[]}
        isLoading={true}
        onEdit={() => undefined}
        onDelete={() => undefined}
      />
    </div>
  )
}

function ListErrorScenario() {
  return (
    <div>
      <h2>Scenario: list-error</h2>
      <TransactionList
        transactions={[]}
        error="Failed to load transactions"
        onEdit={() => undefined}
        onDelete={() => undefined}
      />
    </div>
  )
}

function FullInteractiveScenario() {
  const [transactions, setTransactions] = useState<Transaction[]>(SAMPLE_TRANSACTIONS)
  const [showForm, setShowForm] = useState(false)
  const [editingTx, setEditingTx] = useState<Transaction | null>(null)
  const [lastAction, setLastAction] = useState<string>('')

  function handleCreate(values: TransactionFormValues) {
    const newTx: Transaction = {
      id: `new-${Date.now()}`,
      ...values,
      category_id: null,
      receipt_id: null,
      source_fixed_income_id: null,
      source_fixed_expense_id: null,
      created_at: new Date().toISOString(),
    }
    setTransactions((prev) => [newTx, ...prev])
    setShowForm(false)
    setLastAction(`created:${values.description}`)
  }

  function handleUpdate(values: TransactionFormValues) {
    if (!editingTx) return
    const updated: Transaction = { ...editingTx, ...values }
    setTransactions((prev) => prev.map((tx) => (tx.id === editingTx.id ? updated : tx)))
    setEditingTx(null)
    setLastAction(`updated:${values.description}`)
  }

  function handleDelete(id: string) {
    setTransactions((prev) => prev.filter((tx) => tx.id !== id))
    setLastAction(`deleted:${id}`)
  }

  function handleEdit(tx: Transaction) {
    setEditingTx(tx)
    setShowForm(false)
  }

  const formInitialValues = editingTx
    ? {
        type: editingTx.type,
        amount: editingTx.amount,
        description: editingTx.description,
        transaction_date: editingTx.transaction_date,
      }
    : undefined

  return (
    <div>
      <h2>Scenario: full</h2>
      {lastAction && <div data-testid="last-action">{lastAction}</div>}

      {!showForm && !editingTx && (
        <button
          type="button"
          data-testid="open-create-form"
          onClick={() => setShowForm(true)}
        >
          Add Transaction
        </button>
      )}

      {(showForm || editingTx) && (
        <TransactionForm
          initialValues={formInitialValues}
          onSubmit={editingTx ? handleUpdate : handleCreate}
          onCancel={() => {
            setShowForm(false)
            setEditingTx(null)
          }}
        />
      )}

      <TransactionList
        transactions={transactions}
        onEdit={handleEdit}
        onDelete={handleDelete}
      />
    </div>
  )
}

// ---------------------------------------------------------------------------
// Main harness page
// ---------------------------------------------------------------------------

export default function TestHarnessPage() {
  const [scenario, setScenario] = useState<string>('form-create')

  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const s = params.get('scenario')
    if (s) setScenario(s)
  }, [])

  const renderScenario = () => {
    switch (scenario) {
      case 'form-create':      return <FormCreateScenario />
      case 'form-edit':        return <FormEditScenario />
      case 'form-submitting':  return <FormSubmittingScenario />
      case 'form-error':       return <FormErrorScenario />
      case 'list-populated':   return <ListPopulatedScenario />
      case 'list-empty':       return <ListEmptyScenario />
      case 'list-loading':     return <ListLoadingScenario />
      case 'list-error':       return <ListErrorScenario />
      case 'full':             return <FullInteractiveScenario />
      default:                 return <p>Unknown scenario: {scenario}</p>
    }
  }

  return (
    <main data-testid="test-harness" style={{ padding: '1rem', fontFamily: 'sans-serif' }}>
      <h1>E2E Test Harness</h1>
      <p>Current scenario: <code data-testid="scenario-name">{scenario}</code></p>
      {renderScenario()}
    </main>
  )
}
