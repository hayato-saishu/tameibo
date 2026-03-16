'use server'

/**
 * category-actions.ts
 *
 * Server actions for category data access.
 */

import type { Category } from '@/lib/db/types'
import { createServerComponentClient } from '@/lib/supabase/server'
import { createCategoryRepository } from '@/lib/repositories/category-repository'
import { toErrorMessage } from './action-utils'

export type ActionResult<T> =
  | { success: true; data: T }
  | { success: false; error: string }

/**
 * Returns all categories ordered by sort_order.
 */
export async function getCategories(): Promise<ActionResult<Category[]>> {
  try {
    const supabase = await createServerComponentClient()
    const repo = createCategoryRepository(supabase as Parameters<typeof createCategoryRepository>[0])
    const data = await repo.getAll()
    return { success: true, data }
  } catch (err) {
    return { success: false, error: toErrorMessage(err) }
  }
}
