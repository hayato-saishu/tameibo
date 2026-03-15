import { z } from 'zod'
import type {
  CategoryInsert,
  CategoryKeywordInsert,
  TransactionInsert,
  ReceiptInsert,
  FixedIncomeInsert,
  FixedExpenseInsert,
} from './types'

// ---------------------------------------------------------------------------
// Shared helpers
// ---------------------------------------------------------------------------

/** ISO-8601 date string: YYYY-MM-DD */
const dateString = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be in YYYY-MM-DD format')

const uuid = z.string().uuid('Must be a valid UUID')

// ---------------------------------------------------------------------------
// categories
// ---------------------------------------------------------------------------

export const categoryInsertSchema = z.object({
  name: z.string().min(1, 'Name must not be empty'),
  icon: z.string().optional().nullable(),
  color: z.string().optional().nullable(),
  sort_order: z.number().int().optional(),
}) satisfies z.ZodType<CategoryInsert>

// ---------------------------------------------------------------------------
// category_keywords
// ---------------------------------------------------------------------------

export const categoryKeywordInsertSchema = z.object({
  keyword: z.string().min(1, 'Keyword must not be empty'),
  category_id: uuid,
}) satisfies z.ZodType<CategoryKeywordInsert>

// ---------------------------------------------------------------------------
// transactions
// ---------------------------------------------------------------------------

export const transactionInsertSchema = z.object({
  type: z.enum(['income', 'expense']),
  amount: z
    .number()
    .int('Amount must be an integer')
    .positive('Amount must be greater than 0'),
  description: z.string().min(1, 'Description must not be empty'),
  transaction_date: dateString,
  category_id: uuid.optional().nullable(),
  receipt_id: uuid.optional().nullable(),
  source_fixed_income_id: uuid.optional().nullable(),
  source_fixed_expense_id: uuid.optional().nullable(),
}) satisfies z.ZodType<TransactionInsert>

// ---------------------------------------------------------------------------
// receipts
// ---------------------------------------------------------------------------

export const receiptInsertSchema = z.object({
  image_url: z.string().min(1, 'image_url must not be empty'),
  merchant_name: z.string().optional().nullable(),
  receipt_date: dateString.optional().nullable(),
  total_amount: z.number().int().nonnegative('total_amount must be >= 0').optional().nullable(),
  raw_ocr_text: z.string().optional().nullable(),
}) satisfies z.ZodType<ReceiptInsert>

// ---------------------------------------------------------------------------
// fixed_incomes
// ---------------------------------------------------------------------------

const dayOfMonthField = z
  .number()
  .int('day_of_month must be an integer')
  .min(1, 'day_of_month must be >= 1')
  .max(31, 'day_of_month must be <= 31')

export const fixedIncomeInsertSchema = z.object({
  name: z.string().min(1, 'Name must not be empty'),
  amount: z
    .number()
    .int('Amount must be an integer')
    .positive('Amount must be greater than 0'),
  start_date: dateString,
  day_of_month: dayOfMonthField,
  end_date: dateString.optional().nullable(),
  is_active: z.boolean().optional(),
}) satisfies z.ZodType<FixedIncomeInsert>

// ---------------------------------------------------------------------------
// fixed_expenses
// ---------------------------------------------------------------------------

export const fixedExpenseInsertSchema = z.object({
  name: z.string().min(1, 'Name must not be empty'),
  amount: z
    .number()
    .int('Amount must be an integer')
    .positive('Amount must be greater than 0'),
  start_date: dateString,
  day_of_month: dayOfMonthField,
  category_id: uuid.optional().nullable(),
  end_date: dateString.optional().nullable(),
  is_active: z.boolean().optional(),
}) satisfies z.ZodType<FixedExpenseInsert>

// ---------------------------------------------------------------------------
// Validation helper functions – throw ZodError on invalid input
// ---------------------------------------------------------------------------

export function validateCategoryInsert(data: unknown): CategoryInsert {
  return categoryInsertSchema.parse(data)
}

export function validateCategoryKeywordInsert(data: unknown): CategoryKeywordInsert {
  return categoryKeywordInsertSchema.parse(data)
}

export function validateTransactionInsert(data: unknown): TransactionInsert {
  return transactionInsertSchema.parse(data)
}

export function validateReceiptInsert(data: unknown): ReceiptInsert {
  return receiptInsertSchema.parse(data)
}

export function validateFixedIncomeInsert(data: unknown): FixedIncomeInsert {
  return fixedIncomeInsertSchema.parse(data)
}

export function validateFixedExpenseInsert(data: unknown): FixedExpenseInsert {
  return fixedExpenseInsertSchema.parse(data)
}
