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

interface SteamGame {
  id: number;
  name: string;
  tiny_image: string;
  price?: { currency: string; initial: number; final: number };
  platforms?: { windows: boolean; mac: boolean; linux: boolean };
  metascore?: string;
  source?: "DB" | "API";
}

export async function GET(req: Request) {
  const sp       = new URL(req.url).searchParams;
  const q        = sp.get("q") ?? "";
  const sort     = sp.get("sort") ?? "relevance";
  const sale     = sp.get("sale") === "1";
  const platforms= (sp.get("platforms") ?? "").split(",").filter(Boolean);  // ["win","mac","linux"]
  const maxPrice = sp.get("maxprice") ?? "";
  const minScore = parseInt(sp.get("minscore") ?? "0");
  const genre    = sp.get("genre") ?? "";
  const mature   = sp.get("mature") === "1";   // true = show ONLY 18+ games
  const page     = parseInt(sp.get("page") ?? "0");
  const pageSize = 24;

  let finalItems: SteamGame[] = [];
  let total = 0;

  // 1. Text Search Mode (q is active) - Hybrid Search Execution
  if (q) {
    console.log(`[Search API] Querying local database for text: "${q}"`);
    try {
      let dbQuery = supabase
        .from("products")
        .select("*")
        .ilike("name", `%${q}%`)
        .eq("is_free", false)
        .eq("is_active", true)
        .gt("final_price_usd", 0);

      if (genre) {
        const mappedGenre = GENRE_DB_MAPPING[genre] || genre;
        dbQuery = dbQuery.contains("genres", [mappedGenre]);
      }
      if (sale) {
        dbQuery = dbQuery.gt("discount_percent", 0);
      }
      if (minScore > 0) {
        dbQuery = dbQuery.gte("metascore", minScore);
      }
      if (maxPrice) {
        const capCents = Math.round(parseFloat(maxPrice) * 100);
        dbQuery = dbQuery.lte("final_price_usd", capCents);
      }
      if (platforms.includes("win")) dbQuery = dbQuery.eq("platforms->windows", true);
      if (platforms.includes("mac")) dbQuery = dbQuery.eq("platforms->mac", true);
      if (platforms.includes("linux")) dbQuery = dbQuery.eq("platforms->linux", true);
      if (mature) dbQuery = dbQuery.gte("required_age", 18);

      const { data: dbItems, error } = await dbQuery;

      if (!error && dbItems) {
        finalItems = dbItems.map((row) => ({
          id: row.id,
          name: row.name,
          tiny_image: row.image_url || getSteamHeaderUrl(row.id),
          price: {
            currency: "USD",
            initial: row.initial_price_usd,
            final: row.final_price_usd,
          },
          platforms: row.platforms || { windows: true, mac: false, linux: false },
          metascore: row.metascore ? String(row.metascore) : undefined,
          source: "DB",
        }));
      }
    } catch (err) {
      console.error("[Search API] Local text search query failed:", err);
    }

    // Dynamic Expansion: If local cache returns few results for q, query Steam storesearch and enrich it
    if (finalItems.length < 6) {
      console.log(`[Search API] Few local matches (${finalItems.length}) for "${q}". Fetching dynamic search fallback from Steam...`);
      try {
        const url = `https://store.steampowered.com/api/storesearch/?term=${encodeURIComponent(q)}&cc=LK`;
        const res = await fetch(url, { next: { revalidate: 300 } });
        if (res.ok) {
          const data = await res.json();
          const steamItems = data.items ?? [];

          const mappedForVerification: GameItem[] = steamItems.map((g: any) => ({
            id: g.id,
            name: g.name,
            image: g.tiny_image || getSteamHeaderUrl(g.id),
            price: g.price ? { initial: g.price.initial, final: g.price.final } : undefined,
          }));

          const verifiedGames = await verifyAndEnrichGames(mappedForVerification);

          // Fetch hidden (inactive) IDs to ensure they are never shown on storefront
          const verifiedIds = verifiedGames.map(g => g.id);
          const { getHiddenIds } = await import("@/utils/hiddenProducts");
          const hiddenIds = await getHiddenIds(verifiedIds);

          // Merge dynamic Steam results into local items
          for (const verified of verifiedGames) {
            // STRICT FILTER: Skip if explicitly disabled (inactive) in database
            if (hiddenIds.has(verified.id)) {
              console.log(`[Search API] Strictly filtered out disabled game ID: #${verified.id}`);
              continue;
            }

            if (!finalItems.some((x) => x.id === verified.id)) {
              const orig = steamItems.find((x: any) => x.id === verified.id);
              if (!verified.price || verified.price.final === 0) continue;
              finalItems.push({
                id: verified.id,
                name: verified.name,
                tiny_image: verified.image || getSteamHeaderUrl(verified.id),
                price: {
                  currency: "USD",
                  initial: verified.price.initial,
                  final: verified.price.final,
                },
                platforms: orig?.platforms ? {
                  windows: !!orig.platforms.windows,
                  mac: !!orig.platforms.mac,
                  linux: !!orig.platforms.linux,
                } : { windows: true, mac: false, linux: false },
                metascore: verified.metascore,
                source: verified.source || "DB",
              });
            }
          }
        }
      } catch (steamErr) {
        console.error("[Search API] Dynamic Steam search expansion failed:", steamErr);
      }
    }

    // Sort in-memory for the text search queries
    if (sort === "price_asc") {
      finalItems.sort((a, b) => (a.price?.final ?? 0) - (b.price?.final ?? 0));
    } else if (sort === "price_desc") {
      finalItems.sort((a, b) => (b.price?.final ?? 999999) - (a.price?.final ?? 999999));
    } else if (sort === "name") {
      finalItems.sort((a, b) => a.name.localeCompare(b.name));
    } else if (sort === "discount") {
      finalItems.sort((a, b) => {
        const da = a.price ? 1 - a.price.final / a.price.initial : 0;
        const db = b.price ? 1 - b.price.final / b.price.initial : 0;
        return db - da;
      });
    } else if (sort === "score") {
      finalItems.sort((a, b) => parseInt(b.metascore ?? "0") - parseInt(a.metascore ?? "0"));
    }

    total = finalItems.length;
    const paged = finalItems.slice(page * pageSize, (page + 1) * pageSize);

    return NextResponse.json({ items: paged, total, page, pageSize });
  }

  // 2. Directory Mode (No text query q) - Pure Postgres Caching Route
  console.log(`[Search API] Standard directory browsing mode. Executing Postgres query...`);
  try {
    let dbQuery = supabase
      .from("products")
      .select("*", { count: "exact" })
      .eq("is_free", false)
      .eq("is_active", true)
      .gt("final_price_usd", 0);

    // Apply Category/Genre filter
    if (genre) {
      const mappedGenre = GENRE_DB_MAPPING[genre] || genre;
      dbQuery = dbQuery.contains("genres", [mappedGenre]);
    }

    // Apply Sale filter
    if (sale) {
      dbQuery = dbQuery.gt("discount_percent", 0);
    }

    // Apply Platforms filter
    if (platforms.includes("win")) dbQuery = dbQuery.eq("platforms->windows", true);
    if (platforms.includes("mac")) dbQuery = dbQuery.eq("platforms->mac", true);
    if (platforms.includes("linux")) dbQuery = dbQuery.eq("platforms->linux", true);

    // Apply Metacritic filter
    if (minScore > 0) {
      dbQuery = dbQuery.gte("metascore", minScore);
    }

    // Apply Max Price filter
    if (maxPrice) {
      const capCents = Math.round(parseFloat(maxPrice) * 100);
      dbQuery = dbQuery.lte("final_price_usd", capCents);
    }

    // Apply 18+ / Mature filter
    if (mature) {
      dbQuery = dbQuery.gte("required_age", 18);
    }

    // Apply Sorting
    if (sort === "price_asc") {
      dbQuery = dbQuery.order("final_price_usd", { ascending: true });
    } else if (sort === "price_desc") {
      dbQuery = dbQuery.order("final_price_usd", { ascending: false });
    } else if (sort === "name") {
      dbQuery = dbQuery.order("name", { ascending: true });
    } else if (sort === "discount") {
      dbQuery = dbQuery.order("discount_percent", { ascending: false });
    } else if (sort === "score") {
      dbQuery = dbQuery.order("metascore", { ascending: false, nullsFirst: false });
    } else {
      // Default: Metascore descending, then ID descending
      dbQuery = dbQuery
        .order("metascore", { ascending: false, nullsFirst: false })
        .order("id", { ascending: false });
    }

    // Apply Pagination
    dbQuery = dbQuery.range(page * pageSize, (page + 1) * pageSize - 1);

    const { data: dbItems, count: dbCount, error } = await dbQuery;

    if (error) {
      throw error;
    }

    const items: SteamGame[] = (dbItems ?? []).map((row) => ({
      id: row.id,
      name: row.name,
      tiny_image: row.image_url || getSteamHeaderUrl(row.id),
      price: {
        currency: "USD",
        initial: row.initial_price_usd,
        final: row.final_price_usd,
      },
      platforms: row.platforms || { windows: true, mac: false, linux: false },
      metascore: row.metascore ? String(row.metascore) : undefined,
      source: "DB",
    }));

    total = dbCount ?? items.length;
    console.log(`[Search API] Loaded ${items.length} of ${total} games directly from Supabase products cache.`);

    return NextResponse.json({ items, total, page, pageSize });
  } catch (err) {
    console.error("[Search API] Direct cache query failed, executing emergency fallback...", err);
    return NextResponse.json({ items: [], total: 0, page, pageSize });
  }
}
