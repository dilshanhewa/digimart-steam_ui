import { connection } from "next/server";
import { Suspense } from "react";

import Link from "next/link";
import Navbar from "@/components/Navbar";
import SectionSlider from "@/components/SectionSlider";
import SectionRanked from "@/components/SectionRanked";
import LazyGenreSection from "@/components/LazyGenreSection";
import SpecialOffersHero, { FeaturedItem } from "@/components/SpecialOffersHero";
import Footer from "@/components/Footer";
import { GameItem } from "@/types/game";

import { getExchangeRate } from "@/utils/exchangeRate";
import { verifyAndEnrichGames } from "@/utils/priceEngine";
import { getSteamHeaderUrl } from "@/utils/images";

interface SearchItem {
  id: number; name: string; tiny_image: string;
  price?: { currency: string; initial: number; final: number };
  metascore?: string;
}

const normFeatured = (g: FeaturedItem): GameItem => ({
  id: g.id, name: g.name,
  image: g.large_capsule_image,
  price: { initial: g.original_price, final: g.final_price },
});
const normSearch = (g: SearchItem): GameItem => ({
  id: g.id, name: g.name,
  image: g.tiny_image || (g.id ? getSteamHeaderUrl(g.id) : ""),
  price: g.price ? { initial: g.price.initial, final: g.price.final } : undefined,
  metascore: g.metascore,
});

async function getData() {
  const [featuredRes, topSellersRes] = await Promise.all([
    fetch("https://store.steampowered.com/api/featuredcategories?cc=LK", { next: { revalidate: 300 } }),
    fetch("https://store.steampowered.com/api/storesearch/?term=&count=20&cc=LK&filters=topsellers", { next: { revalidate: 300 } }),
  ]);
  const featured   = await featuredRes.json();
  const topSellers = await topSellersRes.json();
  return { featured, topSellers };
}

async function HomeContent() {
  await connection();
  const [data, rate] = await Promise.all([
    getData(),
    getExchangeRate()
  ]);

  const { featured, topSellers } = data;

  const specialsRaw: FeaturedItem[] = (featured?.specials?.items ?? []).filter((g: FeaturedItem) => g.final_price > 0);
  const specialsMapped      = specialsRaw.map(normFeatured) as GameItem[];
  const newReleasesMapped   = (featured?.new_releases?.items ?? [])
    .filter((g: FeaturedItem) => g.final_price > 0)
    .map(normFeatured) as GameItem[];
  const featuredTopMapped   = (featured?.top_sellers?.items  ?? [])
    .filter((g: FeaturedItem) => g.final_price > 0)
    .map(normFeatured) as GameItem[];
  const searchTopMapped     = (topSellers?.items             ?? [])
    .filter((g: SearchItem) => g.price && g.price.final > 0)
    .map(normSearch)   as GameItem[];
  const topSellersAllMapped = [...featuredTopMapped, ...searchTopMapped]
    .filter((v, i, arr) => arr.findIndex(x => x.id === v.id) === i)
    .slice(0, 10);

  // Run through our Ultra Data Accuracy Verification Engine
  const [specials, newReleases, topSellersAll] = await Promise.all([
    verifyAndEnrichGames(specialsMapped, true),
    verifyAndEnrichGames(newReleasesMapped, true),
    verifyAndEnrichGames(topSellersAllMapped, true),
  ]);

  // Reconstruct Verified FeaturedItem[] for SpecialOffersHero
  const specialsRawVerified: FeaturedItem[] = specials.map(g => {
    const raw = specialsRaw.find(r => r.id === g.id)!;
    return {
      ...raw,
      large_capsule_image: g.image || raw.large_capsule_image,
      original_price: g.price?.initial ?? raw.original_price,
      final_price: g.price?.final ?? raw.final_price,
      discount_percent: g.price ? Math.round((1 - g.price.final / g.price.initial) * 100) : raw.discount_percent,
    };
  });

  return (
    <>
      {/* ── INTERACTIVE SPECIAL OFFERS HUD HERO ────────────────────────────── */}
      {specialsRawVerified.length > 0 && (
        <SpecialOffersHero specials={specialsRawVerified.slice(0, 5)} rate={rate} />
      )}


      <main className="max-w-7xl mx-auto px-4 py-10 space-y-16 relative z-10">

        {specials.length > 0 && (
          <SectionSlider title="SPECIAL OFFERS" emoji="🔥" accentClass="text-yellow-400" items={specials} rate={rate} />
        )}

        {topSellersAll.length > 0 && (
          <SectionRanked title="TOP SELLERS" emoji="⭐" accentClass="text-yellow-400" items={topSellersAll} rate={rate} genre="topsellers" />
        )}

        {newReleases.length > 0 && (
          <SectionSlider title="NEW RELEASES" emoji="✨" accentClass="text-yellow-400" items={newReleases} rate={rate} />
        )}

        <LazyGenreSection genre="action"     title="ACTION GAMES"        emoji="🎮" type="slider"    accentClass="text-yellow-400"  limit={14} rate={rate} />
        <LazyGenreSection genre="rpg"        title="ROLE PLAYING GAMES"  emoji="🧙" type="spotlight" accentClass="text-yellow-400"  limit={5}  rate={rate} />
        <LazyGenreSection genre="horror"     title="HORROR"              emoji="👻" type="slider"    accentClass="text-yellow-400"  limit={14} rate={rate} />
        <LazyGenreSection genre="indie"      title="INDIE GEMS"          emoji="💎" type="slider"    accentClass="text-yellow-400"  limit={14} rate={rate} />
        <LazyGenreSection genre="strategy"   title="STRATEGY"            emoji="♟️" type="spotlight" accentClass="text-yellow-400"  limit={5}  rate={rate} />

      </main>
    </>
  );
}

export default function HomePage() {
  return (
    <div className="min-h-screen" style={{backgroundColor:'#070709'}}>
      <Navbar />
      
      <Suspense fallback={
        <div className="flex-1 flex flex-col items-center justify-center min-h-[60vh] text-white/40" style={{fontFamily:"var(--font-bc)"}}>
          <div className="w-8 h-8 rounded-full border-2 border-orange-500/30 border-t-orange-500 animate-spin mb-4" />
          ESTABLISHING CONNECTION...
        </div>
      }>
        <HomeContent />
      </Suspense>

      <Footer />
    </div>
  );
}
