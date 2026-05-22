import { NextResponse } from "next/server";
import { verifyAndEnrichGames } from "@/utils/priceEngine";
import { GameItem } from "@/types/game";
import { getSteamHeaderUrl } from "@/utils/images";

const GENRE_TERMS: Record<string, string> = {
  action:     "action",
  rpg:        "RPG",
  horror:     "horror",
  indie:      "indie",
  shooter:    "shooter",
  strategy:   "strategy",
  simulation: "simulation",
  adventure:  "adventure",
  puzzle:     "puzzle",
  sports:     "sports",
  racing:     "racing",
  multiplayer:"multiplayer",
  openworld:  "open world",
  free:       "free to play",
};

export async function GET(
  req: Request,
  { params }: { params: Promise<{ genre: string }> }
) {
  const { genre } = await params;
  const count = parseInt(new URL(req.url).searchParams.get("count") ?? "16");
  const term  = GENRE_TERMS[genre] ?? genre;

  const url = new URL("https://store.steampowered.com/api/storesearch/");
  url.searchParams.set("term",  term);
  url.searchParams.set("count", String(Math.min(count + 10, 50)));
  url.searchParams.set("cc",    "LK");

  const res  = await fetch(url.toString(), { next: { revalidate: 600 } });
  const data = await res.json();
  const rawItems  = data.items ?? [];

  const mapped: GameItem[] = rawItems.map((g: any) => ({
    id: g.id,
    name: g.name,
    image: g.tiny_image || getSteamHeaderUrl(g.id),
    price: g.price ? { initial: g.price.initial, final: g.price.final } : undefined,
  }));

  const verified = await verifyAndEnrichGames(mapped);

  return NextResponse.json({ items: verified.slice(0, count) });
}
