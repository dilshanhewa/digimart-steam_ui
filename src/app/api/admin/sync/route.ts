import { NextResponse } from "next/server";
import { verifyAdminRequest } from "@/utils/adminAuth";
import { verifyAndEnrichGames } from "@/utils/priceEngine";
import { GameItem } from "@/types/game";
import { getSteamHeaderUrl } from "@/utils/images";

export async function POST(req: Request) {
  if (!await verifyAdminRequest(req)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const res = await fetch("https://store.steampowered.com/api/featuredcategories?cc=LK", { cache: "no-store" });
  if (!res.ok) return NextResponse.json({ error: "Steam API unavailable" }, { status: 502 });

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
  return NextResponse.json({ synced: verified.length, total: items.length });
}
