import type { SupabaseClient } from '@supabase/supabase-js'
import type { Database } from '@/lib/supabase/database.types'
import type { Transaction, TransactionInsert, TransactionUpdate } from '@/lib/db/types'

// ---------------------------------------------------------------------------
// MonthlyTrendItem type
// ---------------------------------------------------------------------------

export interface MonthlyTrendItem {
  year: number
  month: number
  label: string  // e.g. "3月"
  income: number
  expense: number
}

// ---------------------------------------------------------------------------
// Error type
// ---------------------------------------------------------------------------

/**
 * Wraps Supabase errors with a structured error class so callers can
 * distinguish repository failures from other runtime errors.
 */
export class RepositoryError extends Error {
  readonly code: string

  constructor(message: string, code: string) {
    super(message)
    this.name = 'RepositoryError'
    this.code = code
  }
}

// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

// ---------------------------------------------------------------------------
// CategorySummary type
// ---------------------------------------------------------------------------

export interface CategorySummary {
  category_id: string
  category_name: string
  category_icon: string | null
  category_color: string | null
  total: number
  count: number
}

/**
 * Encapsulates all data-access operations for the `transactions` table.
 * Callers depend on this interface, not the concrete implementation,
 * which makes it easy to swap storage or mock in tests.
 */
export interface TransactionRepository {
  /** Returns all transactions for `userId`, newest first. */
  findAll(userId: string): Promise<Transaction[]>

  /**
   * Returns a single transaction by `id` that belongs to `userId`.
   * Returns `null` if not found (row does not exist or belongs to a different user).
   */
  findById(id: string, userId: string): Promise<Transaction | null>

  /** Inserts a new transaction for `userId` and returns the created row. */
  create(userId: string, data: TransactionInsert): Promise<Transaction>

  /**
   * Partially updates a transaction identified by `id` + `userId`.
   * Returns the updated row, or `null` if not found.
   */
  update(id: string, userId: string, data: TransactionUpdate): Promise<Transaction | null>

  /**
   * Deletes a transaction identified by `id` + `userId`.
   * Returns `true` on success.
   * Throws `RepositoryError` if the delete fails.
   */
  delete(id: string, userId: string): Promise<boolean>

  /** Returns all transactions for `userId` within the specified month. */
  findByMonth(userId: string, year: number, month: number): Promise<Transaction[]>

  /** Returns expense totals grouped by category for the specified month. */
  getCategorySummary(userId: string, year: number, month: number): Promise<CategorySummary[]>

  /**
   * Returns monthly trend data for the past `months` months ending at the
   * given `refYear`/`refMonth` (inclusive). Results are sorted ascending by
   * year/month so the oldest entry is first. Months with no transactions are
   * included with income=0 and expense=0 (no gaps).
   */
  getMonthlyTrend(
    userId: string,
    months: number,
    refYear: number,
    refMonth: number
  ): Promise<MonthlyTrendItem[]>
}

// ---------------------------------------------------------------------------
// Implementation
// ---------------------------------------------------------------------------

/** The Postgres error code returned by PostgREST when no rows match. */
export const PGRST_NOT_FOUND = 'PGRST116'

export type SupabaseError = { message: string; code: string }

export function throwRepositoryError(error: SupabaseError): never {
  throw new RepositoryError(error.message, error.code)
}

/**
 * Creates a concrete `TransactionRepository` backed by the supplied
 * Supabase client.  Pass a mocked client in tests.
 *
 * @example
 * const repo = createTransactionRepository(supabase)
 * const transactions = await repo.findAll(userId)
 */
