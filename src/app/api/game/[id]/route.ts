import { NextResponse } from "next/server";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  // Two separate fetches for appdetails:
  //  - Full static data: cached 1 hour
  //  - Price only: cached 5 min (always near-fresh)
  const [gameRes, priceRes, playersRes, reviewsRes, newsRes, achievementsRes] =
    await Promise.allSettled([
      fetch(`https://store.steampowered.com/api/appdetails?appids=${id}&cc=LK`, {
        next: { revalidate: 3600 },
      }),
      fetch(
        `https://store.steampowered.com/api/appdetails?appids=${id}&cc=LK&filters=price_overview`,
        { next: { revalidate: 300 } }
      ),
      fetch(
        `https://api.steampowered.com/ISteamUserStats/GetNumberOfCurrentPlayers/v1/?appid=${id}`,
        { next: { revalidate: 60 } }
      ),
      fetch(
        `https://store.steampowered.com/appreviews/${id}?json=1&filter=recent&num_per_page=10&language=english`,
        { next: { revalidate: 600 } }
      ),
      fetch(
        `https://api.steampowered.com/ISteamNews/GetNewsForApp/v2/?appid=${id}&count=5&maxlength=400`,
        { next: { revalidate: 600 } }
      ),
      fetch(
        `https://api.steampowered.com/ISteamUserStats/GetGlobalAchievementPercentagesForApp/v2/?gameid=${id}`,
        { next: { revalidate: 86400 } }
      ),
    ]);

  const gameData       = gameRes.status === "fulfilled"       ? await gameRes.value.json()       : null;
  const priceData      = priceRes.status === "fulfilled"      ? await priceRes.value.json()      : null;
  const playersData    = playersRes.status === "fulfilled"    ? await playersRes.value.json()    : null;
  const reviewsData    = reviewsRes.status === "fulfilled"    ? await reviewsRes.value.json()    : null;
  const newsData       = newsRes.status === "fulfilled"       ? await newsRes.value.json()       : null;
  const achievementsData = achievementsRes.status === "fulfilled" ? await achievementsRes.value.json() : null;

  const game = gameData?.[id]?.data ?? null;

  // Override price from the fresh price-only fetch
  const freshPrice = priceData?.[id]?.data?.price_overview ?? null;
  if (game && freshPrice) game.price_overview = freshPrice;

  const rawAchievements: { name: string; percent: string | number }[] =
    achievementsData?.achievementpercentages?.achievements ?? [];

  return NextResponse.json({
    game,
    playerCount:  playersData?.response?.player_count ?? null,
    reviews:      reviewsData ?? null,
    news:         newsData?.appnews?.newsitems ?? [],
    achievements: rawAchievements.map((a) => ({
      name:    a.name,
      percent: parseFloat(String(a.percent)),
    })),
  });
}
