import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import VideoPlayer from "@/components/VideoPlayer";
import { Suspense } from "react";

export const unstable_instant = {
  prefetch: "static",
  samples: [
    { params: { id: "10" } }
  ]
};
import GameLogo from "@/components/GameLogo";
import HeroImage from "@/components/HeroImage";
import AddToCartButton from "@/components/AddToCartButton";
import BuyNowButton from "@/components/BuyNowButton";
import DescriptionLightbox from "@/components/DescriptionLightbox";
import LanguageBadge from "@/components/LanguageBadge";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getExchangeRate } from "@/utils/exchangeRate";
import { formatLKR, formatKokoInstallment, formatKokoTotal } from "@/utils/currency";
import { getSteamHeroUrl, getSteamLogoUrl } from "@/utils/images";
import { supabase } from "@/utils/supabase";
import type { Metadata } from "next";

export async function generateMetadata(
  { params }: { params: Promise<{ id: string }> }
): Promise<Metadata> {
  const { id } = await params;
  try {
    const { data: dbRow } = await supabase
      .from("products")
      .select("name")
      .eq("id", parseInt(id))
      .maybeSingle();

    if (dbRow?.name) {
      return {
        title: `${dbRow.name} - Buy Now | GameVault LK`,
        description: `Get ${dbRow.name} on GameVault LK. Enjoy premium interest-free installment payments with Koko BNPL.`,
      };
    }

    const res = await fetch(`https://store.steampowered.com/api/appdetails?appids=${id}&cc=LK`);
    if (res.ok) {
      const data = await res.json();
      const game = data?.[id]?.data;
      if (game) {
        return {
          title: `${game.name} - Buy Now | GameVault LK`,
          description: game.short_description || `Buy ${game.name} on GameVault LK. Enjoy premium interest-free installment payments with Koko BNPL.`,
        };
      }
    }
  } catch (err) {
    console.warn("Failed to generate metadata for game ID:", id, err);
  }
  return {
    title: "Game Details | GameVault LK",
  };
}

/* ── Types ───────────────────────────────────────────────────────────────── */
interface Screenshot { id: number; path_thumbnail: string; path_full: string }
interface Movie { id: number; name: string; thumbnail: string; webm?: { max: string }; mp4?: { max: string } }
interface Genre { id: string; description: string }
interface Category { id: number; description: string }
interface Achievement { name: string; path: string }

interface GameData {
  steam_appid: number; name: string;
  short_description: string; detailed_description: string; header_image: string;
  screenshots: Screenshot[]; movies: Movie[];
  genres: Genre[]; categories: Category[];
  developers: string[]; publishers: string[];
  release_date: { date: string };
  metacritic?: { score: number; url: string };
  is_free: boolean;
  price_overview?: { currency: string; initial: number; final: number; discount_percent: number; initial_formatted: string; final_formatted: string };
  platforms: { windows: boolean; mac: boolean; linux: boolean };
  achievements?: { total: number; highlighted: Achievement[] };
  supported_languages?: string;
}
interface ReviewSummary { num_reviews: number; review_score: number; review_score_desc: string; total_positive: number; total_negative: number; total_reviews: number }
interface Review { recommendationid: string; review: string; voted_up: boolean; votes_up: number; timestamp_created: number; author: { playtime_forever: number } }
interface NewsItem { gid: string; title: string; url: string; author: string; contents: string; date: number; feedlabel: string }
interface AchievementStat { name: string; percent: number }
interface PageData { game: GameData | null; playerCount: number | null; reviews: { query_summary: ReviewSummary; reviews: Review[] } | null; news: NewsItem[]; achievements: AchievementStat[] }

