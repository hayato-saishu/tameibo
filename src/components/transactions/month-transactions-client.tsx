'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { TransactionList } from '@/components/transactions/transaction-list'
import { TransactionForm } from '@/components/transactions/transaction-form'
import {
  createTransaction,
  updateTransaction,
  deleteTransaction,
} from '@/app/actions/transaction-actions'
import type { Transaction } from '@/lib/db/types'

interface MonthTransactionsClientProps {
  initialTransactions: Transaction[]
  year: number
  month: number
}

export function MonthTransactionsClient({
  initialTransactions,
  year,
  month,
}: MonthTransactionsClientProps) {
  const router = useRouter()
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [editingTransaction, setEditingTransaction] = useState<Transaction | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | undefined>()

  async function handleSubmit(values: Parameters<typeof createTransaction>[0]) {
    setIsSubmitting(true)
    setError(undefined)
    const result = editingTransaction
      ? await updateTransaction(editingTransaction.id, values)
      : await createTransaction(values)
    setIsSubmitting(false)
    if (!result.success) {
      setError(result.error)
      return
    }
    setIsDialogOpen(false)
    setEditingTransaction(null)
    router.refresh()
  }

  async function handleDelete(id: string) {
    await deleteTransaction(id)
    router.refresh()
  }

  function handleEdit(transaction: Transaction) {
    setEditingTransaction(transaction)
    setIsDialogOpen(true)
  }

  return (
    <section>
      <button
        type="button"
        onClick={() => {
          setEditingTransaction(null)
          setIsDialogOpen(true)
        }}
      >
        収支を追加
      </button>
      {isDialogOpen && (
        <div role="dialog" aria-modal="true">
          <TransactionForm
            initialValues={editingTransaction ?? undefined}
            onSubmit={handleSubmit}
            onCancel={() => {
              setIsDialogOpen(false)
              setEditingTransaction(null)
              setError(undefined)
            }}
            isSubmitting={isSubmitting}
            error={error}
          />
        </div>
      )}
      <TransactionList
        transactions={initialTransactions}
        onEdit={handleEdit}
        onDelete={handleDelete}
      />
    </section>
  )
}
