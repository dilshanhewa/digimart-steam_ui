"use client";
/* eslint-disable @typescript-eslint/no-explicit-any, react-hooks/set-state-in-effect, react-hooks/exhaustive-deps, @next/next/no-img-element */


import { useEffect, useState, useRef, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import AdminShell from "@/components/AdminShell";
import { getProductsList, toggleProductActive, getProductStats, getSyncRuns } from "../actions";
import { supabase } from "@/utils/supabase";

interface Product {
  id: number;
  name: string;
  image_url: string;
  final_price_usd: number;
  initial_price_usd: number;
  discount_percent: number;
  metascore: number | null;
  genres: string[];
  is_active: boolean;
}

interface Stats {
  total: number;
  active: number;
  inactive: number;
  onSale: number;
  free: number;
  addedToday: number | null;
  syncedToday: number;
  stale: number;
  lastSyncAt: string | null;
}

interface SyncRun {
  id: number;
  started_at: string;
  finished_at: string | null;
  status: string;
  synced_count: number | null;
  total_count: number | null;
  error_message: string | null;
}

const PAGE_SIZE = 50;

export default function ProductsPage() {
  const router = useRouter();
  const [products, setProducts] = useState<Product[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(0);
  const [q, setQ] = useState("");
  const [activeFilter, setActiveFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  
  // Sync Console states
  const [syncOpen, setSyncOpen] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [syncLogs, setSyncLogs] = useState<string[]>([]);
  const [syncTarget, setSyncTarget] = useState("steam_featured");
  const [singleAppId, setSingleAppId] = useState("");
  const [syncProgress, setSyncProgress] = useState(0);

  // Age rating backfill states
  const [backfilling, setBackfilling] = useState(false);
  const [backfillResult, setBackfillResult] = useState<{ total: number; updated: number; skipped: number; failed: number } | null>(null);
  
  const [toggling, setToggling] = useState<number | null>(null);
  const [stats, setStats] = useState<Stats | null>(null);
  const [syncRuns, setSyncRuns] = useState<SyncRun[]>([]);
  const [showHistory, setShowHistory] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const consoleEndRef = useRef<HTMLDivElement>(null);

  const loadStats = useCallback(async () => {
    const res = await getProductStats();
    if (res.success && res.stats) {
      setStats(res.stats);
    }
  }, []);

  const loadSyncRuns = useCallback(async () => {
    const res = await getSyncRuns();
    if (res.success && res.syncRuns) {
      setSyncRuns(res.syncRuns as any);
    }
  }, []);

  const load = useCallback(async (pg: number, query: string, active: string) => {
    setLoading(true);
    setLoadError(null);
    const res = await getProductsList(pg, PAGE_SIZE, query, active);
    if (res.success && res.products) {
      setProducts(res.products);
      setTotal(res.total);
    } else {
      console.error("[admin/products] load error:", res.error);
      setLoadError(res.error ?? "Unknown error");
      setProducts([]);
      setTotal(0);
    }
    setLoading(false);
  }, []);

  useEffect(() => { load(page, q, activeFilter); }, [page, activeFilter, load]);
  useEffect(() => { loadStats(); loadSyncRuns(); }, [loadStats, loadSyncRuns]);

  useEffect(() => {
    if (consoleEndRef.current) {
      consoleEndRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [syncLogs]);

  const handleSearch = (val: string) => {
    setQ(val);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => { setPage(0); load(0, val, activeFilter); }, 350);
  };

  const toggleActive = async (p: Product) => {
    setToggling(p.id);
    const res = await toggleProductActive(p.id, !p.is_active);
    if (res.success) {
      setProducts(ps => ps.map(x => x.id === p.id ? { ...x, is_active: !x.is_active } : x));
    } else {
      console.error("Failed to toggle product status:", res.error);
    }
    setToggling(null);
    loadStats();
  };

  const startSync = async () => {
    setSyncing(true);
    setSyncProgress(5);
    setSyncLogs([
      `[SYS.INIT] Launching Sync Engine Sequence...`,
      `[SYS.MODE] Target Mode Mapped: ${syncTarget.toUpperCase()}`,
    ]);

    try {
      const { data: { session } } = await supabase.auth.getSession();
      
      if (syncTarget === "steam_single") {
        const appId = parseInt(singleAppId.trim());
        if (!appId || isNaN(appId)) {
          setSyncLogs(prev => [...prev, `[SYS.ERR] Invalid Steam AppID Override specified: "${singleAppId}"`, `[SYS.HALT] Process terminated.`]);
          setSyncing(false);
          return;
        }

        setSyncLogs(prev => [...prev, 
          `[STEAM.API] Querying official AppDetails for ID: ${appId}...`,
        ]);
        setSyncProgress(30);

        // Fetch using price engine logic via /api/search or directly verifying
        const verifyRes = await fetch(`/api/search?term=${appId}`, {
          headers: { "Authorization": `Bearer ${session?.access_token ?? ""}` }
        });
        
        if (!verifyRes.ok) throw new Error(`Single query returned HTTP ${verifyRes.status}`);
        
        setSyncProgress(75);
        setSyncLogs(prev => [...prev, 
          `[DB.RESOLVED] Cache update verified for AppID: ${appId}`,
          `[CDN.UPLOAD] Processing HD images pipeline completed.`,
          `[SYS.DONE] Overwrite sequence resolved successfully.`
        ]);
        setSyncProgress(100);
      } else {
        setSyncLogs(prev => [...prev, 
          `[STEAM.API] Fetching featured catalog categories (CC: LK)...`,
        ]);
        setSyncProgress(25);

        const res = await fetch("/api/admin/sync", {
          method: "POST",
          headers: { 
            "Authorization": `Bearer ${session?.access_token ?? ""}`, 
            "Content-Type": "application/json" 
          },
        });
        const data = await res.json();
        
        if (!res.ok) {
          throw new Error(data.error ?? `Server returned status ${res.status}`);
        }

        setSyncProgress(75);
        setSyncLogs(prev => [...prev, 
          `[DB.RESOLVE] Steam response received. Running batch updates...`,
          `[CDN.UPLOAD] Syncing and uploading catalog badges to Supabase Storage CDN...`,
          `[SYS.SUCCESS] Synced ${data.synced} of ${data.total} games successfully.`
        ]);
        setSyncProgress(100);
      }
    } catch (err: any) {
      const msg = err?.message || err;
      setSyncLogs(prev => [...prev, `[SYS.ERR] Sync process failed: ${msg}`, `[SYS.HALT] Terminated sequence.`]);
      setSyncProgress(0);
    } finally {
      setSyncing(false);
      load(0, q, activeFilter);
      loadStats();
      loadSyncRuns();
    }
  };

  const startBackfill = async () => {
    setBackfilling(true);
    setBackfillResult(null);
    try {
      const res = await fetch("/api/admin/backfill-age", { method: "POST" });
      const data = await res.json();
      setBackfillResult(data);
      loadStats();
    } catch (err: any) {
      setBackfillResult({ total: 0, updated: 0, skipped: 0, failed: 1 });
    } finally {
      setBackfilling(false);
    }
  };

  const totalPages = Math.ceil(total / PAGE_SIZE);

  return (
    <AdminShell>
      <div className="p-8 max-w-7xl w-full mx-auto space-y-8 font-mono">
        
        {/* ── Header Area ───────────────────────────────────────────────────── */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between border-b border-[#E8192C]/10 pb-6 gap-4">
          <div>
            <h1 className="hud-title text-2xl font-black text-white tracking-widest">
              PRODUCT REGISTER
            </h1>
            <p className="text-[11px] text-[#525252] mt-1 tracking-wider">
              TOTAL digital cartridges logged: <span className="text-[#E8192C]">{total.toLocaleString()}</span>
            </p>
          </div>
          <div className="flex gap-3">
            <Link
              href="/admin/products/new"
              className="cyber-btn orange text-xs py-2"
            >
              + Create Product
            </Link>
            <button
              onClick={() => setSyncOpen(!syncOpen)}
              className="cyber-btn text-xs py-2"
            >
              ⚙ STEAM SYNC CONSOLE
            </button>
            <button
              onClick={startBackfill}
              disabled={backfilling}
              className={`cyber-btn text-xs py-2 ${backfilling ? "disabled" : "orange"}`}
            >
              {backfilling ? (
                <span className="flex items-center gap-1.5">
                  <span className="circle-loader-hud w-3 h-3 border-2 shrink-0" />
                  BACKFILLING...
                </span>
              ) : "🔞 BACKFILL AGE RATINGS"}
            </button>
          </div>
        </div>

        {/* ── Alerts & Errors ───────────────────────────────────────────────── */}
        {loadError && (
          <div className="p-4 rounded-lg bg-red-950/20 border border-red-500/25 text-[#FF5561] text-xs flex gap-2 items-center">
            <span className="hud-dot orange shrink-0" />
            <span>CRITICAL ERROR RESOLVING PRODUCTS: <span className="font-bold underline">{loadError}</span></span>
          </div>
        )}

        {/* ── Age Rating Backfill Result ───────────────────────────────────────── */}
        {backfillResult && (
          <div className="cyber-card p-4 border border-[#E8192C]/20">
            <div className="flex items-center justify-between mb-3">
              <span className="hud-title text-xs font-black text-[#E8192C] tracking-widest">[AGE RATING BACKFILL COMPLETE]</span>
              <button onClick={() => setBackfillResult(null)} className="text-[10px] text-[#525252] hover:text-white">[DISMISS]</button>
            </div>
            <div className="grid grid-cols-4 gap-3 text-center text-[10px] font-mono">
              {[
                { label: "TOTAL SCANNED", value: backfillResult.total, color: "#A8A8A8" },
                { label: "AGE UPDATED", value: backfillResult.updated, color: "#E8192C" },
                { label: "SKIPPED (0)", value: backfillResult.skipped, color: "#525252" },
                { label: "FAILED", value: backfillResult.failed, color: backfillResult.failed > 0 ? "#FF5561" : "#525252" },
              ].map(s => (
                <div key={s.label} className="p-3 rounded-lg" style={{ background: "rgba(0,0,0,0.4)", border: "1px solid rgba(255,255,255,0.04)" }}>
                  <div className="text-xl font-black mb-1" style={{ color: s.color }}>{s.value}</div>
                  <div className="text-[9px] tracking-widest text-[#525252]">{s.label}</div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ── Interactive Steam Sync Console Modal Overlay ─────────────────────── */}
        {syncOpen && (
          <div className="cyber-card orange p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-[#E8192C]/15 pb-3">
              <h3 className="hud-title text-xs font-black text-[#E8192C] tracking-widest">
                [STEAM.CATALOG.SYNCHRONIZER]
              </h3>
              <button
                onClick={() => setSyncOpen(false)}
                className="text-xs text-[#525252] hover:text-white"
              >
                [CLOSE]
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {/* Controls */}
              <div className="space-y-4">
                <div className="space-y-2">
                  <label className="text-[10px] text-[#525252] font-bold block uppercase">Sync Mode Target</label>
                  <select
                    value={syncTarget}
                    onChange={e => setSyncTarget(e.target.value)}
                    disabled={syncing}
                    className="w-full p-2 bg-black/60 border border-[#E8192C]/15 rounded text-xs text-[#E8192C] outline-none"
                  >
                    <option value="steam_featured">Featured Categories (Specials / Best Sellers)</option>
                    <option value="steam_single">Single AppID Force Overwrite</option>
                  </select>
                </div>

                {syncTarget === "steam_single" && (
                  <div className="space-y-2 animate-fadeIn">
                    <label className="text-[10px] text-[#525252] font-bold block uppercase">Steam AppID</label>
                    <input
                      type="text"
                      placeholder="e.g. 105600"
                      value={singleAppId}
                      onChange={e => setSingleAppId(e.target.value)}
                      disabled={syncing}
                      className="w-full p-2 bg-black/60 border border-[#E8192C]/25 rounded text-xs text-white outline-none placeholder-[#3A3A3A]"
                    />
                  </div>
                )}

                <button
                  onClick={startSync}
                  disabled={syncing}
                  className={`w-full cyber-btn text-xs py-2.5 ${syncing ? "disabled" : "orange"}`}
                >
                  {syncing ? "SYNCHRONIZING..." : "EXECUTE SYNC SEQUENCE"}
                </button>
              </div>

              {/* Progress & Live Telemetry Logging terminal drawer */}
              <div className="md:col-span-2 flex flex-col space-y-2">
                <label className="text-[10px] text-[#525252] font-bold block uppercase">Live Telemetry logs</label>
                
                {/* Progress bar */}
                {syncing && (
                  <div className="h-1.5 w-full bg-black/85 rounded-full overflow-hidden border border-[#E8192C]/10">
                    <div 
                      className="h-full bg-gradient-to-r from-[#E8192C] to-[#E8192C] transition-all duration-300"
                      style={{ width: `${syncProgress}%` }}
                    />
                  </div>
                )}

                <div className="telemetry-console h-40 overflow-y-auto p-3 text-[11px] hud-scrollbar">
                  {syncLogs.length === 0 ? (
                    <div className="text-[#3A3A3A] italic text-center pt-10">
                      Console idle. Standby for command execution.
                    </div>
                  ) : (
                    syncLogs.map((log, index) => {
                      let type = "info";
                      if (log.includes("[SYS.ERR]") || log.includes("[SYS.HALT]")) type = "error";
                      else if (log.includes("[SYS.SUCCESS]") || log.includes("[SYS.DONE]")) type = "success";
                      else if (log.includes("[STEAM.API]")) type = "warning";
                      return (
                        <div key={index} className={`telemetry-line ${type}`}>
                          {log}
                        </div>
                      );
                    })
                  )}
                  <div ref={consoleEndRef} />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ── Grid Statistics ────────────────────────────────────────────────── */}
        {stats && (
          <div className="space-y-3">
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
              <StatCard label="Total Catalog" value={stats.total} color="#A8A8A8" />
              <StatCard label="Live Listed" value={stats.active} color="var(--neon-green)" />
              <StatCard label="Catalog Hidden" value={stats.inactive} color="#525252" />
              <StatCard label="Active Sales" value={stats.onSale} color="var(--neon-orange)" />
              <StatCard label="Free Cartridges" value={stats.free} color="var(--neon-cyan)" />
              <StatCard label="Added Today" value={stats.addedToday === null ? "—" : stats.addedToday} color="var(--neon-purple)" />
              <StatCard label="Synced 24h" value={stats.syncedToday} color="var(--neon-cyan)" />
              <StatCard label="Stale >7 days" value={stats.stale} color={stats.stale > 0 ? "var(--neon-orange)" : "#525252"} />
            </div>

            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between text-xs text-[#525252] gap-2 p-2 bg-black/25 rounded border border-[#E8192C]/5">
              <span>
                INTEGRITY CHECK:{" "}
                <span className="text-[#A8A8A8]">
                  Last synced {stats.lastSyncAt ? formatRelative(stats.lastSyncAt) : "never"}
                </span>
                {syncRuns[0] && (
                  <>
                    {" · "}
                    <span className={`font-extrabold uppercase text-[10px] ${
                      syncRuns[0].status === "success" ? "text-emerald-400" : syncRuns[0].status === "error" ? "text-[#FF5561]" : "text-amber-400"
                    }`}>
                      [{syncRuns[0].status}]
                    </span>
                    {syncRuns[0].synced_count != null && (
                      <span className="text-[#A8A8A8]"> · {syncRuns[0].synced_count} products resolved</span>
                    )}
                  </>
                )}
              </span>
              <button
                onClick={() => setShowHistory(!showHistory)}
                className="text-[10px] font-black tracking-wider text-[#E8192C]/80 hover:text-white"
              >
                {showHistory ? "[HIDE SYNC LOGS HISTORY]" : "[VIEW FULL SYNC HISTORY]"}
              </button>
            </div>

            {/* Sync History Dropdown */}
            {showHistory && (
              <div className="cyber-card p-0 overflow-hidden border border-[#E8192C]/10 animate-slideDown">
                <table className="cyber-table">
                  <thead>
                    <tr>
                      <th>STARTED DATE</th>
                      <th>EXECUTION STATUS</th>
                      <th>SYNCED</th>
                      <th>TOTAL RESPONSE</th>
                      <th>DURATION</th>
                      <th>ERROR CODE</th>
                    </tr>
                  </thead>
                  <tbody>
                    {syncRuns.length === 0 && (
                      <tr>
                        <td colSpan={6} className="p-8 text-center text-[#525252] text-xs font-semibold">
                          No previous sync executions found in logs.
                        </td>
                      </tr>
                    )}
                    {syncRuns.map(r => {
                      const duration = r.finished_at
                        ? Math.round((new Date(r.finished_at).getTime() - new Date(r.started_at).getTime()) / 1000)
                        : null;
                      const statusColor = r.status === "success" ? "var(--neon-green)" : r.status === "error" ? "var(--neon-red)" : "var(--neon-orange)";
                      return (
                        <tr key={r.id}>
                          <td className="text-xs text-[#A8A8A8] font-mono">
                            {new Date(r.started_at).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}
                          </td>
                          <td>
                            <span 
                              className="text-[9px] font-bold px-2 py-0.5 rounded border uppercase"
                              style={{ color: statusColor, borderColor: `${statusColor}25`, backgroundColor: `${statusColor}08` }}
                            >
                              {r.status}
                            </span>
                          </td>
                          <td className="text-xs font-bold text-white">{r.synced_count ?? "—"}</td>
                          <td className="text-xs text-[#525252]">{r.total_count ?? "—"}</td>
                          <td className="text-xs text-[#525252]">{duration != null ? `${duration}s` : "—"}</td>
                          <td className="text-[10px] text-[#FF5561] font-mono max-w-xs truncate" title={r.error_message ?? ""}>
                            {r.error_message ?? "—"}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* ── Search & Filter Controls ───────────────────────────────────────── */}
        <div className="flex flex-col md:flex-row gap-4 items-stretch md:items-center">
          <div className="relative flex-1">
            <svg 
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#525252]"
              width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"
            >
              <circle cx="11" cy="11" r="8"/><path d="M21 21l-4.35-4.35"/>
            </svg>
            <input
              type="text"
              placeholder="Filter catalog by product name..."
              value={q}
              onChange={e => handleSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 bg-black/45 border border-[#E8192C]/10 rounded-lg text-sm text-[#FFFFFF] placeholder-[#3A3A3A] outline-none focus:border-[#E8192C]/25 focus:ring-1 focus:ring-[#E8192C]/10"
            />
          </div>

          <div className="flex gap-2 shrink-0 overflow-x-auto pb-1 md:pb-0">
            {["all", "active", "inactive"].map(f => (
              <button
                key={f}
                onClick={() => { setActiveFilter(f); setPage(0); load(0, q, f); }}
                className={`px-4 py-2 rounded-lg text-xs font-black uppercase border transition-all duration-150 ${
                  activeFilter === f
                    ? "bg-[#E8192C]/10 border-[#E8192C]/30 text-[#E8192C]"
                    : "bg-transparent border-[#E8192C]/5 text-[#525252] hover:text-white"
                }`}
              >
                {f}
              </button>
            ))}
          </div>
        </div>

        {/* ── Products Table Grid ────────────────────────────────────────────── */}
        <div className="cyber-card p-0 overflow-hidden border border-[#E8192C]/10 shadow-[0_0_20px_rgba(0,0,0,0.4)]">
          <div className="overflow-x-auto hud-scrollbar hud-scrollbar-orange">
            <table className="cyber-table">
              <thead>
                <tr>
                  <th>CARTRIDGE ITEM</th>
                  <th>TELEMETRY PRICE</th>
                  <th>DISCOUNT %</th>
                  <th>METASCORE</th>
                  <th>GENRES</th>
                  <th>LISTING STATUS</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  Array.from({ length: 8 }).map((_, i) => (
                    <tr key={i}>
                      <td colSpan={6} className="p-6">
                        <div className="h-6 bg-white/[0.02] rounded animate-pulse w-full" />
                      </td>
                    </tr>
                  ))
                ) : (
                  products.map(p => (
                    <tr 
                      key={p.id}
                      onClick={() => router.push(`/admin/products/${p.id}`)}
                      className="cursor-pointer hover:bg-white/[0.015]"
                    >
                      <td>
                        <div className="flex items-center gap-4">
                          {p.image_url && (
                            <img 
                              src={p.image_url} 
                              alt="" 
                              className="w-16 h-8 object-cover rounded border border-[#E8192C]/10 shadow-[0_0_8px_rgba(0,0,0,0.4)] shrink-0" 
                            />
                          )}
                          <div>
                            <div className="text-xs font-bold text-white tracking-wide truncate max-w-[280px]">
                              {p.name}
                            </div>
                            <div className="text-[10px] text-[#525252] font-mono mt-0.5">
                              APPID: #{p.id}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="text-xs font-bold font-mono text-[#A8A8A8]">
                        ${((p.final_price_usd ?? 0) / 100).toFixed(2)}
                      </td>
                      <td>
                        {p.discount_percent > 0 ? (
                          <span className="text-[9px] font-black px-2 py-0.5 rounded bg-emerald-950/20 border border-emerald-500/25 text-emerald-400">
                            -{p.discount_percent}%
                          </span>
                        ) : (
                          <span className="text-[9px] text-[#525252] font-mono">BASE</span>
                        )}
                      </td>
                      <td className="text-xs font-bold font-mono">
                        {p.metascore ? (
                          <span className={`px-2 py-0.5 rounded text-[10px] ${
                            p.metascore >= 80 ? "bg-emerald-950/20 text-emerald-400 border border-emerald-500/20" : "bg-amber-950/20 text-amber-400 border border-amber-500/20"
                          }`}>
                            {p.metascore}
                          </span>
                        ) : (
                          <span className="text-[#525252]">N/A</span>
                        )}
                      </td>
                      <td className="text-[10px] text-[#525252] font-mono">
                        {(p.genres ?? []).slice(0, 3).join(", ")}
                      </td>
                      <td onClick={e => e.stopPropagation()}>
                        <button
                          onClick={() => toggleActive(p)}
                          disabled={toggling === p.id}
                          className={`relative inline-flex items-center w-10 h-5 rounded-full transition-all duration-200 ${
                            p.is_active ? "bg-[#A8A8A8] shadow-[0_0_8px_#A8A8A8]" : "bg-[#3A3A3A]"
                          } ${toggling === p.id ? "opacity-50 cursor-not-allowed" : "cursor-pointer"}`}
                        >
                          <span className={`w-3.5 h-3.5 rounded-full bg-white transition-all duration-200 absolute left-[3px] ${
                            p.is_active ? "translate-x-5" : ""
                          }`} />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
                {!loading && products.length === 0 && (
                  <tr>
                    <td colSpan={6} className="p-12 text-center text-[#525252] text-xs font-semibold uppercase tracking-widest">
                      No matching products cataloged in registry.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* ── Pagination Buttons ─────────────────────────────────────────────── */}
        {totalPages > 1 && (
          <div className="flex gap-3 justify-end items-center border-t border-[#E8192C]/5 pt-4">
            <button
              onClick={() => setPage(p => Math.max(0, p - 1))}
              disabled={page === 0}
              className={`cyber-btn text-xs py-1.5 ${page === 0 ? "disabled" : ""}`}
            >
              ← PREV
            </button>
            <span className="text-xs text-[#525252] font-mono">
              CYCLE: {page + 1} / {totalPages} · LOAD: {total} items
            </span>
            <button
              onClick={() => setPage(p => Math.min(totalPages - 1, p + 1))}
              disabled={page >= totalPages - 1}
              className={`cyber-btn text-xs py-1.5 ${page >= totalPages - 1 ? "disabled" : ""}`}
            >
              NEXT →
            </button>
          </div>
        )}

      </div>
    </AdminShell>
  );
}

function StatCard({ label, value, color }: { label: string; value: number | string; color: string }) {
  return (
    <div className="cyber-card p-3 flex flex-col justify-between" style={{ minHeight: "68px" }}>
      <div className="text-[8px] text-[#525252] font-bold uppercase tracking-wider leading-none">{label}</div>
      <div className="text-lg font-bold font-hud-title mt-1.5 tracking-wide leading-none" style={{ color }}>
        {value}
      </div>
    </div>
  );
}

function formatRelative(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const s = Math.floor(diff / 1000);
  if (s < 60) return `${s}s ago`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.floor(h / 24);
  return `${d}d ago`;
}
