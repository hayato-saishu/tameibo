'use client'

/**
 * scan/page.tsx
 *
 * Receipt scan page with a 3-step flow:
 *   Step 1: Image upload (ImageUploader)
 *   Step 2: Loading spinner while OCR processes
 *   Step 3: OcrResultEditor to review and save items
 */

import { useState } from 'react'
import { ImageUploader } from '@/components/scan/image-uploader'
import { OcrResultEditor } from '@/components/scan/ocr-result-editor'
import { compressImage } from '@/lib/services/image-compressor'
import { processReceiptAction } from '@/app/actions/receipt-actions'
import type { Category } from '@/lib/db/types'

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

type Step = 'upload' | 'processing' | 'review'

interface ReviewData {
  receiptId: string
  receiptDate: string
  merchantName?: string
  items: Array<{ name: string; amount: number; category_id: string | null }>
  categories: Category[]
}

// ---------------------------------------------------------------------------
// Page
// ---------------------------------------------------------------------------

export default function ScanPage() {
  const [step, setStep] = useState<Step>('upload')
  const [reviewData, setReviewData] = useState<ReviewData | null>(null)
  const [error, setError] = useState<string | null>(null)

  async function handleImageSelect(file: File) {
    setError(null)
    setStep('processing')

    try {
      const base64 = await compressImage(file)
      const result = await processReceiptAction(base64)

      if (!result.success) {
        setError(result.error)
        setStep('upload')
        return
      }

      setReviewData({
        receiptId: result.data.receiptId,
        receiptDate: result.data.receiptDate ?? new Date().toISOString().slice(0, 10),
        merchantName: result.data.merchantName,
        items: result.data.items,
        categories: result.data.categories,
      })
      setStep('review')
    } catch (err) {
      const message = err instanceof Error ? err.message : 'エラーが発生しました'
      setError(message)
      setStep('upload')
    }
  }

  return (
    <main className="container mx-auto max-w-lg px-4 py-8">
      <h1 className="mb-6 text-2xl font-bold">レシートスキャン</h1>

      {/* Step 1: Upload */}
      {step === 'upload' && (
        <div className="flex flex-col gap-4">
          <ImageUploader onSelect={handleImageSelect} />
          {error && (
            <p className="rounded-lg bg-destructive/10 px-4 py-2 text-sm text-destructive" role="alert">
              {error}
            </p>
          )}
        </div>
      )}

      {/* Step 2: Processing */}
      {step === 'processing' && (
        <div
          className="flex flex-col items-center gap-4 py-12"
          role="status"
          aria-busy="true"
          aria-label="処理中"
        >
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-primary border-t-transparent" />
          <p className="text-sm text-muted-foreground">OCR処理中...</p>
        </div>
      )}

      {/* Step 3: Review */}
      {step === 'review' && reviewData && (
        <div className="flex flex-col gap-4">
          {reviewData.merchantName && (
            <p className="text-sm text-muted-foreground">{reviewData.merchantName}</p>
          )}
          <OcrResultEditor
            items={reviewData.items}
            categories={reviewData.categories}
            receiptId={reviewData.receiptId}
            receiptDate={reviewData.receiptDate}
          />
        </div>
      )}
    </main>
  )
}
