'use client'

import Link from 'next/link'

interface MonthSelectorProps {
  year: number
  month: number
}

export function MonthSelector({ year, month }: MonthSelectorProps) {
  const prev =
    month === 1
      ? { year: year - 1, month: 12 }
      : { year, month: month - 1 }

  const next =
    month === 12
      ? { year: year + 1, month: 1 }
      : { year, month: month + 1 }

  return (
    <nav aria-label="月選択" className="flex items-center gap-4">
      <Link href={`/months/${prev.year}/${prev.month}`} aria-label="前月">
        &lt;
      </Link>
      <span>{year}年{month}月</span>
      <Link href={`/months/${next.year}/${next.month}`} aria-label="翌月">
        &gt;
      </Link>
    </nav>
  )
}
