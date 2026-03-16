import { redirect, notFound } from 'next/navigation'
import { createServerComponentClient } from '@/lib/supabase/server'
import { createTransactionRepository } from '@/lib/repositories/transaction-repository'
import { createCategoryRepository } from '@/lib/repositories/category-repository'
import { TransactionList } from '@/components/transactions/transaction-list'

export default async function CategoryDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const supabase = await createServerComponentClient()
  const { data: userData } = await supabase.auth.getUser()
  if (!userData.user) redirect('/login')

  const categoryRepo = createCategoryRepository(supabase)
  const category = await categoryRepo.getById(id)
  if (!category) notFound()

  const now = new Date()
  const year = now.getFullYear()
  const month = now.getMonth() + 1

  const txRepo = createTransactionRepository(supabase)
  const allTransactions = await txRepo.findByMonth(userData.user.id, year, month)
  const transactions = allTransactions.filter((t) => t.category_id === id)
  const total = transactions.reduce((sum, t) => sum + t.amount, 0)

  return (
    <main>
      <h1>
        {category.icon} {category.name}
      </h1>
      <p>今月の合計: ¥{total.toLocaleString()}</p>
      <TransactionList transactions={transactions} onEdit={() => {}} onDelete={() => {}} />
    </main>
  )
}
