import type { SupabaseClient } from '@supabase/supabase-js'
import type { Database } from '@/lib/supabase/database.types'
import { createFixedIncomeRepository } from '@/lib/repositories/fixed-income-repository'
import { createTransactionRepository } from '@/lib/repositories/transaction-repository'
import { toISODate, lastDayOfMonth, isActiveForMonth } from './date-utils'

// ---------------------------------------------------------------------------
// generateMonthlyIncome
// ---------------------------------------------------------------------------

/**
 * Idempotently generates income transactions for the target month.
 *
 * For each active fixed income owned by userId that covers the target month:
 *   1. Checks whether a transaction already exists (source_fixed_income_id + month).
 *   2. If not, inserts a new transaction with type='income'.
 *   3. Clamps day_of_month to the actual last day of the month.
 *
 * @param supabase - Authenticated Supabase client
 * @param userId   - The authenticated user's ID
 * @param year     - Target year (e.g. 2024)
 * @param month    - Target month, 1-based (e.g. 3 = March)
 */
export async function generateMonthlyIncome(
  supabase: SupabaseClient<Database>,
  userId: string,
  year: number,
  month: number
): Promise<void> {
  const lastDay = lastDayOfMonth(year, month)
  const firstDayStr = toISODate(year, month, 1)
  const lastDayStr = toISODate(year, month, lastDay)

  const fixedIncomeRepo = createFixedIncomeRepository(supabase)
  const txRepo = createTransactionRepository(supabase)

  const incomes = await fixedIncomeRepo.getActive(userId)

  for (const income of incomes) {
    if (!isActiveForMonth(income.start_date, income.end_date, firstDayStr, lastDayStr)) continue

    // Idempotency check: skip if a transaction already exists for this income + month
    const { data: existing } = await supabase
      .from('transactions')
      .select('id')
      .eq('user_id', userId)
      .eq('source_fixed_income_id', income.id)
      .gte('transaction_date', firstDayStr)
      .lte('transaction_date', lastDayStr)
      .limit(1)

    if (existing && existing.length > 0) continue

    const actualDay = Math.min(income.day_of_month, lastDay)
    const transactionDate = toISODate(year, month, actualDay)

    await txRepo.create(userId, {
      type: 'income',
      amount: income.amount,
      description: income.name,
      transaction_date: transactionDate,
      source_fixed_income_id: income.id,
    })
  }
}
