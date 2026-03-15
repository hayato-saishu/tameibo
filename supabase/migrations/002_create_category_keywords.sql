-- Migration: 002_create_category_keywords
-- Keyword dictionary used for automatic transaction classification.
-- Depends on: 001_create_categories

CREATE TABLE IF NOT EXISTS category_keywords (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  keyword     text NOT NULL UNIQUE,
  category_id uuid NOT NULL REFERENCES categories(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS category_keywords_category_id_idx
  ON category_keywords(category_id);

COMMENT ON TABLE  category_keywords             IS 'Keyword dictionary for auto-classifying transactions';
COMMENT ON COLUMN category_keywords.keyword     IS 'Keyword string matched against transaction descriptions (unique)';
COMMENT ON COLUMN category_keywords.category_id IS 'The category assigned when keyword matches';
