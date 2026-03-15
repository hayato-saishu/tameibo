# 機能7: レシートOCR・自動分類

## 概要

レシート画像をアップロードし、Google Cloud Vision API で文字認識 → パース → カテゴリ自動分類 → 明細として一括登録するフロー。

## フロー

```
1. 画像選択（カメラ or ファイル）
2. クライアント側で画像圧縮（~200KB）
3. サーバーに送信
4. Supabase Storageに保存
5. Google Cloud Vision API でOCR
6. テキストをパース（商品名・金額の抽出）
7. キーワードマッチングでカテゴリ自動分類
8. 未分類はGemini Flash APIで分類（結果をDBに保存）
9. 編集可能なプレビュー表示
10. ユーザーが確認・修正後に明細として一括保存
```

## TDD実装単位

### Unit 7-1: 画像圧縮ユーティリティ

**対象ファイル**
- `src/lib/services/image-compressor.ts`

**テストファイル**
- `src/lib/services/__tests__/image-compressor.test.ts`

**テストケース**
```
- 200KB以上の画像を圧縮してbase64を返す
- 最大幅1200px以内にリサイズする
- 元の画像が小さい場合はそのまま返す
- JPEG/PNG/HEIC に対応する
```

**実装内容**
```typescript
// ブラウザのCanvas APIを使用（"use client"コンテキストで使う）
export async function compressImage(
  file: File,
  options?: { maxWidthPx?: number; maxSizeKB?: number }
): Promise<string>  // base64 (data URLではなく純粋なbase64)
```

---

### Unit 7-2: OCRサービス

**対象ファイル**
- `src/lib/services/ocr-service.ts`

**テストファイル**
- `src/lib/services/__tests__/ocr-service.test.ts`

**テストケース**
```
- base64画像をGoogle Vision APIに送り生テキストを返す
- APIキーが未設定の場合はエラーを投げる
- APIエラー（4xx/5xx）の場合はエラーを投げる
- 空のレスポンスの場合は空文字を返す
```

**環境変数**
- `GOOGLE_CLOUD_VISION_API_KEY`

---

### Unit 7-3: レシートパーサー

**対象ファイル**
- `src/lib/services/receipt-parser.ts`

**テストファイル**
- `src/lib/services/__tests__/receipt-parser.test.ts`

**テストケース**
```
- コンビニレシートから商品名と金額を抽出する
- スーパーレシートから商品名と金額を抽出する
- 「合計」行を合計金額として認識する
- 日付を各種フォーマットで認識する
  - 2024年3月15日
  - 2024/03/15
  - R6.3.15（令和）
  - 24.3.15
- 1行に商品名と金額が並ぶパターンを認識する
- 税込/税抜表示に対応する（税込金額を使用）
- 値引き・割引行を処理する
```

**返却型**
```typescript
interface ParsedReceipt {
  merchantName?: string;
  receiptDate?: string;       // ISO date (YYYY-MM-DD)
  items: ParsedItem[];
  totalAmount?: number;
  rawText: string;
}

interface ParsedItem {
  name: string;
  amount: number;
}
```

---

### Unit 7-4: カテゴリ分類サービス

**対象ファイル**
- `src/lib/services/category-classifier.ts`

**テストファイル**
- `src/lib/services/__tests__/category-classifier.test.ts`

**テストケース**
```
- キーワードが完全一致するアイテムにカテゴリを割り当てる
- キーワードが部分一致するアイテムにカテゴリを割り当てる（前方一致）
- 複数キーワードが候補の場合は最長一致を優先する
- マッチしない場合はnullを返す
- 大文字小文字を無視してマッチする
```

**実装内容**
```typescript
export function classifyItems(
  items: ParsedItem[],
  keywords: Array<{ keyword: string; category_id: string }>
): Array<ParsedItem & { category_id: string | null }>
```

---

### Unit 7-5: LLMフォールバック分類

**対象ファイル**
- `src/lib/services/llm-classifier.ts`

**テストファイル**
- `src/lib/services/__tests__/llm-classifier.test.ts`（モック使用）

