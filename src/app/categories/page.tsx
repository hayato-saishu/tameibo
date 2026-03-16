import { redirect } from 'next/navigation'
import { createServerComponentClient } from '@/lib/supabase/server'
import { createTransactionRepository } from '@/lib/repositories/transaction-repository'
import { CategorySummaryList } from '@/components/categories/category-summary-list'

export default async function CategoriesPage() {
  const supabase = await createServerComponentClient()
  const { data: userData } = await supabase.auth.getUser()
  if (!userData.user) redirect('/login')

  const now = new Date()
  const year = now.getFullYear()
  const month = now.getMonth() + 1

  const repo = createTransactionRepository(supabase)
  const summaries = await repo.getCategorySummary(userData.user.id, year, month)
  const totalExpense = summaries.reduce((sum, s) => sum + s.total, 0)

  return (
    <main>
      <h1>
        {year}年{month}月 カテゴリ別支出
      </h1>
      <p>合計支出: ¥{totalExpense.toLocaleString()}</p>
      <CategorySummaryList summaries={summaries} />
    </main>
  )
}
