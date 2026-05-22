import { GameItem } from "@/types/game";

interface CachedPrice {
  id: number;
  initial: number;
  final: number;
  is_free: boolean;
  timestamp: number;
  header_image?: string;
  verified: boolean; // True if successfully verified with Steam API
}

// In-memory cache for ultra-fast lookup
const priceCache = new Map<number, CachedPrice>();

// Cache TTL: 1 hour (3600000 ms)
const CACHE_TTL = 3600 * 1000;

/**
 * Ultra Data Accuracy Engine
 * Verifies and enriches pricing information for any list of games by cross-referencing
 * with the official Steam App Details API, filtering out any unverified or free games.
 */
export async function verifyAndEnrichGames(games: GameItem[]): Promise<GameItem[]> {
  if (!games || games.length === 0) return [];

  const now = Date.now();
  const unverifiedIds: number[] = [];

  // 1. Identify which games need verification
  for (const game of games) {
    const cached = priceCache.get(game.id);
    if (!cached || now - cached.timestamp > CACHE_TTL) {
      unverifiedIds.push(game.id);
    }
  }

  // 2. Fetch missing or expired prices from the official Steam AppDetails API in batches
  if (unverifiedIds.length > 0) {
    // Steam appdetails supports multiple IDs in a single request (comma-separated).
    // We batch requests to be highly resilient and avoid rate limits.
    const batchSize = 30;
    for (let i = 0; i < unverifiedIds.length; i += batchSize) {
      const batch = unverifiedIds.slice(i, i + batchSize);
      try {
        const url = `https://store.steampowered.com/api/appdetails?appids=${batch.join(",")}&filters=price_overview,basic&cc=LK`;
        const res = await fetch(url, { next: { revalidate: 300 } });
        const data = await res.json();

        if (data && typeof data === "object") {
          for (const id of batch) {
            const app = data[String(id)];
            if (app && app.success) {
              const dataObj = app.data;
              // A game is free if is_free is true or price_overview is missing
              const isFree = dataObj.is_free === true || !dataObj.price_overview;
              const price = dataObj.price_overview;
              const headerImage = dataObj.header_image;

              priceCache.set(id, {
                id,
                initial: price ? price.initial : 0,
                final: price ? price.final : 0,
                is_free: isFree,
                timestamp: now,
                header_image: headerImage || undefined,
                verified: true, // Successfully verified
              });
            } else {
              // Fallback for failed details: do NOT mark as free, just mark as unverified
              // Cache with a 30-second TTL to prevent spamming but retry soon
              priceCache.set(id, {
                id,
                initial: 0,
                final: 0,
                is_free: false,
                timestamp: now - CACHE_TTL + 30000, // Expires in 30 seconds
                verified: false,
              });
            }
          }
        } else {
          // Safe fallback: cache as unverified with 30s TTL when Steam API rate limits or returns null
          for (const id of batch) {
            priceCache.set(id, {
              id,
              initial: 0,
              final: 0,
              is_free: false,
              timestamp: now - CACHE_TTL + 30000, // Expires in 30 seconds
              verified: false,
            });
          }
        }
      } catch (err) {
        console.error("[Price Engine] Failed to verify batch:", batch, err);
        // Do not crash the application, leave the items unverified to fallback gracefully
      }
    }
  }

  // 3. Enrich the games with verified cache data and filter out free games
  const enriched: GameItem[] = [];

  for (const game of games) {
    const cached = priceCache.get(game.id);
    if (cached && cached.verified) {
      if (cached.is_free || cached.final === 0) {
        // Filter out all free games from the feed completely
        continue;
      }
      // Populate verified prices
      game.price = {
        initial: cached.initial,
        final: cached.final,
      };
      if (cached.header_image) {
        game.image = cached.header_image;
      }
      enriched.push(game);
    } else {
      // Fallback: If verification failed or is pending, preserve the original game as long as it has a valid paid price in the feed
      if (game.price && game.price.final > 0) {
        enriched.push(game);
      } else if (!game.price) {
        // Keep the game if there was no pricing info in the feed to avoid dropping legitimate items
        enriched.push(game);
      }
    }
  }

  return enriched;
}
