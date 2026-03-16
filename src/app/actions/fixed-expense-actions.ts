'use server'

/**
 * fixed-expense-actions.ts
 *
 * Next.js Server Actions for fixed expense CRUD operations.
 */

import { ZodError } from 'zod'
import type { FixedExpense } from '@/lib/db/types'
import { createServerComponentClient } from '@/lib/supabase/server'
import { createFixedExpenseRepository } from '@/lib/repositories/fixed-expense-repository'
import type { FixedExpenseWithCategory } from '@/lib/repositories/fixed-expense-repository'
import { validateFixedExpenseInsert } from '@/lib/db/schemas'
import { toErrorMessage, formatZodError, isValidUuid } from './action-utils'
import type { ActionResult } from './transaction-actions'

// ---------------------------------------------------------------------------
// Internal helpers
// ---------------------------------------------------------------------------

async function getAuthenticatedRepo() {
  const supabase = await createServerComponentClient()
  const { data, error } = await supabase.auth.getUser()

  if (error || !data.user) {
    return { success: false, error: 'Not authenticated. Please sign in.' } as ActionResult<never>
  }

  const repo = createFixedExpenseRepository(
    supabase as Parameters<typeof createFixedExpenseRepository>[0]
  )
  return { userId: data.user.id, repo }
}

// ---------------------------------------------------------------------------
// getFixedExpensesAction
// ---------------------------------------------------------------------------

export async function getFixedExpensesAction(): Promise<
  ActionResult<FixedExpenseWithCategory[]>
> {
  const ctx = await getAuthenticatedRepo()
  if ('error' in ctx) return ctx

  try {
    const data = await ctx.repo.getAll(ctx.userId)
    return { success: true, data }
  } catch (err) {
    return { success: false, error: toErrorMessage(err) }
  }
}

// ---------------------------------------------------------------------------
// createFixedExpenseAction
// ---------------------------------------------------------------------------

export async function createFixedExpenseAction(
  rawData: unknown
): Promise<ActionResult<FixedExpense>> {
  const ctx = await getAuthenticatedRepo()
  if ('error' in ctx) return ctx

  try {
    const validated = validateFixedExpenseInsert(rawData)
    const data = await ctx.repo.create(ctx.userId, validated)
    return { success: true, data }
  } catch (err) {
    if (err instanceof ZodError) {
      return { success: false, error: formatZodError(err) }
    }
    return { success: false, error: toErrorMessage(err) }
  }
}

// ---------------------------------------------------------------------------
// deactivateFixedExpenseAction
// ---------------------------------------------------------------------------

export async function deactivateFixedExpenseAction(id: string): Promise<ActionResult<true>> {
  const ctx = await getAuthenticatedRepo()
  if ('error' in ctx) return ctx

  if (!isValidUuid(id)) {
    return { success: false, error: 'Invalid id.' }
  }

  try {
    await ctx.repo.deactivate(id, ctx.userId)
    return { success: true, data: true }
  } catch (err) {
    return { success: false, error: toErrorMessage(err) }
  }
}
