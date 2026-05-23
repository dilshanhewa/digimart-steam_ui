import { supabaseAdmin } from "./supabase";

/**
 * Accepts any request with a valid Supabase bearer token.
 * No admin role check — if you're signed in, you're in.
 */
export async function verifyAdminRequest(req: Request): Promise<boolean> {
  const auth = req.headers.get("authorization");
  if (!auth?.startsWith("Bearer ")) return false;
  const token = auth.slice(7);

  const { data: { user }, error } = await supabaseAdmin.auth.getUser(token);
  return !error && !!user;
}
