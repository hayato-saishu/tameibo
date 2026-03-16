import type { SupabaseClient } from '@supabase/supabase-js'
import type { Database } from '@/lib/supabase/database.types'
import { createFixedExpenseRepository } from '@/lib/repositories/fixed-expense-repository'
import { createTransactionRepository } from '@/lib/repositories/transaction-repository'
import { toISODate, lastDayOfMonth, isActiveForMonth } from './date-utils'

// ---------------------------------------------------------------------------
// generateMonthlyExpense
// ---------------------------------------------------------------------------

/**
 * Idempotently generates expense transactions for the target month.
 *
 * For each active fixed expense owned by userId that covers the target month:
 *   1. Checks whether a transaction already exists (source_fixed_expense_id + month).
 *   2. If not, inserts a new transaction with type='expense'.
 *   3. Clamps day_of_month to the actual last day of the month.
 *   4. Carries the category_id from the fixed expense template.
 *
 * @param supabase - Authenticated Supabase client
 * @param userId   - The authenticated user's ID
 * @param year     - Target year (e.g. 2024)
 * @param month    - Target month, 1-based (e.g. 3 = March)
 */
export async function generateMonthlyExpense(
  supabase: SupabaseClient<Database>,
  userId: string,
  year: number,
  month: number
): Promise<void> {
  const lastDay = lastDayOfMonth(year, month)
  const firstDayStr = toISODate(year, month, 1)
  const lastDayStr = toISODate(year, month, lastDay)

  const fixedExpenseRepo = createFixedExpenseRepository(supabase)
  const txRepo = createTransactionRepository(supabase)

  const expenses = await fixedExpenseRepo.getActive(userId)

  for (const expense of expenses) {
    if (!isActiveForMonth(expense.start_date, expense.end_date, firstDayStr, lastDayStr)) continue

    // Idempotency check
    const { data: existing } = await supabase
      .from('transactions')
      .select('id')
      .eq('user_id', userId)
      .eq('source_fixed_expense_id', expense.id)
      .gte('transaction_date', firstDayStr)
      .lte('transaction_date', lastDayStr)
      .limit(1)

    if (existing && existing.length > 0) continue

    const actualDay = Math.min(expense.day_of_month, lastDay)
    const transactionDate = toISODate(year, month, actualDay)

    await txRepo.create(userId, {
      type: 'expense',
      amount: expense.amount,
      description: expense.name,
      transaction_date: transactionDate,
      category_id: expense.category_id ?? null,
      source_fixed_expense_id: expense.id,
    })
  }
}
