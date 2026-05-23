"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import GameCard from "./GameCard";
import { getSteamHeaderUrl } from "@/utils/images";
import { GameCardSkeleton } from "./ShopSkeleton";

/* ── Types ───────────────────────────────────────────────────────────────── */
interface GameItem {
  id: number; name: string; tiny_image: string;
  price?: { initial: number; final: number; currency: string };
  platforms?: { windows: boolean; mac: boolean; linux: boolean };
  metascore?: string;
  source?: "DB" | "API";
}
interface SearchResult { items: GameItem[]; total: number; page: number; pageSize: number }

/* ── Filter config ───────────────────────────────────────────────────────── */
const SORT_OPTS = [
  { value: "relevance",  label: "Relevance" },
  { value: "topsellers", label: "Top Sellers" },
  { value: "discount",   label: "Best Discount" },
  { value: "price_asc",  label: "Price: Low → High" },
  { value: "price_desc", label: "Price: High → Low" },
  { value: "name",       label: "Name A – Z" },
  { value: "score",      label: "Metacritic Score" },
];



const SCORE_OPTS = [
  { value: 0,  label: "Any",  color: "rgba(255,255,255,0.3)" },
  { value: 90, label: "90+",  color: "#4ade80" },
  { value: 75, label: "75+",  color: "#a3e635" },
  { value: 60, label: "60+",  color: "#fbbf24" },
];

const GENRES = [
  { value: "",           label: "All Genres" },
  { value: "action",     label: "Action" },
  { value: "rpg",        label: "RPG" },
  { value: "adventure",  label: "Adventure" },
  { value: "strategy",   label: "Strategy" },
  { value: "simulation", label: "Simulation" },
  { value: "indie",      label: "Indie" },
  { value: "horror",     label: "Horror" },
  { value: "shooter",    label: "Shooter" },
  { value: "puzzle",     label: "Puzzle" },
  { value: "racing",     label: "Racing" },
  { value: "sports",     label: "Sports" },
  { value: "multiplayer","label": "Multiplayer" },
  { value: "openworld",  label: "Open World" },
];

const STORAGE_KEY = "gv_recent_searches";
function loadRecent() {
  if (typeof window === "undefined") return [];
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "[]") as string[]; } catch { return []; }
}

/* ── Sub-components ──────────────────────────────────────────────────────── */
function FilterBox({ title, badge, children }: { title: string; badge?: number; children: React.ReactNode }) {
  const [open, setOpen] = useState(true);
  return (
    <div className="py-3.5" style={{borderBottom: "1px solid rgba(255,255,255,0.04)"}}>
      <button onClick={() => setOpen(v => !v)}
        className="flex items-center justify-between w-full mb-0.5 group text-left px-1.5 py-1 rounded-lg hover:bg-white/[0.02] transition-colors">
        <div className="flex items-center">
          <span className="font-black text-[10px] mr-1.5" style={{fontFamily: "var(--font-bc)", color: "rgba(244,255,0,0.4)"}}>//</span>
          <span className="text-[11px] font-black uppercase tracking-[0.1em]"
            style={{color: "rgba(255,255,255,0.85)", fontFamily: "var(--font-bc)"}}>
            {title}
          </span>
          {badge ? (
            <span className="ml-2 w-4 h-4 rounded flex items-center justify-center text-[9px] font-black text-black"
              style={{background: "linear-gradient(135deg,#f4ff00,#00c8ff)"}}>
              {badge}
            </span>
          ) : null}
        </div>
        <span className="text-gray-600 group-hover:text-gray-400 transition-all text-[9px]"
          style={{transform: open ? "rotate(180deg)" : "none", transition: "transform 0.2s"}}>
          ▼
        </span>
      </button>
      {open && <div className="mt-3 space-y-1">{children}</div>}
    </div>
  );
}

