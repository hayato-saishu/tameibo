import { z } from 'zod'
import type { TransactionInsert, TransactionUpdate } from '../db/types'

// ---------------------------------------------------------------------------
// Shared primitives
// ---------------------------------------------------------------------------

/** ISO-8601 date string: YYYY-MM-DD, validated as a real calendar date */
const dateString = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be in YYYY-MM-DD format')
  .refine((val) => {
    const [y, m, d] = val.split('-').map(Number)
    const date = new Date(val)
    return (
      !isNaN(date.getTime()) &&
      date.getUTCFullYear() === y &&
      date.getUTCMonth() + 1 === m &&
      date.getUTCDate() === d
    )
  }, 'Date must be a valid calendar date')

const uuid = z.string().uuid('Must be a valid UUID')

/**
 * Non-empty string that also rejects whitespace-only values.
 * Note: leading and trailing whitespace is trimmed from the returned value.
 */
const nonBlankString = z
  .string()
  .transform((s) => s.trim())
  .pipe(z.string().min(1, 'Must not be empty or whitespace'))

/** Positive integer amount (e.g. Japanese yen). Max 999,999,999 (~$7M USD). */
const positiveInt = z
  .number()
  .int('Amount must be an integer')
  .positive('Amount must be greater than 0')
  .max(999_999_999, 'Amount must not exceed 999,999,999')

// ---------------------------------------------------------------------------
// transactionInsertSchema
// ---------------------------------------------------------------------------

/**
 * Validates a payload intended for inserting a new transaction row.
 *
 * Enhanced beyond the base schema in db/schemas.ts:
 * - description rejects whitespace-only strings (trim + min)
 * - amount explicitly rejects NaN (Zod's number() already does, but documented)
 * - unknown fields are stripped from the parsed output (default Zod behaviour)
 */
export const transactionInsertSchema = z.object({
  type: z.enum(['income', 'expense']),
  amount: positiveInt,
  description: nonBlankString,
  transaction_date: dateString,
  category_id: uuid.optional().nullable(),
  receipt_id: uuid.optional().nullable(),
  source_fixed_income_id: uuid.optional().nullable(),
  source_fixed_expense_id: uuid.optional().nullable(),
}) satisfies z.ZodType<TransactionInsert>

// ---------------------------------------------------------------------------
// transactionUpdateSchema
// ---------------------------------------------------------------------------

/**
 * Validates a payload for partially updating an existing transaction row.
 * All fields are optional, but any field that IS provided must still pass
 * the same per-field rules as the insert schema.
 */
export const transactionUpdateSchema = z.object({
  type: z.enum(['income', 'expense']).optional(),
  amount: positiveInt.optional(),
  description: nonBlankString.optional(),
  transaction_date: dateString.optional(),
  category_id: uuid.optional().nullable(),
  receipt_id: uuid.optional().nullable(),
  source_fixed_income_id: uuid.optional().nullable(),
  source_fixed_expense_id: uuid.optional().nullable(),
}) satisfies z.ZodType<TransactionUpdate>

// ---------------------------------------------------------------------------
// Validation helpers — throw ZodError on invalid input
// ---------------------------------------------------------------------------

/**
 * Parses and validates raw data as a TransactionInsert.
 * Throws a ZodError if validation fails.
 * Unknown fields are stripped from the returned value.
 */
export function validateTransactionInsert(data: unknown): TransactionInsert {
  return transactionInsertSchema.parse(data)
}

/**
 * Parses and validates raw data as a TransactionUpdate.
 * Throws a ZodError if validation fails.
 * Unknown fields are stripped from the returned value.
 */
export function validateTransactionUpdate(data: unknown): TransactionUpdate {
  return transactionUpdateSchema.parse(data)
}
