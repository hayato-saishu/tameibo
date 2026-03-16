-- Migration: 008_add_user_id_to_fixed_tables
-- Adds user_id to fixed_incomes and fixed_expenses for per-user data isolation.
-- Enables RLS on both tables so each user can only access their own records.

-- fixed_incomes
ALTER TABLE fixed_incomes
  ADD COLUMN IF NOT EXISTS user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE;

ALTER TABLE fixed_incomes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage their own fixed incomes"
  ON fixed_incomes
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

-- fixed_expenses
ALTER TABLE fixed_expenses
  ADD COLUMN IF NOT EXISTS user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE;

ALTER TABLE fixed_expenses ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage their own fixed expenses"
  ON fixed_expenses
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

COMMENT ON COLUMN fixed_incomes.user_id  IS 'Owner of this recurring income template';
COMMENT ON COLUMN fixed_expenses.user_id IS 'Owner of this recurring expense template';
