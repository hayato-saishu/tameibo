# 機能5: カテゴリ別表示

## 概要

今月の支出をカテゴリ別に集計して表示する。カテゴリをタップすると、そのカテゴリの明細一覧を表示する。

## TDD実装単位

### Unit 5-1: カテゴリ別集計クエリ

**対象ファイル（既存リポジトリに追加）**
- `src/lib/repositories/transaction-repository.ts` に `getCategorySummary` 追加

**テストファイル（既存テストに追加）**
- `src/lib/repositories/__tests__/transaction-repository.test.ts`

**テストケース**
```
- getCategorySummary: 指定月のカテゴリ別支出合計を返す
- getCategorySummary: 合計金額降順でソートする
- getCategorySummary: 収入は除外する（支出のみ集計）
- getCategorySummary: 明細0件のカテゴリは含まない
- getCategorySummary: category情報（name, icon, color）をJOINする
```

**返却型**
```typescript
interface CategorySummary {
  category_id: string;
  category_name: string;
  category_icon: string;
  category_color: string;
  total: number;
  count: number;
}
```

---

### Unit 5-2: カテゴリリポジトリ

**対象ファイル**
- `src/lib/repositories/category-repository.ts`

**テストファイル**
- `src/lib/repositories/__tests__/category-repository.test.ts`

**テストケース**
```
- getAll: sort_order昇順で全カテゴリを返す
- getById: 指定IDのカテゴリを返す
- getById: 存在しないIDの場合はnullを返す
```

---

### Unit 5-3: CategorySummaryListコンポーネント

**対象ファイル**
- `src/components/categories/category-summary-list.tsx`

**テストファイル**
- `src/components/categories/__tests__/category-summary-list.test.tsx`

**テストケース**
```
- カテゴリ一覧を合計金額降順で表示する
- カテゴリアイコン・名前・金額を表示する
- 支出合計に対する割合バーを表示する
- 各カテゴリはリンクになっており /categories/[id] に遷移する
- データが空の場合は「支出がありません」を表示する
```

**UI仕様**
```
🍱 食費         ¥45,000  ████████░░  35%
🚃 交通費        ¥12,000  ███░░░░░░░   9%
🧴 日用品        ¥8,500   ██░░░░░░░░   7%
```

---

### Unit 5-4: カテゴリ別表示ページ

**対象ファイル**
- `src/app/categories/page.tsx`

**テストケース**
```
- 現在月のカテゴリ別集計を表示する
- 月の合計支出額を表示する
- CategorySummaryListにデータを渡す
```

---

### Unit 5-5: カテゴリ詳細ページ

**対象ファイル**
- `src/app/categories/[id]/page.tsx`

**テストケース**
```
- 指定カテゴリの今月の明細一覧を表示する
- カテゴリ名と今月の合計を表示する
- TransactionListコンポーネントを再利用する
- 存在しないカテゴリIDの場合は404
```

## ファイル構成

```
src/
├── app/
│   └── categories/
│       ├── page.tsx
│       ├── loading.tsx
│       └── [id]/
│           ├── page.tsx
│           └── loading.tsx
└── components/
    └── categories/
        ├── category-summary-list.tsx
        └── __tests__/
            └── category-summary-list.test.tsx
```

## TDDコマンド例

```bash
# transaction-repository.tsにgetCategorySummaryを追加
/everything-claude-code:tdd src/lib/repositories/category-repository.ts
/everything-claude-code:tdd src/components/categories/category-summary-list.tsx
/everything-claude-code:tdd src/app/categories/page.tsx
/everything-claude-code:tdd src/app/categories/[id]/page.tsx
```
