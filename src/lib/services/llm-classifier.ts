/**
 * llm-classifier.ts
 *
 * LLM-based fallback classifier using Google Gemini Flash API.
 * Classifies receipt items when keyword matching fails.
 * Saves successful classifications back to category_keywords for learning.
 */

import { createAdminClient } from '@/lib/supabase/server'
import type { ParsedItem } from './receipt-parser'

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface ClassifiedItem extends ParsedItem {
  category_id: string
}

export interface CategoryRef {
  id: string
  name: string
}

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const GEMINI_API_URL =
  'https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent'

const FALLBACK_CATEGORY_NAME = 'その他'

// ---------------------------------------------------------------------------
// Prompt builder
// ---------------------------------------------------------------------------

function buildPrompt(items: ParsedItem[], categoryNames: string[]): string {
  const categoryList = categoryNames.join(', ')
  const itemList = items.map((i) => i.name).join('\n')

  return `以下の商品名を家計簿カテゴリに分類してください。
カテゴリ: ${categoryList}

商品名リスト:
${itemList}

JSON形式で返答してください: [{"name": "...", "category": "..."}]`
}

// ---------------------------------------------------------------------------
// Response parsing
// ---------------------------------------------------------------------------

type GeminiClassification = { name: string; category: string }

function parseGeminiResponse(text: string): GeminiClassification[] {
  // Strip markdown code fences if present
  const cleaned = text.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim()
  try {
    const parsed = JSON.parse(cleaned)
    if (Array.isArray(parsed)) return parsed as GeminiClassification[]
    return []
  } catch {
    return []
  }
}

// ---------------------------------------------------------------------------
// Keyword saving (learning)
// ---------------------------------------------------------------------------

async function saveKeywords(
  classifications: GeminiClassification[],
  categories: CategoryRef[]
): Promise<void> {
  const supabase = createAdminClient()

  const rows = classifications
    .map((c) => {
      const cat = categories.find((cat) => cat.name === c.category)
      if (!cat) return null
      return { keyword: c.name, category_id: cat.id }
    })
    .filter((r): r is { keyword: string; category_id: string } => r !== null)

  if (rows.length === 0) return

  await supabase.from('category_keywords').insert(rows)
}

// ---------------------------------------------------------------------------
// Main classifier
// ---------------------------------------------------------------------------

/**
 * Classifies unclassified items using Gemini Flash.
 *
 * - Returns その他 category for all items when GEMINI_API_KEY is unset.
 * - Returns その他 on API error (graceful degradation).
 * - Saves successful classifications to category_keywords for future matching.
 *
 * @param items      - Items to classify (typically those with category_id === null)
 * @param categories - Available categories (must include 'その他')
 */
export async function classifyWithLlm(
  items: ParsedItem[],
  categories: CategoryRef[]
): Promise<ClassifiedItem[]> {
  if (items.length === 0) return []

  const fallbackCategoryId =
    categories.find((c) => c.name === FALLBACK_CATEGORY_NAME)?.id ??
    categories[categories.length - 1]?.id ??
    ''

  const toFallback = (): ClassifiedItem[] =>
    items.map((item) => ({ ...item, category_id: fallbackCategoryId }))

  const apiKey = process.env.GEMINI_API_KEY
  if (!apiKey) return toFallback()

  const categoryNames = categories.map((c) => c.name)
  const prompt = buildPrompt(items, categoryNames)

  try {
    const url = `${GEMINI_API_URL}?key=${apiKey}`
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
      }),
    })

    if (!response.ok) return toFallback()

    type GeminiResponse = {
      candidates: Array<{
        content: { parts: Array<{ text: string }> }
      }>
    }

    const data = (await response.json()) as GeminiResponse
    const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text ?? ''
    const classifications = parseGeminiResponse(rawText)

    // Save learned keywords in background (best-effort)
    saveKeywords(classifications, categories).catch(() => undefined)

    return items.map((item) => {
      const match = classifications.find((c) => c.name === item.name)
      if (!match) return { ...item, category_id: fallbackCategoryId }

      const category = categories.find((c) => c.name === match.category)
      return {
        ...item,
        category_id: category?.id ?? fallbackCategoryId,
      }
    })
  } catch {
    return toFallback()
  }
}
