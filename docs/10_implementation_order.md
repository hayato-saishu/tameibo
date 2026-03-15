# 実装順序・TDD手順

## 全体フロー

```
Phase 0: プロジェクト初期設定
    ↓
Phase 1: 明細CRUD（コア）
    ↓
Phase 2: 固定収入・固定費管理
    ↓
Phase 3: 月別表示・カテゴリ別表示
    ↓
Phase 4: グラフ表示
    ↓
Phase 5: レシートOCR
    ↓
Phase 6: ナビゲーション・仕上げ
```

Phase 1 完了後から実際に使い始められる。

---

## Phase 0: プロジェクト初期設定

手動作業（コマンド実行）:

```bash
# 1. Next.js初期化
npx create-next-app@latest . --typescript --tailwind --eslint --app --src-dir --no-git

# 2. 依存関係
npm install @supabase/supabase-js @supabase/ssr recharts zod
npm install -D vitest @vitejs/plugin-react jsdom @testing-library/react @testing-library/jest-dom @testing-library/user-event @types/node

# 3. shadcn/ui
npx shadcn@latest init --defaults
npx shadcn@latest add button card input select dialog table tabs badge separator

# 4. 環境変数
cp .env.local.example .env.local  # 編集して各APIキーを設定

# 5. Supabase マイグレーション実行
# → supabase/migrations/ の各ファイルを実行
```

TDDで実装する前に作る共通ファイル:
- `src/lib/supabase/client.ts`
- `src/lib/supabase/server.ts`
- `src/lib/supabase/database.types.ts`
- `src/lib/utils/currency.ts`
- `src/lib/utils/date.ts`
- `src/lib/constants.ts`

---

## Phase 1: 明細CRUD

詳細: [02_feature_transactions.md](./02_feature_transactions.md)

```bash
/everything-claude-code:tdd src/lib/schemas/transaction-schema.ts
/everything-claude-code:tdd src/lib/repositories/transaction-repository.ts
/everything-claude-code:tdd src/app/actions/transaction-actions.ts
/everything-claude-code:tdd src/components/transactions/transaction-form.tsx
/everything-claude-code:tdd src/components/transactions/transaction-list.tsx
```

✅ **完了条件**: 明細の追加・削除ができる

---

## Phase 2: 固定収入・固定費管理

詳細: [03_feature_fixed_income.md](./03_feature_fixed_income.md) / [04_feature_fixed_expense.md](./04_feature_fixed_expense.md)

```bash
# 固定収入
/everything-claude-code:tdd src/lib/repositories/fixed-income-repository.ts
/everything-claude-code:tdd src/lib/services/income-generator.ts
/everything-claude-code:tdd src/app/actions/fixed-income-actions.ts
/everything-claude-code:tdd src/components/settings/fixed-income-form.tsx
/everything-claude-code:tdd src/components/settings/fixed-income-list.tsx

# 固定費
/everything-claude-code:tdd src/lib/repositories/fixed-expense-repository.ts
/everything-claude-code:tdd src/lib/services/expense-generator.ts
/everything-claude-code:tdd src/app/actions/fixed-expense-actions.ts
/everything-claude-code:tdd src/components/settings/fixed-expense-form.tsx
/everything-claude-code:tdd src/components/settings/fixed-expense-list.tsx
```

✅ **完了条件**: 固定収入・固定費を登録でき、月別ページで自動生成される

---

## Phase 3: 月別表示・カテゴリ別表示

詳細: [05_feature_monthly_view.md](./05_feature_monthly_view.md) / [06_feature_category_view.md](./06_feature_category_view.md)

```bash
# 月別表示
/everything-claude-code:tdd src/components/months/month-summary-card.tsx
/everything-claude-code:tdd src/components/months/month-selector.tsx
/everything-claude-code:tdd src/app/months/[year]/[month]/page.tsx

# カテゴリ別表示
/everything-claude-code:tdd src/lib/repositories/category-repository.ts
/everything-claude-code:tdd src/components/categories/category-summary-list.tsx
/everything-claude-code:tdd src/app/categories/page.tsx
/everything-claude-code:tdd src/app/categories/[id]/page.tsx
```

✅ **完了条件**: 月別・カテゴリ別で明細を閲覧できる

---

## Phase 4: グラフ表示

詳細: [07_feature_charts.md](./07_feature_charts.md)

```bash
# getMonthlyTrendをtransaction-repositoryに追加
/everything-claude-code:tdd src/components/charts/monthly-trend-chart.tsx
/everything-claude-code:tdd src/components/charts/category-pie-chart.tsx
/everything-claude-code:tdd src/app/charts/page.tsx
```

✅ **完了条件**: 月別推移グラフ・カテゴリ円グラフが表示される

---

## Phase 5: レシートOCR

詳細: [08_feature_receipt_ocr.md](./08_feature_receipt_ocr.md)

```bash
/everything-claude-code:tdd src/lib/services/receipt-parser.ts
/everything-claude-code:tdd src/lib/services/category-classifier.ts
/everything-claude-code:tdd src/lib/services/ocr-service.ts
/everything-claude-code:tdd src/lib/services/llm-classifier.ts
/everything-claude-code:tdd src/lib/services/receipt-storage.ts
/everything-claude-code:tdd src/app/actions/receipt-actions.ts
/everything-claude-code:tdd src/components/scan/image-uploader.tsx
/everything-claude-code:tdd src/components/scan/ocr-result-editor.tsx
/everything-claude-code:tdd src/app/scan/page.tsx
```

✅ **完了条件**: レシート画像から明細を自動登録できる

---

## Phase 6: ナビゲーション・仕上げ

手動実装（TDD不要な軽量作業）:

```bash
# ボトムナビゲーション
/everything-claude-code:tdd src/components/layout/bottom-nav.tsx

# ローディング・エラー状態
src/app/error.tsx
src/app/months/[year]/[month]/loading.tsx
src/app/categories/loading.tsx
src/app/scan/loading.tsx
src/app/charts/loading.tsx

# 設定ページ（固定収入・固定費を1ページにまとめる）
src/app/settings/page.tsx

# ルートページ（リダイレクト）
src/app/page.tsx

# PWA
src/app/manifest.ts
public/icons/  ← アイコン画像
```

✅ **完了条件**: 全ページにナビゲーションがあり、Vercelにデプロイできる

---

## /tdd コマンドの使い方

各Unitを実装する際:

1. 実装するファイルを `/everything-claude-code:tdd` コマンドに渡す
2. TDDエージェントがテストを先に書く（RED）
3. テストを通す実装を書く（GREEN）
4. リファクタリング（IMPROVE）
5. カバレッジ80%以上を確認

例:
```
/everything-claude-code:tdd src/lib/services/income-generator.ts
```

---

## 依存関係グラフ

```
database.types.ts
    ├── supabase/client.ts
    ├── supabase/server.ts
    └── repositories/
            ├── transaction-repository.ts
            │       └── actions/transaction-actions.ts
            │               └── components/transactions/
            ├── category-repository.ts
            │       └── components/categories/
            ├── fixed-income-repository.ts
            │       ├── services/income-generator.ts
            │       └── actions/fixed-income-actions.ts
            └── fixed-expense-repository.ts
                    ├── services/expense-generator.ts
                    └── actions/fixed-expense-actions.ts

services/receipt-parser.ts
    └── services/category-classifier.ts
            ├── services/llm-classifier.ts
            └── actions/receipt-actions.ts
                    └── app/scan/page.tsx
```
