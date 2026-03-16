'use server'

/**
 * fixed-income-actions.ts
 *
 * Next.js Server Actions for fixed income CRUD operations.
 */

import { ZodError } from 'zod'
import type { FixedIncome } from '@/lib/db/types'
import { createServerComponentClient } from '@/lib/supabase/server'
import { createFixedIncomeRepository } from '@/lib/repositories/fixed-income-repository'
import { validateFixedIncomeInsert } from '@/lib/db/schemas'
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

  const repo = createFixedIncomeRepository(
    supabase as Parameters<typeof createFixedIncomeRepository>[0]
  )
  return { userId: data.user.id, repo }
}

// ---------------------------------------------------------------------------
// getFixedIncomesAction
// ---------------------------------------------------------------------------

export async function getFixedIncomesAction(): Promise<ActionResult<FixedIncome[]>> {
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
// createFixedIncomeAction
// ---------------------------------------------------------------------------

export async function createFixedIncomeAction(
  rawData: unknown
): Promise<ActionResult<FixedIncome>> {
  const ctx = await getAuthenticatedRepo()
  if ('error' in ctx) return ctx

  try {
    const validated = validateFixedIncomeInsert(rawData)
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
// deactivateFixedIncomeAction
// ---------------------------------------------------------------------------

export async function deactivateFixedIncomeAction(id: string): Promise<ActionResult<true>> {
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