/* ── Helpers ─────────────────────────────────────────────────────────────── */
async function getGameData(id: string): Promise<PageData> {
  // Short-circuit hidden products (admin marked is_active = false).
  // If the row is missing entirely we let it through (Steam-only games not in our DB still render).
  try {
    const { data: dbRow } = await supabase
      .from("products")
      .select("is_active")
      .eq("id", parseInt(id))
      .maybeSingle();
    if (dbRow && dbRow.is_active === false) {
      return { game: null, playerCount: null, reviews: null, news: [], achievements: [] };
    }
  } catch {/* ignore — fall through to Steam fetch */}

  const [gameRes, priceRes, playersRes, reviewsRes, newsRes, achievementsRes] = await Promise.allSettled([
    fetch(`https://store.steampowered.com/api/appdetails?appids=${id}&cc=LK`, { next: { revalidate: 3600 } }),
    fetch(`https://store.steampowered.com/api/appdetails?appids=${id}&cc=LK&filters=price_overview`, { next: { revalidate: 300 } }),
    fetch(`https://api.steampowered.com/ISteamUserStats/GetNumberOfCurrentPlayers/v1/?appid=${id}`, { next: { revalidate: 60 } }),
    fetch(`https://store.steampowered.com/appreviews/${id}?json=1&filter=recent&num_per_page=10&language=english`, { next: { revalidate: 600 } }),
    fetch(`https://api.steampowered.com/ISteamNews/GetNewsForApp/v2/?appid=${id}&count=5&maxlength=400`, { next: { revalidate: 600 } }),
    fetch(`https://api.steampowered.com/ISteamUserStats/GetGlobalAchievementPercentagesForApp/v2/?gameid=${id}`, { next: { revalidate: 86400 } }),
  ]);

  let gameData         = gameRes.status         === "fulfilled" ? await gameRes.value.json()         : null;
  let priceData        = priceRes.status         === "fulfilled" ? await priceRes.value.json()        : null;
  const playersData      = playersRes.status       === "fulfilled" ? await playersRes.value.json()      : null;
  const reviewsData      = reviewsRes.status       === "fulfilled" ? await reviewsRes.value.json()      : null;
  const newsData         = newsRes.status          === "fulfilled" ? await newsRes.value.json()         : null;
  const achievementsData = achievementsRes.status  === "fulfilled" ? await achievementsRes.value.json() : null;

  // If the LK-region fetch returned success:false (regional restriction or temporary Steam issue),
  // fall back to a global fetch so the page still renders with USD pricing.
  if (!gameData?.[id]?.success) {
    try {
      const r = await fetch(`https://store.steampowered.com/api/appdetails?appids=${id}`, { next: { revalidate: 3600 } });
      const d = await r.json();
      if (d?.[id]?.success) gameData = d;
    } catch {}
  }
  if (!priceData?.[id]?.success) {
    try {
      const r = await fetch(`https://store.steampowered.com/api/appdetails?appids=${id}&filters=price_overview`, { next: { revalidate: 300 } });
      const d = await r.json();
      if (d?.[id]?.success) priceData = d;
    } catch {}
  }

  let game = gameData?.[id]?.data ?? null;
  const appIdNum = parseInt(id);

  if (!game) {
    try {
      const { data: dbRow } = await supabase
        .from("products")
        .select("*")
        .eq("id", appIdNum)
        .maybeSingle();

      if (dbRow && dbRow.is_active !== false) {
        game = {
          steam_appid: dbRow.id,
          name: dbRow.name,
          short_description: `Purchase ${dbRow.name} on GameVault LK. Enjoy premium interest-free installment payments with Koko BNPL.`,
          detailed_description: `<p>Purchase <strong>${dbRow.name}</strong> on GameVault LK. Enjoy premium interest-free installment payments with Koko BNPL.</p>`,
          header_image: dbRow.image_url || getSteamHeroUrl(dbRow.id),
          screenshots: [],
          movies: [],
          genres: (dbRow.genres || []).map((desc: string, i: number) => ({ id: String(i), description: desc })),
          categories: [],
          developers: ["Unknown"],
          publishers: ["Unknown"],
          release_date: { date: "Available Now" },
          metacritic: dbRow.metascore ? { score: dbRow.metascore, url: "" } : undefined,
          is_free: dbRow.is_free,
          price_overview: {
            currency: "USD",
            initial: dbRow.initial_price_usd,
            final: dbRow.final_price_usd,
            discount_percent: dbRow.discount_percent || 0,
            initial_formatted: `$${(dbRow.initial_price_usd / 100).toFixed(2)}`,
            final_formatted: `$${(dbRow.final_price_usd / 100).toFixed(2)}`,
          },
          platforms: dbRow.platforms || { windows: true, mac: false, linux: false },
        };
        console.log(`[Game Detail Page] Recovered Game ID #${appIdNum} successfully from Supabase DB cache.`);
      }
    } catch (dbErr) {
      console.warn(`[Game Detail Page] Database dynamic recovery failed for appid ${id}:`, dbErr);
    }
  } else {
    const freshPrice = priceData?.[id]?.data?.price_overview ?? null;
    if (freshPrice) game.price_overview = freshPrice;
  }

  // Enrich game.header_image with the cached Supabase Storage public CDN URL if available,
  // or JIT cache the product record to Supabase local database if it's missing!
  if (game) {
    try {
      const appIdNum = parseInt(id);
      const { data: dbRow } = await supabase
        .from("products")
        .select("image_url, is_active")
        .eq("id", appIdNum)
        .maybeSingle();
      
      if (dbRow) {
        if (dbRow.image_url) {
          console.log(`[Game Detail Page] Using cached Supabase CDN image for appid ${id}: ${dbRow.image_url}`);
          game.header_image = dbRow.image_url;
        }
      } else {
        // JIT CACHING FALLBACK: Game details NOT in local database yet. Insert it lazy/on-the-fly!
        console.log(`[Game Detail Page] JIT Caching missed game ID: #${appIdNum} into Supabase products table...`);
        
        // Run database upsert asynchronously to avoid blocking the main storefront render response thread!
        (async () => {
          try {
            const { uploadSteamHeaderToStorage } = await import("@/utils/storageEngine");
            let finalImageUrl = game.header_image || null;
            if (game.header_image) {
              const cachedStorageUrl = await uploadSteamHeaderToStorage(appIdNum, game.header_image);
              if (cachedStorageUrl) {
                finalImageUrl = cachedStorageUrl;
              }
            }

            const { supabaseAdmin } = await import("@/utils/supabase");
            const price = game.price_overview;
            const isFree = game.is_free === true || !price;

            const platforms = game.platforms ? {
              windows: !!game.platforms.windows,
              mac: !!game.platforms.mac,
              linux: !!game.platforms.linux,
            } : { windows: true, mac: false, linux: false };

            const genres = Array.isArray(game.genres)
              ? game.genres.map((g: any) => g.description)
              : [];

            const metascore = game.metacritic?.score
              ? parseInt(String(game.metacritic.score))
              : null;

            await supabaseAdmin.from("products").insert({
              id: appIdNum,
              name: game.name,
              image_url: finalImageUrl,
              initial_price_usd: price ? price.initial : 0,
              final_price_usd: price ? price.final : 0,
              discount_percent: price ? price.discount_percent : 0,
              is_free: isFree,
              platforms,
              metascore,
              genres,
              is_active: true,
              cached_at: new Date().toISOString(),
            });
            console.log(`[Game Detail Page] JIT Caching successful for game ID: #${appIdNum}`);
          } catch (cacheErr: any) {
            console.warn(`[Game Detail Page] JIT Caching failed for game ID: #${appIdNum}:`, cacheErr?.message || cacheErr);
          }
        })();
      }
    } catch (err) {
      console.warn(`[Game Detail Page] Failed to query cached image for appid ${id}:`, err);
    }
  }

  const rawAchievements: { name: string; percent: string | number }[] =
    achievementsData?.achievementpercentages?.achievements ?? [];

  return {
    game,
    playerCount:  playersData?.response?.player_count ?? null,
    reviews:      reviewsData ?? null,
    news:         newsData?.appnews?.newsitems ?? [],
    achievements: rawAchievements.map((a) => ({ name: a.name, percent: parseFloat(String(a.percent)) })),
  };
}
const fmtPlayers = (n: number) => n >= 1_000_000 ? `${(n/1_000_000).toFixed(1)}M` : n >= 1_000 ? `${(n/1_000).toFixed(1)}K` : n.toLocaleString();
const timeAgo = (ts: number) => { const d = Date.now()/1000-ts; return d < 3600 ? `${Math.floor(d/60)}m ago` : d < 86400 ? `${Math.floor(d/3600)}h ago` : `${Math.floor(d/86400)}d ago`; };
const stripHtml = (h: string) => h.replace(/<[^>]*>/g,"").replace(/&[a-z]+;/gi," ").trim();
const fmtAch = (n: string) => n.replace(/^ach_/i,"").replace(/_/g," ").replace(/\b\w/g,c=>c.toUpperCase());
const mcColor = (s: number) => s >= 75 ? "#4ade80" : s >= 50 ? "#fbbf24" : "#f87171";
const rvColor = (s: number) => s >= 8 ? "#4ade80" : s >= 6 ? "#fbbf24" : "#f87171";

