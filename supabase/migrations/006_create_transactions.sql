-- Migration: 006_create_transactions
-- Main income/expense ledger.
-- Depends on: 001_create_categories, 003_create_receipts,
--             004_create_fixed_incomes, 005_create_fixed_expenses

CREATE TABLE IF NOT EXISTS transactions (
  id                      uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  type                    text NOT NULL CHECK (type IN ('income', 'expense')),
  amount                  integer NOT NULL CHECK (amount > 0),
  description             text NOT NULL,
  category_id             uuid REFERENCES categories(id) ON DELETE SET NULL,
  transaction_date        date NOT NULL,
  receipt_id              uuid REFERENCES receipts(id) ON DELETE SET NULL,
  source_fixed_income_id  uuid REFERENCES fixed_incomes(id) ON DELETE SET NULL,
  source_fixed_expense_id uuid REFERENCES fixed_expenses(id) ON DELETE SET NULL,
  created_at              timestamptz DEFAULT now()
);

-- Indexes for common query patterns
CREATE INDEX IF NOT EXISTS transactions_transaction_date_idx
  ON transactions(transaction_date);

CREATE INDEX IF NOT EXISTS transactions_category_id_idx
  ON transactions(category_id);

CREATE INDEX IF NOT EXISTS transactions_type_idx
  ON transactions(type);

CREATE INDEX IF NOT EXISTS transactions_source_fixed_income_id_idx
  ON transactions(source_fixed_income_id);

CREATE INDEX IF NOT EXISTS transactions_source_fixed_expense_id_idx
  ON transactions(source_fixed_expense_id);

COMMENT ON TABLE  transactions                         IS 'Main income and expense ledger';
COMMENT ON COLUMN transactions.type                   IS 'income or expense';
COMMENT ON COLUMN transactions.amount                 IS 'Amount in JPY (must be positive, type determines sign)';
COMMENT ON COLUMN transactions.description            IS 'Human-readable description of the transaction';
COMMENT ON COLUMN transactions.category_id            IS 'Category (NULL allowed for income transactions)';
COMMENT ON COLUMN transactions.transaction_date       IS 'Date the transaction occurred';
COMMENT ON COLUMN transactions.receipt_id             IS 'Linked receipt if transaction came from a receipt scan';
COMMENT ON COLUMN transactions.source_fixed_income_id  IS 'Fixed income that generated this transaction (idempotency key)';
COMMENT ON COLUMN transactions.source_fixed_expense_id IS 'Fixed expense that generated this transaction (idempotency key)';