**テストケース**
```
- 未分類アイテムのリストをGemini APIに送り分類結果を返す
- 結果を category_keywords テーブルに保存する（学習）
- APIエラーの場合は 'その他' カテゴリに割り当てる
- APIキー未設定の場合はスキップして 'その他' を返す
```

**プロンプト（日本語）**
```
以下の商品名を家計簿カテゴリに分類してください。
カテゴリ: 食費, 日用品, 交通費, 住居費, 光熱費, 通信費, 医療費, 衣服, 娯楽, 教育, 交際費, その他

商品名リスト:
{items}

JSON形式で返答してください: [{"name": "...", "category": "..."}]
```

---

### Unit 7-6: レシートストレージ

**対象ファイル**
- `src/lib/services/receipt-storage.ts`

**テストケース**
```
- base64画像をSupabase Storageにアップロードし公開URLを返す
- ファイル名は receipts/{timestamp}_{uuid}.jpg 形式
- アップロード失敗時はエラーを投げる
```

---

### Unit 7-7: Receipt Server Actions

**対象ファイル**
- `src/app/actions/receipt-actions.ts`

**テストケース**
```
- processReceiptAction: 画像を受け取りOCR・パース・分類して結果を返す
- processReceiptAction: レシートレコードをDBに保存する
- saveReceiptItemsAction: 分類済みアイテムを明細として一括登録する
```

---

### Unit 7-8: スキャンUIコンポーネント

**対象ファイル**
- `src/components/scan/image-uploader.tsx`
- `src/components/scan/receipt-preview.tsx`
- `src/components/scan/ocr-result-editor.tsx`

**ImageUploaderテストケース**
```
- ファイル選択ボタンを表示する
- カメラキャプチャに対応する（accept="image/*", capture="environment"）
- ファイル選択後に画像プレビューを表示する
- 選択後にonSelectコールバックを呼ぶ
```

**OcrResultEditorテストケース**
```
- 抽出されたアイテム一覧を表示する
- 各アイテムの金額を編集できる
- 各アイテムのカテゴリをセレクトで変更できる
- アイテムを削除できる
- 「明細として登録」ボタンでsaveReceiptItemsActionを呼ぶ
- 日付を変更できる
```

---

### Unit 7-9: スキャンページ

**対象ファイル**
- `src/app/scan/page.tsx`

**テストケース**
```
- Step1: 画像アップロード表示
- Step2: OCR処理中にローディングスピナー表示
- Step3: OCR完了後にOcrResultEditorを表示
- エラー発生時にエラーメッセージを表示
- 保存完了後に月別ページにリダイレクト
```

## ファイル構成

```
src/
├── lib/
│   └── services/
│       ├── image-compressor.ts
│       ├── ocr-service.ts
│       ├── receipt-parser.ts
│       ├── category-classifier.ts
│       ├── llm-classifier.ts
│       ├── receipt-storage.ts
│       └── __tests__/
│           ├── image-compressor.test.ts
│           ├── ocr-service.test.ts
│           ├── receipt-parser.test.ts
│           ├── category-classifier.test.ts
│           ├── llm-classifier.test.ts
│           └── receipt-storage.test.ts
├── app/
│   ├── actions/
│   │   ├── receipt-actions.ts
│   │   └── __tests__/receipt-actions.test.ts
│   └── scan/
│       ├── page.tsx
│       └── loading.tsx
└── components/
    └── scan/
        ├── image-uploader.tsx
        ├── receipt-preview.tsx
        ├── ocr-result-editor.tsx
        └── __tests__/
            ├── image-uploader.test.tsx
            ├── receipt-preview.test.tsx
            └── ocr-result-editor.test.tsx
```

## TDDコマンド例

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

## 外部API依存関係

| API | 用途 | 無料枠 | 環境変数 |
|-----|------|--------|---------|
| Google Cloud Vision | OCR | 1,000件/月 | `GOOGLE_CLOUD_VISION_API_KEY` |
| Google Gemini Flash | カテゴリ分類（フォールバック） | 寛大な無料枠 | `GEMINI_API_KEY` |
| Supabase Storage | 画像保存 | 1GB | （Supabase設定から） |
