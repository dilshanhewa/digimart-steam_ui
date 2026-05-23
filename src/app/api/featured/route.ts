import { NextResponse } from "next/server";
import { supabase } from "@/utils/supabase";

export async function GET() {
  const [featuredRes, topSellersRes] = await Promise.all([
    fetch("https://store.steampowered.com/api/featuredcategories?cc=LK", {
      next: { revalidate: 300 },
    }),
    fetch(
      "https://store.steampowered.com/api/storesearch/?term=&count=20&cc=LK&filters=topsellers",
      { next: { revalidate: 300 } }
    ),
  ]);

  const featured = await featuredRes.json();
  const topSellers = await topSellersRes.json();

  // Collect every id Steam returned so we can ask the DB which ones admin has hidden.
  const ids = new Set<number>();
  const collect = (arr: unknown) => {
    if (!Array.isArray(arr)) return;
    for (const it of arr) {
      const id = (it as { id?: number }).id;
      if (typeof id === "number") ids.add(id);
    }
  };
  if (featured && typeof featured === "object") {
    for (const key of Object.keys(featured)) {
      const cat = (featured as Record<string, unknown>)[key];
      if (cat && typeof cat === "object" && "items" in cat) {
        collect((cat as { items?: unknown[] }).items);
      }
    }
  }
  collect(topSellers?.items);

  const hidden = new Set<number>();
  if (ids.size > 0) {
    const { data } = await supabase
      .from("products")
      .select("id")
      .in("id", [...ids])
      .eq("is_active", false);
    for (const row of data ?? []) hidden.add(row.id);
  }

  if (hidden.size > 0) {
    if (featured && typeof featured === "object") {
      for (const key of Object.keys(featured)) {
        const cat = (featured as Record<string, unknown>)[key];
        if (cat && typeof cat === "object" && "items" in cat) {
          const c = cat as { items?: { id?: number }[] };
          if (Array.isArray(c.items)) c.items = c.items.filter(it => typeof it.id !== "number" || !hidden.has(it.id));
        }
      }
    }
    if (Array.isArray(topSellers?.items)) {
      topSellers.items = topSellers.items.filter((it: { id?: number }) => typeof it.id !== "number" || !hidden.has(it.id));
    }
  }

  return NextResponse.json({ featured, topSellers });
}
