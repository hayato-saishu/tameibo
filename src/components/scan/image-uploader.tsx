'use client'

/**
 * image-uploader.tsx
 *
 * File/camera image selection component for receipt scanning.
 * Shows a preview of the selected image and calls onSelect with the File.
 */

import { useRef, useState } from 'react'

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface ImageUploaderProps {
  /** Called when user selects a file */
  onSelect: (file: File) => void
  /** Optional label text */
  label?: string
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export function ImageUploader({ onSelect, label = 'レシートを撮影・選択' }: ImageUploaderProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)

  function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    if (!file) return

    const url = URL.createObjectURL(file)
    setPreviewUrl(url)
    onSelect(file)
  }

  return (
    <div className="flex flex-col items-center gap-4">
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        capture="environment"
        onChange={handleFileChange}
        className="hidden"
        id="receipt-image-input"
      />
      <label
        htmlFor="receipt-image-input"
        className="cursor-pointer inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground shadow hover:bg-primary/90 transition-colors"
      >
        <span>📷</span>
        {label}
      </label>

      {previewUrl && (
        <img
          src={previewUrl}
          alt="レシートプレビュー"
          className="max-w-xs max-h-64 rounded-lg border object-contain shadow"
        />
      )}
    </div>
  )
}
