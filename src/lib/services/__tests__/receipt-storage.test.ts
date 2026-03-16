/**
 * Tests for src/lib/services/receipt-storage.ts
 *
 * Strategy
 * --------
 * - Mock Supabase admin client storage operations.
 * - Tests: successful upload, file name format, upload failure.
 *
 * TDD cycle: tests written BEFORE implementation.
 */

import { describe, it, expect, vi, beforeEach } from 'vitest'

// ---------------------------------------------------------------------------
// Mock Supabase admin client
// ---------------------------------------------------------------------------

const mockGetPublicUrl = vi.fn()
const mockUpload = vi.fn()
const mockStorageBucket = {
  upload: mockUpload,
  getPublicUrl: mockGetPublicUrl,
}
const mockStorage = {
  from: vi.fn().mockReturnValue(mockStorageBucket),
}
const mockSupabaseAdmin = { storage: mockStorage }

vi.mock('@/lib/supabase/server', () => ({
  createAdminClient: vi.fn(() => mockSupabaseAdmin),
}))

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe('uploadReceiptImage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockUpload.mockResolvedValue({ data: { path: 'receipts/test.jpg' }, error: null })
    mockGetPublicUrl.mockReturnValue({
      data: { publicUrl: 'https://storage.example.com/receipts/test.jpg' },
    })
  })

  it('uploads base64 image to Supabase Storage and returns public URL', async () => {
    const { uploadReceiptImage } = await import('../receipt-storage')

    const base64 = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=='
    const result = await uploadReceiptImage(base64)

    expect(result).toBe('https://storage.example.com/receipts/test.jpg')
    expect(mockStorage.from).toHaveBeenCalledWith('receipts')
    expect(mockUpload).toHaveBeenCalledOnce()
  })

  it('uses file name format: receipts/{timestamp}_{uuid}.jpg', async () => {
    const { uploadReceiptImage } = await import('../receipt-storage')

    const base64 = 'dGVzdA=='
    await uploadReceiptImage(base64)

    const [filePath] = mockUpload.mock.calls[0]
    // Should match pattern: {digits}_{uuid}.jpg
    expect(filePath).toMatch(/^\d+_[0-9a-f-]{36}\.jpg$/)
  })

  it('throws error on upload failure', async () => {
    mockUpload.mockResolvedValueOnce({
      data: null,
      error: { message: 'Storage upload failed', code: 'UPLOAD_ERROR' },
    })

    const { uploadReceiptImage } = await import('../receipt-storage')
    await expect(uploadReceiptImage('dGVzdA==')).rejects.toThrow(/upload/i)
  })

  it('calls storage with correct content type (image/jpeg)', async () => {
    const { uploadReceiptImage } = await import('../receipt-storage')

    await uploadReceiptImage('dGVzdA==')

    const [, , options] = mockUpload.mock.calls[0]
    expect(options?.contentType).toBe('image/jpeg')
  })
})
