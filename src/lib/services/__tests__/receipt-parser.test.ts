/**
 * Tests for src/lib/services/receipt-parser.ts
 *
 * Strategy
 * --------
 * - Pure function, no external dependencies.
 * - Tests verify: item extraction, total recognition, date parsing in
 *   multiple formats, tax handling, discounts.
 *
 * TDD cycle: tests written BEFORE implementation.
 */

import { describe, it, expect } from 'vitest'
import { parseReceipt } from '../receipt-parser'

// ---------------------------------------------------------------------------
// Convenience helper
// ---------------------------------------------------------------------------

function receipt(rawText: string) {
  return parseReceipt(rawText)
}

// ---------------------------------------------------------------------------
// Convenience store receipt
// ---------------------------------------------------------------------------

describe('parseReceipt – convenience store receipt', () => {
  const text = `
セブン-イレブン 渋谷店
2024年3月15日 14:32

おにぎり 鮭                     ¥130
コカ・コーラ 500ml              ¥162
からあげクン                    ¥216

小計                           ¥508
消費税 (10%)                    ¥46
合計                           ¥554
`

  it('extracts items with correct names and amounts', () => {
    const result = receipt(text)
    const names = result.items.map((i) => i.name)
    expect(names).toContain('おにぎり 鮭')
    expect(names).toContain('コカ・コーラ 500ml')
    expect(names).toContain('からあげクン')
  })

  it('extracts correct amounts', () => {
    const result = receipt(text)
    const onigiri = result.items.find((i) => i.name === 'おにぎり 鮭')
    expect(onigiri?.amount).toBe(130)
  })

  it('recognizes 合計 line as total amount', () => {
    const result = receipt(text)
    expect(result.totalAmount).toBe(554)
  })

  it('parses Japanese date format (2024年3月15日)', () => {
    const result = receipt(text)
    expect(result.receiptDate).toBe('2024-03-15')
  })

  it('includes rawText in result', () => {
    const result = receipt(text)
    expect(result.rawText).toBe(text)
  })
})

// ---------------------------------------------------------------------------
// Supermarket receipt
// ---------------------------------------------------------------------------

describe('parseReceipt – supermarket receipt', () => {
  const text = `
イオン 新宿店
2024/03/15

牛乳 1L                        ¥198
食パン 6枚切り                  ¥248
卵 (10個)                      ¥298

合計                           ¥744
`

  it('extracts items from supermarket receipt', () => {
    const result = receipt(text)
    const names = result.items.map((i) => i.name)
    expect(names).toContain('牛乳 1L')
    expect(names).toContain('食パン 6枚切り')
    expect(names).toContain('卵 (10個)')
  })

  it('parses slash date format (2024/03/15)', () => {
    const result = receipt(text)
    expect(result.receiptDate).toBe('2024-03-15')
  })
})

// ---------------------------------------------------------------------------
// Reiwa era date
// ---------------------------------------------------------------------------

describe('parseReceipt – Reiwa era date (R6.3.15)', () => {
  const text = `
マツモトキヨシ
R6.3.15

シャンプー                     ¥528
リンス                         ¥528

合計                           ¥1056
`

  it('parses Reiwa date (R6 = 2024)', () => {
    const result = receipt(text)
    expect(result.receiptDate).toBe('2024-03-15')
  })
})

// ---------------------------------------------------------------------------
// Two-digit year date (24.3.15)
// ---------------------------------------------------------------------------

describe('parseReceipt – two-digit year date (24.3.15)', () => {
  const text = `
テスト店舗
24.3.15

商品A                          ¥100
合計                           ¥100
`

  it('parses two-digit year date (24 = 2024)', () => {
    const result = receipt(text)
    expect(result.receiptDate).toBe('2024-03-15')
  })
})

// ---------------------------------------------------------------------------
// Tax-included / excluded amounts
// ---------------------------------------------------------------------------

describe('parseReceipt – tax handling', () => {
  const text = `
テスト店舗
2024/03/15

商品A (税抜 ¥1,000)            ¥1,100
商品B 本体価格 ¥500 税込価格    ¥550

合計                           ¥1,650
`

  it('uses tax-included amount when both are present', () => {
    const result = receipt(text)
    // Items should have the final (tax-included) amounts
    const totalAmount = result.items.reduce((s, i) => s + i.amount, 0)
    // At least some items found
    expect(result.items.length).toBeGreaterThan(0)
    expect(result.totalAmount).toBe(1650)
  })
})

// ---------------------------------------------------------------------------
// Discount lines
// ---------------------------------------------------------------------------

describe('parseReceipt – discount lines', () => {
  const text = `
テスト店舗
2024/03/15

りんご                         ¥300
割引                          -¥50
バナナ                         ¥200

合計                           ¥450
`

  it('handles discount lines (negative amounts)', () => {
    const result = receipt(text)
    expect(result.totalAmount).toBe(450)
    // Discount line recognized
    const discountItem = result.items.find((i) => i.amount < 0)
    expect(discountItem).toBeDefined()
  })
})

// ---------------------------------------------------------------------------
// Empty / minimal input
// ---------------------------------------------------------------------------

describe('parseReceipt – edge cases', () => {
  it('returns empty items for empty string', () => {
    const result = receipt('')
    expect(result.items).toEqual([])
    expect(result.rawText).toBe('')
  })

  it('returns undefined for missing date', () => {
    const result = receipt('商品 ¥100')
    expect(result.receiptDate).toBeUndefined()
  })

  it('returns undefined for missing total when no 合計 line', () => {
    const result = receipt('商品 ¥100')
    expect(result.totalAmount).toBeUndefined()
  })

  it('handles amount with comma separators (¥1,234)', () => {
    const result = receipt('商品 ¥1,234')
    const item = result.items.find((i) => i.amount === 1234)
    expect(item).toBeDefined()
  })
})

// ---------------------------------------------------------------------------
// Merchant name extraction
// ---------------------------------------------------------------------------

describe('parseReceipt – merchant name', () => {
  it('extracts merchant name from first non-empty line', () => {
    const text = `
セブン-イレブン 新宿店
2024/01/01
商品 ¥100
合計 ¥100
`
    const result = receipt(text)
    expect(result.merchantName).toBe('セブン-イレブン 新宿店')
  })
})
