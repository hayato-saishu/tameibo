import type { SupabaseClient } from '@supabase/supabase-js'
import type { Database } from '@/lib/supabase/database.types'
import type { Category, FixedExpense, FixedExpenseInsert } from '@/lib/db/types'
import {
  RepositoryError,
  PGRST_NOT_FOUND,
  throwRepositoryError,
} from './transaction-repository'

export { RepositoryError }

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export type FixedExpenseWithCategory = FixedExpense & {
  /** Joined category row, or null if no category is assigned. */
  category: Pick<Category, 'id' | 'name' | 'icon' | 'color' | 'sort_order' | 'created_at'> | null
}

// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

export interface FixedExpenseRepository {
  /** Returns all fixed expenses owned by userId with category joined. */
  getAll(userId: string): Promise<FixedExpenseWithCategory[]>

  /** Returns active (is_active=true) fixed expenses owned by userId with category joined. */
  getActive(userId: string): Promise<FixedExpenseWithCategory[]>

  /** Inserts a new fixed expense owned by userId (without category join). */
  create(userId: string, data: FixedExpenseInsert): Promise<FixedExpense>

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

export function createFixedExpenseRepository(
  client: SupabaseClient<Database>
): FixedExpenseRepository {
  return {
    // -----------------------------------------------------------------------
    async getAll(userId: string): Promise<FixedExpenseWithCategory[]> {
      const { data, error } = await client
        .from('fixed_expenses')
        .select('*, category:categories(*)')
        .eq('user_id', userId)
        .order('created_at', { ascending: true })

      if (error) throwRepositoryError(error)
      return (data ?? []) as unknown as FixedExpenseWithCategory[]
    },

    // -----------------------------------------------------------------------
    async getActive(userId: string): Promise<FixedExpenseWithCategory[]> {
      const { data, error } = await client
        .from('fixed_expenses')
        .select('*, category:categories(*)')
        .eq('user_id', userId)
        .eq('is_active', true)
        .order('created_at', { ascending: true })

      if (error) throwRepositoryError(error)
      return (data ?? []) as unknown as FixedExpenseWithCategory[]
    },

    // -----------------------------------------------------------------------
    async create(userId: string, data: FixedExpenseInsert): Promise<FixedExpense> {
      const payload = { ...data, user_id: userId, is_active: data.is_active ?? true }

      const { data: created, error } = await client
        .from('fixed_expenses')
        .insert(payload)
        .select()
        .single()

      if (error) throwRepositoryError(error)
      return created as FixedExpense
    },

    // -----------------------------------------------------------------------
    async deactivate(id: string, userId: string): Promise<void> {
      const { error } = await client
        .from('fixed_expenses')
        .update({ is_active: false })
        .eq('id', id)
        .eq('user_id', userId)
        .select('id')
        .single()

      if (error) {
        if (error.code === PGRST_NOT_FOUND) {
          throw new RepositoryError('Fixed expense not found.', PGRST_NOT_FOUND)
        }
        throwRepositoryError(error)
      }
    },
  }
}
