import { GameItem } from "@/types/game";
import { supabase, supabaseAdmin } from "./supabase";
import { uploadSteamHeaderToStorage } from "./storageEngine";
import { cacheLife } from "next/cache";

async function getCachedTime(): Promise<number> {
  "use cache";
  cacheLife("minutes");
  return Date.now();
}


interface CachedPrice {
  id: number;
  name: string;
  initial: number;
  final: number;
  is_free: boolean;
  timestamp: number; // Layer 1 (in-memory) timestamp
  header_image?: string;
  verified: boolean;
  platforms?: { windows: boolean; mac: boolean; linux: boolean };
  genres?: string[];
  metascore?: number;
  source?: "DB" | "API";
  is_active?: boolean;
}

// Layer 1 Cache: In-memory cache for ultra-fast lookup (sub-1ms)
const priceCache = new Map<number, CachedPrice>();

// Layer 1 Cache TTL: 1 hour
const MEMORY_TTL = 3600 * 1000;

// Layer 2 Cache TTL (Database): 12 hours
const DATABASE_TTL_HOURS = 12;

/**
 * Ultra Data Accuracy & Caching Engine (Double-Layer: Memory + Supabase DB)
 * Verifies and enriches pricing information for any list of games by cross-referencing
 * with our Supabase Postgres cache, falling back to official Steam App Details API on cache miss.
 */
