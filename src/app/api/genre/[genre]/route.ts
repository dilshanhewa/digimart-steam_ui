import { NextResponse } from "next/server";
import { verifyAndEnrichGames } from "@/utils/priceEngine";
import { GameItem } from "@/types/game";
import { getSteamHeaderUrl } from "@/utils/images";
import { supabase } from "@/utils/supabase";

const GENRE_DB_MAPPING: Record<string, string> = {
  action: "Action",
  rpg: "RPG",
  adventure: "Adventure",
  strategy: "Strategy",
  simulation: "Simulation",
  indie: "Indie",
  horror: "Horror",
  shooter: "Shooter",
  puzzle: "Puzzle",
  sports: "Sports",
  racing: "Racing",
  multiplayer: "Massively Multiplayer",
  openworld: "Adventure",
};

const GENRE_TERMS: Record<string, string> = {
  action: "action",
  rpg: "RPG",
  horror: "horror",
  indie: "indie",
  shooter: "shooter",
  strategy: "strategy",
  simulation: "simulation",
  adventure: "adventure",
  puzzle: "puzzle",
  sports: "sports",
  racing: "racing",
  multiplayer: "multiplayer",
  openworld: "open world",
  free: "free to play",
};

export async function GET(
  req: Request,
  { params }: { params: Promise<{ genre: string }> }
) {
  const { genre } = await params;
  const count = parseInt(new URL(req.url).searchParams.get("count") ?? "16");

  // 1. Try to query Supabase Database Cache first
  const dbGenre = GENRE_DB_MAPPING[genre] || genre;
  try {
    const { data: dbItems, error } = await supabase
      .from("products")
      .select("*")
      .contains("genres", [dbGenre])
      .eq("is_free", false)
      .eq("is_active", true)
      .gt("final_price_usd", 0)
      .order("metascore", { ascending: false, nullsFirst: false })
      .limit(count);

    if (!error && dbItems && dbItems.length >= 4) {
      const mapped: GameItem[] = dbItems
        .filter((row) => !row.is_free && row.final_price_usd > 0)
        .map((row) => ({
          id: row.id,
          name: row.name,
          image: row.image_url || getSteamHeaderUrl(row.id),
          price: {
            initial: row.initial_price_usd,
            final: row.final_price_usd,
          },
          metascore: row.metascore ? String(row.metascore) : undefined,
          source: "DB",
        }));
      console.log(`[Genre API] Loaded ${mapped.length} games for genre '${genre}' directly from Supabase Cache.`);
      return NextResponse.json({ items: mapped });
    }
  } catch (dbErr) {
    console.error(`[Genre API] Failed to query Supabase for genre ${genre}:`, dbErr);
  }

  // 2. Fallback to Steam API if DB cache misses or returns thin results
  console.log(`[Genre API] Cache miss or thin results for genre '${genre}'. Falling back to Steam API...`);
  const term = GENRE_TERMS[genre] ?? genre;
  const url = new URL("https://store.steampowered.com/api/storesearch/");
  url.searchParams.set("term", term);
  url.searchParams.set("count", String(Math.min(count + 10, 50)));
  url.searchParams.set("cc", "LK");

  try {
    const res = await fetch(url.toString(), { next: { revalidate: 600 } });
    const data = await res.json();
    const rawItems = data.items ?? [];

    const mapped: GameItem[] = rawItems.map((g: any) => ({
      id: g.id,
      name: g.name,
      image: g.tiny_image || getSteamHeaderUrl(g.id),
      price: g.price ? { initial: g.price.initial, final: g.price.final } : undefined,
    }));

    const verified = await verifyAndEnrichGames(mapped);

    // Fetch hidden (inactive) IDs to ensure they are never shown on storefront fallback
    const verifiedIds = verified.map(g => g.id);
    const { getHiddenIds } = await import("@/utils/hiddenProducts");
    const hiddenIds = await getHiddenIds(verifiedIds);
    const activeVerified = verified.filter(g => !hiddenIds.has(g.id));

    return NextResponse.json({ items: activeVerified.slice(0, count) });
  } catch (err) {
    console.error(`[Genre API] Steam fallback failed for genre ${genre}:`, err);
    return NextResponse.json({ items: [] });
  }
}

