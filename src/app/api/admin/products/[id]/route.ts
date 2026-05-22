import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/utils/supabase";
import { verifyAdminRequest } from "@/utils/adminAuth";

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!await verifyAdminRequest(req)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const body = await req.json();

  const { error } = await supabaseAdmin
    .from("products")
    .update({ is_active: body.is_active })
    .eq("id", parseInt(id));

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ success: true });
}