function RadioOpt({ label, active, onClick }: { label: string; active: boolean; onClick: () => void }) {
  return (
    <button onClick={onClick}
      className="flex items-center gap-2.5 w-full px-2 py-2 rounded-xl text-left transition-all"
      style={{background: active ? "rgba(244,255,0,0.06)" : "transparent"}}>
      <div className="w-4 h-4 rounded-full border flex items-center justify-center shrink-0 transition-all"
        style={{borderColor: active ? "#f4ff00" : "rgba(255,255,255,0.12)", borderWidth: "1.5px"}}>
        {active && <div className="w-1.5 h-1.5 rounded-full" style={{background: "#f4ff00", boxShadow: "0 0 6px #f4ff00"}} />}
      </div>
      <span className="text-xs font-semibold tracking-wide transition-colors" style={{color: active ? "#f4ff00" : "rgba(255,255,255,0.45)"}}>
        {label}
      </span>
    </button>
  );
}

function CheckOpt({ label, checked, onClick }: { label: string; checked: boolean; onClick: () => void }) {
  return (
    <button onClick={onClick}
      className="flex items-center gap-2.5 w-full px-2 py-2 rounded-xl text-left transition-all"
      style={{background: checked ? "rgba(0,200,255,0.06)" : "transparent"}}>
      <div className="w-4 h-4 rounded border flex items-center justify-center shrink-0 transition-all"
        style={{borderColor: checked ? "#00c8ff" : "rgba(255,255,255,0.12)", background: checked ? "#00c8ff" : "transparent", borderWidth: "1.5px"}}>
        {checked && <span className="text-black font-black" style={{fontSize: 9, lineHeight: 1}}>✓</span>}
      </div>
      <span className="text-xs font-semibold tracking-wide transition-colors" style={{color: checked ? "#00c8ff" : "rgba(255,255,255,0.45)"}}>
        {label}
      </span>
    </button>
  );
}

function GamingToggle({ on, onClick }: { on: boolean; onClick: () => void }) {
  return (
    <button onClick={onClick}
      className="relative w-12 h-6 rounded-full transition-all shrink-0"
      style={{
        background: on ? "linear-gradient(135deg,#f4ff00,#00c8ff)" : "rgba(255,255,255,0.07)",
        boxShadow: on ? "0 0 12px rgba(244,255,0,0.3)" : "none",
        transition: "all 0.25s ease",
      }}>
      <div className="absolute top-0.5 w-5 h-5 bg-black rounded-full shadow-md transition-all flex items-center justify-center"
        style={{left: on ? "26px" : "2px", transition: "left 0.25s ease"}}>
        {on && <div className="w-1.5 h-1.5 rounded-full bg-[#f4ff00]" />}
      </div>
    </button>
  );
}

/* ── Skeleton ────────────────────────────────────────────────────────────── */
function Skeleton() {
  return (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
      {Array.from({ length: 12 }).map((_, i) => (
        <GameCardSkeleton key={i} index={i} />
      ))}
    </div>
  );
}

