/**
 * category-classifier.ts
 *
 * Keyword-based category classification for receipt items.
 * Pure function — no external dependencies, no side effects.
 */

import type { ParsedItem } from './receipt-parser'

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface ClassifiedItem extends ParsedItem {
  category_id: string | null
}

// ---------------------------------------------------------------------------
// Implementation
// ---------------------------------------------------------------------------

/**
 * Classifies each parsed item by matching against a list of keywords.
 *
 * Rules:
 * - Case-insensitive matching (for ASCII; Japanese is inherently case-insensitive)
 * - Longest keyword match wins when multiple keywords match the same item name
 * - Returns null for items with no keyword match
 * - Returns new objects (does not mutate inputs)
 *
 * @param items     - Array of parsed receipt items
 * @param keywords  - Array of keyword → category_id mappings
 */
export function classifyItems(
  items: ParsedItem[],
  keywords: Array<{ keyword: string; category_id: string }>
): ClassifiedItem[] {
  return items.map((item) => {
    const nameLower = item.name.toLowerCase()

    let bestMatch: { keyword: string; category_id: string } | null = null

    for (const kw of keywords) {
      const kwLower = kw.keyword.toLowerCase()
      if (nameLower.includes(kwLower)) {
        // Prefer the longest matching keyword (most specific)
        if (bestMatch === null || kw.keyword.length > bestMatch.keyword.length) {
          bestMatch = kw
        }
      }
    }

    return {
      name: item.name,
      amount: item.amount,
      category_id: bestMatch ? bestMatch.category_id : null,
    }
  })
}
