-- Admin RLS policies — run in Supabase SQL editor

-- Products: allow admin to update (toggle is_active, etc.)
CREATE POLICY IF NOT EXISTS admin_update_products ON products
  FOR UPDATE TO authenticated
  USING  ((auth.jwt() ->> 'email') = 'admin@gamevaultlk.com')
  WITH CHECK ((auth.jwt() ->> 'email') = 'admin@gamevaultlk.com');

-- Orders: allow admin to read ALL orders (not just own)
CREATE POLICY IF NOT EXISTS admin_select_all_orders ON orders
  FOR SELECT TO authenticated
  USING ((auth.jwt() ->> 'email') = 'admin@gamevaultlk.com');

-- Orders: allow admin to update any order status
CREATE POLICY IF NOT EXISTS admin_update_all_orders ON orders
  FOR UPDATE TO authenticated
  USING  ((auth.jwt() ->> 'email') = 'admin@gamevaultlk.com')
  WITH CHECK ((auth.jwt() ->> 'email') = 'admin@gamevaultlk.com');
