import { NextResponse } from "next/server";
import { verifyAndEnrichGames } from "@/utils/priceEngine";
import { GameItem } from "@/types/game";
import { getSteamHeaderUrl } from "@/utils/images";

const GENRE_LIST = [
  "action",
  "rpg",
  "adventure",
  "strategy",
  "simulation",
  "indie",
  "horror",
  "shooter",
  "puzzle",
  "racing",
  "sports",
  "multiplayer",
  "openworld",
];

const GENRE_TERMS: Record<string, string> = {
  action: "action", rpg: "RPG", adventure: "adventure", strategy: "strategy",
  simulation: "simulation", horror: "horror", shooter: "shooter", puzzle: "puzzle",
  sports: "sports", racing: "racing", indie: "indie", multiplayer: "multiplayer", openworld: "open world",
};

interface SteamGame {
  id: number; name: string; tiny_image: string;
  price?: { currency: string; initial: number; final: number };
  platforms?: { windows: boolean; mac: boolean; linux: boolean };
  metascore?: string;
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
  const page     = parseInt(sp.get("page") ?? "0");

  // 1. Construct concurrent Steam API endpoints
  const urls: { type: "featured" | "genre" | "query"; genreName?: string; url: string }[] = [];

  // Always fetch featured categories for the high-quality seed list
  urls.push({
    type: "featured",
    url: "https://store.steampowered.com/api/featuredcategories?cc=LK",
  });

  // Always fetch popular genres in parallel to build a rich in-memory catalog
  for (const g of GENRE_LIST) {
    const term = GENRE_TERMS[g] ?? g;
    urls.push({
      type: "genre",
      genreName: g,
      url: `https://store.steampowered.com/api/storesearch/?term=${encodeURIComponent(term)}&cc=LK`,
    });
  }

  // If there is an active search query "q", also fetch the custom Steam search results in parallel
  if (q) {
    urls.push({
      type: "query",
      url: `https://store.steampowered.com/api/storesearch/?term=${encodeURIComponent(q)}&cc=LK`,
    });
  }

  // 2. Execute parallel HTTP requests with revalidation/caching
  const responses = await Promise.all(
    urls.map(async (u) => {
      try {
        const res = await fetch(u.url, { next: { revalidate: 300 } });
        if (!res.ok) return { type: u.type, genreName: u.genreName, data: null };
        const data = await res.json();
        return { type: u.type, genreName: u.genreName, data };
      } catch (err) {
        console.error(`[Steam Fetch Error] Failed to fetch ${u.url}:`, err);
        return { type: u.type, genreName: u.genreName, data: null };
      }
    })
  );

  // 3. Aggregate unique games and track genre/category tags in-memory
  const gamesMap = new Map<number, SteamGame>();
  const gameTags = new Map<number, Set<string>>();

  for (const resp of responses) {
    if (!resp.data) continue;

    if (resp.type === "featured") {
      const feat = resp.data;
      const categories = [feat.specials?.items, feat.top_sellers?.items, feat.new_releases?.items];
      for (const list of categories) {
        if (Array.isArray(list)) {
          for (const item of list) {
            // Map FeaturedItem to SteamGame structure
            const g: SteamGame = {
              id: item.id,
              name: item.name,
              tiny_image: item.large_capsule_image ?? item.small_capsule_image,
              price: item.original_price !== undefined ? {
                currency: "USD",
                initial: item.original_price,
                final: item.final_price,
              } : undefined,
              platforms: item.windows_available !== undefined ? {
                windows: item.windows_available,
                mac: item.mac_available,
                linux: item.linux_available,
              } : undefined,
            };
            gamesMap.set(g.id, g);
          }
        }
      }
    } else if (resp.type === "genre" || resp.type === "query") {
      const itemsList = resp.data.items;
      if (Array.isArray(itemsList)) {
        for (const g of itemsList) {
          // Keep existing or add new
          if (!gamesMap.has(g.id)) {
            gamesMap.set(g.id, {
              id: g.id,
              name: g.name,
              tiny_image: g.tiny_image,
              price: g.price ? {
                currency: g.price.currency ?? "USD",
                initial: g.price.initial,
                final: g.price.final,
              } : undefined,
              platforms: g.platforms ? {
                windows: !!g.platforms.windows,
                mac: !!g.platforms.mac,
                linux: !!g.platforms.linux,
              } : undefined,
              metascore: g.metascore,
            });
          }

          // If this is a genre fetch, tag the game
          if (resp.type === "genre" && resp.genreName) {
            if (!gameTags.has(g.id)) {
              gameTags.set(g.id, new Set<string>());
            }
            gameTags.get(g.id)!.add(resp.genreName);
          }
        }
      }
    }
  }

