'use server'

/**
 * transaction-actions.ts
 *
 * Next.js Server Actions for transaction CRUD operations.
 *
 * Each action:
 *   1. Authenticates the caller via the Supabase server client.
 *   2. Validates raw input through Zod schemas (strips unknown fields).
 *   3. Delegates storage to the TransactionRepository.
 *   4. Returns a discriminated-union ActionResult<T> — never throws to the
 *      client, so callers can switch on `result.success` without try/catch.
 *
 * Auth errors, validation errors, and repository errors are all surfaced as
 * `{ success: false, error: string }`.
 */

import { ZodError } from 'zod'
import type { Transaction, TransactionInsert, TransactionUpdate } from '@/lib/db/types'
import { createServerComponentClient } from '@/lib/supabase/server'
import {
  createTransactionRepository,
  type TransactionRepository,
} from '@/lib/repositories/transaction-repository'
import {
  validateTransactionInsert,
  validateTransactionUpdate,
} from '@/lib/schemas/transaction-schema'

// ---------------------------------------------------------------------------
// Result type
// ---------------------------------------------------------------------------

export type ActionResult<T> =
  | { success: true; data: T }
  | { success: false; error: string }

// ---------------------------------------------------------------------------
// Internal helpers
// ---------------------------------------------------------------------------

/** Serialises any caught value to a string. */
function toErrorMessage(err: unknown): string {
  if (err instanceof Error) return err.message
  return 'An unexpected error occurred.'
}

/** Formats a ZodError into a single human-readable string. */
function formatZodError(err: ZodError): string {
  return err.issues.map((i) => i.message).join('; ')
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/** Returns an error result if the id is not a valid UUID. */
function validateId(id: string): ActionResult<never> | null {
  if (!id || !UUID_RE.test(id.trim())) {
    return { success: false, error: 'Invalid transaction id.' }
  }
  return null
}

type AuthenticatedContext = {
  userId: string
  repo: TransactionRepository
}

/**
 * Creates a single Supabase client, resolves the authenticated user, and
 * returns both the userId and a repository bound to the same client.
 * Using one client per action avoids race conditions during token refresh.
 */
async function getAuthenticatedContext(): Promise<AuthenticatedContext | ActionResult<never>> {
  const supabase = await createServerComponentClient()
  const { data, error } = await supabase.auth.getUser()

  if (error || !data.user) {
    return { success: false, error: 'Not authenticated. Please sign in.' }
  }

  const repo = createTransactionRepository(supabase as Parameters<typeof createTransactionRepository>[0])
  return { userId: data.user.id, repo }
}

// ---------------------------------------------------------------------------
// getTransactions
// ---------------------------------------------------------------------------

/**
 * Returns transactions for the authenticated user within the specified month.
 */
export async function getTransactionsByMonth(
  year: number,
  month: number
): Promise<ActionResult<Transaction[]>> {
  const ctx = await getAuthenticatedContext()
  if ('error' in ctx) return ctx

  try {
    const data = await ctx.repo.findByMonth(ctx.userId, year, month)
    return { success: true, data }
  } catch (err) {
    return { success: false, error: toErrorMessage(err) }
  }
}

/**
 * Returns all transactions owned by the authenticated user, newest first.
 */
export async function getTransactions(): Promise<ActionResult<Transaction[]>> {
  const ctx = await getAuthenticatedContext()
  if ('error' in ctx) return ctx

  try {
    const data = await ctx.repo.findAll(ctx.userId)
    return { success: true, data }
  } catch (err) {
    return { success: false, error: toErrorMessage(err) }
  }
}

// ---------------------------------------------------------------------------
// getTransactionById
// ---------------------------------------------------------------------------

/**
 * Returns a single transaction by `id` for the authenticated user.
 * Returns an error result if the transaction is not found.
 */
export async function getTransactionById(id: string): Promise<ActionResult<Transaction>> {
  const ctx = await getAuthenticatedContext()
  if ('error' in ctx) return ctx

  const idError = validateId(id)
  if (idError) return idError

  try {
    const data = await ctx.repo.findById(id, ctx.userId)
    if (data === null) {
      return { success: false, error: 'Transaction not found.' }
    }
    return { success: true, data }
  } catch (err) {
    return { success: false, error: toErrorMessage(err) }
  }
}

// ---------------------------------------------------------------------------
// createTransaction
// ---------------------------------------------------------------------------

/**
 * Validates and inserts a new transaction for the authenticated user.
 * Unknown fields are stripped by the Zod schema.
 */
export async function createTransaction(
  rawData: unknown
): Promise<ActionResult<Transaction>> {
  const ctx = await getAuthenticatedContext()
  if ('error' in ctx) return ctx

  let validated: TransactionInsert
  try {
    validated = validateTransactionInsert(rawData)
  } catch (err) {
    if (err instanceof ZodError) {
      return { success: false, error: formatZodError(err) }
    }
    return { success: false, error: toErrorMessage(err) }
  }

  try {
    const data = await ctx.repo.create(ctx.userId, validated)
    return { success: true, data }
  } catch (err) {
    return { success: false, error: toErrorMessage(err) }
  }
}

// ---------------------------------------------------------------------------
// updateTransaction
// ---------------------------------------------------------------------------

/**
 * Partially updates a transaction owned by the authenticated user.
 * All update fields are optional; provided fields must pass the same
 * per-field validation rules as createTransaction.
 */
export async function updateTransaction(
  id: string,
  rawData: unknown
): Promise<ActionResult<Transaction>> {
  const ctx = await getAuthenticatedContext()
  if ('error' in ctx) return ctx

  const idError = validateId(id)
  if (idError) return idError

  let validated: TransactionUpdate
  try {
    validated = validateTransactionUpdate(rawData)
  } catch (err) {
    if (err instanceof ZodError) {
      return { success: false, error: formatZodError(err) }
    }
    return { success: false, error: toErrorMessage(err) }
  }

  try {
    const data = await ctx.repo.update(id, ctx.userId, validated)
    if (data === null) {
      return { success: false, error: 'Transaction not found.' }
    }
    return { success: true, data }
  } catch (err) {
    return { success: false, error: toErrorMessage(err) }
  }
}

// ---------------------------------------------------------------------------
// deleteTransaction
// ---------------------------------------------------------------------------

/**
 * Deletes a transaction owned by the authenticated user.
 * Returns `{ success: true, data: true }` on success.
 */
export async function deleteTransaction(id: string): Promise<ActionResult<boolean>> {
  const ctx = await getAuthenticatedContext()
  if ('error' in ctx) return ctx

  const idError = validateId(id)
  if (idError) return idError

  try {
    const deleted = await ctx.repo.delete(id, ctx.userId)
    if (!deleted) {
      return { success: false, error: 'Transaction not found.' }
    }
    return { success: true, data: true }
  } catch (err) {
    return { success: false, error: toErrorMessage(err) }
  }
}
