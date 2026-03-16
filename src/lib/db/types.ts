// ---------------------------------------------------------------------------
// Database row types – mirrors the SQL schema exactly.
// Naming convention: PascalCase interface = one row from the table.
// ---------------------------------------------------------------------------

export interface Category {
  id: string
  name: string
  icon: string | null
  color: string | null
  sort_order: number
  created_at: string
}

export type CategoryInsert = {
  name: string
  icon?: string | null
  color?: string | null
  sort_order?: number
}

export type CategoryUpdate = Partial<CategoryInsert>

// ---------------------------------------------------------------------------

export interface CategoryKeyword {
  id: string
  keyword: string
  category_id: string
}

export type CategoryKeywordInsert = {
  keyword: string
  category_id: string
}

export type CategoryKeywordUpdate = Partial<CategoryKeywordInsert>

// ---------------------------------------------------------------------------

export type TransactionType = 'income' | 'expense'

export interface Transaction {
  id: string
  type: TransactionType
  amount: number
  description: string
  category_id: string | null
  transaction_date: string
  receipt_id: string | null
  source_fixed_income_id: string | null
  source_fixed_expense_id: string | null
  created_at: string
}

export type TransactionInsert = {
  type: TransactionType
  amount: number
  description: string
  transaction_date: string
  category_id?: string | null
  receipt_id?: string | null
  source_fixed_income_id?: string | null
  source_fixed_expense_id?: string | null
}

export type TransactionUpdate = Partial<TransactionInsert>

// ---------------------------------------------------------------------------

export interface Receipt {
  id: string
  image_url: string
  merchant_name: string | null
  receipt_date: string | null
  total_amount: number | null
  raw_ocr_text: string | null
  created_at: string
}

export type ReceiptInsert = {
  image_url: string
  merchant_name?: string | null
  receipt_date?: string | null
  total_amount?: number | null
  raw_ocr_text?: string | null
}

export type ReceiptUpdate = Partial<ReceiptInsert>

// ---------------------------------------------------------------------------

export interface FixedIncome {
  id: string
  user_id: string
  name: string
  amount: number
  start_date: string
  end_date: string | null
  day_of_month: number
  is_active: boolean
  created_at: string
}

export type FixedIncomeInsert = {
  name: string
  amount: number
  start_date: string
  day_of_month: number
  end_date?: string | null
  is_active?: boolean
}

export type FixedIncomeUpdate = Partial<FixedIncomeInsert>

// ---------------------------------------------------------------------------

export interface FixedExpense {
  id: string
  user_id: string
  name: string
  amount: number
  category_id: string | null
  start_date: string
  end_date: string | null
  day_of_month: number
  is_active: boolean
  created_at: string
}

export type FixedExpenseInsert = {
  name: string
  amount: number
  start_date: string
  day_of_month: number
  category_id?: string | null
  end_date?: string | null
  is_active?: boolean
}

export type FixedExpenseUpdate = Partial<FixedExpenseInsert>
