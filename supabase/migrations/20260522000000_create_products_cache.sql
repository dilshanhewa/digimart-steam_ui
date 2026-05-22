-- Main Products Cache Table
CREATE TABLE IF NOT EXISTS public.products (
    id INT PRIMARY KEY,                       -- Matches official Steam App ID
    name VARCHAR(255) NOT NULL,
    image_url TEXT,                           -- Capsule or header image url
    initial_price_usd INT NOT NULL DEFAULT 0, -- Original price from Steam in cents USD
    final_price_usd INT NOT NULL DEFAULT 0,   -- Discounted/current price in cents USD
    discount_percent INT NOT NULL DEFAULT 0,
    is_free BOOLEAN NOT NULL DEFAULT false,
    platforms JSONB NOT NULL DEFAULT '{"windows": true, "mac": false, "linux": false}'::jsonb,
    metascore INT,
    genres TEXT[] NOT NULL DEFAULT '{}',       -- Array for fast filtering
    cached_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

-- Performance Indexes for Blazing-Fast Searching & Filtering
CREATE INDEX IF NOT EXISTS idx_products_cached_at ON public.products (cached_at);                  -- Tracking stale entries
CREATE INDEX IF NOT EXISTS idx_products_final_price ON public.products (final_price_usd);           -- Fast price sorting & filtering
CREATE INDEX IF NOT EXISTS idx_products_genres ON public.products USING gin (genres);              -- Fast genre tags array checks
CREATE INDEX IF NOT EXISTS idx_products_platforms ON public.products USING gin (platforms);        -- Fast platform key checks

-- Automatic updated_at trigger
CREATE OR REPLACE FUNCTION trigger_set_timestamp()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS set_timestamp ON public.products;
CREATE TRIGGER set_timestamp
BEFORE UPDATE ON public.products
FOR EACH ROW
EXECUTE FUNCTION trigger_set_timestamp();