  // Convert map to flat array
  let items = Array.from(gamesMap.values());

  // 4. Server-Side In-Memory Filtering (Stage 1: Text search & Genre tagging)
  // Text search filtering (case-insensitive substring)
  if (q) {
    const term = q.toLowerCase();
    items = items.filter((g) => g.name.toLowerCase().includes(term));
  }

  // Genre filtering (exact match on tagged sets)
  if (genre) {
    items = items.filter((g) => {
      const tags = gameTags.get(g.id);
      return tags && tags.has(genre);
    });
  }

  // Sale filtering (pre-filter on raw prices for efficiency)
  if (sale) {
    items = items.filter((g) => g.price && g.price.initial !== g.price.final);
  }

  // Platform filtering
  if (platforms.length > 0) {
    items = items.filter((g) =>
      platforms.every((p) => {
        const key = p === "win" ? "windows" : p === "mac" ? "mac" : "linux";
        return g.platforms?.[key as keyof typeof g.platforms];
      })
    );
  }

  // 5. Ultra Data Accuracy Price Engine Verification (Cross-referencing official details)
  const mappedForVerification: GameItem[] = items.map((g) => ({
    id: g.id,
    name: g.name,
    image: g.tiny_image || getSteamHeaderUrl(g.id),
    price: g.price ? { initial: g.price.initial, final: g.price.final } : undefined,
  }));

  const verifiedGames = await verifyAndEnrichGames(mappedForVerification);

  // Reconstruct list with verified prices, filtering out free items completely
  let finalItems: SteamGame[] = [];
  for (const verified of verifiedGames) {
    const orig = items.find((r) => r.id === verified.id);
    if (orig) {
      finalItems.push({
        ...orig,
        tiny_image: verified.image || orig.tiny_image || getSteamHeaderUrl(orig.id),
        price: verified.price ? {
          currency: orig.price?.currency ?? "USD",
          initial: verified.price.initial,
          final: verified.price.final,
        } : undefined,
      });
    }
  }

  // 6. Server-Side In-Memory Filtering (Stage 2: Price-dependent criteria)
  // Max price verification
  if (maxPrice && parseFloat(maxPrice) > 0) {
    const cap = parseFloat(maxPrice);
    finalItems = finalItems.filter((g) => !g.price || g.price.final / 100 <= cap);
  }

  // Min Metacritic score verification
  if (minScore > 0) {
    finalItems = finalItems.filter((g) => parseInt(g.metascore ?? "0") >= minScore);
  }

  // Verification sale-only check (double confirmation)
  if (sale) {
    finalItems = finalItems.filter((g) => g.price && g.price.initial !== g.price.final);
  }

  // 7. Sorting across the ENTIRE filtered pool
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
  // Default sorting (relevance/topsellers) keeps the original aggregated array order,
  // which naturally prioritizes featured categories first (Specials, Top Sellers) followed by popular genres.

  // 8. Paginate the verified and filtered catalog
  const pageSize = 24;
  const total    = finalItems.length;
  const paged    = finalItems.slice(page * pageSize, (page + 1) * pageSize);

  return NextResponse.json({ items: paged, total, page, pageSize });
}
