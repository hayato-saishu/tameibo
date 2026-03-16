'use client'

/**
 * image-compressor.ts
 *
 * Client-side image compression using the HTML Canvas API.
 * Resizes and re-encodes images to JPEG to reduce upload size.
 *
 * Note: This module must run in a browser context (Canvas API required).
 */

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface CompressOptions {
  /** Maximum width in pixels. Defaults to 1200. */
  maxWidthPx?: number
  /** Maximum output size in KB. Defaults to 200. */
  maxSizeKB?: number
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = (e) => reject(e)
    img.src = src
  })
}

function stripDataUrlPrefix(dataUrl: string): string {
  const prefix = dataUrl.indexOf(',')
  if (prefix === -1) return dataUrl
  return dataUrl.slice(prefix + 1)
}

// ---------------------------------------------------------------------------
// Main export
// ---------------------------------------------------------------------------

/**
 * Compresses a File image using Canvas API.
 *
 * - Resizes to maxWidthPx (default 1200) maintaining aspect ratio
 * - Re-encodes as JPEG with decreasing quality until under maxSizeKB
 * - Returns pure base64 (without data URL prefix)
 *
 * @param file    - Image File (JPEG, PNG, HEIC, etc.)
 * @param options - Optional compression settings
 * @returns Pure base64 string
 */
export async function compressImage(
  file: File,
  options: CompressOptions = {}
): Promise<string> {
  const { maxWidthPx = 1200, maxSizeKB = 200 } = options

  const objectUrl = URL.createObjectURL(file)

  try {
    const img = await loadImage(objectUrl)

    const canvas = document.createElement('canvas')
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('Canvas 2D context not available')

    // Compute dimensions with aspect ratio
    const srcWidth = img.naturalWidth
    const srcHeight = img.naturalHeight

    let targetWidth = srcWidth
    let targetHeight = srcHeight

    if (srcWidth > maxWidthPx) {
      targetWidth = maxWidthPx
      targetHeight = Math.round(srcHeight * (maxWidthPx / srcWidth))
    }

    canvas.width = targetWidth
    canvas.height = targetHeight

    ctx.drawImage(img, 0, 0, targetWidth, targetHeight)

    // Iteratively reduce quality until under size limit
    let quality = 0.85
    let dataUrl = canvas.toDataURL('image/jpeg', quality)

    while (quality > 0.1) {
      const base64 = stripDataUrlPrefix(dataUrl)
      const sizeKB = Math.ceil((base64.length * 3) / 4 / 1024)
      if (sizeKB <= maxSizeKB) break
      quality = Math.max(quality - 0.1, 0.1)
      dataUrl = canvas.toDataURL('image/jpeg', quality)
    }

    return stripDataUrlPrefix(dataUrl)
  } finally {
    URL.revokeObjectURL(objectUrl)
  }
}
