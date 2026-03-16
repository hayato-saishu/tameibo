'use client'

/**
 * receipt-preview.tsx
 *
 * Simple image preview component for scanned receipts.
 */

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface ReceiptPreviewProps {
  imageUrl: string
  alt?: string
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export function ReceiptPreview({ imageUrl, alt = 'レシート画像' }: ReceiptPreviewProps) {
  return (
    <div className="flex justify-center">
      <img
        src={imageUrl}
        alt={alt}
        className="max-w-sm max-h-96 rounded-lg border object-contain shadow"
      />
    </div>
  )
}
