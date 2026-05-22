import { NextResponse } from "next/server";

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

  return NextResponse.json({ featured, topSellers });
}
