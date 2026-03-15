// ---------------------------------------------------------------------------
// Supabase Database type definition.
// This type is consumed by the Supabase client for full type safety.
// Mirrors the SQL schema defined in supabase/migrations/.
// ---------------------------------------------------------------------------

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  public: {
    Tables: {
      categories: {
        Row: {
          id: string
          name: string
          icon: string | null
          color: string | null
          sort_order: number
          created_at: string
        }
        Insert: {
          id?: string
          name: string
          icon?: string | null
          color?: string | null
          sort_order?: number
          created_at?: string
        }
        Update: {
          id?: string
          name?: string
          icon?: string | null
          color?: string | null
          sort_order?: number
          created_at?: string
        }
      }
      category_keywords: {
        Row: {
          id: string
          keyword: string
          category_id: string
        }
        Insert: {
          id?: string
          keyword: string
          category_id: string
        }
        Update: {
          id?: string
          keyword?: string
          category_id?: string
        }
      }
      receipts: {
        Row: {
          id: string
          image_url: string
          merchant_name: string | null
          receipt_date: string | null
          total_amount: number | null
          raw_ocr_text: string | null
          created_at: string
        }
        Insert: {
          id?: string
          image_url: string
          merchant_name?: string | null
          receipt_date?: string | null
          total_amount?: number | null
          raw_ocr_text?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          image_url?: string
          merchant_name?: string | null
          receipt_date?: string | null
          total_amount?: number | null
          raw_ocr_text?: string | null
          created_at?: string
        }
      }
      fixed_incomes: {
        Row: {
          id: string
          name: string
          amount: number
          start_date: string
          end_date: string | null
          day_of_month: number
          is_active: boolean
          created_at: string
        }
        Insert: {
          id?: string
          name: string
          amount: number
          start_date: string
          end_date?: string | null
          day_of_month: number
          is_active?: boolean
          created_at?: string
        }
        Update: {
          id?: string
          name?: string
          amount?: number
          start_date?: string
          end_date?: string | null
          day_of_month?: number
          is_active?: boolean
          created_at?: string
        }
      }
      fixed_expenses: {
        Row: {
          id: string
          name: string
          amount: number
          category_id: string | null
          start_date: string
          end_date: string | null
          day_of_month: number
          is_active: boolean
          created_at: string
        }
        Insert: {
          id?: string
          name: string
          amount: number
          category_id?: string | null
          start_date: string
          end_date?: string | null
          day_of_month: number
          is_active?: boolean
          created_at?: string
        }
        Update: {
          id?: string
          name?: string
          amount?: number
          category_id?: string | null
          start_date?: string
          end_date?: string | null
          day_of_month?: number
          is_active?: boolean
          created_at?: string
        }
      }
      transactions: {
        Row: {
          id: string
          type: 'income' | 'expense'
          amount: number
          description: string
          category_id: string | null
          transaction_date: string
          receipt_id: string | null
          source_fixed_income_id: string | null
          source_fixed_expense_id: string | null
          created_at: string
        }
        Insert: {
          id?: string
          type: 'income' | 'expense'
          amount: number
          description: string
          category_id?: string | null
          transaction_date: string
          receipt_id?: string | null
          source_fixed_income_id?: string | null
          source_fixed_expense_id?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          type?: 'income' | 'expense'
          amount?: number
          description?: string
          category_id?: string | null
          transaction_date?: string
          receipt_id?: string | null
          source_fixed_income_id?: string | null
          source_fixed_expense_id?: string | null
          created_at?: string
        }
      }
    }
    Views: Record<string, never>
    Functions: Record<string, never>
    Enums: Record<string, never>
    CompositeTypes: Record<string, never>
  }
}
