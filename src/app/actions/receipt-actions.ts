'use server'

/**
 * receipt-actions.ts
 *
 * Next.js Server Actions for receipt OCR processing and transaction saving.
 *
 * Flow:
 *   1. Upload image to Supabase Storage
 *   2. Run Google Vision OCR
 *   3. Parse OCR text to structured items
 *   4. Keyword-match classify items
 *   5. LLM-fallback classify unclassified items
 *   6. Save receipt record to DB
 *   7. Return items with classifications for user review
 */

import type { Category } from '@/lib/db/types'
import { createServerComponentClient } from '@/lib/supabase/server'
import { uploadReceiptImage } from '@/lib/services/receipt-storage'
import { performOcr } from '@/lib/services/ocr-service'
import { parseReceipt } from '@/lib/services/receipt-parser'
import { classifyItems } from '@/lib/services/category-classifier'
import { classifyWithLlm } from '@/lib/services/llm-classifier'
import { toErrorMessage } from './action-utils'

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export type ActionResult<T> =
  | { success: true; data: T }
  | { success: false; error: string }

export interface ClassifiedReceiptItem {
  name: string
  amount: number
  category_id: string | null
}

export interface ProcessReceiptResult {
  receiptId: string
  merchantName?: string
  receiptDate?: string
  items: ClassifiedReceiptItem[]
  categories: Category[]
}

// ---------------------------------------------------------------------------
// Internal helpers
// ---------------------------------------------------------------------------

async function getAuthenticatedUserId(): Promise<string | null> {
  const supabase = await createServerComponentClient()
  const { data, error } = await supabase.auth.getUser()
  if (error || !data.user) return null
  return data.user.id
}

// ---------------------------------------------------------------------------
// processReceiptAction
// ---------------------------------------------------------------------------

/**
 * Processes a base64 receipt image:
 * uploads it, runs OCR, parses and classifies items, saves to DB.
 *
 * @param base64Image - Pure base64 encoded image (not a data URL)
 */
export async function processReceiptAction(
  base64Image: string
): Promise<ActionResult<ProcessReceiptResult>> {
  const userId = await getAuthenticatedUserId()
  if (!userId) {
    return { success: false, error: 'Not authenticated. Please sign in.' }
  }

  try {
    const supabase = await createServerComponentClient()

    // Step 1: Upload image
    const imageUrl = await uploadReceiptImage(base64Image)

    // Step 2: OCR
    const rawText = await performOcr(base64Image)

    // Step 3: Parse OCR text
    const parsed = parseReceipt(rawText)

    // Step 4: Load categories and keywords for classification
    const [categoriesResult, keywordsResult] = await Promise.all([
      supabase.from('categories').select('*').order('sort_order'),
      supabase.from('category_keywords').select('keyword, category_id'),
    ])

    const categories = (categoriesResult.data ?? []) as Category[]
    const keywords = (keywordsResult.data ?? []) as Array<{
      keyword: string
      category_id: string
    }>

    // Step 5: Keyword classification
    const keywordClassified = classifyItems(parsed.items, keywords)

    // Step 6: LLM fallback for unclassified items
    const unclassified = keywordClassified.filter((i) => i.category_id === null)
    let llmResults: Array<{ name: string; amount: number; category_id: string }> = []

    if (unclassified.length > 0) {
      llmResults = await classifyWithLlm(
        unclassified,
        categories.map((c) => ({ id: c.id, name: c.name }))
      )
    }

    // Merge results
    const llmMap = new Map(llmResults.map((r) => [r.name, r.category_id]))
    const items: ClassifiedReceiptItem[] = keywordClassified.map((item) => ({
      name: item.name,
      amount: item.amount,
      category_id: item.category_id ?? llmMap.get(item.name) ?? null,
    }))

    // Step 7: Save receipt record to DB
    const { data: receipt, error: receiptError } = await supabase
      .from('receipts')
      .insert({
        image_url: imageUrl,
        merchant_name: parsed.merchantName ?? null,
        receipt_date: parsed.receiptDate ?? null,
        total_amount: parsed.totalAmount ?? null,
        raw_ocr_text: rawText,
      })
      .select()
      .single()

    if (receiptError) {
      throw new Error(receiptError.message)
    }

    return {
      success: true,
      data: {
        receiptId: receipt.id,
        merchantName: parsed.merchantName,
        receiptDate: parsed.receiptDate,
        items,
        categories,
      },
    }
  } catch (err) {
    return { success: false, error: toErrorMessage(err) }
  }
}

// ---------------------------------------------------------------------------
// saveReceiptItemsAction
// ---------------------------------------------------------------------------

/**
 * Bulk saves classified receipt items as expense transactions.
 *
 * @param items        - Array of classified items to save
 * @param receiptId    - ID of the associated receipt record
 * @param date         - Transaction date (YYYY-MM-DD)
 */
export async function saveReceiptItemsAction(
  items: ClassifiedReceiptItem[],
  receiptId: string,
  date: string
): Promise<ActionResult<boolean>> {
  const userId = await getAuthenticatedUserId()
  if (!userId) {
    return { success: false, error: 'Not authenticated. Please sign in.' }
  }

  try {
    const supabase = await createServerComponentClient()

    const transactionRows = items.map((item) => ({
      user_id: userId,
      type: 'expense' as const,
      amount: item.amount,
      description: item.name,
      category_id: item.category_id ?? null,
      transaction_date: date,
      receipt_id: receiptId,
      source_fixed_income_id: null,
      source_fixed_expense_id: null,
    }))

    const { error } = await supabase
      .from('transactions')
      .insert(transactionRows)
      .select()

    if (error) {
      throw new Error(error.message)
    }

    return { success: true, data: true }
  } catch (err) {
    return { success: false, error: toErrorMessage(err) }
  }
}
