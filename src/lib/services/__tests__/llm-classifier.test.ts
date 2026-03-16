/**
 * Tests for src/lib/services/llm-classifier.ts
 *
 * Strategy
 * --------
 * - Mock global fetch for Gemini API calls.
 * - Mock Supabase client for keyword saving.
 * - Tests: successful classification, learning save, API error fallback, missing key.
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
// Mock Supabase admin client
// ---------------------------------------------------------------------------

const mockInsert = vi.fn().mockResolvedValue({ error: null })
const mockFrom = vi.fn().mockReturnValue({ insert: mockInsert })
const mockSupabaseAdmin = { from: mockFrom }

vi.mock('@/lib/supabase/server', () => ({
  createAdminClient: vi.fn(() => mockSupabaseAdmin),
}))

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function makeGeminiResponse(items: Array<{ name: string; category: string }>) {
  const jsonStr = JSON.stringify(items)
  return {
    ok: true,
    status: 200,
    json: async () => ({
      candidates: [
        {
          content: {
            parts: [{ text: `\`\`\`json\n${jsonStr}\n\`\`\`` }],
          },
        },
      ],
    }),
  }
}

function makeGeminiErrorResponse(status: number) {
  return {
    ok: false,
    status,
    json: async () => ({ error: { message: 'API error' } }),
  }
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe('classifyWithLlm', () => {
  const ORIGINAL_ENV = process.env
  const categories = [
    { id: 'cat-food', name: '食費' },
    { id: 'cat-daily', name: '日用品' },
    { id: 'cat-other', name: 'その他' },
  ]

  beforeEach(() => {
    vi.clearAllMocks()
    process.env = {
      ...ORIGINAL_ENV,
      GEMINI_API_KEY: 'test-gemini-key',
    }
  })

  afterEach(() => {
    process.env = ORIGINAL_ENV
    vi.resetModules()
  })

  it('sends unclassified items to Gemini API and returns classification results', async () => {
    mockFetch.mockResolvedValueOnce(
      makeGeminiResponse([
        { name: 'おにぎり', category: '食費' },
        { name: 'シャンプー', category: '日用品' },
      ])
    )

    const { classifyWithLlm } = await import('../llm-classifier')
    const items = [
      { name: 'おにぎり', amount: 130 },
      { name: 'シャンプー', amount: 528 },
    ]

    const result = await classifyWithLlm(items, categories)

    expect(mockFetch).toHaveBeenCalledOnce()
    const [url] = mockFetch.mock.calls[0]
    expect(url).toContain('generativelanguage.googleapis.com')

    expect(result[0].category_id).toBe('cat-food')
    expect(result[1].category_id).toBe('cat-daily')
  })

  it('saves results to category_keywords table (learning)', async () => {
    mockFetch.mockResolvedValueOnce(
      makeGeminiResponse([{ name: 'パン', category: '食費' }])
    )

    const { classifyWithLlm } = await import('../llm-classifier')
    await classifyWithLlm([{ name: 'パン', amount: 200 }], categories)

    expect(mockFrom).toHaveBeenCalledWith('category_keywords')
    expect(mockInsert).toHaveBeenCalledWith(
      expect.arrayContaining([
        expect.objectContaining({ keyword: 'パン', category_id: 'cat-food' }),
      ])
    )
  })

  it("assigns 'その他' category on Gemini API error", async () => {
    mockFetch.mockResolvedValueOnce(makeGeminiErrorResponse(500))

    const { classifyWithLlm } = await import('../llm-classifier')
    const items = [{ name: 'Unknown Item', amount: 100 }]

    const result = await classifyWithLlm(items, categories)
    expect(result[0].category_id).toBe('cat-other')
  })

  it("returns 'その他' without calling API when GEMINI_API_KEY is not set", async () => {
    delete process.env.GEMINI_API_KEY

    const { classifyWithLlm } = await import('../llm-classifier')
    const items = [{ name: 'テスト', amount: 100 }]

    const result = await classifyWithLlm(items, categories)

    expect(mockFetch).not.toHaveBeenCalled()
    expect(result[0].category_id).toBe('cat-other')
  })

  it('handles empty items array', async () => {
    const { classifyWithLlm } = await import('../llm-classifier')
    const result = await classifyWithLlm([], categories)
    expect(result).toEqual([])
    expect(mockFetch).not.toHaveBeenCalled()
  })

  it('assigns その他 when Gemini returns unrecognized category name', async () => {
    mockFetch.mockResolvedValueOnce(
      makeGeminiResponse([{ name: 'テスト品', category: '存在しないカテゴリ' }])
    )

    const { classifyWithLlm } = await import('../llm-classifier')
    const result = await classifyWithLlm([{ name: 'テスト品', amount: 100 }], categories)

    expect(result[0].category_id).toBe('cat-other')
  })

  it('assigns その他 when fetch throws (network error)', async () => {
    mockFetch.mockRejectedValueOnce(new Error('network error'))

    const { classifyWithLlm } = await import('../llm-classifier')
    const result = await classifyWithLlm([{ name: 'テスト', amount: 100 }], categories)

    expect(result[0].category_id).toBe('cat-other')
  })
})
