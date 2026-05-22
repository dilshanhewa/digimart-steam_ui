import { supabaseAdmin } from "./supabase";

export async function verifyAdminRequest(req: Request): Promise<boolean> {
  const auth = req.headers.get("authorization");
  if (!auth?.startsWith("Bearer ")) return false;
  const token = auth.slice(7);
  const { data: { user }, error } = await supabaseAdmin.auth.getUser(token);
  if (error || !user) return false;
  return user.email === process.env.ADMIN_EMAIL;
}
