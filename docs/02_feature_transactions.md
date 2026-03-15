# 機能1: 明細登録・削除・表示

## 概要

収入・支出の明細を手動で登録・削除できる。

## TDD実装単位

### Unit 1-1: バリデーションスキーマ

**対象ファイル**
- `src/lib/schemas/transaction-schema.ts`

**テストファイル**
- `src/lib/schemas/__tests__/transaction-schema.test.ts`

**テストケース**
```
- 正常な支出データ（全フィールド）を受け付ける
- 正常な収入データ（category_idなし）を受け付ける
- amountが0以下の場合エラー
- amountが小数の場合エラー
- descriptionが空の場合エラー
- typeが'income'/'expense'以外の場合エラー
- transaction_dateが不正フォーマットの場合エラー
```

**実装内容**
```typescript
// Zodスキーマ
const TransactionCreateSchema = z.object({
  type: z.enum(['income', 'expense']),
  amount: z.number().int().positive(),
  description: z.string().min(1),
  category_id: z.string().uuid().optional().nullable(),
  transaction_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});
```

---

### Unit 1-2: トランザクションリポジトリ

**対象ファイル**
- `src/lib/repositories/transaction-repository.ts`

**テストファイル**
- `src/lib/repositories/__tests__/transaction-repository.test.ts`

**テストケース**
```
- getByMonth: 指定月の明細のみ返す
- getByMonth: カテゴリ情報をJOINして返す
- getByMonth: transaction_date降順で返す
- getMonthlySummary: 収入合計・支出合計・残高を正しく計算する
- getMonthlySummary: 明細0件の場合は全て0を返す
- create: 新しい明細を挿入して返す
- deleteById: 指定IDの明細を削除する
- deleteById: 存在しないIDの場合エラーを返す
```

**実装内容**
```typescript
interface MonthlySummary {
  income: number;
  expense: number;
  balance: number;
}

// 主要関数シグネチャ
getByMonth(supabase, year: number, month: number): Promise<Transaction[]>
getMonthlySummary(supabase, year: number, month: number): Promise<MonthlySummary>
create(supabase, data: TransactionCreate): Promise<Transaction>
deleteById(supabase, id: string): Promise<void>
```

---

### Unit 1-3: Server Actions

**対象ファイル**
- `src/app/actions/transaction-actions.ts`

**テストファイル**
- `src/app/actions/__tests__/transaction-actions.test.ts`

**テストケース**
```
- createTransactionAction: 正常データで明細を作成しrevalidateする
- createTransactionAction: バリデーションエラー時にエラーメッセージを返す
- deleteTransactionAction: 指定IDの明細を削除しrevalidateする
```

**実装内容**
```typescript
"use server"
export async function createTransactionAction(formData: FormData): Promise<ActionResult>
export async function deleteTransactionAction(id: string): Promise<ActionResult>
```

---

### Unit 1-4: TransactionFormコンポーネント

**対象ファイル**
- `src/components/transactions/transaction-form.tsx`

**テストファイル**
- `src/components/transactions/__tests__/transaction-form.test.tsx`

**テストケース**
```
- 収入/支出トグルが動作する
- 支出選択時はカテゴリ選択が表示される
- 収入選択時はカテゴリ選択が非表示になる
- 金額に数字以外を入力できない
- 送信時にServer Actionが呼ばれる
- エラー時にエラーメッセージが表示される
```

**UI仕様**
- 収入/支出のトグルボタン（上部）
- 金額入力（数字のみ、¥プレフィックス）
- 説明入力（テキスト）
- カテゴリ選択（支出時のみ表示、shadcn/ui Select）
- 日付入力（デフォルト: 今日）
- 登録ボタン

---

### Unit 1-5: TransactionListコンポーネント

**対象ファイル**
- `src/components/transactions/transaction-list.tsx`

**テストファイル**
- `src/components/transactions/__tests__/transaction-list.test.tsx`

**テストケース**
```
- 明細一覧を日付降順で表示する
- 収入は緑色、支出は赤色で金額を表示する
- カテゴリバッジを表示する（支出のみ）
- 削除ボタンクリック時に確認ダイアログを表示する
- 確認後にdeleteTransactionActionを呼ぶ
- 明細0件の場合に「明細がありません」を表示する
```

**UI仕様**
- 各行: 日付 | 説明 | カテゴリバッジ | 金額 | 削除ボタン
- 削除: 確認ダイアログ（「本当に削除しますか？」）
- 空状態: アイコン付きメッセージ

## ファイル構成

```
src/
├── lib/
│   ├── schemas/
│   │   ├── transaction-schema.ts
│   │   └── __tests__/transaction-schema.test.ts
│   └── repositories/
│       ├── transaction-repository.ts
│       └── __tests__/transaction-repository.test.ts
├── app/
│   └── actions/
│       ├── transaction-actions.ts
│       └── __tests__/transaction-actions.test.ts
└── components/
    └── transactions/
        ├── transaction-form.tsx
        ├── transaction-list.tsx
        └── __tests__/
            ├── transaction-form.test.tsx
            └── transaction-list.test.tsx
```

## TDDコマンド例

```bash
# Unit 1-1から順番に
/everything-claude-code:tdd src/lib/schemas/transaction-schema.ts
/everything-claude-code:tdd src/lib/repositories/transaction-repository.ts
/everything-claude-code:tdd src/app/actions/transaction-actions.ts
/everything-claude-code:tdd src/components/transactions/transaction-form.tsx
/everything-claude-code:tdd src/components/transactions/transaction-list.tsx
```
