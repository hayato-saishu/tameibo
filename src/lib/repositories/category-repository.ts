import type { SupabaseClient } from '@supabase/supabase-js'
import type { Database } from '@/lib/supabase/database.types'
import type { Category } from '@/lib/db/types'
import { throwRepositoryError, PGRST_NOT_FOUND } from './transaction-repository'

// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

/**
 * Encapsulates all data-access operations for the `categories` table.
 */
export interface CategoryRepository {
  /** Returns all categories ordered by sort_order ascending. */
  getAll(): Promise<Category[]>

  /**
   * Returns a single category by `id`.
   * Returns `null` if not found.
   */
  getById(id: string): Promise<Category | null>
}

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

/**
 * Creates a concrete `CategoryRepository` backed by the supplied Supabase client.
 */
export function createCategoryRepository(
  client: SupabaseClient<Database>
): CategoryRepository {
  return {
    // -----------------------------------------------------------------------
    async getAll(): Promise<Category[]> {
      const { data, error } = await client
        .from('categories')
        .select('*')
        .order('sort_order', { ascending: true })

      if (error) throwRepositoryError(error)
      return (data ?? []) as Category[]
    },

    // -----------------------------------------------------------------------
    async getById(id: string): Promise<Category | null> {
      const { data, error } = await client
        .from('categories')
        .select('*')
        .eq('id', id)
        .single()

      if (error) {
        if (error.code === PGRST_NOT_FOUND) return null
        throwRepositoryError(error)
      }
      return data as Category
    },
  }
}
