"use client";
/* eslint-disable @typescript-eslint/no-explicit-any */


import { useEffect, useState } from "react";
import Link from "next/link";
import AdminShell from "@/components/AdminShell";
import { getDashboardStats } from "./actions";

const STATUS_COLORS: Record<string, string> = {
  pending: "var(--neon-orange)",
  processing: "var(--neon-cyan)",
  delivered: "var(--neon-green)",
  cancelled: "var(--neon-red)",
  refunded: "var(--neon-purple)",
};

function fmt(n: number) {
  return `Rs. ${Math.round(n).toLocaleString("en-LK")}`;
}

function getDateStr(d: Date) {
  return d.toISOString().split("T")[0];
}

export default function AdminDashboard() {
  const [stats, setStats] = useState({
    totalProducts: 0,
    activeProducts: 0,
    totalOrders: 0,
    pendingOrders: 0,
    processingOrders: 0,
    deliveredOrders: 0,
    totalRevenue: 0,
    monthRevenue: 0,
    avgOrderValue: 0,
  });
  const [recentOrders, setRecentOrders] = useState<any[]>([]);
  const [chartData, setChartData] = useState<{ date: string; revenue: number; orders: number }[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const res = await getDashboardStats();
      if (res.success && res.stats && res.chartData) {
        setStats(res.stats);
        setRecentOrders(res.recentOrders ?? []);
        setChartData(res.chartData);
      } else {
        console.error("Failed to load dashboard telemetry:", res.error);
      }
      setLoading(false);
    })();
  }, []);

  if (loading) {
    return (
      <AdminShell>
        <div className="flex-1 flex flex-col items-center justify-center p-20">
          <div className="circle-loader-hud mb-4" />
          <div className="font-mono text-xs tracking-widest text-[#E8192C]/80 uppercase animate-pulse">
            Establishing Telemetry Link...
          </div>
        </div>
      </AdminShell>
    );
  }

  const maxRev = Math.max(...chartData.map(d => d.revenue), 1);
  const maxOrd = Math.max(...chartData.map(d => d.orders), 1);
  const today = getDateStr(new Date());

  return (
    <AdminShell>
      <div className="p-8 max-w-7xl w-full mx-auto space-y-8 font-mono">
        
        {/* ── Dashboard Header ──────────────────────────────────────────────── */}
        <div className="flex items-start justify-between border-b border-[#E8192C]/10 pb-6">
          <div>
            <h1 className="hud-title text-2xl font-black text-white tracking-widest">
              SYSTEM DASHBOARD
            </h1>
            <p className="text-[11px] text-[#525252] mt-1 tracking-wider">
              HOST DIRECTORY: <span className="text-[#E8192C]">/ADMIN</span> · LIVE REAL-TIME FEED
            </p>
          </div>
          <div className="text-right">
            <div className="text-[13px] text-white font-bold tracking-widest uppercase">
              {new Date().toLocaleDateString("en-US", { weekday: "long", month: "short", day: "numeric", year: "numeric" })}
            </div>
            <div className="text-[10px] text-[#525252] mt-0.5 tracking-[0.15em] font-bold">
              SYSTEM CLOCK STATUS: [SECURE.SYNCED]
            </div>
          </div>
        </div>

        {/* ── Key Financial Indicators ───────────────────────────────────────── */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <StatCard
            label="Gross Telemetry Revenue"
            value={fmt(stats.totalRevenue)}
            color="orange"
            desc="Accumulated earnings from delivered orders"
            indicator="Rs"
          />
          <StatCard
            label="Current Month Cycles"
            value={fmt(stats.monthRevenue)}
            color="green"
            desc="Monthly delivered quota metrics"
            indicator="MO"
          />
          <StatCard
            label="Average Transaction telemetry"
            value={fmt(stats.avgOrderValue)}
            color="cyan"
            desc="Averaged revenue payload per delivery"
            indicator="AVG"
          />
        </div>

        {/* ── Grid Count Matrix Stats ────────────────────────────────────────── */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
          {[
            { label: "PRODUCTS LOGGED", value: stats.totalProducts, color: "#A8A8A8", labelSub: "Catalog" },
            { label: "ACTIVE CATALOG", value: stats.activeProducts, color: "var(--neon-green)", labelSub: "Active" },
            { label: "TOTAL TRANSACTIONS", value: stats.totalOrders, color: "#A8A8A8", labelSub: "Orders" },
            { label: "PENDING PAYLOADS", value: stats.pendingOrders, color: "var(--neon-orange)", labelSub: "Attention" },
            { label: "IN FULL PROCESSING", value: stats.processingOrders, color: "var(--neon-cyan)", labelSub: "Fulfillment" },
            { label: "DELIVERED STACK", value: stats.deliveredOrders, color: "var(--neon-green)", labelSub: "Completed" },
          ].map(({ label, value, color, labelSub }) => (
            <div
              key={label}
              className="cyber-card p-4 flex flex-col justify-between"
              style={{ minHeight: "100px", borderLeft: `2px solid ${color}` }}
            >
              <div>
                <div className="text-[9px] text-[#525252] tracking-wider uppercase font-semibold leading-none">{labelSub}</div>
                <div className="text-[8px] text-[#525252] mt-0.5 font-bold uppercase">{label}</div>
              </div>
              <div className="text-2xl font-bold mt-2 font-hud-title tracking-wider" style={{ color }}>{value}</div>
            </div>
          ))}
        </div>

        {/* ── SVG Area Chart & Quick Links row ─────────────────────────────── */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          
          {/* Glowing Dual Area Chart */}
          <div className="cyber-card orange p-5 lg:col-span-2 flex flex-col">
            <div className="flex items-center justify-between border-b border-[#E8192C]/10 pb-4 mb-4">
              <h2 className="hud-title text-xs font-black text-[#E8192C] tracking-widest">
                [ANALYTICS.7DAYS.HUD]
              </h2>
              <div className="flex gap-4 text-[9px] tracking-widest">
                <span className="flex items-center gap-1.5 text-[#E8192C]">
                  <span className="w-2 h-2 rounded-full bg-[#E8192C] shadow-[0_0_8px_#E8192C]" />
                  REVENUE
                </span>
                <span className="flex items-center gap-1.5 text-[#E8192C]">
                  <span className="w-2 h-2 rounded-full bg-[#E8192C] shadow-[0_0_8px_#E8192C]" />
                  ORDERS VOLUME
                </span>
              </div>
            </div>

            <div className="flex-1 min-h-[220px] w-full flex items-end">
              <svg viewBox="0 0 600 200" className="w-full h-full overflow-visible select-none">
                <defs>
                  <linearGradient id="glowOrange" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="var(--neon-orange)" stopOpacity="0.45" />
                    <stop offset="100%" stopColor="var(--neon-orange)" stopOpacity="0.0" />
                  </linearGradient>
                  <linearGradient id="glowCyan" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="var(--neon-cyan)" stopOpacity="0.3" />
                    <stop offset="100%" stopColor="var(--neon-cyan)" stopOpacity="0.0" />
                  </linearGradient>
                </defs>

                {/* Grid guidelines */}
                {[0, 50, 100, 150].map((y) => (
                  <line key={y} x1="30" y1={y + 10} x2="590" y2={y + 10} stroke="rgba(255,255,255,0.02)" strokeDasharray="3 3" />
                ))}

                {/* Draw charts */}
                {(() => {
                  const pointsCount = chartData.length;
                  const widthStep = 540 / (pointsCount - 1);
                  
                  // Compute SVG paths for Area Charts
                  const revPoints = chartData.map((d, i) => {
                    const x = i * widthStep + 30;
                    const y = 160 - (d.revenue / maxRev) * 130;
                    return { x, y };
                  });
                  
                  const ordPoints = chartData.map((d, i) => {
                    const x = i * widthStep + 30;
                    const y = 160 - (d.orders / maxOrd) * 110;
                    return { x, y };
                  });

                  const revPathStr = revPoints.map((p, i) => `${i === 0 ? "M" : "L"} ${p.x} ${p.y}`).join(" ");
                  const revAreaStr = `${revPathStr} L ${revPoints[pointsCount-1].x} 160 L ${revPoints[0].x} 160 Z`;

                  const ordPathStr = ordPoints.map((p, i) => `${i === 0 ? "M" : "L"} ${p.x} ${p.y}`).join(" ");
                  const ordAreaStr = `${ordPathStr} L ${ordPoints[pointsCount-1].x} 160 L ${ordPoints[0].x} 160 Z`;

                  return (
                    <g>
                      {/* Area fills */}
                      <path d={ordAreaStr} fill="url(#glowCyan)" />
                      <path d={revAreaStr} fill="url(#glowOrange)" />

                      {/* Stroke lines */}
                      <path d={ordPathStr} fill="none" stroke="var(--neon-cyan)" strokeWidth="2.5" strokeLinecap="round" opacity="0.8" />
                      <path d={revPathStr} fill="none" stroke="var(--neon-orange)" strokeWidth="3" strokeLinecap="round" className="drop-shadow-[0_0_8px_var(--neon-orange)]" />

                      {/* Verticals and glowing dots */}
                      {chartData.map((d, i) => {
                        const rP = revPoints[i];
                        const oP = ordPoints[i];
                        const isToday = d.date === today;

                        return (
                          <g key={d.date}>
                            {/* Hover line indicators */}
                            <line x1={rP.x} y1="10" x2={rP.x} y2="160" stroke="rgba(255,255,255,0.03)" strokeWidth="1" />
                            
                            {/* Glowing dots */}
                            <circle cx={rP.x} cy={rP.y} r="4" fill="#fff" stroke="var(--neon-orange)" strokeWidth="2.5" className="drop-shadow-[0_0_8px_var(--neon-orange)]" />
                            <circle cx={oP.x} cy={oP.y} r="3" fill="#fff" stroke="var(--neon-cyan)" strokeWidth="2" />

                            {/* X-Axis labels */}
                            <text x={rP.x} y="178" fill="#525252" fontSize="9" textAnchor="middle" fontWeight="bold">
                              {new Date(d.date + "T00:00:00").toLocaleDateString("en-US", { day: "numeric", month: "short" })}
                            </text>
                            {isToday && (
                              <text x={rP.x} y="190" fill="var(--neon-orange)" fontSize="8" textAnchor="middle" fontWeight="black">
                                [TODAY]
                              </text>
                            )}
                          </g>
                        );
                      })}
                    </g>
                  );
                })()}
              </svg>
            </div>
          </div>

          {/* Quick Operations Actions Dashboard list */}
          <div className="flex flex-col gap-4 justify-between">
            <QuickLinkCard
              label="Pending transactions"
              value={stats.pendingOrders}
              color="orange"
              href="/admin/orders?status=pending"
              desc="Needs manual review / processing keys"
            />
            <QuickLinkCard
              label="Active processing queue"
              value={stats.processingOrders}
              color="cyan"
              href="/admin/orders?status=processing"
              desc="Currently mapped under delivery queues"
            />
            <QuickLinkCard
              label="Delivered today"
              value={chartData[6]?.orders ?? 0}
              color="green"
              href="/admin/orders?status=delivered"
              desc="Completed transactions within 24h cycle"
            />
            <QuickLinkCard
              label="Active products in stock"
              value={stats.activeProducts}
              color="purple"
              href="/admin/products"
              desc="Available digital cartridges online"
            />
          </div>

        </div>

        {/* ── Recent Orders Table Registry ──────────────────────────────────── */}
        <div className="cyber-card p-0 overflow-hidden">
          <div className="px-6 py-4 border-b border-[#E8192C]/10 flex items-center justify-between bg-black/35">
            <span className="font-hud-title text-sm font-black text-white tracking-widest">
              [RECENT.PAYLOAD.REGISTRY]
            </span>
            <Link href="/admin/orders" className="cyber-btn text-xs">
              Open Full Logs →
            </Link>
          </div>
          
          <div className="overflow-x-auto hud-scrollbar hud-scrollbar-orange">
            <table className="cyber-table">
              <thead>
                <tr>
                  <th>CUSTOMER</th>
                  <th>ITEMS DETAILED</th>
                  <th>GRAND TOTAL</th>
                  <th>STATUS CHANNEL</th>
                  <th>TELEMETRY DATE</th>
                  <th>ACTION</th>
                </tr>
              </thead>
              <tbody>
                {recentOrders.map(o => (
                  <tr key={o.id}>
                    <td>
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-lg bg-black border border-[#E8192C]/15 flex items-center justify-center text-xs font-black text-[#E8192C] shadow-[inset_0_0_8px_rgba(232,25,44,0.1)]">
                          {(o.customer_name ?? "?")[0].toUpperCase()}
                        </div>
                        <div>
                          <div className="text-xs font-bold text-white tracking-wide">{o.customer_name}</div>
                          <div className="text-[10px] text-[#525252] font-mono mt-0.5">{o.customer_phone}</div>
                        </div>
                      </div>
                    </td>
                    <td className="text-xs text-[#A8A8A8] font-mono">
                      {(o.items ?? []).slice(0, 1).map((i: any) => i.name).join("")}
                      {(o.items ?? []).length > 1 && (
                        <span className="text-[#E8192C] font-bold"> +{(o.items ?? []).length - 1} OTHER</span>
                      )}
                    </td>
                    <td className="text-xs font-bold text-white font-mono">
                      Rs. {(o.grand_total ?? 0).toLocaleString()}
                    </td>
                    <td>
                      <StatusBadge status={o.status} />
                    </td>
                    <td className="text-[11px] text-[#525252] font-mono">
                      {new Date(o.created_at).toLocaleDateString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}
                    </td>
                    <td>
                      <Link
                        href={`/admin/orders/${o.id}`}
                        className="cyber-btn text-[10px] py-1 px-3 border-neutral-700 bg-transparent text-neutral-400 hover:text-white"
                      >
                        DECRYPT
                      </Link>
                    </td>
                  </tr>
                ))}
                {recentOrders.length === 0 && (
                  <tr>
                    <td colSpan={6} className="p-12 text-center text-[#525252] text-xs font-bold tracking-widest uppercase">
                      No transactional logs recorded in database.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

      </div>
    </AdminShell>
  );
}

function StatCard({ label, value, color, desc, indicator }: { label: string; value: string; color: string; desc: string; indicator: string }) {
  const colorMap: Record<string, string> = {
    orange: "var(--neon-orange)",
    green: "var(--neon-green)",
    cyan: "var(--neon-cyan)",
  };
  const activeColor = colorMap[color] || "var(--neon-cyan)";
  return (
    <div className={`cyber-card ${color} p-6 relative`}>
      <span className="absolute top-3 right-4 font-mono text-[9px] font-black text-white/20 select-none">
        [{indicator}.NET]
      </span>
      <div className="text-[9px] text-[#525252] tracking-[0.12em] uppercase font-bold">{label}</div>
      <div className="text-2xl font-black mt-2 mb-1 tracking-widest font-hud-title" style={{ color: activeColor }}>
        {value}
      </div>
      <p className="text-[10px] text-[#525252] font-semibold">{desc}</p>
    </div>
  );
}

function QuickLinkCard({ label, value, color, href, desc }: { label: string; value: number; color: string; href: string; desc: string }) {
  const colorClassMap: Record<string, string> = {
    orange: "border-l-4 border-l-[#E8192C] hover:border-l-8",
    cyan: "border-l-4 border-l-[#E8192C] hover:border-l-8",
    green: "border-l-4 border-l-[#A8A8A8] hover:border-l-8",
    purple: "border-l-4 border-l-[#E8192C] hover:border-l-8",
  };
  return (
    <Link
      href={href}
      className={`cyber-card p-4 flex flex-col justify-between h-[64px] transition-all duration-200 group text-decoration-none ${colorClassMap[color]}`}
    >
      <div className="flex items-center justify-between">
        <div>
          <div className="text-[9px] text-[#525252] font-bold uppercase tracking-wider leading-none group-hover:text-white transition-colors">{label}</div>
          <div className="text-[8px] text-[#525252] mt-0.5 tracking-wide leading-none">{desc}</div>
        </div>
        <div className="text-xl font-bold font-hud-title tracking-widest text-white group-hover:scale-105 transition-transform">{value}</div>
      </div>
    </Link>
  );
}

function StatusBadge({ status }: { status: string }) {
  const color = STATUS_COLORS[status] ?? "#525252";
  return (
    <span
      className="text-[9px] font-bold font-mono px-2.5 py-0.5 rounded-full inline-block tracking-widest border uppercase"
      style={{
        backgroundColor: `${color}10`,
        color,
        borderColor: `${color}35`,
        boxShadow: `0 0 4px ${color}10`,
      }}
    >
      {status}
    </span>
  );
}
