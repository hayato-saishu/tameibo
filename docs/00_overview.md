# 家計簿アプリ「tameibo」実装計画

## 概要

個人用家計簿 Web アプリ。ログイン不要、無料ホスティング。

## 技術スタック

| 項目 | 選定 |
|------|------|
| フロントエンド | Next.js 15 (App Router, TypeScript) |
| スタイリング | Tailwind CSS + shadcn/ui |
| バックエンド/DB | Supabase (PostgreSQL + Storage) |
| グラフ | recharts |
| OCR | Google Cloud Vision API (月1,000件無料) |
| AI分類 | Google Gemini Flash API (フォールバック) |
| デプロイ | Vercel (無料) + Supabase (無料) |

## ドキュメント一覧

| ファイル | 内容 |
|---------|------|
| [01_database.md](./01_database.md) | DBスキーマ設計 |
| [02_feature_transactions.md](./02_feature_transactions.md) | 機能1: 明細登録・削除・表示 |
| [03_feature_fixed_income.md](./03_feature_fixed_income.md) | 機能2: 固定収入管理 |
| [04_feature_fixed_expense.md](./04_feature_fixed_expense.md) | 機能3: 固定費管理 |
| [05_feature_monthly_view.md](./05_feature_monthly_view.md) | 機能4: 月別表示 |
| [06_feature_category_view.md](./06_feature_category_view.md) | 機能5: カテゴリ別表示 |
| [07_feature_charts.md](./07_feature_charts.md) | 機能6: グラフ表示 |
| [08_feature_receipt_ocr.md](./08_feature_receipt_ocr.md) | 機能7: レシートOCR・自動分類 |
| [09_setup_deployment.md](./09_setup_deployment.md) | セットアップ・デプロイ手順 |
| [10_implementation_order.md](./10_implementation_order.md) | 実装順序・TDD手順 |

## 実装フェーズ概要

```
Phase 0: プロジェクト初期設定・DB構築
Phase 1: 明細CRUD（コア機能）
Phase 2: 固定収入・固定費管理
Phase 3: 月別表示・カテゴリ別表示
Phase 4: グラフ表示
Phase 5: レシートOCR・自動分類
Phase 6: ナビゲーション・PWA・仕上げ
```

各フェーズは `/everything-claude-code:tdd` コマンドで機能単位に実装する。
