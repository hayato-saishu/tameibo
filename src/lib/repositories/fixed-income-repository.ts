import type { SupabaseClient } from '@supabase/supabase-js'
import type { Database } from '@/lib/supabase/database.types'
import type { FixedIncome, FixedIncomeInsert } from '@/lib/db/types'
import {
  RepositoryError,
  PGRST_NOT_FOUND,
  throwRepositoryError,
} from './transaction-repository'

// Re-export so callers that only need the error type don't have to reach into
// transaction-repository.
export { RepositoryError }

// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

export interface FixedIncomeRepository {
  /** Returns all fixed incomes owned by userId, ordered by creation date. */
  getAll(userId: string): Promise<FixedIncome[]>

  /** Returns active (is_active=true) fixed incomes owned by userId. */
  getActive(userId: string): Promise<FixedIncome[]>

  /** Inserts a new fixed income owned by userId and returns the created row. */
  create(userId: string, data: FixedIncomeInsert): Promise<FixedIncome>

  /**
   * Sets is_active=false for the given id that belongs to userId.
   * Throws RepositoryError if the record does not exist or belongs to a
   * different user.
   */
  deactivate(id: string, userId: string): Promise<void>
}

// ---------------------------------------------------------------------------
// Implementation
// ---------------------------------------------------------------------------

export function createFixedIncomeRepository(
  client: SupabaseClient<Database>
): FixedIncomeRepository {
  return {
    // -----------------------------------------------------------------------
    async getAll(userId: string): Promise<FixedIncome[]> {
      const { data, error } = await client
        .from('fixed_incomes')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: true })

      if (error) throwRepositoryError(error)
      return (data ?? []) as FixedIncome[]
    },

    // -----------------------------------------------------------------------
    async getActive(userId: string): Promise<FixedIncome[]> {
      const { data, error } = await client
        .from('fixed_incomes')
        .select('*')
        .eq('user_id', userId)
        .eq('is_active', true)
        .order('created_at', { ascending: true })

      if (error) throwRepositoryError(error)
      return (data ?? []) as FixedIncome[]
    },

    // -----------------------------------------------------------------------
    async create(userId: string, data: FixedIncomeInsert): Promise<FixedIncome> {
      const payload = { ...data, user_id: userId, is_active: data.is_active ?? true }

      const { data: created, error } = await client
        .from('fixed_incomes')
        .insert(payload)
        .select()
        .single()

      if (error) throwRepositoryError(error)
      return created as FixedIncome
    },

    // -----------------------------------------------------------------------
    async deactivate(id: string, userId: string): Promise<void> {
      const { error } = await client
        .from('fixed_incomes')
        .update({ is_active: false })
        .eq('id', id)
        .eq('user_id', userId)
        .select('id')
        .single()

      if (error) {
        if (error.code === PGRST_NOT_FOUND) {
          throw new RepositoryError('Fixed income not found.', PGRST_NOT_FOUND)
        }
        throwRepositoryError(error)
      }
    },
  }
}
