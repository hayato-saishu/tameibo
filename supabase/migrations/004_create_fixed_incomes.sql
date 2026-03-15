-- Migration: 004_create_fixed_incomes
-- Recurring income settings (e.g. salary, side income).
-- Created before transactions so transactions can reference fixed_incomes.

CREATE TABLE IF NOT EXISTS fixed_incomes (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name         text NOT NULL,
  amount       integer NOT NULL CHECK (amount > 0),
  start_date   date NOT NULL,
  end_date     date,
  day_of_month integer NOT NULL CHECK (day_of_month BETWEEN 1 AND 31),
  is_active    boolean DEFAULT true,
  created_at   timestamptz DEFAULT now()
);

COMMENT ON TABLE  fixed_incomes               IS 'Recurring income settings for automatic transaction generation';
COMMENT ON COLUMN fixed_incomes.name          IS 'Display name of the recurring income';
COMMENT ON COLUMN fixed_incomes.amount        IS 'Amount in JPY (must be positive)';
COMMENT ON COLUMN fixed_incomes.start_date    IS 'Date from which this income becomes active';
COMMENT ON COLUMN fixed_incomes.end_date      IS 'Date after which this income is no longer active (NULL = indefinite)';
COMMENT ON COLUMN fixed_incomes.day_of_month  IS 'Day of month the income is received (1-31)';
COMMENT ON COLUMN fixed_incomes.is_active     IS 'Whether this recurring income is currently active';