/* ── Section header ──────────────────────────────────────────────────────── */
function SH({ title }: { title: string }) {
  return (
    <div className="flex items-center gap-3 mb-5">
      <div className="relative w-0.5 h-5 rounded-full shrink-0">
        <div className="absolute inset-0 rounded-full" style={{background:'linear-gradient(180deg,#f4ff00,rgba(244,255,0,0.2))'}} />
        <div className="absolute inset-0 rounded-full blur-sm" style={{background:'#f4ff00',opacity:.5}} />
      </div>
      <div className="flex items-center gap-1.5">
        <span className="font-black" style={{fontFamily:'var(--font-bc)',fontSize:'0.75rem',color:'rgba(244,255,0,0.5)',letterSpacing:'0.1em'}}>//</span>
        <h2 className="font-black uppercase tracking-[0.08em] text-white" style={{fontFamily:'var(--font-bc)',fontSize:'0.9rem'}}>{title}</h2>
      </div>
      <div style={{flex:1,height:1,background:'linear-gradient(90deg,rgba(244,255,0,0.4),rgba(0,200,255,0.15),transparent)'}} />
    </div>
  );
}

const CARD = { background:"linear-gradient(160deg,#0d0d10,#080809)", border:"1px solid rgba(255,255,255,0.04)", borderRadius:14 } as const;