export async function verifyAndEnrichGames(games: GameItem[], saveToDb = false): Promise<GameItem[]> {
  if (!games || games.length === 0) return [];

  const now = await getCachedTime();
  const needDbResolve: number[] = [];
  const staleFallbacks = new Map<number, CachedPrice>();

  // Step 1: Check Layer 1 In-Memory Cache
  for (const game of games) {
    const cached = priceCache.get(game.id);
    if (!cached || now - cached.timestamp > MEMORY_TTL) {
      needDbResolve.push(game.id);
    }
  }

  // Step 2: Resolve missing/stale from Layer 2 (Supabase Postgres Cache)
  if (needDbResolve.length > 0) {
    try {
      const { data: dbRows, error } = await supabase
        .from("products")
        .select("*")
        .in("id", needDbResolve);

      if (!error && dbRows && dbRows.length > 0) {
        const dbCutoff = new Date(now - DATABASE_TTL_HOURS * 3600 * 1000);

        for (const row of dbRows) {
          const cachedAt = new Date(row.cached_at);
          const isFresh = cachedAt > dbCutoff || row.is_active === false;

          const cachedItem: CachedPrice = {
            id: row.id,
            name: row.name,
            initial: row.initial_price_usd,
            final: row.final_price_usd,
            is_free: row.is_free,
            header_image: row.image_url || undefined,
            verified: true,
            platforms: row.platforms || undefined,
            genres: row.genres || undefined,
            metascore: row.metascore || undefined,
            timestamp: now, // Promoted to fresh in memory
            source: "DB",
            is_active: row.is_active !== undefined ? row.is_active : true,
          };

          if (isFresh) {
            priceCache.set(row.id, cachedItem);
            // Remove from the list of games needing Steam fetch
            const idx = needDbResolve.indexOf(row.id);
            if (idx > -1) needDbResolve.splice(idx, 1);
          } else {
            // Keep in needDbResolve to fetch fresh details, but keep as fallback if Steam fails
            staleFallbacks.set(row.id, cachedItem);
          }
        }
      }
    } catch (err) {
      console.error("[Price Engine] Failed to query Supabase products cache:", err);
    }
  }

  // Step 3: Fetch missing or expired prices from official Steam API (Layer 3)
  if (needDbResolve.length > 0) {
    // Fetch in parallel batches of 5 to avoid rate-limiting and completely eliminate Steam's comma-separated multi-ID 400 error
    const concurrencyLimit = 5;
    for (let i = 0; i < needDbResolve.length; i += concurrencyLimit) {
      const batch = needDbResolve.slice(i, i + concurrencyLimit);

      await Promise.all(
        batch.map(async (id) => {
          const originalGame = games.find((g) => g.id === id);
          try {
            const url = `https://store.steampowered.com/api/appdetails?appids=${id}&filters=price_overview,basic,genres&cc=LK`;
            const res = await fetch(url, { next: { revalidate: 300 } });
            if (!res.ok) {
              throw new Error(`Steam API returned status ${res.status}`);
            }
            const data = await res.json();

            if (data && typeof data === "object") {
              const app = data[String(id)];

              if (app && app.success) {
                const dataObj = app.data;
                const isFree = dataObj.is_free === true || !dataObj.price_overview;
                const price = dataObj.price_overview;
                const headerImage = dataObj.header_image;
                const name = dataObj.name || originalGame?.name || "Unknown Game";

                const platforms = dataObj.platforms ? {
                  windows: !!dataObj.platforms.windows,
                  mac: !!dataObj.platforms.mac,
                  linux: !!dataObj.platforms.linux,
                } : { windows: true, mac: false, linux: false };

                const genres = Array.isArray(dataObj.genres)
                  ? dataObj.genres.map((g: any) => g.description)
                  : [];

                const metascore = dataObj.metacritic?.score
                  ? parseInt(dataObj.metacritic.score)
                  : undefined;

                const requiredAge = dataObj.required_age
                  ? parseInt(String(dataObj.required_age)) || 0
                  : 0;

                const cachedItem: CachedPrice = {
                  id,
                  name,
                  initial: price ? price.initial : 0,
                  final: price ? price.final : 0,
                  is_free: isFree,
                  header_image: headerImage || undefined,
                  verified: true,
                  platforms,
                  genres,
                  metascore,
                  timestamp: now,
                  source: saveToDb ? "DB" : "API",
                };

                // Update in-memory
                priceCache.set(id, cachedItem);

                 // Asynchronously upsert to Supabase (Layer 2 DB Cache) using service role only if saveToDb is enabled
                 if (saveToDb) {
                   (async () => {
                     try {
                       let finalImageUrl = headerImage || null;
                       if (headerImage) {
                         const cachedStorageUrl = await uploadSteamHeaderToStorage(id, headerImage);
                         if (cachedStorageUrl) {
                           finalImageUrl = cachedStorageUrl;
                           // Update in-memory cache with the new Supabase CDN URL
                           const memCached = priceCache.get(id);
                           if (memCached) {
                             memCached.header_image = finalImageUrl;
                             priceCache.set(id, memCached);
                           }
                         }
                       }
 
                       const { error } = await supabaseAdmin.from("products").upsert({
                         id,
                         name,
                         image_url: finalImageUrl,
                         initial_price_usd: price ? price.initial : 0,
                         final_price_usd: price ? price.final : 0,
                         discount_percent: price ? price.discount_percent : 0,
                         is_free: isFree,
                         platforms,
                         metascore: metascore || null,
                         genres,
                         required_age: requiredAge,
                         cached_at: new Date(now).toISOString()
                       });
                       if (error) {
                         console.warn(`[Supabase Cache Update Failed] appid ${id}:`, error.message);
                       }
                     } catch (dbErr: any) {
                       console.warn(`[Supabase Cache Update Error] appid ${id}:`, dbErr?.message || dbErr);
                     }
                   })();
                 }

              } else {
                // Steam details request failed for this app specifically
                const staleItem = staleFallbacks.get(id);
                if (staleItem) {
                  staleItem.timestamp = now - MEMORY_TTL + 300000; // Cache in memory for 5 mins as fallback grace
                  priceCache.set(id, staleItem);
                } else {
                  priceCache.set(id, {
                    id,
                    name: originalGame?.name || "Unknown Game",
                    initial: 0,
                    final: 0,
                    is_free: false,
                    timestamp: now - MEMORY_TTL + 30000,
                    verified: false,
                  });
                }
              }
            } else {
              // Empty or invalid response for this ID
              const staleItem = staleFallbacks.get(id);
              if (staleItem) {
                staleItem.timestamp = now - MEMORY_TTL + 300000;
                priceCache.set(id, staleItem);
              } else {
                priceCache.set(id, {
                  id,
                  name: originalGame?.name || "Unknown Game",
                  initial: 0,
                  final: 0,
                  is_free: false,
                  timestamp: now - MEMORY_TTL + 30000,
                  verified: false,
                });
              }
            }
          } catch (err: any) {
            console.error(`[Price Engine] Failed to verify appid ${id} via Steam API:`, err.message || err);
            // Resiliency fallback: use stale rows
            const staleItem = staleFallbacks.get(id);
            if (staleItem) {
              staleItem.timestamp = now - MEMORY_TTL + 300000;
              priceCache.set(id, staleItem);
            } else {
              priceCache.set(id, {
                id,
                name: originalGame?.name || "Unknown Game",
                initial: 0,
                final: 0,
                is_free: false,
                timestamp: now - MEMORY_TTL + 30000,
                verified: false,
              });
            }
          }
        })
      );

      // Add a tiny delay between batches to stay safe from rate limits
      if (i + concurrencyLimit < needDbResolve.length) {
        await new Promise((r) => setTimeout(r, 600));
      }
    }
  }


  // Step 4: Enrich the original list with verified prices, filtering out free items
  const enriched: GameItem[] = [];

  for (const game of games) {
    const cached = priceCache.get(game.id);
    if (cached && cached.verified) {
      if (cached.is_free || (cached.final === 0 && !cached.is_free) || cached.is_active === false) {
        // Filter out free, invalid items, or explicitly inactive games
        continue;
      }
      game.price = {
        initial: cached.initial,
        final: cached.final,
      };
      if (cached.header_image) {
        game.image = cached.header_image;
      }
      if (cached.metascore) {
        game.metascore = String(cached.metascore);
      }
      game.source = cached.source || "DB";
      enriched.push(game);
    } else {
      // Hard Fallback: only keep if it already has a confirmed non-zero price in the feed
      if (game.price && game.price.final > 0) {
        game.source = game.source || "API";
        enriched.push(game);
      }
    }
  }

  return enriched;
}

/**
 * Direct Live Lookup (Bypasses all cache) for checkout verification
 */
export async function fetchLiveSteamPrice(appId: number): Promise<{
  success: boolean;
  initial?: number;
  final?: number;
  name?: string;
  isFree?: boolean;
}> {
  try {
    const url = `https://store.steampowered.com/api/appdetails?appids=${appId}&filters=price_overview,basic&cc=LK`;
    const res = await fetch(url, { cache: "no-store" }); // Explicitly bypass HTTP caches
    const data = await res.json();

    if (data && data[String(appId)]?.success) {
      const details = data[String(appId)].data;
      const isFree = details.is_free === true || !details.price_overview;
      const price = details.price_overview;
      return {
        success: true,
        initial: price ? price.initial : 0,
        final: price ? price.final : 0,
        name: details.name,
        isFree,
      };
    }
  } catch (err) {
    console.error(`[Price Engine] Failed direct live lookup for appid ${appId}:`, err);
  }
  return { success: false };
}
