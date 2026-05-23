import { supabase } from "./supabase";

/**
 * Returns true if the given user_id is present in the `admins` table.
 * Admin membership lives in the database, not in env vars.
 */
export async function isUserAdmin(userId: string): Promise<boolean> {
  const { data, error } = await supabase
    .from("admins")
    .select("user_id")
    .eq("user_id", userId)
    .maybeSingle();

  if (error) {
    console.error("[isAdmin] check failed:", error);
    return false;
  }
  return !!data;
}
