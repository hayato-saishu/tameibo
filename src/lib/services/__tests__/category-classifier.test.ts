/**
 * Tests for src/lib/services/category-classifier.ts
 *
 * Strategy
 * --------
 * - Pure function. No external dependencies.
 * - Tests: exact match, partial match, longest-match priority, no match, case-insensitive.
 *
 * TDD cycle: tests written BEFORE implementation.
 */

import { describe, it, expect } from 'vitest'
import { classifyItems } from '../category-classifier'
import type { ParsedItem } from '../receipt-parser'

// ---------------------------------------------------------------------------
// Fixtures
// ---------------------------------------------------------------------------

const keywords = [
  { keyword: 'コカ・コーラ', category_id: 'cat-food' },
  { keyword: 'コーラ', category_id: 'cat-drink' },
  { keyword: 'シャンプー', category_id: 'cat-daily' },
  { keyword: 'バス', category_id: 'cat-transport' },
  { keyword: '電車', category_id: 'cat-transport' },
]

function item(name: string, amount = 100): ParsedItem {
  return { name, amount }
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe('classifyItems', () => {
  it('assigns category to item with exact keyword match', () => {
    const items = [item('シャンプー')]
    const result = classifyItems(items, keywords)
    expect(result[0].category_id).toBe('cat-daily')
  })

  it('assigns category to item with partial/prefix match', () => {
    const items = [item('シャンプー 詰替え')]
    const result = classifyItems(items, keywords)
    expect(result[0].category_id).toBe('cat-daily')
  })

  it('prioritizes longest match when multiple keywords match', () => {
    // "コカ・コーラ" is longer than "コーラ" — should win
    const items = [item('コカ・コーラ 500ml')]
    const result = classifyItems(items, keywords)
    expect(result[0].category_id).toBe('cat-food')
  })

  it('returns null when no keyword matches', () => {
    const items = [item('謎の商品')]
    const result = classifyItems(items, keywords)
    expect(result[0].category_id).toBeNull()
  })

  it('case-insensitive matching for ASCII characters', () => {
    const kw = [{ keyword: 'cola', category_id: 'cat-drink' }]
    const items = [item('COLA 500ml')]
    const result = classifyItems(items, kw)
    expect(result[0].category_id).toBe('cat-drink')
  })

  it('preserves original item name and amount', () => {
    const items = [item('シャンプー', 528)]
    const result = classifyItems(items, keywords)
    expect(result[0].name).toBe('シャンプー')
    expect(result[0].amount).toBe(528)
  })

  it('handles empty items array', () => {
    const result = classifyItems([], keywords)
    expect(result).toEqual([])
  })

  it('handles empty keywords array', () => {
    const items = [item('シャンプー'), item('コーラ')]
    const result = classifyItems(items, [])
    expect(result.every((r) => r.category_id === null)).toBe(true)
  })

  it('classifies multiple items independently', () => {
    const items = [item('シャンプー'), item('電車'), item('謎の商品')]
    const result = classifyItems(items, keywords)
    expect(result[0].category_id).toBe('cat-daily')
    expect(result[1].category_id).toBe('cat-transport')
    expect(result[2].category_id).toBeNull()
  })

  it('returns immutable copies (does not mutate original items)', () => {
    const items = [item('シャンプー')]
    const originalName = items[0].name
    classifyItems(items, keywords)
    expect(items[0].name).toBe(originalName)
    expect((items[0] as { category_id?: string }).category_id).toBeUndefined()
  })
})
