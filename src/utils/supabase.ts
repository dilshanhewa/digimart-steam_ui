import { createClient, SupabaseClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

// Stub used when env vars aren't available at module load (e.g. Next.js
// "collect page data" build worker). Any method call returns an error result,
// preventing module-level throws while still surfacing the misconfiguration.
function makeStub(): SupabaseClient {
  const handler: ProxyHandler<() => unknown> = {
    get() {
      return new Proxy(() => {}, handler);
    },
    apply() {
      return Promise.resolve({ data: null, error: { message: "Supabase client not configured" } });
    },
  };
  return new Proxy(() => {}, handler) as unknown as SupabaseClient;
}

export const supabase: SupabaseClient = supabaseUrl && supabaseAnonKey
  ? createClient(supabaseUrl, supabaseAnonKey)
  : makeStub();

export const supabaseAdmin: SupabaseClient = supabaseUrl && supabaseServiceKey
  ? createClient(supabaseUrl, supabaseServiceKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    })
  : supabase;