/* ── Page ────────────────────────────────────────────────────────────────── */
async function GamePageContent({ id }: { id: string }) {
  const [{ game, playerCount, reviews, news, achievements }, rate] = await Promise.all([
    getGameData(id),
    getExchangeRate(),
  ]);
  if (!game || game.is_free || !game.price_overview || game.price_overview.final === 0) return notFound();

  const hasDiscount  = game.price_overview && game.price_overview.discount_percent > 0;
  const initialLKR = game.price_overview ? formatLKR(game.price_overview.initial, rate) : "";
  const finalLKR   = game.price_overview ? formatLKR(game.price_overview.final, rate) : "";
  const heroUrl      = getSteamHeroUrl(game.steam_appid);
  const logoUrl      = getSteamLogoUrl(game.steam_appid);
  const topAch       = [...achievements].map(a=>({...a,percent:parseFloat(String(a.percent))})).filter(a=>!isNaN(a.percent)).sort((a,b)=>b.percent-a.percent).slice(0,10);
  const summary      = reviews?.query_summary;
  const posPct       = summary ? Math.round((summary.total_positive/summary.total_reviews)*100) : null;
  const firstMovie   = game.movies?.[0];
  const moreMovies   = game.movies?.slice(1).filter(m=>m.mp4?.max) ?? [];

  return (
    <>

      {/* ── HERO ──────────────────────────────────────────────────────────── */}
      <div className="relative overflow-hidden" style={{height:"clamp(200px,28vw,400px)"}}>
        <HeroImage heroUrl={heroUrl} headerImage={game.header_image} alt={game.name} />
        <div className="absolute inset-0" style={{background:"linear-gradient(to bottom,rgba(7,7,9,0.05) 0%,rgba(7,7,9,0.6) 55%,#070709 100%)"}} />
        <div className="absolute inset-0" style={{background:"linear-gradient(to right,rgba(7,7,9,0.75) 0%,transparent 60%)"}} />
        <div className="absolute inset-0 pointer-events-none" style={{backgroundImage:"linear-gradient(rgba(244,255,0,0.025) 1px,transparent 1px),linear-gradient(90deg,rgba(244,255,0,0.025) 1px,transparent 1px)",backgroundSize:"60px 60px"}} />
        <div className="absolute top-0 left-1/4 w-[500px] h-[300px] pointer-events-none" style={{background:"radial-gradient(circle,rgba(244,255,0,0.08),transparent)",filter:"blur(60px)"}} />
        <div className="absolute bottom-0 left-0 right-0 max-w-7xl mx-auto px-6 pb-5 flex items-end justify-between">
          <GameLogo src={logoUrl} alt={game.name} />
          <Link href="/" className="gd-back text-xs font-black uppercase tracking-widest transition-colors"
            style={{fontFamily:"var(--font-bc)",color:"rgba(244,255,0,0.3)"}}>
            ← STORE
          </Link>
        </div>
      </div>

      {/* ── MAIN ──────────────────────────────────────────────────────────── */}
      <main className="max-w-7xl mx-auto px-4 py-8">
        <div className="grid lg:grid-cols-[1fr_360px] gap-8 items-start">

          {/* ════════ LEFT ════════ */}
          <div className="space-y-10 min-w-0">

            {/* Title + badges */}
            <div>
              <h1 className="font-black text-white leading-tight mb-4"
                style={{fontFamily:"var(--font-bc)",fontSize:"clamp(2.2rem, 4.5vw, 3.4rem)",letterSpacing:"-0.01em"}}>
                {game.name}
              </h1>
              <div className="flex flex-wrap items-center gap-2.5">
                {playerCount !== null && (
                  <div className="flex items-center gap-2 px-3 py-1.5 rounded-full"
                    style={{background:"rgba(74,222,128,0.08)",border:"1px solid rgba(74,222,128,0.2)"}}>
                    <span className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse" style={{boxShadow:"0 0 6px #4ade80"}} />
                    <span className="font-black text-green-400 text-xs" style={{fontFamily:"var(--font-bc)"}}>
                      {fmtPlayers(playerCount)} PLAYING NOW
                    </span>
                  </div>
                )}
                {game.metacritic && (
                  <a href={game.metacritic.url} target="_blank" rel="noopener noreferrer"
                    className="flex items-center gap-2 px-3 py-1.5 rounded-full"
                    style={{background:"rgba(251,191,36,0.08)",border:"1px solid rgba(251,191,36,0.2)"}}>
                    <span className="w-6 h-6 rounded-md flex items-center justify-center text-xs font-black"
                      style={{background:`linear-gradient(135deg,${mcColor(game.metacritic.score)},${mcColor(game.metacritic.score)}88)`,color:"#000",fontFamily:"var(--font-bc)"}}>
                      {game.metacritic.score}
                    </span>
                    <span className="text-yellow-400 text-xs font-black" style={{fontFamily:"var(--font-bc)"}}>METACRITIC</span>
                  </a>
                )}
                {summary && (
                  <div className="flex items-center gap-2 px-3 py-1.5 rounded-full"
                    style={{background:"rgba(255,255,255,0.03)",border:"1px solid rgba(255,255,255,0.07)"}}>
                    <span className="w-2 h-2 rounded-full" style={{background:rvColor(summary.review_score)}} />
                    <span className="text-xs font-bold" style={{color:rvColor(summary.review_score)}}>{summary.review_score_desc}</span>
                    {summary.total_reviews > 0 && <span className="text-gray-600 text-xs">({posPct}%)</span>}
                  </div>
                )}
              </div>
            </div>

            {/* Trailer */}
            {firstMovie?.mp4?.max && (
              <section>
                <SH title="TRAILER" />
                <div className="rounded-2xl overflow-hidden" style={{border:"1px solid rgba(244,255,0,0.12)"}}>
                  <VideoPlayer mp4={firstMovie.mp4.max} webm={firstMovie.webm?.max} thumbnail={firstMovie.thumbnail} name={firstMovie.name} />
                </div>
              </section>
            )}

            {/* Media Gallery & Game Description (Client-Side Lightbox Integrated) */}
            <DescriptionLightbox
              html={game.detailed_description}
              screenshots={game.screenshots?.slice(0, 9)}
              shortDescription={game.short_description}
            />

            {/* Reviews */}
            {reviews && summary && (
              <section>
                <SH title="USER REVIEWS" />
                {/* Summary */}
                <div className="relative p-5 rounded-2xl mb-4 overflow-hidden" style={CARD}>
                  <div className="absolute top-0 left-0 right-0 h-[2px]"
                    style={{background:`linear-gradient(90deg,transparent,${rvColor(summary.review_score)}88,${rvColor(summary.review_score)},transparent)`}} />
                  <div className="flex items-center justify-between mb-4">
                    <span className="text-xl font-black" style={{fontFamily:"var(--font-bc)",color:rvColor(summary.review_score)}}>
                      {summary.review_score_desc.toUpperCase()}
                    </span>
                    <span className="text-gray-600 text-sm">{summary.total_reviews.toLocaleString()} reviews</span>
                  </div>
                  <div className="h-2.5 rounded-full mb-3" style={{background:"rgba(255,255,255,0.04)"}}>
                    <div className="h-2.5 rounded-full"
                      style={{width:`${posPct || 0}%`,background:`linear-gradient(90deg,${rvColor(summary.review_score)}88,${rvColor(summary.review_score)})`,boxShadow:`0 0 10px ${rvColor(summary.review_score)}44`}} />
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-gray-600 text-xs">👍 {summary.total_positive.toLocaleString()}</span>
                    <span className="font-black text-lg" style={{fontFamily:"var(--font-bc)",color:rvColor(summary.review_score)}}>{summary.total_reviews > 0 ? `${posPct}%` : 'N/A'}</span>
                    <span className="text-gray-600 text-xs">{summary.total_negative.toLocaleString()} 👎</span>
                  </div>
                </div>
                {/* Cards */}
                <div className="space-y-3">
                  {reviews.reviews.slice(0,5).map(r => (
                    <div key={r.recommendationid} className="gd-review p-4 rounded-2xl" style={CARD}>
                      <div className="flex items-start justify-between mb-3 gap-3">
                        <span className="text-sm font-black uppercase tracking-wide"
                          style={{fontFamily:"var(--font-bc)",color:r.voted_up?"#4ade80":"#f87171"}}>
                          {r.voted_up ? "👍 Recommended" : "👎 Not Recommended"}
                        </span>
                        <div className="text-right shrink-0">
                          <p className="text-gray-700 text-xs">{Math.floor(r.author.playtime_forever/60)}h played</p>
                          <p className="text-gray-700 text-xs">{timeAgo(r.timestamp_created)}</p>
                        </div>
                      </div>
                      <p className="text-gray-400 text-sm leading-relaxed line-clamp-4">{r.review}</p>
                      {r.votes_up > 0 && <p className="text-gray-700 text-xs mt-2">↑ {r.votes_up} found helpful</p>}
                    </div>
                  ))}
                </div>
              </section>
            )}



            {/* Achievements */}
            {topAch.length > 0 && (
              <section>
                <SH title={`ACHIEVEMENTS${game.achievements?.total ? ` · ${game.achievements.total} TOTAL` : ""}`} />
                {game.achievements?.highlighted && game.achievements.highlighted.length > 0 && (
                  <div className="flex flex-wrap gap-2 mb-5">
                    {game.achievements.highlighted.map(a => (
                      <div key={a.name} className="flex items-center gap-2 px-3 py-2 rounded-xl"
                        style={{background:"rgba(244,255,0,0.05)",border:"1px solid rgba(244,255,0,0.1)"}}>
                        <img src={a.path} alt={a.name} className="w-6 h-6 rounded-lg" />
                        <span className="text-gray-400 text-xs font-semibold">{a.name}</span>
                      </div>
                    ))}
                  </div>
                )}
                <p className="text-gray-700 text-xs font-black uppercase tracking-[0.08em] mb-3" style={{fontFamily:"var(--font-bc)"}}>
                  TOP 10 MOST UNLOCKED GLOBALLY
                </p>
                <div className="space-y-2">
                  {topAch.map(a => (
                    <div key={a.name} className="px-4 py-3 rounded-xl" style={CARD}>
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-gray-300 text-xs font-semibold">{fmtAch(a.name)}</span>
                        <span className="text-xs font-black" style={{fontFamily:"var(--font-bc)",color:"#f4ff00"}}>{a.percent.toFixed(1)}%</span>
                      </div>
                      <div className="h-1.5 rounded-full" style={{background:"rgba(255,255,255,0.04)"}}>
                        <div className="h-1.5 rounded-full" style={{width:`${a.percent}%`,background:"linear-gradient(90deg,rgba(244,255,0,0.6),#f4ff00)",boxShadow:"0 0 6px rgba(244,255,0,0.3)"}} />
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}

          </div>

          {/* ════════ RIGHT (sticky) ════════ */}
          <div className="space-y-4 lg:sticky lg:top-20">

            {/* Price box */}
            <div className="rounded-2xl overflow-hidden"
              style={{background:"linear-gradient(160deg,#0e0e10,#080809)",border:"1px solid rgba(244,255,0,0.2)",boxShadow:"0 0 40px rgba(244,255,0,0.06)"}}>
              <div className="h-[2px]" style={{background:"linear-gradient(90deg,transparent,#f4ff00 30%,#00c8ff 70%,transparent)"}} />
              <div className="p-5 space-y-4">
                {/* Header image */}
                <div className="relative rounded-xl overflow-hidden" style={{border:"1px solid rgba(255,255,255,0.05)"}}>
                  <img src={game.header_image} alt={game.name} className="w-full block" />
                </div>
                {/* Price */}
                <div>
                  {game.is_free ? (
                    <p className="text-2xl font-black" style={{fontFamily:"var(--font-bc)",color:"#00c8ff"}}>
                      FREE TO PLAY
                    </p>
                  ) : game.price_overview ? (
                    <div className="space-y-4">
                      {/* Premium Koko-First Pricing Display */}
                      <div className="flex items-center gap-3 flex-wrap">
                        {hasDiscount && (
                          <div className="relative">
                            <span className="block text-black font-black px-2.5 py-1 rounded-lg"
                              style={{background:"#f4ff00", fontFamily:"var(--font-bc)", fontSize: "clamp(11px, 0.6vw + 6px, 13px)"}}>
                              -{game.price_overview.discount_percent}%
                            </span>
                          </div>
                        )}
                        <div className="flex items-baseline gap-2.5 flex-wrap">
                          {hasDiscount && (
                            <span className="line-through font-bold animate-fade-in" style={{
                              color: 'rgba(255,255,255,0.45)',
                              fontFamily: 'var(--font-bc)',
                              fontSize: 'clamp(14px, 1vw + 10px, 18px)',
                            }}>
                              {formatKokoInstallment((game.price_overview.initial / 100) * rate)}
                            </span>
                          )}
                          <p className="font-black text-[#f4ff00]" style={{
                            fontFamily:"var(--font-bc)",
                            filter:"drop-shadow(0 0 8px rgba(244,255,0,0.45))",
                            fontSize: "clamp(24px, 2vw + 12px, 32px)",
                          }}>
                            {formatKokoInstallment((game.price_overview.final / 100) * rate)}
                          </p>
                          <span className="font-black uppercase tracking-wider text-[#c084fc] px-1.5 py-0.5 rounded bg-purple-500/15 border border-purple-500/30 shadow-[0_0_8px_rgba(168,85,247,0.2)]"
                            style={{
                              fontFamily: "var(--font-bc)",
                              fontSize: "clamp(11px, 0.6vw + 6px, 13px)",
                            }}>
                            TODAY
                          </span>
                        </div>
                      </div>

                      {/* Premium Koko Gateway details card */}
                      <div className="relative p-5 rounded-xl overflow-hidden group/koko shadow-[0_0_20px_rgba(124,58,237,0.12)]"
                        style={{
                          background: "linear-gradient(135deg, rgba(167,139,250,0.22) 0%, rgba(6,182,212,0.06) 100%)",
                          border: "1px solid rgba(167,139,250,0.45)",
                          boxShadow: "0 0 20px rgba(124,58,237,0.12)",
                        }}>
                        {/* Aurora accent orb inside Koko card */}
                        <div className="absolute -right-5 -bottom-5 w-20 h-20 rounded-full blur-xl opacity-25 pointer-events-none transition-all duration-500 group-hover/koko:scale-110"
                          style={{ background: "#7c3aed" }} />
                        
                        <div className="space-y-3 relative z-10 w-full">
                          {/* Header block with Logo and Title side-by-side */}
                          <div className="flex items-center gap-3 border-b border-[#a78bfa]/20 pb-2.5">
                            <img src="/koko.png" alt="Koko Pay" className="object-contain shrink-0" style={{ height: "clamp(22px, 0.8vw + 10px, 26px)" }} />
                            <p className="font-black uppercase tracking-[0.06em] text-purple-200"
                              style={{ fontFamily: "var(--font-bc)", fontSize: "clamp(16px, 1vw + 8px, 18px)" }}>
                              3 Interest-Free Installments
                            </p>
                          </div>

                          {/* Body block using full width! */}
                          <div className="space-y-2">
                            <p className="font-extrabold text-gray-100 leading-snug" style={{ fontSize: "clamp(17px, 1vw + 10px, 20px)" }}>
                              Total Payment: <span className="text-[#f4ff00] font-black drop-shadow-[0_0_8px_rgba(244,255,0,0.35)]">{formatKokoTotal((game.price_overview.final / 100) * rate)}</span>
                            </p>
                            <p className="text-gray-100 leading-relaxed font-semibold" style={{ fontSize: "clamp(14px, 0.8vw + 6px, 15px)" }}>
                              Includes 10% profit margin and 14% gateway charge. Remaining installments charged automatically every 30 days.
                            </p>
                          </div>
                        </div>
                      </div>
                    </div>
                  ) : null}
                </div>
                {/* CTAs */}
                <div className="space-y-2">
                  <BuyNowButton
                    id={game.steam_appid}
                    name={game.name}
                    image={game.header_image}
                    priceFormatted={formatKokoInstallment((game.price_overview.final / 100) * rate)}
                  />
                  <AddToCartButton
                    id={game.steam_appid}
                    name={game.name}
                    image={game.header_image}
                    priceFormatted={formatKokoInstallment((game.price_overview.final / 100) * rate)}
                  />
                  <button className="gd-wishlist w-full py-2.5 text-sm font-black uppercase tracking-widest rounded-xl"
                    style={{fontFamily:"var(--font-bc)",background:"transparent",border:"1px solid rgba(244,255,0,0.2)",color:"rgba(244,255,0,0.4)"}}>
                    ♡ WISHLIST
                  </button>
                </div>
                {/* Live count */}
                {playerCount !== null && (
                  <div className="flex items-center gap-2.5 pt-3" style={{borderTop:"1px solid rgba(244,255,0,0.08)"}}>
                    <span className="w-2 h-2 rounded-full bg-green-400 animate-pulse shrink-0" style={{boxShadow:"0 0 6px #4ade80"}} />
                    <span className="font-black text-green-400 text-sm" style={{fontFamily:"var(--font-bc)"}}>{fmtPlayers(playerCount)}</span>
                    <span className="text-gray-700 text-xs">playing right now</span>
                  </div>
                )}
              </div>
            </div>

            {/* Game info */}
            <div className="rounded-2xl p-5 space-y-4" style={CARD}>
              <div className="h-[1px] mb-1" style={{background:"linear-gradient(90deg,rgba(244,255,0,0.4),rgba(0,200,255,0.15),transparent)"}} />
              {[
                { label:"DEVELOPER", val: game.developers?.join(", ") },
                { label:"PUBLISHER", val: game.publishers?.join(", ") },
                { label:"RELEASE",   val: game.release_date?.date },
              ].filter(r=>r.val).map(r=>(
                <div key={r.label} className="pb-3" style={{borderBottom:"1px solid rgba(255,255,255,0.03)"}}>
                  <p className="text-xs font-black uppercase tracking-[0.1em] mb-1"
                    style={{color:"rgba(244,255,0,0.6)",fontFamily:"var(--font-bc)"}}>{r.label}</p>
                  <p className="text-sm text-white font-semibold">{r.val}</p>
                </div>
              ))}
              {/* Genres */}
              {game.genres?.length > 0 && (
                <div className="pb-3" style={{borderBottom:"1px solid rgba(255,255,255,0.03)"}}>
                  <p className="text-xs font-black uppercase tracking-[0.1em] mb-2"
                    style={{color:"rgba(244,255,0,0.6)",fontFamily:"var(--font-bc)"}}>GENRES</p>
                  <div className="flex flex-wrap gap-1.5">
                    {game.genres.map(g=>(
                      <Link key={g.id} href={`/search?genre=${g.description.toLowerCase()}`}
                        className="gd-genre text-xs px-2.5 py-1 rounded-lg font-semibold transition-all"
                        style={{background:"rgba(244,255,0,0.08)",border:"1px solid rgba(244,255,0,0.2)",color:"rgba(244,255,0,0.8)"}}>
                        {g.description}
                      </Link>
                    ))}
                  </div>
                </div>
              )}
              {/* Platforms */}
              <div className="pb-3" style={{borderBottom:"1px solid rgba(255,255,255,0.03)"}}>
                <p className="text-xs font-black uppercase tracking-[0.1em] mb-2"
                  style={{color:"rgba(244,255,0,0.6)",fontFamily:"var(--font-bc)"}}>PLATFORMS</p>
                <div className="flex gap-2">
                  {game.platforms.windows && <span className="text-xs px-2.5 py-1 rounded-lg font-bold" style={{background:"rgba(59,130,246,0.12)",border:"1px solid rgba(59,130,246,0.25)",color:"#93c5fd"}}>Windows</span>}
                  {game.platforms.mac     && <span className="text-xs px-2.5 py-1 rounded-lg font-bold" style={{background:"rgba(107,114,128,0.12)",border:"1px solid rgba(107,114,128,0.25)",color:"#9ca3af"}}>Mac</span>}
                  {game.platforms.linux   && <span className="text-xs px-2.5 py-1 rounded-lg font-bold" style={{background:"rgba(249,115,22,0.12)",border:"1px solid rgba(249,115,22,0.25)",color:"#fb923c"}}>Linux</span>}
                </div>
              </div>
              {/* Languages */}
              {game.supported_languages && (
                <div className="space-y-2">
                  <p className="text-xs font-black uppercase tracking-[0.1em]"
                    style={{color:"rgba(244,255,0,0.6)",fontFamily:"var(--font-bc)"}}>LANGUAGES</p>
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {stripHtml(game.supported_languages)
                      .replace(/\*/g, "")
                      .split(",")
                      .map(l => l.trim())
                      .filter(Boolean)
                      .slice(0, 8)
                      .map((lang, idx) => (
                        <LanguageBadge key={idx} lang={lang} />
                      ))}
                    {stripHtml(game.supported_languages)
                      .split(",")
                      .map(l => l.trim())
                      .filter(Boolean).length > 8 && (
                      <span
                        className="text-[10px] px-2 py-0.5 rounded font-black uppercase tracking-wider select-none"
                        style={{
                          fontFamily: "var(--font-bc)",
                          background: "rgba(255,255,255,0.01)",
                          border: "1px solid rgba(255,255,255,0.04)",
                          color: "rgba(255,255,255,0.35)",
                        }}
                      >
                        + {stripHtml(game.supported_languages).split(",").map(l => l.trim()).filter(Boolean).length - 8} MORE
                      </span>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Features */}
            {game.categories?.length > 0 && (
              <div className="rounded-2xl p-5" style={CARD}>
                <p className="text-xs font-black uppercase tracking-[0.1em] mb-3"
                  style={{color:"rgba(244,255,0,0.6)",fontFamily:"var(--font-bc)"}}>FEATURES</p>
                <div className="flex flex-wrap gap-1.5">
                  {game.categories.map(c=>(
                    <span key={c.id} className="text-xs px-2.5 py-1 rounded-lg"
                      style={{background:"rgba(255,255,255,0.03)",border:"1px solid rgba(255,255,255,0.06)",color:"rgba(255,255,255,0.4)"}}>
                      {c.description}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* More videos */}
            {moreMovies.length > 0 && (
              <div className="rounded-2xl p-5" style={CARD}>
                <p className="text-xs font-black uppercase tracking-[0.1em] mb-3"
                  style={{color:"rgba(244,255,0,0.6)",fontFamily:"var(--font-bc)"}}>MORE VIDEOS</p>
                <div className="space-y-3">
                  {moreMovies.map(m=>(
                    <div key={m.id}>
                      <p className="text-gray-600 text-xs mb-1.5 font-semibold">{m.name}</p>
                      <div className="rounded-xl overflow-hidden" style={{border:"1px solid rgba(255,255,255,0.05)"}}>
                        <VideoPlayer mp4={m.mp4!.max} webm={m.webm?.max} thumbnail={m.thumbnail} name={m.name} />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

          </div>
        </div>
      </main>

    </>
  );
}

function GamePageSkeleton() {
  return (
    <div className="max-w-7xl mx-auto px-5 py-12 animate-pulse text-gray-500 font-bold" style={{ fontFamily: "var(--font-bc)" }}>
      {/* Visual top border scan line */}
      <div className="h-[2px] w-full mb-8" style={{ background: "linear-gradient(90deg, transparent, #F97316, transparent)" }} />

      {/* Grid Layout matching main page */}
      <div className="grid lg:grid-cols-[1fr_360px] gap-8 items-start">
        
        {/* Left Side Skeleton */}
        <div className="space-y-10">
          <div>
            {/* Title Telemetry */}
            <div className="flex justify-between items-center text-[9px] tracking-widest text-cyan-500/40 mb-2">
              <span>SYS.LOC: GAME_CORE_SHIELD</span>
              <span>BUFFERING STATE...</span>
            </div>
            {/* Title Shimmer */}
            <div className="h-14 w-3/4 rounded-xl bg-white/5 relative overflow-hidden">
              <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/5 to-transparent animate-shimmer" style={{ animation: "gv-shimmer 2.8s infinite" }} />
            </div>
            {/* Badges Shimmer */}
            <div className="flex gap-3 mt-4">
              <div className="h-6 w-32 rounded-full bg-white/5" />
              <div className="h-6 w-24 rounded-full bg-white/5" />
            </div>
          </div>

          {/* Large Hero/Trailer Container Shimmer */}
          <div className="relative aspect-video w-full rounded-2xl bg-white/5 overflow-hidden border border-white/5">
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="w-10 h-10 rounded-full border border-dashed border-[#F97316]/30 animate-spin" />
            </div>
          </div>

          {/* Description Block Shimmer */}
          <div className="space-y-3">
            <div className="h-4 w-full rounded bg-white/5" />
            <div className="h-4 w-5/6 rounded bg-white/5" />
            <div className="h-4 w-4/5 rounded bg-white/5" />
          </div>
        </div>

        {/* Right Side Sticky Skeleton */}
        <div className="space-y-4">
          <div className="rounded-2xl p-5 space-y-4 bg-white/[0.02]" style={{ border: "1px solid rgba(255,255,255,0.05)" }}>
            {/* Akamai Capsule Image placeholder */}
            <div className="aspect-[460/215] rounded-xl bg-white/5" />
            {/* Price boxes */}
            <div className="h-10 w-1/2 rounded bg-white/5" />
            {/* Large BNPL details box */}
            <div className="h-24 w-full rounded-xl bg-white/5 border border-purple-500/10" />
            {/* Buttons */}
            <div className="space-y-2 pt-2">
              <div className="h-12 w-full rounded-xl bg-white/5" />
              <div className="h-12 w-full rounded-xl bg-white/5" />
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}

export default function GamePage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <div style={{ minHeight: "100vh", backgroundColor: "#070709" }}>
      <Navbar />
      <Suspense fallback={<GamePageSkeleton />}>
        {params.then(({ id }) => (
          <GamePageContent id={id} />
        ))}
      </Suspense>
      <Footer />
    </div>
  );
}
