# DBスキーマ設計

## テーブル一覧

| テーブル | 用途 |
|---------|------|
| `categories` | カテゴリマスター |
| `category_keywords` | 自動分類用キーワード辞書 |
| `transactions` | 収支明細 |
| `receipts` | レシート画像・OCR結果 |
| `fixed_incomes` | 固定収入設定 |
| `fixed_expenses` | 固定費設定 |

---

## categories

```sql
CREATE TABLE categories (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name       text NOT NULL UNIQUE,
  icon       text,
  color      text,
  sort_order integer DEFAULT 0,
  created_at timestamptz DEFAULT now()
);
```

### シードデータ

| name | icon | color |
|------|------|-------|
| 食費 | 🍱 | #FF6B6B |
| 日用品 | 🧴 | #4ECDC4 |
| 交通費 | 🚃 | #45B7D1 |
| 住居費 | 🏠 | #96CEB4 |
| 光熱費 | 💡 | #FFEAA7 |
| 通信費 | 📱 | #DDA0DD |
| 医療費 | 💊 | #98D8C8 |
| 衣服 | 👕 | #F7DC6F |
| 娯楽 | 🎮 | #BB8FCE |
| 教育 | 📚 | #85C1E9 |
| 交際費 | 🍻 | #F0B27A |
| その他 | 📦 | #AEB6BF |

---

## category_keywords

```sql
CREATE TABLE category_keywords (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  keyword     text NOT NULL UNIQUE,
  category_id uuid NOT NULL REFERENCES categories(id) ON DELETE CASCADE
);

CREATE INDEX ON category_keywords(category_id);
```

### シードデータ（抜粋）

| keyword | category |
|---------|---------|
| 米, パン, 牛乳, 卵, 野菜, 肉, 魚, お弁当, おにぎり, ランチ, コーヒー, ビール | 食費 |
| シャンプー, 洗剤, ティッシュ, トイレットペーパー, 歯ブラシ | 日用品 |
| 電車, バス, タクシー, Suica, PASMO, ガソリン, 駐車場 | 交通費 |
| 家賃, 管理費, 駐車場代 | 住居費 |
| 電気, ガス, 水道, 電力 | 光熱費 |
| 携帯, スマホ, Wi-Fi, インターネット, Netflix, Spotify, Amazon Prime | 通信費 |
| 病院, 薬局, 薬, クリニック, 歯科 | 医療費 |
| 洋服, ユニクロ, しまむら, 靴, バッグ | 衣服 |
| ゲーム, 映画, 本, 漫画, コンサート, カラオケ | 娯楽 |
| 学費, 塾, 参考書, 資格 | 教育 |
| 飲み会, 居酒屋, プレゼント, 冠婚葬祭 | 交際費 |

---

## transactions

```sql
CREATE TABLE transactions (
  id                    uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  type                  text NOT NULL CHECK (type IN ('income', 'expense')),
  amount                integer NOT NULL CHECK (amount > 0),
  description           text NOT NULL,
  category_id           uuid REFERENCES categories(id) ON DELETE SET NULL,
  transaction_date      date NOT NULL,
  receipt_id            uuid REFERENCES receipts(id) ON DELETE SET NULL,
  source_fixed_income_id  uuid REFERENCES fixed_incomes(id) ON DELETE SET NULL,
  source_fixed_expense_id uuid REFERENCES fixed_expenses(id) ON DELETE SET NULL,
  created_at            timestamptz DEFAULT now()
);

CREATE INDEX ON transactions(transaction_date);
CREATE INDEX ON transactions(category_id);
CREATE INDEX ON transactions(type);
CREATE INDEX ON transactions(source_fixed_income_id);
CREATE INDEX ON transactions(source_fixed_expense_id);
```

**備考**
- `amount` は常に正の整数（円）
- `source_fixed_income_id` / `source_fixed_expense_id` は固定収入/固定費から自動生成された場合に設定（冪等チェック用）
- `category_id` は収入の場合 NULL 可

---

## receipts

```sql
CREATE TABLE receipts (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  image_url     text NOT NULL,
  merchant_name text,
  receipt_date  date,
  total_amount  integer,
  raw_ocr_text  text,
  created_at    timestamptz DEFAULT now()
);
```

---

## fixed_incomes

```sql
CREATE TABLE fixed_incomes (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name           text NOT NULL,
  amount         integer NOT NULL CHECK (amount > 0),
  start_date     date NOT NULL,
  end_date       date,
  day_of_month   integer NOT NULL CHECK (day_of_month BETWEEN 1 AND 31),
  is_active      boolean DEFAULT true,
  created_at     timestamptz DEFAULT now()
);
```

---

## fixed_expenses

```sql
CREATE TABLE fixed_expenses (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name           text NOT NULL,
  amount         integer NOT NULL CHECK (amount > 0),
  category_id    uuid REFERENCES categories(id) ON DELETE SET NULL,
  start_date     date NOT NULL,
  end_date       date,
  day_of_month   integer NOT NULL CHECK (day_of_month BETWEEN 1 AND 31),
  is_active      boolean DEFAULT true,
  created_at     timestamptz DEFAULT now()
);
```

---

## Supabase Storage

- バケット名: `receipts`
- 公開設定: public read
- 書き込み: service role key (サーバー側のみ)

---

## マイグレーションファイル構成

```
supabase/migrations/
├── 001_create_categories.sql
├── 002_create_category_keywords.sql
├── 003_create_receipts.sql
├── 004_create_fixed_incomes.sql
├── 005_create_fixed_expenses.sql
├── 006_create_transactions.sql
└── 007_seed_data.sql
```
