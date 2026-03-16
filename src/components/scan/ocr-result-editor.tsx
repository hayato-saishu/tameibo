'use client'

/**
 * ocr-result-editor.tsx
 *
 * Editable list of OCR-extracted receipt items.
 * Allows user to:
 * - Edit amounts
 * - Change categories
 * - Delete items
 * - Change the date
 * - Save all items as transactions
 */

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import type { Category } from '@/lib/db/types'
import { saveReceiptItemsAction } from '@/app/actions/receipt-actions'

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface OcrItem {
  name: string
  amount: number
  category_id: string | null
}

export interface OcrResultEditorProps {
  items: OcrItem[]
  categories: Category[]
  receiptId: string
  receiptDate: string
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export function OcrResultEditor({
  items: initialItems,
  categories,
  receiptId,
  receiptDate: initialDate,
}: OcrResultEditorProps) {
  const router = useRouter()
  const [items, setItems] = useState<OcrItem[]>(initialItems)
  const [date, setDate] = useState(initialDate)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // -------------------------------------------------------------------------
  // Handlers
  // -------------------------------------------------------------------------

  function handleAmountChange(index: number, rawValue: string) {
    const amount = parseFloat(rawValue) || 0
    setItems((prev) =>
      prev.map((item, i) => (i === index ? { ...item, amount } : item))
    )
  }

  function handleCategoryChange(index: number, categoryId: string) {
    setItems((prev) =>
      prev.map((item, i) =>
        i === index ? { ...item, category_id: categoryId || null } : item
      )
    )
  }

  function handleDeleteItem(index: number) {
    setItems((prev) => prev.filter((_, i) => i !== index))
  }

  async function handleSave() {
    setSaving(true)
    setError(null)

    const result = await saveReceiptItemsAction(items, receiptId, date)

    setSaving(false)

    if (!result.success) {
      setError(result.error)
      return
    }

    // Navigate to monthly page after successful save
    const [year, month] = date.split('-').map(Number)
    router.push(`/months/${year}/${month}`)
  }

  // -------------------------------------------------------------------------
  // Render
  // -------------------------------------------------------------------------

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-2">
        <label htmlFor="receipt-date" className="text-sm font-medium">
          日付
        </label>
        <input
          id="receipt-date"
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          className="rounded border px-2 py-1 text-sm"
        />
      </div>

      <div className="flex flex-col gap-2">
        {items.map((item, index) => (
          <div
            key={index}
            className="flex items-center gap-2 rounded-lg border p-2"
          >
            <span className="flex-1 truncate text-sm font-medium">{item.name}</span>

            <input
              type="number"
              value={item.amount}
              onChange={(e) => handleAmountChange(index, e.target.value)}
              className="w-24 rounded border px-2 py-1 text-sm text-right"
              min="0"
            />

            <select
              value={item.category_id ?? ''}
              onChange={(e) => handleCategoryChange(index, e.target.value)}
              className="rounded border px-2 py-1 text-sm"
            >
              <option value="">未分類</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => handleDeleteItem(index)}
              aria-label="削除"
              className="rounded p-1 text-destructive hover:bg-destructive/10 transition-colors"
            >
              ✕
            </button>
          </div>
        ))}
      </div>

      {error && (
        <p className="text-sm text-destructive" role="alert">
          {error}
        </p>
      )}

      <button
        type="button"
        onClick={handleSave}
        disabled={saving || items.length === 0}
        className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground shadow hover:bg-primary/90 disabled:opacity-50 transition-colors"
      >
        {saving ? '保存中...' : '明細として登録'}
      </button>
    </div>
  )
}
