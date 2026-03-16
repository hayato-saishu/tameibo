/**
 * receipt-storage.ts
 *
 * Server-side receipt image storage using Supabase Storage.
 * Uploads base64-encoded images and returns their public URLs.
 */

import { createAdminClient } from '@/lib/supabase/server'

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const BUCKET_NAME = 'receipts'

// ---------------------------------------------------------------------------
// UUID helper
// ---------------------------------------------------------------------------

function generateUuid(): string {
  // Use crypto.randomUUID if available (Node 14.17+ / browsers)
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID()
  }
  // Fallback for older environments
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0
    const v = c === 'x' ? r : (r & 0x3) | 0x8
    return v.toString(16)
  })
}

// ---------------------------------------------------------------------------
// Implementation
// ---------------------------------------------------------------------------

/**
 * Uploads a base64-encoded JPEG image to Supabase Storage.
 *
 * File naming: `{timestamp}_{uuid}.jpg`
 *
 * @param base64Image - Pure base64 string (not a data URL)
 * @returns Public URL of the uploaded image
 * @throws Error on upload failure
 */
export async function uploadReceiptImage(base64Image: string): Promise<string> {
  const supabase = createAdminClient()

  const timestamp = Date.now()
  const uuid = generateUuid()
  const filePath = `${timestamp}_${uuid}.jpg`

  // Decode base64 to binary
  const binaryStr = atob(base64Image)
  const bytes = new Uint8Array(binaryStr.length)
  for (let i = 0; i < binaryStr.length; i++) {
    bytes[i] = binaryStr.charCodeAt(i)
  }
  const blob = new Blob([bytes], { type: 'image/jpeg' })

  const { error } = await supabase.storage
    .from(BUCKET_NAME)
    .upload(filePath, blob, { contentType: 'image/jpeg' })

  if (error) {
    throw new Error(`Receipt image upload failed: ${error.message}`)
  }

  const { data: urlData } = supabase.storage
    .from(BUCKET_NAME)
    .getPublicUrl(filePath)

  return urlData.publicUrl
}
