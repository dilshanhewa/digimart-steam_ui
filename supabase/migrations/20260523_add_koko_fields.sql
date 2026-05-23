-- Alter orders table to support secure Koko BNPL gateway integration
ALTER TABLE orders ADD COLUMN IF NOT EXISTS payment_method text DEFAULT 'whatsapp';
ALTER TABLE orders ADD COLUMN IF NOT EXISTS payment_reference text;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS amount numeric;

-- Support guest checkouts by dropping the user_id not-null constraint
ALTER TABLE orders ALTER COLUMN user_id DROP NOT NULL;
