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
      {/* ── HERO ─────────────────────────────────────────────────────────────── */}
      <section style={{ position: 'relative', background: 'var(--surface-1)', borderBottom: '1px solid var(--border)', overflow: 'hidden', padding: '64px 32px 72px' }}>
        {/* Grid background */}
        <div style={{ position: 'absolute', inset: 0, backgroundImage: 'linear-gradient(var(--border) 1px, transparent 1px), linear-gradient(90deg, var(--border) 1px, transparent 1px)', backgroundSize: '48px 48px', maskImage: 'radial-gradient(ellipse 90% 90% at 50% 50%, black 20%, transparent 100%)', pointerEvents: 'none' }} />
        <div style={{ position: 'relative', zIndex: 1, maxWidth: '1320px', margin: '0 auto', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '64px', alignItems: 'center' }}>

          {/* LEFT — hero text */}
          <div>
            {/* Badge */}
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', padding: '5px 14px', background: 'rgba(223,37,49,0.15)', border: '1px solid rgba(223,37,49,0.25)', borderRadius: '20px', marginBottom: '20px' }}>
              <div style={{ width: '6px', height: '6px', borderRadius: '50%', background: 'var(--red)', animation: 'cp-blink 2s infinite' }} />
              <span style={{ fontSize: '11px', fontWeight: 600, color: 'var(--red)', letterSpacing: '0.1em', textTransform: 'uppercase' }}>LIVE NOW — STEAM SALE PRICES UPDATED</span>
            </div>

            {/* H1 */}
            <h1 style={{ fontFamily: 'var(--font-bc)', fontSize: 'clamp(44px,5.5vw,80px)', fontWeight: 700, lineHeight: 1.0, letterSpacing: '0.01em', marginBottom: '18px', color: 'var(--text)' }}>
              BUY PC GAMES IN<br />
              <strong style={{ color: 'var(--red)' }}>SRI LANKAN</strong><br />
              RUPEES
            </h1>

            {/* Subtitle */}
            <p style={{ fontSize: '16px', color: 'var(--muted)', lineHeight: 1.7, marginBottom: '32px', maxWidth: '460px' }}>
              Steam prices converted to LKR in real-time. Pay in 3 interest-free installments with Koko — <b style={{ color: 'var(--text)' }}>no credit card required.</b>
            </p>

            {/* Buttons */}
            <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
              <Link href="/shop" style={{ padding: '13px 28px', background: 'var(--red)', color: '#fff', border: 'none', borderRadius: '8px', fontSize: '14px', fontWeight: 600, cursor: 'pointer', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                Browse Store
              </Link>
              <a href="#how-it-works" style={{ padding: '13px 28px', background: 'var(--surface-3)', color: 'var(--text)', border: '1px solid var(--border)', borderRadius: '8px', fontSize: '14px', fontWeight: 500, cursor: 'pointer', textDecoration: 'none' }}>
                How it works →
              </a>
            </div>

            {/* Stats */}
            <div className="hero-stats">
              <div className="hstat"><div className="hstat-num">12<span>K+</span></div><div className="hstat-label">GAMES LISTED</div></div>
              <div className="hstat"><div className="hstat-num" style={{ color: 'var(--red)' }}>4.8<span>★</span></div><div className="hstat-label">AVG RATING</div></div>
              <div className="hstat"><div className="hstat-num">8<span>K+</span></div><div className="hstat-label">HAPPY BUYERS</div></div>
              <div className="hstat"><div className="hstat-num">24<span>/7</span></div><div className="hstat-label">SUPPORT</div></div>
            </div>
          </div>

          {/* RIGHT — SpecialOffersHero */}
          <div style={{ borderLeft: '1px solid var(--border)', paddingLeft: '32px' }}>
            {specialsRawVerified.length > 0 && (
              <SpecialOffersHero specials={specialsRawVerified.slice(0, 5)} rate={rate} />
            )}
          </div>
        </div>
      </section>

      <main className="page-wrap py-10 space-y-16 relative z-10">

        {specials.length > 0 && (
          <SectionSlider title="SPECIAL OFFERS" emoji="🔥" accentClass="text-[#df2531]" items={specials} rate={rate} />
        )}

        {topSellersAll.length > 0 && (
          <SectionRanked title="TOP SELLERS" emoji="⭐" accentClass="text-[#df2531]" items={topSellersAll} rate={rate} genre="topsellers" />
        )}

        {newReleases.length > 0 && (
          <SectionSlider title="NEW RELEASES" emoji="✨" accentClass="text-[#df2531]" items={newReleases} rate={rate} />
        )}

        <LazyGenreSection genre="action"     title="ACTION GAMES"        emoji="🎮" type="slider"    accentClass="text-[#df2531]"  limit={14} rate={rate} />
        <LazyGenreSection genre="rpg"        title="ROLE PLAYING GAMES"  emoji="🧙" type="spotlight" accentClass="text-[#df2531]"  limit={5}  rate={rate} />
        <LazyGenreSection genre="horror"     title="HORROR"              emoji="👻" type="slider"    accentClass="text-[#df2531]"  limit={14} rate={rate} />
        <LazyGenreSection genre="indie"      title="INDIE GEMS"          emoji="💎" type="slider"    accentClass="text-[#df2531]"  limit={14} rate={rate} />
        <LazyGenreSection genre="strategy"   title="STRATEGY"            emoji="♟️" type="spotlight" accentClass="text-[#df2531]"  limit={5}  rate={rate} />

      </main>
    </>
  );
}

export default function HomePage() {
  return (
    <div className="min-h-screen" style={{backgroundColor:'#000000'}}>
      <Navbar />
      
      <Suspense fallback={
        <div className="flex-1 flex flex-col items-center justify-center min-h-[60vh] text-white/40" style={{fontFamily:"var(--font-bc)"}}>
          <div className="w-8 h-8 rounded-full border-2 border-[rgba(223,37,49,0.3)] border-t-[#df2531] animate-spin mb-4" />
          ESTABLISHING CONNECTION...
        </div>
      }>
        <HomeContent />
      </Suspense>

      <section id="how-it-works" className="how-section">
        <div className="how-inner">
          <h2 style={{ fontSize: '28px', fontWeight: 700, letterSpacing: '0.03em', color: 'var(--text)', marginBottom: '8px' }}>How GameVault Works</h2>
          <div className="how-steps">
            {([
              { n: '1', title: 'Browse & Select', text: 'Explore our full Steam catalogue. Filter by genre, platform, or price — all priced in LKR.' },
              { n: '2', title: 'Pay in LKR via Koko', text: 'Complete your purchase in Sri Lankan Rupees. Split into 3 interest-free installments — no USD card needed.' },
              { n: '3', title: 'Steam Friend Request', text: 'We send a friend request from our verified GameVault Steam account. Simply accept to begin delivery.' },
              { n: '4', title: 'Game Gifted to You', text: 'Once connected, we gift the game directly to your Steam library. No keys, no codes — straight to your account.' },
            ] as const).map(s => (
              <div key={s.n} className="step">
                <div className="step-num">{s.n}</div>
                <div className="step-title">{s.title}</div>
                <p className="step-text">{s.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
