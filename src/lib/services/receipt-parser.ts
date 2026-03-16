/**
 * receipt-parser.ts
 *
 * Parses raw OCR text from a receipt into structured data.
 * Extracts merchant name, date, line items, and total.
 *
 * Pure functions — no external dependencies, no side effects.
 */

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface ParsedItem {
  name: string
  amount: number
}

export interface ParsedReceipt {
  merchantName?: string
  receiptDate?: string       // ISO date: YYYY-MM-DD
  items: ParsedItem[]
  totalAmount?: number
  rawText: string
}

// ---------------------------------------------------------------------------
// Lines to always skip (not item lines)
// ---------------------------------------------------------------------------

const SKIP_LINE_PATTERNS = [
  /^小計/,
  /^消費税/,
  /^お釣り/,
  /^お預り/,
  /^ポイント/,
  /^\d{1,2}:\d{2}/,    // Time-only lines
]

// Reiwa era started 2019-05-01; R1 = 2019
const REIWA_BASE_YEAR = 2018

// ---------------------------------------------------------------------------
// Date parsing
// ---------------------------------------------------------------------------

/**
 * Attempt to parse a date from a single line of text.
 * Returns ISO YYYY-MM-DD or undefined.
 */
function parseDateFromLine(line: string): string | undefined {
  // 2024年3月15日
  const jaMatch = line.match(/(\d{4})年(\d{1,2})月(\d{1,2})日/)
  if (jaMatch) {
    const [, y, m, d] = jaMatch
    return `${y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`
  }

  // 2024/03/15 or 2024-03-15
  const slashMatch = line.match(/(\d{4})[/-](\d{1,2})[/-](\d{1,2})/)
  if (slashMatch) {
    const [, y, m, d] = slashMatch
    return `${y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`
  }

  // R6.3.15 (Reiwa era)
  const reiwaMatch = line.match(/R(\d{1,2})\.(\d{1,2})\.(\d{1,2})/)
  if (reiwaMatch) {
    const [, rYear, m, d] = reiwaMatch
    const year = REIWA_BASE_YEAR + parseInt(rYear, 10)
    return `${year}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`
  }

  // 24.3.15 (two-digit year, standalone line)
  const shortYearMatch = line.match(/^(\d{2})\.(\d{1,2})\.(\d{1,2})$/)
  if (shortYearMatch) {
    const [, yy, m, d] = shortYearMatch
    const year = 2000 + parseInt(yy, 10)
    return `${year}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`
  }

  return undefined
}

// ---------------------------------------------------------------------------
// Amount parsing
// ---------------------------------------------------------------------------

/**
 * Parses a currency amount string like ¥1,234 or -¥50 into a number.
 */
function parseAmount(str: string): number | undefined {
  const cleaned = str.replace(/[¥￥\s]/g, '').replace(/,/g, '')
  const num = parseFloat(cleaned)
  return isNaN(num) ? undefined : num
}

/**
 * Checks whether a line contains an amount pattern at its end.
 */
function lineHasTrailingAmount(line: string): boolean {
  return /(-?[¥￥]\s*[\d,]+|-?\d[\d,]*)\s*$/.test(line)
}

/**
 * Extracts the rightmost amount from a line.
 * Returns { name, amount } or undefined if no valid item found.
 *
 * Strategy: find the last whitespace + amount token at the end of the line,
 * treat everything before it as the item name.
 */
function extractItemFromLine(line: string): ParsedItem | undefined {
  // Match: name part + whitespace + ¥amount or plain number at end
  const match = line.match(/^(.+?)\s+(-?[¥￥]\s*[\d,]+|-?\d[\d,]*)\s*$/)
  if (!match) return undefined

  const [, rawName, rawAmount] = match
  const amount = parseAmount(rawAmount)
  if (amount === undefined) return undefined

  // Strip trailing parentheticals only if they contain price/tax annotations
  // e.g. "商品A (税抜 ¥1,000)" → "商品A", but keep "卵 (10個)" as-is
  const name = rawName.replace(/\s*[\(（][^)）]*[¥￥][^)）]*[\)）]\s*$/, '').trim()
  if (!name) return undefined

  return { name, amount }
}

// ---------------------------------------------------------------------------
// Total line detection
// ---------------------------------------------------------------------------

function isTotalLine(line: string): boolean {
  return /合計/.test(line)
}

function parseTotalFromLine(line: string): number | undefined {
  const amountMatch = line.match(/(-?[¥￥]?\s*[\d,]+)\s*$/)
  if (!amountMatch) return undefined
  return parseAmount(amountMatch[1])
}

// ---------------------------------------------------------------------------
// Main parser
// ---------------------------------------------------------------------------

export function parseReceipt(rawText: string): ParsedReceipt {
  if (!rawText.trim()) {
    return { items: [], rawText }
  }

  const lines = rawText.split('\n').map((l) => l.trim()).filter(Boolean)

  let merchantName: string | undefined
  let receiptDate: string | undefined
  let totalAmount: number | undefined
  const items: ParsedItem[] = []

  // First pass: detect date (may be on any line)
  for (const line of lines) {
    const date = parseDateFromLine(line)
    if (date) {
      receiptDate = date
      break
    }
  }

  // Second pass: extract items and find merchant / total
  let merchantSet = false

  for (const line of lines) {
    // ----- Skip definite non-item lines -----
    if (SKIP_LINE_PATTERNS.some((p) => p.test(line))) continue

    // ----- Total amount -----
    if (isTotalLine(line)) {
      const amount = parseTotalFromLine(line)
      if (amount !== undefined) totalAmount = amount
      continue
    }

    // ----- Date-only lines (skip) -----
    if (parseDateFromLine(line) !== undefined && !lineHasTrailingAmount(line)) {
      continue
    }

    // ----- Item extraction -----
    const item = extractItemFromLine(line)
    if (item) {
      items.push(item)
      // If this is the very first line and we haven't set merchant yet,
      // the merchant is likely on a prior line (set below)
      continue
    }

    // ----- Merchant name: first non-date, non-item, non-time line -----
    if (!merchantSet) {
      if (!/^\d+$/.test(line) && !/^\d{1,2}:\d{2}/.test(line)) {
        merchantName = line
        merchantSet = true
      }
    }
  }

  return {
    ...(merchantName ? { merchantName } : {}),
    ...(receiptDate ? { receiptDate } : {}),
    items,
    ...(totalAmount !== undefined ? { totalAmount } : {}),
    rawText,
  }
}
