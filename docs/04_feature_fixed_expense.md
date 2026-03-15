# 機能3: 固定費管理

## 概要

毎月決まった日に自動で支出明細を生成する。家賃・サブスク・保険料などを登録しておくと、該当月を開いた際に自動で明細が作成される（冪等）。固定収入管理と同じパターン。

## TDD実装単位

### Unit 3-1: 固定費リポジトリ

**対象ファイル**
- `src/lib/repositories/fixed-expense-repository.ts`

**テストファイル**
- `src/lib/repositories/__tests__/fixed-expense-repository.test.ts`

**テストケース**
```
- getAll: 全件をcategoryと共にJOINして返す
- getActive: is_active=trueのみ返す
- create: 新しい固定費を作成して返す
- deactivate: is_activeをfalseに更新する
```

**実装内容**
```typescript
getAll(supabase): Promise<FixedExpenseWithCategory[]>
getActive(supabase): Promise<FixedExpenseWithCategory[]>
create(supabase, data: FixedExpenseCreate): Promise<FixedExpense>
deactivate(supabase, id: string): Promise<void>
```

---

### Unit 3-2: 固定費自動生成サービス

**対象ファイル**
- `src/lib/services/expense-generator.ts`

**テストファイル**
- `src/lib/services/__tests__/expense-generator.test.ts`

**テストケース**
```
- 該当月のアクティブな固定費を1件生成する（type='expense'）
- 既に生成済みの場合は重複して作成しない（冪等）
- start_dateが該当月より後の場合は生成しない
- end_dateが該当月より前の場合は生成しない
- day_of_monthが月末を超える場合は月末日に生成する
- 複数の固定費が登録されている場合は全て生成する
- category_idが設定されている場合は明細に反映する
```

**実装内容**
```typescript
// income-generatorと同パターン
export async function generateMonthlyExpense(
  supabase,
  year: number,
  month: number
): Promise<void>
```

---

### Unit 3-3: 固定費Server Actions

**対象ファイル**
- `src/app/actions/fixed-expense-actions.ts`

**テストファイル**
- `src/app/actions/__tests__/fixed-expense-actions.test.ts`

**テストケース**
```
- createFixedExpenseAction: 正常データで固定費を作成する
- createFixedExpenseAction: category_idが設定される
- deactivateFixedExpenseAction: 指定IDを無効化する
```

---

### Unit 3-4: 固定費設定UIコンポーネント

**対象ファイル**
- `src/components/settings/fixed-expense-form.tsx`
- `src/components/settings/fixed-expense-list.tsx`

**テストファイル**
- `src/components/settings/__tests__/fixed-expense-form.test.tsx`
- `src/components/settings/__tests__/fixed-expense-list.test.tsx`

**UI仕様（form）**
| フィールド | 入力タイプ | 備考 |
|-----------|-----------|------|
| 名前 | テキスト | 例: 家賃、Netflix |
| 金額 | 数値 | ¥プレフィックス |
| カテゴリ | セレクト | 住居費、通信費など |
| 毎月の支払日 | 数値 1-31 | 例: 27 |
| 開始月 | 日付（年月） | |

**テストケース（form）**
```
- 名前・金額・カテゴリ・支払日・開始月を入力できる
- カテゴリ選択肢が表示される
- 登録ボタンでcreateFixedExpenseActionを呼ぶ
```

**テストケース（list）**
```
- 固定費一覧をカテゴリバッジ付きで表示する
- 月額合計を表示する
- 無効化ボタンで確認後にdeactivateFixedExpenseActionを呼ぶ
```

## 固定費の例

| 名前 | 金額 | カテゴリ | 支払日 |
|------|------|---------|--------|
| 家賃 | 80,000 | 住居費 | 27日 |
| 電気代（自動振替） | 8,000 | 光熱費 | 10日 |
| Netflix | 1,490 | 通信費 | 8日 |
| Spotify | 980 | 娯楽 | 8日 |
| スマホ | 3,000 | 通信費 | 5日 |

## ファイル構成

```
src/
├── lib/
│   ├── repositories/
│   │   ├── fixed-expense-repository.ts
│   │   └── __tests__/fixed-expense-repository.test.ts
│   └── services/
│       ├── expense-generator.ts
│       └── __tests__/expense-generator.test.ts
├── app/
│   └── actions/
│       ├── fixed-expense-actions.ts
│       └── __tests__/fixed-expense-actions.test.ts
└── components/
    └── settings/
        ├── fixed-expense-form.tsx
        ├── fixed-expense-list.tsx
        └── __tests__/
            ├── fixed-expense-form.test.tsx
            └── fixed-expense-list.test.tsx
```

## TDDコマンド例

```bash
/everything-claude-code:tdd src/lib/repositories/fixed-expense-repository.ts
/everything-claude-code:tdd src/lib/services/expense-generator.ts
/everything-claude-code:tdd src/app/actions/fixed-expense-actions.ts
/everything-claude-code:tdd src/components/settings/fixed-expense-form.tsx
/everything-claude-code:tdd src/components/settings/fixed-expense-list.tsx
```
