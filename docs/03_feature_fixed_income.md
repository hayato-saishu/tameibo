# 機能2: 固定収入管理

## 概要

毎月決まった日に自動で収入明細を生成する。給与・副業収入などを登録しておくと、該当月を開いた際に自動で明細が作成される（冪等）。

## TDD実装単位

### Unit 2-1: 固定収入リポジトリ

**対象ファイル**
- `src/lib/repositories/fixed-income-repository.ts`

**テストファイル**
- `src/lib/repositories/__tests__/fixed-income-repository.test.ts`

**テストケース**
```
- getAll: 全件を作成日順で返す
- getActive: is_active=trueのみ返す
- create: 新しい固定収入を作成して返す
- deactivate: is_activeをfalseに更新する
- deactivate: 存在しないIDの場合エラーを返す
```

**実装内容**
```typescript
getAll(supabase): Promise<FixedIncome[]>
getActive(supabase): Promise<FixedIncome[]>
create(supabase, data: FixedIncomeCreate): Promise<FixedIncome>
deactivate(supabase, id: string): Promise<void>
```

---

### Unit 2-2: 収入自動生成サービス

**対象ファイル**
- `src/lib/services/income-generator.ts`

**テストファイル**
- `src/lib/services/__tests__/income-generator.test.ts`

**テストケース**
```
- 該当月のアクティブな固定収入を1件生成する
- 既に生成済みの場合は重複して作成しない（冪等）
- start_dateが該当月より後の場合は生成しない
- end_dateが該当月より前の場合は生成しない
- day_of_monthが月末を超える場合は月末日に生成する（例: 31日→2月は28日）
- 複数の固定収入が登録されている場合は全て生成する
```

**実装内容**
```typescript
// 冪等性: source_fixed_income_id + 月で重複チェック
export async function generateMonthlyIncome(
  supabase,
  year: number,
  month: number
): Promise<void>
```

**冪等チェックSQL**
```sql
SELECT id FROM transactions
WHERE source_fixed_income_id = $1
  AND transaction_date >= $2  -- 月初
  AND transaction_date <= $3  -- 月末
LIMIT 1
```

---

### Unit 2-3: 固定収入Server Actions

**対象ファイル**
- `src/app/actions/fixed-income-actions.ts`

**テストファイル**
- `src/app/actions/__tests__/fixed-income-actions.test.ts`

**テストケース**
```
- createFixedIncomeAction: 正常データで固定収入を作成する
- createFixedIncomeAction: day_of_monthが1-31の範囲外でエラー
- createFixedIncomeAction: amountが0以下でエラー
- deactivateFixedIncomeAction: 指定IDを無効化する
```

---

### Unit 2-4: 固定収入設定UIコンポーネント

**対象ファイル**
- `src/components/settings/fixed-income-form.tsx`
- `src/components/settings/fixed-income-list.tsx`

**テストファイル**
- `src/components/settings/__tests__/fixed-income-form.test.tsx`
- `src/components/settings/__tests__/fixed-income-list.test.tsx`

**テストケース（form）**
```
- 名前・金額・開始日・毎月の日付を入力できる
- 登録ボタンでcreateFixedIncomeActionを呼ぶ
- バリデーションエラーを表示する
```

**テストケース（list）**
```
- 固定収入一覧を表示する
- 無効化ボタンで確認後にdeactivateFixedIncomeActionを呼ぶ
- 無効化済みのものは表示しない（またはグレーアウト）
```

**UI仕様（form）**
| フィールド | 入力タイプ | 備考 |
|-----------|-----------|------|
| 名前 | テキスト | 例: 給与、副業 |
| 金額 | 数値 | ¥プレフィックス |
| 毎月の支給日 | 数値 1-31 | 例: 25 |
| 開始月 | 日付（年月） | |

## ファイル構成

```
src/
├── lib/
│   ├── repositories/
│   │   ├── fixed-income-repository.ts
│   │   └── __tests__/fixed-income-repository.test.ts
│   └── services/
│       ├── income-generator.ts
│       └── __tests__/income-generator.test.ts
├── app/
│   └── actions/
│       ├── fixed-income-actions.ts
│       └── __tests__/fixed-income-actions.test.ts
└── components/
    └── settings/
        ├── fixed-income-form.tsx
        ├── fixed-income-list.tsx
        └── __tests__/
            ├── fixed-income-form.test.tsx
            └── fixed-income-list.test.tsx
```

## TDDコマンド例

```bash
/everything-claude-code:tdd src/lib/repositories/fixed-income-repository.ts
/everything-claude-code:tdd src/lib/services/income-generator.ts
/everything-claude-code:tdd src/app/actions/fixed-income-actions.ts
/everything-claude-code:tdd src/components/settings/fixed-income-form.tsx
/everything-claude-code:tdd src/components/settings/fixed-income-list.tsx
```
