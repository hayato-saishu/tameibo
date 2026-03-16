import { redirect } from 'next/navigation'
import { createServerComponentClient } from '@/lib/supabase/server'
import { generateMonthlyIncome } from '@/lib/services/income-generator'
import { generateMonthlyExpense } from '@/lib/services/expense-generator'
import { createTransactionRepository } from '@/lib/repositories/transaction-repository'
import { MonthlySummaryCard } from '@/components/months/month-summary-card'
import { MonthSelector } from '@/components/months/month-selector'
import { MonthTransactionsClient } from '@/components/transactions/month-transactions-client'

export default async function MonthPage({
  params,
}: {
  params: Promise<{ year: string; month: string }>
}) {
  const { year: yearStr, month: monthStr } = await params
  const year = parseInt(yearStr, 10)
  const month = parseInt(monthStr, 10)

  if (!Number.isInteger(year) || !Number.isInteger(month) || month < 1 || month > 12) {
    const now = new Date()
    redirect(`/months/${now.getFullYear()}/${now.getMonth() + 1}`)
  }

  const supabase = await createServerComponentClient()
  const { data: userData } = await supabase.auth.getUser()
  if (!userData.user) redirect('/login')

  const userId = userData.user.id

  await Promise.all([
    generateMonthlyIncome(supabase, userId, year, month),
    generateMonthlyExpense(supabase, userId, year, month),
  ])

  const repo = createTransactionRepository(supabase)
  const transactions = await repo.findByMonth(userId, year, month)

  const income = transactions
    .filter((t) => t.type === 'income')
    .reduce((sum, t) => sum + t.amount, 0)
  const expense = transactions
    .filter((t) => t.type === 'expense')
    .reduce((sum, t) => sum + t.amount, 0)

  return (
    <main>
      <MonthSelector year={year} month={month} />
      <MonthlySummaryCard year={year} month={month} income={income} expense={expense} />
      <MonthTransactionsClient
        initialTransactions={transactions}
        year={year}
        month={month}
      />
    </main>
  )
}
