-- Migration: 005_create_fixed_expenses
-- Recurring expense settings (e.g. rent, subscriptions).
-- Depends on: 001_create_categories
-- Created before transactions so transactions can reference fixed_expenses.

CREATE TABLE IF NOT EXISTS fixed_expenses (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name         text NOT NULL,
  amount       integer NOT NULL CHECK (amount > 0),
  category_id  uuid REFERENCES categories(id) ON DELETE SET NULL,
  start_date   date NOT NULL,
  end_date     date,
  day_of_month integer NOT NULL CHECK (day_of_month BETWEEN 1 AND 31),
  is_active    boolean DEFAULT true,
  created_at   timestamptz DEFAULT now()
);

COMMENT ON TABLE  fixed_expenses               IS 'Recurring expense settings for automatic transaction generation';
COMMENT ON COLUMN fixed_expenses.name          IS 'Display name of the recurring expense';
COMMENT ON COLUMN fixed_expenses.amount        IS 'Amount in JPY (must be positive)';
COMMENT ON COLUMN fixed_expenses.category_id   IS 'Category for this expense (nullable)';
COMMENT ON COLUMN fixed_expenses.start_date    IS 'Date from which this expense becomes active';
COMMENT ON COLUMN fixed_expenses.end_date      IS 'Date after which this expense is no longer active (NULL = indefinite)';
COMMENT ON COLUMN fixed_expenses.day_of_month  IS 'Day of month the expense is paid (1-31)';
COMMENT ON COLUMN fixed_expenses.is_active     IS 'Whether this recurring expense is currently active';
