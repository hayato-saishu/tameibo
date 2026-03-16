'use client'

interface MonthlySummaryCardProps {
  year: number
  month: number
  income: number
  expense: number
}

export function MonthlySummaryCard({ year, month, income, expense }: MonthlySummaryCardProps) {
  const balance = income - expense
  const balanceColor =
    balance > 0 ? 'text-green-600' : balance < 0 ? 'text-red-600' : 'text-gray-600'

  return (
    <div className="rounded-lg border p-4 space-y-2">
      <h2 className="text-xl font-semibold">{year}年{month}月</h2>
      <div className="flex justify-between">
        <span>収入</span>
        <span>{`¥${income.toLocaleString()}`}</span>
      </div>
      <div className="flex justify-between">
        <span>支出</span>
        <span>{`¥${expense.toLocaleString()}`}</span>
      </div>
      <div className="flex justify-between font-bold">
        <span>残高</span>
        <span data-testid="balance" className={balanceColor}>
          {`¥${balance.toLocaleString()}`}
        </span>
      </div>
    </div>
  )
}
