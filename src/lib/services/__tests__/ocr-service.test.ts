/**
 * Tests for src/lib/services/ocr-service.ts
 *
 * Strategy
 * --------
 * - Mock global fetch to avoid real HTTP calls.
 * - Test: successful OCR, missing API key, 4xx/5xx errors, empty response.
 *
 * TDD cycle: tests written BEFORE implementation.
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'

// ---------------------------------------------------------------------------
// Mock fetch
// ---------------------------------------------------------------------------

const mockFetch = vi.fn()
vi.stubGlobal('fetch', mockFetch)

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function makeVisionResponse(text: string | null) {
  return {
    ok: true,
    status: 200,
    json: async () => ({
      responses: text
        ? [{ fullTextAnnotation: { text } }]
        : [{}],
    }),
  }
}

function makeErrorResponse(status: number) {
  return {
    ok: false,
    status,
    json: async () => ({ error: { message: `HTTP ${status}` } }),
  }
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe('performOcr', () => {
  const ORIGINAL_ENV = process.env

  beforeEach(() => {
    vi.clearAllMocks()
    process.env = {
      ...ORIGINAL_ENV,
      GOOGLE_CLOUD_VISION_API_KEY: 'test-api-key',
    }
  })

  afterEach(() => {
    process.env = ORIGINAL_ENV
    vi.resetModules()
  })

  it('sends base64 image to Google Vision API and returns raw text', async () => {
    mockFetch.mockResolvedValueOnce(makeVisionResponse('コンビニ\n合計 ¥1,234'))

    const { performOcr } = await import('../ocr-service')
    const result = await performOcr('base64encodedimage')

    expect(result).toBe('コンビニ\n合計 ¥1,234')
    expect(mockFetch).toHaveBeenCalledOnce()

    const [url, options] = mockFetch.mock.calls[0]
    expect(url).toContain('vision.googleapis.com')
    expect(url).toContain('test-api-key')
    expect(options.method).toBe('POST')

    const body = JSON.parse(options.body)
    expect(body.requests[0].image.content).toBe('base64encodedimage')
  })

  it('throws error when GOOGLE_CLOUD_VISION_API_KEY is not set', async () => {
    delete process.env.GOOGLE_CLOUD_VISION_API_KEY

    const { performOcr } = await import('../ocr-service')
    await expect(performOcr('somebase64')).rejects.toThrow(/GOOGLE_CLOUD_VISION_API_KEY/)
  })

  it('throws error on 4xx API response', async () => {
    mockFetch.mockResolvedValueOnce(makeErrorResponse(400))

    const { performOcr } = await import('../ocr-service')
    await expect(performOcr('somebase64')).rejects.toThrow()
  })

  it('throws error on 5xx API response', async () => {
    mockFetch.mockResolvedValueOnce(makeErrorResponse(500))

    const { performOcr } = await import('../ocr-service')
    await expect(performOcr('somebase64')).rejects.toThrow()
  })

  it('returns empty string when response has no text annotation', async () => {
    mockFetch.mockResolvedValueOnce(makeVisionResponse(null))

    const { performOcr } = await import('../ocr-service')
    const result = await performOcr('somebase64')
    expect(result).toBe('')
  })

  it('throws when fetch itself fails (network error)', async () => {
    mockFetch.mockRejectedValueOnce(new Error('network failure'))

    const { performOcr } = await import('../ocr-service')
    await expect(performOcr('somebase64')).rejects.toThrow('network failure')
  })
})