/* ── Main ────────────────────────────────────────────────────────────────── */
export default function SearchClient({ rate }: { rate: number }) {
  const sp     = useSearchParams();

  const PRICE_OPTS = [
    { value: "",     label: "Any" },
    { value: "10",   label: `Under Rs. ${Math.round(10 * rate).toLocaleString('en-LK')}` },
    { value: "20",   label: `Under Rs. ${Math.round(20 * rate).toLocaleString('en-LK')}` },
    { value: "30",   label: `Under Rs. ${Math.round(30 * rate).toLocaleString('en-LK')}` },
    { value: "50",   label: `Under Rs. ${Math.round(50 * rate).toLocaleString('en-LK')}` },
  ];
  const router = useRouter();

  /* Filter state */
  const [q,         setQ]         = useState(sp.get("q") ?? "");
  const [sort,      setSort]      = useState(sp.get("sort") ?? "relevance");
  const [sale,      setSale]      = useState(sp.get("sale") === "1");
  const [platforms, setPlatforms] = useState<string[]>((sp.get("platforms") ?? "").split(",").filter(Boolean));
  const [maxPrice,  setMaxPrice]  = useState(sp.get("maxprice") ?? "");
  const [minScore,  setMinScore]  = useState(parseInt(sp.get("minscore") ?? "0"));
  const [genre,     setGenre]     = useState(sp.get("genre") ?? "");
  const [page,      setPage]      = useState(parseInt(sp.get("page") ?? "0"));
  const [sidebarOpen, setSidebarOpen] = useState(false);

  /* Results state */
  const [results,  setResults]  = useState<SearchResult | null>(null);
  const [allItems, setAllItems] = useState<GameItem[]>([]);
  const [loading,  setLoading]  = useState(false);
  const [recent,   setRecent]   = useState<string[]>([]);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => { setRecent(loadRecent()); }, []);

  /* Count active filters */
  const activeCount = [
    sort !== "relevance", sale, platforms.length > 0, maxPrice !== "", minScore > 0, genre !== "",
  ].filter(Boolean).length;

  /* Toggle platform */
  function togglePlatform(p: string) {
    setPlatforms(prev => prev.includes(p) ? prev.filter(x => x !== p) : [...prev, p]);
  }

  /* Clear all */
  function clearAll() {
    setSort("relevance"); setSale(false); setPlatforms([]); setMaxPrice(""); setMinScore(0); setGenre("");
  }

  /* Build API URL */
  const buildUrl = useCallback((pg: number) => {
    const url = new URL("/api/search", window.location.origin);
    if (q)                  url.searchParams.set("q",         q);
    if (sort)               url.searchParams.set("sort",      sort);
    if (sale)               url.searchParams.set("sale",      "1");
    if (platforms.length)   url.searchParams.set("platforms", platforms.join(","));
    if (maxPrice)           url.searchParams.set("maxprice",  maxPrice);
    if (minScore > 0)       url.searchParams.set("minscore",  String(minScore));
    if (genre)              url.searchParams.set("genre",     genre);
    url.searchParams.set("page", String(pg));
    return url.toString();
  }, [q, sort, sale, platforms, maxPrice, minScore, genre]);

  /* Sync URL */
  const syncUrl = useCallback(() => {
    const url = new URL(window.location.pathname, window.location.origin);
    if (q)               url.searchParams.set("q",         q);
    if (sort !== "relevance") url.searchParams.set("sort", sort);
    if (sale)            url.searchParams.set("sale",      "1");
    if (platforms.length) url.searchParams.set("platforms", platforms.join(","));
    if (maxPrice)        url.searchParams.set("maxprice",  maxPrice);
    if (minScore > 0)    url.searchParams.set("minscore",  String(minScore));
    if (genre)           url.searchParams.set("genre",     genre);
    if (page > 0)        url.searchParams.set("page",      String(page));
    router.replace(url.toString(), { scroll: false });
  }, [q, sort, sale, platforms, maxPrice, minScore, genre, page, router]);

  /* Fetch */
  const fetchResults = useCallback(async (pg: number) => {
    abortRef.current?.abort();
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    setLoading(true);
    try {
      const res  = await fetch(buildUrl(pg), { signal: ctrl.signal });
      const data: SearchResult = await res.json();
      setResults(data);
      setAllItems(data.items);
      setPage(pg);
    } catch { /* aborted */ } finally { setLoading(false); }
  }, [buildUrl]);

  // Reset page back to 0 when filters change (after initial mount)
  const isFirstMount = useRef(true);
  useEffect(() => {
    if (isFirstMount.current) {
      isFirstMount.current = false;
      return;
    }
    setPage(0);
  }, [q, sort, sale, platforms, maxPrice, minScore, genre]);

  // Primary search sync effect (depends on filters & page)
  useEffect(() => {
    syncUrl();
    fetchResults(page);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q, sort, sale, platforms, maxPrice, minScore, genre, page]);

  const totalPages = results ? Math.ceil(results.total / results.pageSize) : 0;

  // Pagination Builder
  const getPageNumbers = () => {
    const pageNumbers: (number | string)[] = [];
    if (totalPages <= 1) return pageNumbers;

    const current = page + 1;
    const delta = 1; // Show current and 1 page before/after
    const left = current - delta;
    const right = current + delta + 1;
    const range: number[] = [];

    for (let i = 1; i <= totalPages; i++) {
      if (i === 1 || i === totalPages || (i >= left && i < right)) {
        range.push(i);
      }
    }

    let l: number | null = null;
    for (const i of range) {
      if (l !== null) {
        if (i - l === 2) {
          pageNumbers.push(l + 1);
        } else if (i - l > 2) {
          pageNumbers.push("...");
        }
      }
      pageNumbers.push(i);
      l = i;
    }
    return pageNumbers;
  };

  const handlePageChange = (newPage: number) => {
    if (newPage < 0 || newPage >= totalPages || loading) return;
    setPage(newPage);
    
    // Snap instantly to the top (behavior: "auto") to be extremely reliable,
    // avoiding interruption from dynamic skeleton height shifts.
    window.scrollTo({ top: 0, behavior: "auto" });
    
    if (typeof document !== "undefined") {
      document.documentElement.scrollTop = 0;
      document.body.scrollTop = 0;
    }
  };

  /* ── Render ────────────────────────────────────────────────────────────── */
  return (
    <div style={{minHeight:"calc(100vh - 60px)", backgroundColor:"#030305"}}>

      {/* ── Search header ─────────────────────────────────────────────────── */}
      <div style={{background:"linear-gradient(180deg,rgba(0,200,255,0.03),transparent)", borderBottom:"1px solid rgba(255,255,255,0.04)"}}>
        <div className="max-w-7xl mx-auto px-5 py-5">
          <form onSubmit={e => e.preventDefault()} className="flex gap-3">
            <div className="flex-1 flex rounded-xl overflow-hidden"
              style={{background:"linear-gradient(160deg,#0a0a0f,#040407)",border:"1px solid rgba(255,255,255,0.08)",boxShadow:"0 0 20px rgba(0,0,0,0.3)"}}>
              <span className="pl-4 flex items-center text-gray-600 shrink-0">🔍</span>
              <input
                type="text"
                value={q}
                onChange={e => { setQ(e.target.value); if (genre) setGenre(""); }}
                placeholder="Search for any game..."
                className="flex-1 px-3 py-3.5 bg-transparent text-white placeholder-gray-600 focus:outline-none text-base"
                style={{fontFamily:"var(--font-barlow)"}}
              />
              {q && (
                <button type="button" onClick={() => setQ("")}
                  className="px-3 text-gray-600 hover:text-white transition-colors text-lg">✕</button>
              )}
            </div>
            {/* Mobile filter toggle */}
            <button type="button" onClick={() => setSidebarOpen(v => !v)}
              className="lg:hidden flex items-center gap-2 px-4 py-3.5 rounded-xl font-black text-sm transition-all relative"
              style={{background:"rgba(244,255,0,0.08)",border:"1px solid rgba(244,255,0,0.25)",color:"#f4ff00",fontFamily:"var(--font-bc)"}}>
              ⚙ FILTERS
              {activeCount > 0 && (
                <span className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full text-[10px] font-black text-black flex items-center justify-center"
                  style={{background:"linear-gradient(135deg,#f4ff00,#00c8ff)"}}>
                  {activeCount}
                </span>
              )}
            </button>
          </form>

          {/* Recent searches */}
          {recent.length > 0 && !q && (
            <div className="flex flex-wrap items-center gap-2 mt-3">
              <span className="text-xs text-gray-400 font-semibold">Recent:</span>
              {recent.map(t => (
                <button key={t} onClick={() => setQ(t)}
                  className="text-xs px-3 py-1 rounded-full transition-all border border-[#00c8ff]/15 bg-[#00c8ff]/5 text-gray-400 hover:border-[#00c8ff]/40 hover:text-[#00c8ff] hover:bg-[#00c8ff]/10">
                  {t}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* ── Results count & Chips Header ── */}
      {(results || activeCount > 0) && (
        <div className="max-w-7xl mx-auto px-5 pt-6 pb-2 animate-fade-in">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              {loading && !allItems.length ? (
                <p className="text-gray-500 text-sm animate-pulse">Searching...</p>
              ) : results ? (
                <p className="text-gray-400 text-sm">
                  <span className="text-white font-black" style={{fontFamily:"var(--font-bc)"}}>{results.total}</span>
                  {" "}game{results.total !== 1 ? "s" : ""} found
                  {q && <> for <span className="text-[#00c8ff] font-bold">&ldquo;{q}&rdquo;</span></>}
                </p>
              ) : null}
            </div>

            {/* Active filter chips */}
            {activeCount > 0 && (
              <div className="flex flex-wrap gap-1.5 items-center">
                {sort !== "relevance" && (
                  <Chip label={SORT_OPTS.find(o=>o.value===sort)?.label ?? ""} onRemove={() => setSort("relevance")} />
                )}
                {sale && <Chip label="On Sale" onRemove={() => setSale(false)} />}
                {platforms.map(p => <Chip key={p} label={p === "win" ? "Windows" : p === "mac" ? "Mac" : "Linux"} onRemove={() => togglePlatform(p)} />)}
                {maxPrice && <Chip label={`≤ Rs. ${Math.round(parseFloat(maxPrice) * rate).toLocaleString('en-LK')}`} onRemove={() => setMaxPrice("")} />}
                {minScore > 0 && <Chip label={`Score ${minScore}+`} onRemove={() => setMinScore(0)} />}
                {genre && <Chip label={GENRES.find(g=>g.value===genre)?.label ?? genre} onRemove={() => setGenre("")} />}
                <button onClick={clearAll}
                  className="text-[10px] font-black uppercase tracking-wider transition-colors ml-1"
                  style={{color:"rgba(239,68,68,0.75)", fontFamily: "var(--font-bc)"}}>
                  Clear all
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ── Body: sidebar + results ───────────────────────────────────────── */}
      <div className={`max-w-7xl mx-auto px-5 flex gap-6 ${(results || activeCount > 0) ? "pt-2 pb-8" : "py-6"}`}>

        {/* ════ SIDEBAR ════ */}
        <aside className={`shrink-0 w-[268px] ${sidebarOpen ? "block" : "hidden"} lg:block`}>
          <div className="sticky top-20 rounded-2xl overflow-y-auto animate-fade-in"
            style={{
              background: "linear-gradient(160deg,#0a0a0f,#06060a)",
              border: "1px solid rgba(255,255,255,0.06)",
              boxShadow: "0 10px 40px rgba(0,0,0,0.5)",
              maxHeight: "calc(100vh - 90px)",
              position: "sticky"
            }}>

            {/* Corner brackets */}
            <div className="absolute top-2 left-2 w-3.5 h-3.5 pointer-events-none opacity-30">
              <div className="absolute top-0 left-0 w-full h-[1.5px] bg-[#f4ff00]" />
              <div className="absolute top-0 left-0 w-[1.5px] h-full bg-[#f4ff00]" />
            </div>
            <div className="absolute bottom-2 right-2 w-3.5 h-3.5 pointer-events-none opacity-30">
              <div className="absolute bottom-0 right-0 w-full h-[1.5px] bg-[#00c8ff]" />
              <div className="absolute bottom-0 right-0 w-[1.5px] h-full bg-[#00c8ff]" />
            </div>

            {/* Top gradient line */}
            <div className="h-[2px] relative z-10" style={{background:"linear-gradient(90deg,transparent,#f4ff00 30%,#00c8ff 70%,transparent)"}} />

            <div className="px-4 pt-4 pb-2">
              {/* Sidebar header */}
              <div className="flex items-center justify-between mb-2">
                <h2 className="font-black text-white text-sm uppercase tracking-[0.06em] flex items-center"
                  style={{fontFamily:"var(--font-bc)"}}>
                  <span className="text-[10px] font-black mr-1.5" style={{fontFamily: "var(--font-bc)", color: "rgba(244,255,0,0.6)"}}>//</span>
                  Filters
                  {activeCount > 0 && (
                    <span className="ml-2 text-[10px] w-4.5 h-4.5 rounded inline-flex items-center justify-center font-black text-black"
                      style={{background:"linear-gradient(135deg,#f4ff00,#00c8ff)"}}>
                      {activeCount}
                    </span>
                  )}
                </h2>
                {activeCount > 0 && (
                  <button onClick={clearAll}
                    className="text-[10px] font-black uppercase tracking-wider text-[#ef4444]/80 hover:text-[#ef4444] transition-colors"
                    style={{fontFamily:"var(--font-bc)"}}>
                    Clear All
                  </button>
                )}
              </div>

              {/* ── Sort By ── */}
              <FilterBox title="Sort By">
                {SORT_OPTS.map(o => (
                  <RadioOpt key={o.value} label={o.label} active={sort === o.value} onClick={() => setSort(o.value)} />
                ))}
              </FilterBox>

              {/* ── Price ── */}
              <FilterBox title="Price" badge={maxPrice ? 1 : undefined}>
                <div className="grid grid-cols-3 gap-1.5 px-1">
                  {PRICE_OPTS.map(o => {
                    const active = maxPrice === o.value;
                    return (
                      <button key={o.value} onClick={() => setMaxPrice(o.value)}
                        className="py-2 rounded-xl text-xs font-bold text-center transition-all"
                        style={{
                          background: active ? "rgba(244,255,0,0.12)" : "rgba(255,255,255,0.03)",
                          border: active ? "1px solid rgba(244,255,0,0.4)" : "1px solid rgba(255,255,255,0.05)",
                          color: active ? "#f4ff00" : "rgba(255,255,255,0.35)",
                        }}>
                        {o.label}
                      </button>
                    );
                  })}
                </div>
              </FilterBox>

              {/* ── On Sale ── */}
              <FilterBox title="Deals" badge={sale ? 1 : undefined}>
                <div className="flex items-center justify-between px-2 py-1">
                  <div>
                    <p className="text-sm font-semibold animate-fade-in" style={{color: sale ? "#f4ff00" : "rgba(255,255,255,0.45)"}}>On Sale Only</p>
                    <p className="text-xs text-gray-500">Discounted games</p>
                  </div>
                  <GamingToggle on={sale} onClick={() => setSale(v => !v)} />
                </div>
              </FilterBox>

              {/* ── Platform ── */}
              <FilterBox title="Platform" badge={platforms.length || undefined}>
                {[
                  { value: "win",   label: "Windows" },
                  { value: "mac",   label: "Mac" },
                  { value: "linux", label: "Linux" },
                ].map(p => (
                  <CheckOpt key={p.value} label={p.label}
                    checked={platforms.includes(p.value)}
                    onClick={() => togglePlatform(p.value)} />
                ))}
              </FilterBox>

              {/* ── Metacritic ── */}
              <FilterBox title="Metacritic" badge={minScore > 0 ? 1 : undefined}>
                <div className="grid grid-cols-2 gap-1.5 px-1">
                  {SCORE_OPTS.map(o => {
                    const active = minScore === o.value;
                    return (
                      <button key={o.value} onClick={() => setMinScore(o.value)}
                        className="py-2 rounded-xl text-xs font-bold text-center transition-all"
                        style={{
                          background: active ? "rgba(0,200,255,0.12)" : "rgba(255,255,255,0.03)",
                          border: active ? "1px solid rgba(0,200,255,0.4)" : "1px solid rgba(255,255,255,0.05)",
                          color: active ? "#00c8ff" : "rgba(255,255,255,0.35)",
                        }}>
                        {o.label}
                      </button>
                    );
                  })}
                </div>
              </FilterBox>

              {/* ── Genre / Tags ── */}
              <FilterBox title="Genre" badge={genre ? 1 : undefined}>
                {GENRES.map(g => (
                  <RadioOpt key={g.value} label={g.label}
                    active={genre === g.value}
                    onClick={() => { setGenre(g.value); if (g.value && q) setQ(""); }} />
                ))}
              </FilterBox>

            </div>
          </div>
        </aside>

        {/* ════ RESULTS ════ */}
        <main className="flex-1 min-w-0">

          {/* Grid */}
          {allItems.length > 0 ? (
            <>
              <div className="relative min-h-[400px]">
                {/* Premium Glassmorphic Cyber Loader HUD */}
                {loading && (
                  <div className="absolute inset-0 z-20 flex flex-col items-center justify-center rounded-2xl transition-all duration-300"
                    style={{
                      background: "rgba(3, 3, 5, 0.72)",
                      backdropFilter: "blur(6px)",
                      border: "1px solid rgba(244, 255, 0, 0.08)",
                    }}>
                    
                    {/* Glowing spinning matrix core */}
                    <div style={{ position: "relative", width: 60, height: 60 }} className="mb-4">
                      {/* Neon glow */}
                      <div style={{
                        position: "absolute", inset: -8,
                        borderRadius: "50%",
                        background: "radial-gradient(circle,rgba(244,255,0,0.18),transparent)",
                        filter: "blur(6px)",
                        animation: "gv-pulse-dot 1.4s ease-in-out infinite",
                      }} />
                      {/* Primary Ring */}
                      <div style={{
                        position: "absolute", inset: 0,
                        borderRadius: "50%",
                        border: "3px solid transparent",
                        borderTopColor: "#f4ff00",
                        borderRightColor: "#00c8ff",
                        animation: "gv-spin 0.8s cubic-bezier(0.4,0,0.6,1) infinite",
                      }} />
                      {/* Counter-spinning Ring */}
                      <div style={{
                        position: "absolute", inset: 8,
                        borderRadius: "50%",
                        border: "2px solid transparent",
                        borderBottomColor: "rgba(244, 255, 0, 0.6)",
                        borderLeftColor: "rgba(0, 200, 255, 0.4)",
                        animation: "gv-spin 1.2s cubic-bezier(0.4,0,0.6,1) infinite reverse",
                      }} />
                    </div>

                    {/* HUD Status Readings */}
                    <div className="text-center space-y-1">
                      <p className="text-[#f4ff00] font-black text-sm uppercase tracking-[0.2em] animate-pulse"
                        style={{ fontFamily: "var(--font-heading)" }}>
                        // RE-SCANNING DECKS...
                      </p>
                      <p className="text-gray-500 text-[10px] font-bold uppercase tracking-widest">
                        syncing neural aggregates
                      </p>
                    </div>
                  </div>
                )}

                <div className={`grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 transition-all duration-300 ${loading ? "opacity-30 pointer-events-none scale-[0.99]" : ""}`}>
                  {allItems.map(game => (
                    <GameCard
                      key={game.id}
                      id={game.id}
                      name={game.name}
                      image={game.tiny_image || (game.id ? getSteamHeaderUrl(game.id) : "")}
                      price={game.price}
                      metascore={game.metascore}
                      rate={rate}
                      source={game.source}
                    />
                  ))}
                </div>
              </div>

              {/* Premium Cyberpunk Pagination Deck */}
              {totalPages > 1 && (
                <div className="mt-12 flex flex-col sm:flex-row items-center justify-between gap-4 p-4 rounded-xl border border-white/[0.04]"
                  style={{
                    background: "linear-gradient(160deg, rgba(12, 12, 20, 0.6) 0%, rgba(6, 6, 12, 0.8) 100%)",
                    border: "1px solid rgba(0, 200, 255, 0.15)",
                    boxShadow: "0 4px 20px rgba(0,0,0,0.4)"
                  }}>
                  {/* Left: Info status line */}
                  <div className="text-xs uppercase tracking-widest font-black" style={{fontFamily: "var(--font-bc)", color: "rgba(255,255,255,0.4)"}}>
                    <span className="text-[#f4ff00]">// PAGE CONFIG:</span> {page + 1} <span className="text-gray-500">OF</span> {totalPages} 
                    <span className="mx-2 text-gray-500">•</span> 
                    <span className="text-[#00c8ff]">SHOWING:</span> {allItems.length} <span className="text-gray-500">OF</span> {results?.total} ITEMS
                  </div>

                  {/* Right: Controls block */}
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {/* First */}
                    <button
                      onClick={() => handlePageChange(0)}
                      disabled={page === 0 || loading}
                      className="px-2.5 py-1.5 text-[10px] font-black uppercase tracking-wider rounded-lg transition-all border select-none"
                      style={
                        page === 0
                          ? { opacity: 0.25, cursor: "not-allowed", background: "transparent", borderColor: "rgba(255,255,255,0.05)", color: "rgba(255,255,255,0.3)" }
                          : { background: "rgba(255,255,255,0.02)", borderColor: "rgba(255,255,255,0.08)", color: "#fff", cursor: "pointer" }
                      }
                    >
                      « FIRST
                    </button>

                    {/* Prev */}
                    <button
                      onClick={() => handlePageChange(page - 1)}
                      disabled={page === 0 || loading}
                      className="px-2.5 py-1.5 text-[10px] font-black uppercase tracking-wider rounded-lg transition-all border select-none"
                      style={
                        page === 0
                          ? { opacity: 0.25, cursor: "not-allowed", background: "transparent", borderColor: "rgba(255,255,255,0.05)", color: "rgba(255,255,255,0.3)" }
                          : { background: "rgba(255,255,255,0.02)", borderColor: "rgba(255,255,255,0.08)", color: "#fff", cursor: "pointer" }
                      }
                    >
                      ‹ PREV
                    </button>

                    {/* Page numbers */}
                    {getPageNumbers().map((num, i) => {
                      if (num === "...") {
                        return (
                          <span key={`ellipsis-${i}`} className="px-2 text-gray-600 font-extrabold select-none">
                            ...
                          </span>
                        );
                      }

                      const active = page + 1 === num;
                      return (
                        <button
                          key={`page-${num}`}
                          onClick={() => handlePageChange((num as number) - 1)}
                          disabled={loading}
                          className="w-8 h-8 text-[11px] font-black rounded-lg transition-all border flex items-center justify-center select-none"
                          style={
                            active
                              ? { background: "#f4ff00", borderColor: "#f4ff00", color: "#000", boxShadow: "0 0 10px rgba(244,255,0,0.35)", cursor: "default" }
                              : { background: "rgba(255,255,255,0.02)", borderColor: "rgba(255,255,255,0.08)", color: "rgba(255,255,255,0.6)", cursor: "pointer" }
                          }
                        >
                          {num}
                        </button>
                      );
                    })}

                    {/* Next */}
                    <button
                      onClick={() => handlePageChange(page + 1)}
                      disabled={page === totalPages - 1 || loading}
                      className="px-2.5 py-1.5 text-[10px] font-black uppercase tracking-wider rounded-lg transition-all border select-none"
                      style={
                        page === totalPages - 1
                          ? { opacity: 0.25, cursor: "not-allowed", background: "transparent", borderColor: "rgba(255,255,255,0.05)", color: "rgba(255,255,255,0.3)" }
                          : { background: "rgba(255,255,255,0.02)", borderColor: "rgba(255,255,255,0.08)", color: "#fff", cursor: "pointer" }
                      }
                    >
                      NEXT ›
                    </button>

                    {/* Last */}
                    <button
                      onClick={() => handlePageChange(totalPages - 1)}
                      disabled={page === totalPages - 1 || loading}
                      className="px-2.5 py-1.5 text-[10px] font-black uppercase tracking-wider rounded-lg transition-all border select-none"
                      style={
                        page === totalPages - 1
                          ? { opacity: 0.25, cursor: "not-allowed", background: "transparent", borderColor: "rgba(255,255,255,0.05)", color: "rgba(255,255,255,0.3)" }
                          : { background: "rgba(255,255,255,0.02)", borderColor: "rgba(255,255,255,0.08)", color: "#fff", cursor: "pointer" }
                      }
                    >
                      LAST »
                    </button>
                  </div>
                </div>
              )}
            </>
          ) : loading ? (
            <Skeleton />
          ) : (
            <div className="text-center py-24">
              <p className="text-5xl mb-4">🎮</p>
              <p className="text-white font-black text-xl mb-2" style={{fontFamily:"var(--font-bc)"}}>NO GAMES FOUND</p>
              <p className="text-gray-600 text-sm mb-5">Try adjusting your filters or search term</p>
              <button onClick={clearAll} className="btn-epic px-6 py-2.5 text-sm rounded-xl">RESET FILTERS</button>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}

/* ── Chip ─────────────────────────────────────────────────────────────────── */
function Chip({ label, onRemove }: { label: string; onRemove: () => void }) {
  return (
    <span className="flex items-center gap-1.5 text-[10px] uppercase font-black px-2.5 py-1 rounded-lg"
      style={{background:"rgba(0,200,255,0.08)",border:"1px solid rgba(0,200,255,0.2)",color:"#00c8ff", fontFamily: "var(--font-bc)", letterSpacing: "0.05em"}}>
      {label}
      <button onClick={onRemove} className="text-[#00c8ff]/75 hover:text-white transition-colors font-bold ml-0.5">✕</button>
    </span>
  );
}
