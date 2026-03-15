-- Migration: 003_create_receipts
-- Receipt images and OCR result storage.
-- Created before transactions so transactions can reference receipts.

CREATE TABLE IF NOT EXISTS receipts (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  image_url     text NOT NULL,
  merchant_name text,
  receipt_date  date,
  total_amount  integer,
  raw_ocr_text  text,
  created_at    timestamptz DEFAULT now()
);

COMMENT ON TABLE  receipts              IS 'Receipt images and their OCR-parsed results';
COMMENT ON COLUMN receipts.image_url    IS 'Supabase Storage public URL for the receipt image';
COMMENT ON COLUMN receipts.merchant_name IS 'Store or merchant name extracted from OCR';
COMMENT ON COLUMN receipts.receipt_date  IS 'Date printed on the receipt';
COMMENT ON COLUMN receipts.total_amount  IS 'Total amount in JPY extracted from OCR';
COMMENT ON COLUMN receipts.raw_ocr_text  IS 'Full raw text from OCR processing';
