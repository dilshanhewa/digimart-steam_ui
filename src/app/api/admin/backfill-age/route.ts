import { NextResponse } from "next/server";
import { verifyAdminRequest } from "@/utils/adminAuth";
import { supabaseAdmin } from "@/utils/supabase";

const BATCH = 5;       // concurrent Steam requests
const DELAY_MS = 400;  // pause between batches (respect rate limit)

function sleep(ms: number) {
  return new Promise(r => setTimeout(r, ms));
}

export const maxDuration = 300; // Vercel: allow up to 5 min

export async function POST(req: Request) {
  if (!await verifyAdminRequest(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // Fetch all product IDs that still have required_age = 0
  const { data: products, error } = await supabaseAdmin
    .from("products")
    .select("id")
    .eq("required_age", 0)
    .order("id", { ascending: true });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const ids = (products ?? []).map((p: { id: number }) => p.id);
  const total = ids.length;
  let updated = 0;
  let skipped = 0;
  let failed = 0;

  // Process in batches
  for (let i = 0; i < ids.length; i += BATCH) {
    const batch = ids.slice(i, i + BATCH);

    await Promise.all(batch.map(async (id: number) => {
      try {
        const res = await fetch(
          `https://store.steampowered.com/api/appdetails?appids=${id}&filters=basic&cc=LK`,
          { cache: "no-store" }
        );
        if (!res.ok) { failed++; return; }

        const data = await res.json();
        const app = data?.[String(id)];
        if (!app?.success) { skipped++; return; }

        const raw = app.data?.required_age ?? 0;
        const requiredAge = parseInt(String(raw)) || 0;

        // Only update if age is meaningful (>0) to avoid unnecessary writes
        if (requiredAge > 0) {
          await supabaseAdmin
            .from("products")
            .update({ required_age: requiredAge })
            .eq("id", id);
          updated++;
        } else {
          skipped++;
        }
      } catch {
        failed++;
      }
    }));

    if (i + BATCH < ids.length) await sleep(DELAY_MS);
  }

  return NextResponse.json({ total, updated, skipped, failed });
}
