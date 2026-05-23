import { supabaseAdmin } from "./supabase";

/**
 * Returns the subset of given product ids that admin has marked is_active=false.
 * Used by public-facing routes (featured, genre fallback, search fallback) to
 * strip hidden products out of Steam-sourced responses.
 */
export async function getHiddenIds(ids: number[]): Promise<Set<number>> {
  if (ids.length === 0) return new Set();
  const { data } = await supabaseAdmin
    .from("products")
    .select("id")
    .in("id", ids)
    .eq("is_active", false);
  return new Set((data ?? []).map((r: { id: number }) => r.id));
}