export function createTransactionRepository(
  client: SupabaseClient<Database>
): TransactionRepository {
  return {
    // -----------------------------------------------------------------------
    async findAll(userId: string): Promise<Transaction[]> {
      const { data, error } = await client
        .from('transactions')
        .select('*')
        .eq('user_id', userId)
        .order('transaction_date', { ascending: false })

      if (error) throwRepositoryError(error)
      return (data ?? []) as Transaction[]
    },

    // -----------------------------------------------------------------------
    async findById(id: string, userId: string): Promise<Transaction | null> {
      const { data, error } = await client
        .from('transactions')
        .select('*')
        .eq('id', id)
        .eq('user_id', userId)
        .single()

      if (error) {
        if (error.code === PGRST_NOT_FOUND) return null
        throwRepositoryError(error)
      }
      return data as Transaction
    },

    // -----------------------------------------------------------------------
    async create(userId: string, data: TransactionInsert): Promise<Transaction> {
      const payload = { ...data, user_id: userId }

      const { data: created, error } = await client
        .from('transactions')
        .insert(payload)
        .select()
        .single()

      if (error) throwRepositoryError(error)
      return created as Transaction
    },

    // -----------------------------------------------------------------------
    async update(
      id: string,
      userId: string,
      data: TransactionUpdate
    ): Promise<Transaction | null> {
      const { data: updated, error } = await client
        .from('transactions')
        .update(data)
        .eq('id', id)
        .eq('user_id', userId)
        .select()
        .single()

      if (error) {
        if (error.code === PGRST_NOT_FOUND) return null
        throwRepositoryError(error)
      }
      return updated as Transaction
    },

    // -----------------------------------------------------------------------
    async delete(id: string, userId: string): Promise<boolean> {
      const { data, error } = await client
        .from('transactions')
        .delete()
        .eq('id', id)
        .eq('user_id', userId)
        .select('id')

      if (error) throwRepositoryError(error)
      return Array.isArray(data) && data.length > 0
    },

    // -----------------------------------------------------------------------
    async findByMonth(userId: string, year: number, month: number): Promise<Transaction[]> {
      const startDate = `${year}-${month.toString().padStart(2, '0')}-01`
      const [nextYear, nextMonth] = month === 12 ? [year + 1, 1] : [year, month + 1]
      const endDate = `${nextYear}-${nextMonth.toString().padStart(2, '0')}-01`

      const { data, error } = await client
        .from('transactions')
        .select('*')
        .eq('user_id', userId)
        .gte('transaction_date', startDate)
        .lt('transaction_date', endDate)
        .order('transaction_date', { ascending: false })

      if (error) throwRepositoryError(error)
      return (data ?? []) as Transaction[]
    },

    // -----------------------------------------------------------------------
    async getCategorySummary(userId: string, year: number, month: number): Promise<CategorySummary[]> {
      const startDate = `${year}-${month.toString().padStart(2, '0')}-01`
      const [nextYear, nextMonth] = month === 12 ? [year + 1, 1] : [year, month + 1]
      const endDate = `${nextYear}-${nextMonth.toString().padStart(2, '0')}-01`

      type RawRow = {
        amount: number
        category_id: string | null
        categories: { name: string; icon: string | null; color: string | null } | null
      }

      const { data, error } = await client
        .from('transactions')
        .select('amount, category_id, categories(name, icon, color)')
        .eq('user_id', userId)
        .eq('type', 'expense')
        .gte('transaction_date', startDate)
        .lt('transaction_date', endDate)
        .not('category_id', 'is', null)

      if (error) throwRepositoryError(error)

      const rows = (data ?? []) as RawRow[]

      // Aggregate by category_id using a Map
      const map = new Map<string, CategorySummary>()
      for (const row of rows) {
        if (!row.category_id || !row.categories) continue

        const existing = map.get(row.category_id)
        if (existing) {
          map.set(row.category_id, {
            ...existing,
            total: existing.total + row.amount,
            count: existing.count + 1,
          })
        } else {
          map.set(row.category_id, {
            category_id: row.category_id,
            category_name: row.categories.name,
            category_icon: row.categories.icon,
            category_color: row.categories.color,
            total: row.amount,
            count: 1,
          })
        }
      }

      // Sort by total descending
      return Array.from(map.values()).sort((a, b) => b.total - a.total)
    },

    // -----------------------------------------------------------------------
    async getMonthlyTrend(
      userId: string,
      months: number,
      refYear: number,
      refMonth: number
    ): Promise<MonthlyTrendItem[]> {
      // Build the list of year/month pairs to cover, oldest first
      const slots: Array<{ year: number; month: number }> = []
      for (let i = months - 1; i >= 0; i--) {
        let m = refMonth - i
        let y = refYear
        while (m <= 0) {
          m += 12
          y -= 1
        }
        slots.push({ year: y, month: m })
      }

      // Compute the date range covering all slots
      const oldest = slots[0]
      const newest = slots[slots.length - 1]

      const startDate = `${oldest.year}-${String(oldest.month).padStart(2, '0')}-01`
      const [nextYear, nextMonth] =
        newest.month === 12 ? [newest.year + 1, 1] : [newest.year, newest.month + 1]
      const endDate = `${nextYear}-${String(nextMonth).padStart(2, '0')}-01`

      type RawRow = { type: 'income' | 'expense'; amount: number; transaction_date: string }

      const { data, error } = await client
        .from('transactions')
        .select('type, amount, transaction_date')
        .eq('user_id', userId)
        .gte('transaction_date', startDate)
        .lt('transaction_date', endDate)
        .order('transaction_date', { ascending: true })

      if (error) throwRepositoryError(error)

      const rows = (data ?? []) as RawRow[]

      // Aggregate into a map keyed by "YYYY-MM"
      const aggregated = new Map<string, { income: number; expense: number }>()
      for (const row of rows) {
        const [rowYear, rowMonth] = row.transaction_date.split('-').map(Number)
        const key = `${rowYear}-${String(rowMonth).padStart(2, '0')}`
        const existing = aggregated.get(key) ?? { income: 0, expense: 0 }
        if (row.type === 'income') {
          aggregated.set(key, { ...existing, income: existing.income + row.amount })
        } else {
          aggregated.set(key, { ...existing, expense: existing.expense + row.amount })
        }
      }

      // Build result for each slot, filling in zeros for missing months
      return slots.map(({ year, month }) => {
        const key = `${year}-${String(month).padStart(2, '0')}`
        const totals = aggregated.get(key) ?? { income: 0, expense: 0 }
        return {
          year,
          month,
          label: `${month}月`,
          income: totals.income,
          expense: totals.expense,
        }
      })
    },
  }
}
