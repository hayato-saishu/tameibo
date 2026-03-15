# セットアップ・デプロイ手順

## 1. 必要なアカウント

- [Supabase](https://supabase.com) - DB・Storage（無料）
- [Vercel](https://vercel.com) - ホスティング（無料）
- [Google Cloud](https://console.cloud.google.com) - Vision API（月1,000件無料）
- [Google AI Studio](https://aistudio.google.com) - Gemini API（無料枠あり）

---

## 2. Supabaseプロジェクト作成

1. Supabaseにログイン → 「New project」
2. プロジェクト名: `tameibo`、リージョン: `Northeast Asia (Tokyo)`
3. DBパスワードを設定（メモしておく）
4. 作成完了後、Settings → API から以下をコピー:
   - `Project URL` → `NEXT_PUBLIC_SUPABASE_URL`
   - `anon public` → `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `service_role` → `SUPABASE_SERVICE_ROLE_KEY`

### Storage バケット作成

1. Supabase ダッシュボード → Storage → 「New bucket」
2. バケット名: `receipts`
3. 「Public bucket」にチェック

---

## 3. DBマイグレーション実行

```bash
# Supabase CLIをインストール
npm install -g supabase

# ローカルでログイン
supabase login

# プロジェクトをリンク
supabase link --project-ref <your-project-ref>

# マイグレーション実行
supabase db push
```

または Supabase ダッシュボードの SQL Editor で各ファイルの内容を手動実行。

---

## 4. Google Cloud Vision API 設定

1. [Google Cloud Console](https://console.cloud.google.com) → 新規プロジェクト作成
2. 「Cloud Vision API」を検索して有効化
3. 認証情報 → 「APIキーを作成」
4. APIキーの制限設定（推奨）:
   - アプリケーションの制限: HTTPリファラー（本番ドメインのみ許可）
   - APIの制限: Cloud Vision API のみ
5. コピーした APIキー → `GOOGLE_CLOUD_VISION_API_KEY`

---

## 5. Gemini API 設定

1. [Google AI Studio](https://aistudio.google.com) → 「Get API key」
2. コピーした APIキー → `GEMINI_API_KEY`

---

## 6. ローカル開発環境

```bash
# リポジトリをクローン/移動
cd C:/Git/tameibo

# 依存関係インストール
npm install

# 環境変数設定
cp .env.local.example .env.local
# .env.local を編集して各APIキーを設定

# 開発サーバー起動
npm run dev
# → http://localhost:3000
```

### .env.local

```env
NEXT_PUBLIC_SUPABASE_URL=https://xxxxxxxxxxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGci...
SUPABASE_SERVICE_ROLE_KEY=eyJhbGci...
GOOGLE_CLOUD_VISION_API_KEY=AIzaSy...
GEMINI_API_KEY=AIzaSy...
```

---

## 7. Vercelデプロイ

### 初回デプロイ

```bash
# Vercel CLIインストール
npm install -g vercel

# デプロイ（初回）
vercel

# 本番デプロイ
vercel --prod
```

またはGitHubリポジトリをVercelに連携して自動デプロイ（推奨）。

### 環境変数設定

Vercel ダッシュボード → プロジェクト → Settings → Environment Variables に以下を追加:

| 変数名 | 環境 |
|-------|------|
| `NEXT_PUBLIC_SUPABASE_URL` | Production, Preview |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Production, Preview |
| `SUPABASE_SERVICE_ROLE_KEY` | Production, Preview |
| `GOOGLE_CLOUD_VISION_API_KEY` | Production, Preview |
| `GEMINI_API_KEY` | Production, Preview |

---

## 8. 無料枠の制限

| サービス | 制限 | 備考 |
|---------|------|------|
| Supabase DB | 500MB | JPY整数のみ、余裕あり |
| Supabase Storage | 1GB | 画像圧縮で ~5,000枚 |
| Supabase API | 500K リクエスト/月 | 個人利用で問題なし |
| Vercel | 100GB帯域, 10s関数タイムアウト | 個人利用で問題なし |
| Google Vision | 1,000件/月 | 月30枚レシートなら十分 |
| Gemini Flash | 寛大な無料枠 | キャッシュで削減 |

---

## 9. プロジェクト初期化コマンド

```bash
cd C:/Git/tameibo

# Next.js 初期化
npx create-next-app@latest . --typescript --tailwind --eslint --app --src-dir --no-git

# 依存関係インストール
npm install @supabase/supabase-js @supabase/ssr recharts zod

# shadcn/ui 初期化
npx shadcn@latest init --defaults

# shadcn/ui コンポーネント追加
npx shadcn@latest add button card input select dialog table tabs badge separator

# テストライブラリ
npm install -D vitest @vitejs/plugin-react jsdom @testing-library/react @testing-library/jest-dom @testing-library/user-event

# 型定義
npm install -D @types/node
```
