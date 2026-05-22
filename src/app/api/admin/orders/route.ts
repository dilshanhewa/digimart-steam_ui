import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/utils/supabase";
import { verifyAdminRequest } from "@/utils/adminAuth";

export async function GET(req: Request) {
  if (!await verifyAdminRequest(req)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const sp = new URL(req.url).searchParams;
  const page = parseInt(sp.get("page") ?? "0");
  const status = sp.get("status") ?? "";
  const pageSize = 50;

  let query = supabaseAdmin
    .from("orders")
    .select("*", { count: "exact" })
    .order("created_at", { ascending: false });

  if (status) query = query.eq("status", status);

  query = query.range(page * pageSize, (page + 1) * pageSize - 1);

  const { data, count, error } = await query;
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json({ orders: data ?? [], total: count ?? 0, page, pageSize });
}
