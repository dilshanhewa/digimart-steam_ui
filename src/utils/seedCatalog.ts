import { supabaseAdmin } from "./supabase";
import { getSteamHeaderUrl } from "./images";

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
  action: "action",
  rpg: "RPG",
  adventure: "adventure",
  strategy: "strategy",
  simulation: "simulation",
  horror: "horror",
  shooter: "shooter",
  puzzle: "puzzle",
  sports: "sports",
  racing: "racing",
  indie: "indie",
  multiplayer: "multiplayer",
  openworld: "open world",
};

interface SteamSearchResultItem {
  id: number;
  name: string;
  tiny_image: string;
  price?: {
    currency: string;
    initial: number;
    final: number;
  };
}

async function seed() {
  console.log("🚀 Starting Synchronous Hybrid Store Database Pre-Seeding...");
  const uniqueGames = new Map<number, { id: number; name: string }>();

  // 1. Fetch from Steam Featured Categories to seed high-quality premium games
  try {
    console.log("📥 Fetching Steam Featured Categories...");
    const res = await fetch("https://store.steampowered.com/api/featuredcategories?cc=LK");
    const featured = await res.json();
    const categories = [featured.specials?.items, featured.top_sellers?.items, featured.new_releases?.items];
    
    for (const list of categories) {
      if (Array.isArray(list)) {
        for (const item of list) {
          if (item && item.id) {
            uniqueGames.set(item.id, {
              id: item.id,
              name: item.name
            });
          }
        }
      }
    }
  } catch (err) {
    console.error("❌ Failed to fetch Steam Featured Categories:", err);
  }

  // 2. Fetch popular games for all major genres to build a robust inventory seed
  for (const genre of GENRE_LIST) {
    const term = GENRE_TERMS[genre] || genre;
    try {
      console.log(`📥 Fetching popular items for genre: ${genre.toUpperCase()}...`);
      const res = await fetch(`https://store.steampowered.com/api/storesearch/?term=${encodeURIComponent(term)}&cc=LK`);
      const data = await res.json();
      
      if (data && Array.isArray(data.items)) {
        for (const item of data.items as SteamSearchResultItem[]) {
          if (item && item.id && !uniqueGames.has(item.id)) {
            uniqueGames.set(item.id, {
              id: item.id,
              name: item.name
            });
          }
        }
      }
    } catch (err) {
      console.error(`❌ Failed to fetch items for genre ${genre}:`, err);
    }
  }

  const allGames = Array.from(uniqueGames.values());
  console.log(`📦 Identified ${allGames.length} unique games to fetch detailed metadata and seed to Supabase.`);

  let seededCount = 0;
  let skippedCount = 0;

  // Fetch individual game details in small parallel batches to stay within rate limits and avoid HTTP 400s
  const batchSize = 5;
  for (let i = 0; i < allGames.length; i += batchSize) {
    const batch = allGames.slice(i, i + batchSize);
    console.log(`🔄 Fetching details & writing batch ${Math.floor(i / batchSize) + 1} of ${Math.ceil(allGames.length / batchSize)} (${batch.length} games)...`);

    try {
      const dbUpserts: any[] = [];

      await Promise.all(
        batch.map(async (gameInfo) => {
          try {
            const url = `https://store.steampowered.com/api/appdetails?appids=${gameInfo.id}&filters=price_overview,basic,genres&cc=LK`;
            const res = await fetch(url);
            if (!res.ok) {
              skippedCount++;
              return;
            }
            const data = await res.json();

            if (data && typeof data === "object") {
              const app = data[String(gameInfo.id)];
              if (app && app.success) {
                const details = app.data;
                const isFree = details.is_free === true || !details.price_overview;
                
                if (isFree) {
                  skippedCount++;
                  return; // Exclude free-to-play games as per instructions
                }

                const price = details.price_overview;
                const headerImage = details.header_image || getSteamHeaderUrl(gameInfo.id);
                const platforms = details.platforms ? {
                  windows: !!details.platforms.windows,
                  mac: !!details.platforms.mac,
                  linux: !!details.platforms.linux,
                } : { windows: true, mac: false, linux: false };

                const genres = Array.isArray(details.genres) 
                  ? details.genres.map((g: any) => g.description)
                  : [];

                const metascore = details.metacritic?.score 
                  ? parseInt(details.metacritic.score)
                  : null;

                dbUpserts.push({
                  id: gameInfo.id,
                  name: details.name || gameInfo.name,
                  image_url: headerImage,
                  initial_price_usd: price ? price.initial : 0,
                  final_price_usd: price ? price.final : 0,
                  discount_percent: price ? price.discount_percent : 0,
                  is_free: false,
                  platforms,
                  metascore,
                  genres,
                  cached_at: new Date().toISOString()
                });
              } else {
                skippedCount++;
              }
            }
          } catch (err: any) {
            console.error(`❌ Failed details for appid ${gameInfo.id}:`, err.message || err);
            skippedCount++;
          }
        })
      );

      if (dbUpserts.length > 0) {
        const { error } = await supabaseAdmin.from("products").upsert(dbUpserts);
        if (error) {
          console.error("❌ Supabase upsert error:", error.message);
        } else {
          seededCount += dbUpserts.length;
          console.log(`   ✅ Cached ${dbUpserts.length} products to database.`);
        }
      }

      // Small throttling delay to avoid getting rate-limited by Steam
      await new Promise(r => setTimeout(r, 1000));
    } catch (err) {
      console.error(`❌ Failed batch starting at index ${i}:`, err);
    }
  }

  console.log("\n📊 Seeding Summary:");
  console.log(`✅ Successfully seeded and synchronized ${seededCount} premium paid games into Supabase.`);
  console.log(`ℹ️ Skipped or failed ${skippedCount} games (free, restricted, or rate-limited).`);
}

seed().catch(err => {
  console.error("Fatal seeding failure:", err);
});
