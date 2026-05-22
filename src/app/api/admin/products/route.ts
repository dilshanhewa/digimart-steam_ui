import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/utils/supabase";
import { verifyAdminRequest } from "@/utils/adminAuth";

export async function GET(req: Request) {
  if (!await verifyAdminRequest(req)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const sp = new URL(req.url).searchParams;
  const page = parseInt(sp.get("page") ?? "0");
  const q = sp.get("q") ?? "";
  const activeFilter = sp.get("active") ?? "all";
  const pageSize = 50;

  let query = supabaseAdmin.from("products").select("*", { count: "exact" });

  if (q) query = query.ilike("name", `%${q}%`);
  if (activeFilter === "active") query = query.eq("is_active", true);
  if (activeFilter === "inactive") query = query.eq("is_active", false);

  query = query.order("name", { ascending: true }).range(page * pageSize, (page + 1) * pageSize - 1);

  const { data, count, error } = await query;
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json({ products: data ?? [], total: count ?? 0, page, pageSize });
}
