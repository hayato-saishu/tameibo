
# 機能6: グラフ表示

## 概要

過去12ヶ月の収支推移（折れ線グラフ）と今月のカテゴリ別支出割合（円グラフ）を表示する。recharts を使用。Server Component でデータ取得し、Client Component でグラフ描画。

## TDD実装単位

### Unit 6-1: グラフ用データ取得クエリ

**対象ファイル（既存リポジトリに追加）**
- `src/lib/repositories/transaction-repository.ts` に `getMonthlyTrend` 追加

**テストファイル（既存テストに追加）**

**テストケース**
```
- getMonthlyTrend: 指定した過去N月分のデータを返す
- getMonthlyTrend: 各月の収入合計・支出合計を返す
- getMonthlyTrend: 明細のない月も0として含める（穴なし）
- getMonthlyTrend: 年月昇順（古い→新しい）でソートする
```

**返却型**
```typescript
interface MonthlyTrendItem {
  year: number;
  month: number;
  label: string;  // "3月" 等の短縮表示
  income: number;
  expense: number;
}
```

---

### Unit 6-2: MonthlyTrendChartコンポーネント

**対象ファイル**
- `src/components/charts/monthly-trend-chart.tsx`

**テストファイル**
- `src/components/charts/__tests__/monthly-trend-chart.test.tsx`

**テストケース**
```
- "use client" ディレクティブが付いている
- dataプロパティを受け取りrecharts LineChartを描画する
- 収入ラインは緑（#22c55e）、支出ラインは赤（#ef4444）
- 凡例（収入/支出）を表示する
- Y軸は¥表示にフォーマットする
- X軸は月ラベルを表示する
- データが空の場合はメッセージを表示する
```

**Props**
```typescript
interface Props {
  data: MonthlyTrendItem[];
}
```

**使用するrechartsコンポーネント**
- `LineChart`, `Line`, `XAxis`, `YAxis`, `CartesianGrid`, `Tooltip`, `Legend`, `ResponsiveContainer`

---

### Unit 6-3: CategoryPieChartコンポーネント

**対象ファイル**
- `src/components/charts/category-pie-chart.tsx`

**テストファイル**
- `src/components/charts/__tests__/category-pie-chart.test.tsx`

**テストケース**
```
- "use client" ディレクティブが付いている
- dataプロパティを受け取りrecharts PieChartを描画する
- カテゴリの color を使ってセクターを色分けする
- カテゴリ名と割合(%)をツールチップで表示する
- 中心に今月の支出合計を表示する（ドーナツグラフ）
- データが空の場合はメッセージを表示する
```

**Props**
```typescript
interface Props {
  data: CategorySummary[];
  totalExpense: number;
}
```

**使用するrechartsコンポーネント**
- `PieChart`, `Pie`, `Cell`, `Tooltip`, `Legend`, `ResponsiveContainer`

---

### Unit 6-4: グラフ表示ページ

**対象ファイル**
- `src/app/charts/page.tsx`

**テストケース**
```
- 過去12ヶ月の収支トレンドデータを取得してMonthlyTrendChartに渡す
- 今月のカテゴリ別集計を取得してCategoryPieChartに渡す
- 今月の年月をタイトルに表示する
```

**ページ構成**
```
[タイトル: 2025年3月のグラフ]

[MonthlyTrendChart]
  過去12ヶ月の収支推移
  ─────────────────────
  (折れ線グラフ)

[CategoryPieChart]
  今月のカテゴリ別支出
  ─────────────────────
  (円グラフ)
```

## ライブラリ

```bash
npm install recharts
```

TypeScript型定義はrechartsに含まれている。

## ファイル構成

```
src/
├── app/
│   └── charts/
│       ├── page.tsx
│       └── loading.tsx
└── components/
    └── charts/
        ├── monthly-trend-chart.tsx   # "use client"
        ├── category-pie-chart.tsx    # "use client"
        └── __tests__/
            ├── monthly-trend-chart.test.tsx
            └── category-pie-chart.test.tsx
```

## TDDコマンド例

```bash
# getMonthlyTrendをtransaction-repositoryに追加後
/everything-claude-code:tdd src/components/charts/monthly-trend-chart.tsx
/everything-claude-code:tdd src/components/charts/category-pie-chart.tsx
/everything-claude-code:tdd src/app/charts/page.tsx
```
