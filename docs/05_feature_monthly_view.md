# 機能4: 月別表示

## 概要

選択した月の収支明細を一覧表示する。収入合計・支出合計・残高のサマリーカードと、月移動ナビゲーションを含む。ページを開いた際に固定収入・固定費を自動生成する。

## TDD実装単位

### Unit 4-1: MonthlySummaryCardコンポーネント

**対象ファイル**
- `src/components/months/month-summary-card.tsx`

**テストファイル**
- `src/components/months/__tests__/month-summary-card.test.tsx`

**テストケース**
```
- 収入合計を¥表示する
- 支出合計を¥表示する
- 残高（収入-支出）を¥表示する
- 残高プラスの場合は緑色
- 残高マイナスの場合は赤色
- 全て0の場合は0円と表示する
```

**UI仕様**
```
┌──────────────────────────────┐
│  2025年3月                   │
│  収入  ¥350,000               │
│  支出  ¥280,000               │
│  残高  ¥70,000  ← 緑          │
└──────────────────────────────┘
```

---

### Unit 4-2: MonthSelectorコンポーネント

**対象ファイル**
- `src/components/months/month-selector.tsx`

**テストファイル**
- `src/components/months/__tests__/month-selector.test.tsx`

**テストケース**
```
- 現在の年月を「2025年3月」形式で表示する
- 前月ボタンで前の月のURLに遷移する
- 翌月ボタンで次の月のURLに遷移する
- 12月→1月の年越しが正しく動作する（2024年12月→2025年1月）
- 1月→12月の年またぎが正しく動作する（2025年1月→2024年12月）
```

**UI仕様**
```
< 2025年3月 >
```
- `< ` : 前月リンク（/months/2025/2）
- `> ` : 翌月リンク（/months/2025/4）

---

### Unit 4-3: 月別表示ページ

**対象ファイル**
- `src/app/months/[year]/[month]/page.tsx`

**テストファイル**
- `src/app/months/[year]/[month]/__tests__/page.test.tsx`

**テストケース**
```
- 正しいyear/monthパラメータで明細を取得する
- ページ表示時に固定収入・固定費の自動生成を呼ぶ
- MonthlySummaryCardにサマリーデータを渡す
- MonthSelectorに年月を渡す
- TransactionListに明細一覧を渡す
- 「収支を追加」ボタンが表示される
- 不正なyear/monthパラメータの場合は現在月にリダイレクト
```

**ページ構成**
```
[MonthSelector]          ← < 2025年3月 >
[MonthlySummaryCard]     ← 収入/支出/残高
[収支を追加ボタン]        ← ダイアログ開く
[TransactionList]        ← 明細一覧
```

---

### Unit 4-4: ルートリダイレクト

**対象ファイル**
- `src/app/page.tsx`

**テストケース**
```
- アクセス時に現在年月の月別ページにリダイレクトする
- 例: 2025年3月なら /months/2025/3 へ
```

## ファイル構成

```
src/
├── app/
│   ├── page.tsx
│   └── months/
│       └── [year]/
│           └── [month]/
│               ├── page.tsx
│               ├── loading.tsx
│               └── __tests__/page.test.tsx
└── components/
    └── months/
        ├── month-summary-card.tsx
        ├── month-selector.tsx
        └── __tests__/
            ├── month-summary-card.test.tsx
            └── month-selector.test.tsx
```

## TDDコマンド例

```bash
/everything-claude-code:tdd src/components/months/month-summary-card.tsx
/everything-claude-code:tdd src/components/months/month-selector.tsx
/everything-claude-code:tdd src/app/months/[year]/[month]/page.tsx
```
