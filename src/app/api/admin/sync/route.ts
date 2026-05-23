import { NextResponse } from "next/server";
import { verifyAdminRequest } from "@/utils/adminAuth";
import { verifyAndEnrichGames } from "@/utils/priceEngine";
import { GameItem } from "@/types/game";
import { getSteamHeaderUrl } from "@/utils/images";
import { supabaseAdmin } from "@/utils/supabase";

export async function POST(req: Request) {
  if (!await verifyAdminRequest(req)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  // Start a sync_runs row (best-effort — won't block sync if table missing)
  const { data: runRow } = await supabaseAdmin
    .from("sync_runs")
    .insert({ source: "steam_featured", status: "running" })
    .select("id")
    .maybeSingle();
  const runId = runRow?.id ?? null;

  const finish = async (patch: Record<string, unknown>) => {
    if (runId == null) return;
    await supabaseAdmin.from("sync_runs").update({
      finished_at: new Date().toISOString(),
      ...patch,
    }).eq("id", runId);
  };

  try {
    const res = await fetch("https://store.steampowered.com/api/featuredcategories?cc=LK", { cache: "no-store" });
    if (!res.ok) {
      await finish({ status: "error", error_message: `Steam API returned ${res.status}` });
      return NextResponse.json({ error: "Steam API unavailable" }, { status: 502 });
    }

    const data = await res.json();
    const seen = new Set<number>();
    const items: GameItem[] = [];

    for (const cat of ["specials", "top_sellers", "new_releases", "coming_soon"]) {
      for (const g of data[cat]?.items ?? []) {
        if (!seen.has(g.id) && g.final_price > 0) {
          seen.add(g.id);
          items.push({
            id: g.id,
            name: g.name,
            image: g.large_capsule_image || getSteamHeaderUrl(g.id),
            price: { initial: g.original_price, final: g.final_price },
          });
        }
      }
    }

    const verified = await verifyAndEnrichGames(items);
    await finish({ status: "success", synced_count: verified.length, total_count: items.length });
    return NextResponse.json({ synced: verified.length, total: items.length });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    await finish({ status: "error", error_message: message });
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
