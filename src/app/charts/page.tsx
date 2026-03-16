import { redirect } from 'next/navigation'
import { createServerComponentClient } from '@/lib/supabase/server'
import { createTransactionRepository } from '@/lib/repositories/transaction-repository'
import { MonthlyTrendChart } from '@/components/charts/monthly-trend-chart'
import { CategoryPieChart } from '@/components/charts/category-pie-chart'

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const TREND_MONTHS = 12

// ---------------------------------------------------------------------------
// Page
// ---------------------------------------------------------------------------

export default async function ChartsPage() {
  const now = new Date()
  const year = now.getFullYear()
  const month = now.getMonth() + 1

  const supabase = await createServerComponentClient()
  const { data: userData } = await supabase.auth.getUser()
  if (!userData.user) redirect('/login')

  const userId = userData.user.id
  const repo = createTransactionRepository(supabase)

  const [trendData, categoryData] = await Promise.all([
    repo.getMonthlyTrend(userId, TREND_MONTHS, year, month),
    repo.getCategorySummary(userId, year, month),
  ])

  const totalExpense = categoryData.reduce((sum, c) => sum + c.total, 0)

  return (
    <main className="container mx-auto px-4 py-6 space-y-8">
      <h1 className="text-2xl font-bold">
        {year}年{month}月のグラフ
      </h1>

      <section aria-labelledby="trend-heading">
        <h2 id="trend-heading" className="text-lg font-semibold mb-4">
          過去12ヶ月の収支推移
        </h2>
        <MonthlyTrendChart data={trendData} />
      </section>

      <section aria-labelledby="category-heading">
        <h2 id="category-heading" className="text-lg font-semibold mb-4">
          今月のカテゴリ別支出
        </h2>
        <CategoryPieChart data={categoryData} totalExpense={totalExpense} />
      </section>
    </main>
  )
}
