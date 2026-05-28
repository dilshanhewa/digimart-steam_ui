"use client";

import { useEffect, useState } from "react";
import AdminShell from "@/components/AdminShell";
import { getAnalyticsData } from "../actions";

const STATUS_COLORS: Record<string, string> = {
  pending: "var(--neon-orange)",
  processing: "var(--neon-cyan)",
  delivered: "var(--neon-green)",
  cancelled: "var(--neon-red)",
  refunded: "var(--neon-purple)",
};

function fmt(n: number) {
  if (n >= 1_000_000) return `Rs. ${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `Rs. ${(n / 1_000).toFixed(0)}K`;
  return `Rs. ${Math.round(n).toLocaleString()}`;
}

export default function AnalyticsPage() {
  const [loading, setLoading] = useState(true);
  const [chart30, setChart30] = useState<{ date: string; revenue: number; orders: number }[]>([]);
  const [statusBreak, setStatusBreak] = useState<{ status: string; count: number }[]>([]);
  const [topGames, setTopGames] = useState<{ name: string; count: number; id: number }[]>([]);
  const [summary, setSummary] = useState({ totalRevenue: 0, totalOrders: 0, avgOrder: 0, bestDay: { date: "", revenue: 0 } });

  useEffect(() => {
    (async () => {
      const res = await getAnalyticsData();
      if (res.success && res.chart30 && res.summary) {
        setChart30(res.chart30);
        setStatusBreak(res.statusBreak ?? []);
        setTopGames(res.topGames ?? []);
        setSummary(res.summary);
      } else {
        console.error("Failed to load analytics telemetry:", res.error);
      }
      setLoading(false);
    })();
  }, []);

  const maxRev = Math.max(...chart30.map(d => d.revenue), 1);
  const maxOrders = Math.max(...chart30.map(d => d.orders), 1);
  const totalStatus = statusBreak.reduce((s, x) => s + x.count, 0);
  const maxGameCount = Math.max(...topGames.map(g => g.count), 1);

  return (
    <AdminShell>
      <div className="p-8 max-w-7xl w-full mx-auto space-y-8 font-mono">

        {/* ── Header ────────────────────────────────────────────────────────── */}
        <div className="border-b border-[#E8192C]/10 pb-6">
          <h1 className="hud-title text-2xl font-black text-white tracking-widest">
            ANALYTICS TELEMETRY
          </h1>
          <p className="text-[11px] text-[#525252] mt-1 tracking-wider">
            RECORDED TIMEFRAME: <span className="text-[#E8192C]">LAST 30 DAYS ACTIVE CYCLES</span>
          </p>
        </div>

        {/* ── Summary Cards ─────────────────────────────────────────────────── */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {[
            { label: "30-Day Gross Revenue", value: fmt(summary.totalRevenue), color: "orange", sub: "Delivered metrics payload" },
            { label: "Total Logged Orders", value: summary.totalOrders, color: "cyan", sub: "All database transaction packets" },
            { label: "Average Cartridge Spend", value: fmt(summary.avgOrder), color: "green", sub: "Delivered averages per transaction" },
            { 
              label: "Highest Single Revenue Day", 
              value: summary.bestDay.revenue ? fmt(summary.bestDay.revenue) : "—", 
              color: "purple", 
              sub: summary.bestDay.date ? new Date(summary.bestDay.date + "T00:00:00").toLocaleDateString("en-GB", { day: "numeric", month: "short" }) : "No data logged" 
            },
          ].map(({ label, value, color, sub }) => (
            <div key={label} className={`cyber-card ${color} p-5`}>
              <div className="text-[9px] text-[#525252] tracking-wider uppercase font-bold">{label}</div>
              <div className="text-xl font-black mt-2 mb-1 font-hud-title text-white tracking-wider">
                {value}
              </div>
              <div className="text-[10px] text-[#525252] font-semibold">{sub}</div>
            </div>
          ))}
        </div>

        {/* ── Revenue 30-Day Line SVG Chart ─────────────────────────────────────── */}
        <div className="cyber-card p-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-[#E8192C]/10 pb-4 mb-4 gap-2">
            <span className="font-hud-title text-xs font-black text-white tracking-widest">
              [30DAY.REVENUE.VS.ORDERS]
            </span>
            <div className="flex gap-4 text-[9px] tracking-widest font-bold">
              <span className="flex items-center gap-1.5 text-[#E8192C]">
                <span className="w-2 h-2 rounded-full bg-[#E8192C] shadow-[0_0_8px_#E8192C]" />
                REVENUE (LKR)
              </span>
              <span className="flex items-center gap-1.5 text-[#E8192C]">
                <span className="w-2 h-2 rounded-full bg-[#E8192C] shadow-[0_0_8px_#E8192C]" />
                ORDERS QUANTITY
              </span>
            </div>
          </div>

          {loading ? (
            <div className="h-48 w-full bg-black/35 rounded-lg flex items-center justify-center border border-[#E8192C]/5">
              <div className="circle-loader-hud" />
            </div>
          ) : (
            <div className="w-full min-h-[240px] flex items-end">
              <svg viewBox="0 0 900 160" className="w-full h-full overflow-visible select-none">
                <defs>
                  <linearGradient id="glowOrange30" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="var(--neon-orange)" stopOpacity="0.4" />
                    <stop offset="100%" stopColor="var(--neon-orange)" stopOpacity="0.0" />
                  </linearGradient>
                  <linearGradient id="glowCyan30" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="var(--neon-cyan)" stopOpacity="0.25" />
                    <stop offset="100%" stopColor="var(--neon-cyan)" stopOpacity="0.0" />
                  </linearGradient>
                </defs>

                {/* Gridlines */}
                {[0, 40, 80, 120].map((y) => (
                  <line key={y} x1="20" y1={y + 10} x2="880" y2={y + 10} stroke="rgba(255,255,255,0.015)" />
                ))}

                {(() => {
                  const pCount = chart30.length;
                  const step = 860 / (pCount - 1);

                  const revPts = chart30.map((d, i) => ({
                    x: i * step + 20,
                    y: 130 - (d.revenue / maxRev) * 110 + 10
                  }));

                  const ordPts = chart30.map((d, i) => ({
                    x: i * step + 20,
                    y: 130 - (d.orders / maxOrders) * 90 + 10
                  }));

                  const revPathStr = revPts.map((p, i) => `${i === 0 ? "M" : "L"} ${p.x} ${p.y}`).join(" ");
                  const revAreaStr = `${revPathStr} L ${revPts[pCount-1].x} 140 L ${revPts[0].x} 140 Z`;

                  const ordPathStr = ordPts.map((p, i) => `${i === 0 ? "M" : "L"} ${p.x} ${p.y}`).join(" ");
                  const ordAreaStr = `${ordPathStr} L ${ordPts[pCount-1].x} 140 L ${ordPts[0].x} 140 Z`;

                  return (
                    <g>
                      <path d={ordAreaStr} fill="url(#glowCyan30)" />
                      <path d={revAreaStr} fill="url(#glowOrange30)" />

                      <path d={ordPathStr} fill="none" stroke="var(--neon-cyan)" strokeWidth="2" opacity="0.7" />
                      <path d={revPathStr} fill="none" stroke="var(--neon-orange)" strokeWidth="2.5" className="drop-shadow-[0_0_6px_var(--neon-orange)]" />

                      {/* Hover grid trackers */}
                      {chart30.map((d, i) => {
                        const rP = revPts[i];
                        if (i % 5 !== 0) return null;
                        return (
                          <g key={d.date}>
                            <line x1={rP.x} y1="10" x2={rP.x} y2="140" stroke="rgba(255,255,255,0.03)" strokeWidth="1" />
                            <circle cx={rP.x} cy={rP.y} r="3" fill="#fff" stroke="var(--neon-orange)" strokeWidth="2" />
                            <text x={rP.x} y="154" fill="#525252" fontSize="8" textAnchor="middle" fontWeight="bold">
                              {new Date(d.date + "T00:00:00").toLocaleDateString("en-US", { day: "numeric", month: "short" })}
                            </text>
                          </g>
                        );
                      })}
                    </g>
                  );
                })()}
              </svg>
            </div>
          )}
        </div>

        {/* ── Status Breakdown & Top Games ──────────────────────────────────── */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

          {/* Pipeline breakdown */}
          <div className="cyber-card p-5">
            <h3 className="font-hud-title text-xs font-black text-white tracking-widest border-b border-[#E8192C]/10 pb-3 mb-4">
              [ORDER.PIPELINE.STATUS.BREAKDOWN]
            </h3>
            {loading ? (
              <div className="h-40 bg-white/[0.01] rounded animate-pulse" />
            ) : statusBreak.length > 0 ? (
              <div className="space-y-4 font-mono">
                {statusBreak.map(({ status, count }) => {
                  const pct = totalStatus ? Math.round((count / totalStatus) * 100) : 0;
                  const color = STATUS_COLORS[status] ?? "#525252";
                  return (
                    <div key={status}>
                      <div className="flex justify-between text-xs mb-1">
                        <span className="text-[#A8A8A8] font-bold uppercase tracking-wider">{status}</span>
                        <span className="font-bold font-mono" style={{ color }}>{count} ({pct}%)</span>
                      </div>
                      <div className="h-2 rounded bg-black/60 overflow-hidden border border-white/[0.03]">
                        <div 
                          className="h-full rounded transition-all duration-500" 
                          style={{ width: `${pct}%`, backgroundColor: color, boxShadow: `0 0 6px ${color}` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="text-[#525252] text-xs font-bold text-center py-10 uppercase tracking-widest">
                No orders compiled within range.
              </div>
            )}
          </div>

          {/* Top Products Leaderboard */}
          <div className="cyber-card orange p-5">
            <h3 className="font-hud-title text-xs font-black text-[#E8192C] tracking-widest border-b border-[#E8192C]/10 pb-3 mb-4">
              [TOP.CATALOG.GAMES.LEADERBOARD]
            </h3>
            {loading ? (
              <div className="h-40 bg-white/[0.01] rounded animate-pulse" />
            ) : topGames.length > 0 ? (
              <div className="space-y-3 font-mono">
                {topGames.map((g, i) => (
                  <div key={g.id} className="flex items-center gap-3">
                    <span 
                      className="w-6 text-xs font-black text-center shrink-0"
                      style={{ color: i < 3 ? "var(--neon-orange)" : "#525252" }}
                    >
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    <div className="flex-1 min-w-0">
                      <div className="text-xs font-bold text-white truncate mb-1">
                        {g.name}
                      </div>
                      <div className="h-1.5 rounded bg-black/60 overflow-hidden border border-white/[0.02]">
                        <div 
                          className="h-full rounded"
                          style={{ 
                            width: `${(g.count / maxGameCount) * 100}%`, 
                            backgroundColor: i < 3 ? "var(--neon-orange)" : "var(--neon-cyan)" 
                          }}
                        />
                      </div>
                    </div>
                    <span className="text-xs font-bold font-mono text-[#A8A8A8] shrink-0">
                      {g.count} UNIT{g.count !== 1 ? "S" : ""}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-[#525252] text-xs font-bold text-center py-10 uppercase tracking-widest">
                No telemetry transaction logs found.
              </div>
            )}
          </div>

        </div>

      </div>
    </AdminShell>
  );
}
