-- Add required_age column for 18+ content filtering
ALTER TABLE public.products
  ADD COLUMN IF NOT EXISTS required_age INT NOT NULL DEFAULT 0;

CREATE INDEX IF NOT EXISTS idx_products_required_age ON public.products (required_age);
