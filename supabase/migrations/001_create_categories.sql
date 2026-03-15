-- Migration: 001_create_categories
-- Creates the category master table.

CREATE TABLE IF NOT EXISTS categories (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name       text NOT NULL UNIQUE,
  icon       text,
  color      text,
  sort_order integer DEFAULT 0,
  created_at timestamptz DEFAULT now()
);

COMMENT ON TABLE  categories            IS 'Category master for income and expense classification';
COMMENT ON COLUMN categories.name       IS 'Display name of the category (unique)';
COMMENT ON COLUMN categories.icon       IS 'Emoji icon representing the category';
COMMENT ON COLUMN categories.color      IS 'Hex color code used for UI display';
COMMENT ON COLUMN categories.sort_order IS 'Sort order for display in lists';
