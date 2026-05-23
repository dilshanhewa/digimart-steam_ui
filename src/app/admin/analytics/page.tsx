"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/utils/supabase";
import AdminShell from "@/components/AdminShell";

const STATUS_COLORS: Record<string, string> = {
  pending: "#f59e0b", processing: "#3b82f6", delivered: "#22c55e", cancelled: "#ef4444", refunded: "#a855f7",
};

const CARD: React.CSSProperties = {
  background: "rgba(255,255,255,0.03)",
  border: "1px solid rgba(255,255,255,0.07)",
  borderRadius: 10,
  padding: "20px 22px",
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
      const now = new Date();
      const start = new Date(now); start.setDate(now.getDate() - 29);

      const { data: orders } = await supabase
        .from("orders")
        .select("grand_total,status,created_at,items")
        .gte("created_at", start.toISOString())
        .order("created_at", { ascending: true });

      if (!orders) { setLoading(false); return; }

      // 30-day chart
      const days = Array.from({ length: 30 }, (_, i) => {
        const d = new Date(now); d.setDate(now.getDate() - (29 - i));
        return d.toISOString().split("T")[0];
      });
      const dayMap = new Map(days.map(d => [d, { date: d, revenue: 0, orders: 0 }]));
      orders.forEach((o: any) => {
        const day = o.created_at?.split("T")[0];
        if (!day || !dayMap.has(day)) return;
        const entry = dayMap.get(day)!;
        entry.orders++;
        if (o.status === "delivered") entry.revenue += o.grand_total ?? 0;
      });
      const chartData = days.map(d => dayMap.get(d)!);
      setChart30(chartData);

      // Status breakdown
      const statusMap = new Map<string, number>();
      orders.forEach((o: any) => {
        statusMap.set(o.status, (statusMap.get(o.status) ?? 0) + 1);
      });
      setStatusBreak(
        ["pending", "processing", "delivered", "cancelled", "refunded"]
          .map(s => ({ status: s, count: statusMap.get(s) ?? 0 }))
          .filter(s => s.count > 0)
      );

      // Top games
      const gameMap = new Map<number, { name: string; count: number; id: number }>();
      orders.forEach((o: any) => {
        (o.items ?? []).forEach((item: any) => {
          const k = item.id;
          if (gameMap.has(k)) gameMap.get(k)!.count++;
          else gameMap.set(k, { id: item.id, name: item.name, count: 1 });
        });
      });
      setTopGames(
        Array.from(gameMap.values())
          .sort((a, b) => b.count - a.count)
          .slice(0, 8)
      );

      // Summary
      const delivered = orders.filter((o: any) => o.status === "delivered");
      const totalRevenue = delivered.reduce((s: number, o: any) => s + (o.grand_total ?? 0), 0);
      const bestDay = chartData.reduce((best, d) => d.revenue > best.revenue ? d : best, { date: "", revenue: 0 });
      setSummary({
        totalRevenue,
        totalOrders: orders.length,
        avgOrder: delivered.length ? totalRevenue / delivered.length : 0,
        bestDay,
      });

      setLoading(false);
    })();
  }, []);

  const maxRev = Math.max(...chart30.map(d => d.revenue), 1);
  const maxOrders = Math.max(...chart30.map(d => d.orders), 1);
  const totalStatus = statusBreak.reduce((s, x) => s + x.count, 0);
  const maxGameCount = Math.max(...topGames.map(g => g.count), 1);

  return (
    <AdminShell>
      <div style={{ padding: "28px 32px", maxWidth: 1200 }}>

        {/* Header */}
        <div style={{ marginBottom: 24 }}>
          <h1 style={{ fontSize: 20, fontWeight: 700, color: "#f1f5f9", margin: 0 }}>Analytics</h1>
          <p style={{ fontSize: 12, color: "#475569", margin: "4px 0 0" }}>Last 30 days</p>
        </div>

        {/* Summary cards */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 14, marginBottom: 24 }}>
          {[
            { label: "30-Day Revenue",   value: fmt(summary.totalRevenue), color: "#F97316",  sub: "Delivered orders" },
            { label: "Total Orders",      value: summary.totalOrders,      color: "#e2e8f0", sub: "All statuses" },
            { label: "Avg Order Value",   value: fmt(summary.avgOrder),    color: "#22c55e",  sub: "Delivered only" },
            { label: "Best Day",
              value: summary.bestDay.revenue ? fmt(summary.bestDay.revenue) : "—",
              color: "#818CF8",
              sub: summary.bestDay.date ? new Date(summary.bestDay.date + "T00:00:00").toLocaleDateString("en-GB", { day: "numeric", month: "short" }) : "No data",
            },
          ].map(({ label, value, color, sub }) => (
            <div key={label} style={{ ...CARD }}>
              <div style={{ fontSize: 10, color: "#475569", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 8 }}>{label}</div>
              <div style={{ fontSize: 20, fontWeight: 700, color, marginBottom: 4 }}>{value}</div>
              <div style={{ fontSize: 11, color: "#334155" }}>{sub}</div>
            </div>
          ))}
        </div>

        {/* Revenue bar chart */}
        <div style={{ ...CARD, marginBottom: 20 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
            <div style={{ fontSize: 13, fontWeight: 600, color: "#e2e8f0" }}>Revenue — Last 30 Days</div>
            <div style={{ display: "flex", gap: 12, fontSize: 11, color: "#475569" }}>
              <span style={{ display: "flex", alignItems: "center", gap: 4 }}>
                <span style={{ width: 8, height: 8, borderRadius: 2, background: "#F97316", display: "inline-block" }} />
                Revenue (delivered)
              </span>
              <span style={{ display: "flex", alignItems: "center", gap: 4 }}>
                <span style={{ width: 8, height: 8, borderRadius: 2, background: "#4F46E5", display: "inline-block" }} />
                Orders placed
              </span>
            </div>
          </div>

          {loading ? (
            <div style={{ height: 120, background: "rgba(255,255,255,0.02)", borderRadius: 6 }} />
          ) : (
            <svg viewBox="0 0 900 110" style={{ width: "100%", overflow: "visible" }}>
              {chart30.map((d, i) => {
                const barW = 24;
                const gap = 6;
                const x = i * (barW + gap) + 4;
                const revH = Math.max(d.revenue > 0 ? 3 : 0, (d.revenue / maxRev) * 90);
                const ordH = Math.max(d.orders > 0 ? 3 : 0, (d.orders / maxOrders) * 90);
                const today = d.date === new Date().toISOString().split("T")[0];
                return (
                  <g key={d.date}>
                    {/* Orders bar (behind) */}
                    <rect x={x + 8} y={96 - ordH} width={8} height={ordH} rx={2} fill="rgba(79,70,229,0.35)" />
                    {/* Revenue bar (front) */}
                    <rect x={x} y={96 - revH} width={14} height={revH} rx={2} fill={today ? "#F97316" : d.revenue > 0 ? "#F97316" : "#1e293b"} opacity={today ? 1 : 0.8} />
                    {/* Date label every 5 days */}
                    {i % 5 === 0 && (
                      <text x={x + 8} y={108} textAnchor="middle" fill="#334155" fontSize={7}>
                        {new Date(d.date + "T00:00:00").toLocaleDateString("en-GB", { day: "numeric", month: "short" })}
                      </text>
                    )}
                  </g>
                );
              })}
            </svg>
          )}
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>

          {/* Status breakdown */}
          <div style={CARD}>
            <div style={{ fontSize: 13, fontWeight: 600, color: "#e2e8f0", marginBottom: 18 }}>Order Status Breakdown</div>
            {loading ? (
              <div style={{ height: 80, background: "rgba(255,255,255,0.02)", borderRadius: 6 }} />
            ) : statusBreak.length > 0 ? (
              <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                {statusBreak.map(({ status, count }) => {
                  const pct = totalStatus ? Math.round((count / totalStatus) * 100) : 0;
                  const color = STATUS_COLORS[status] ?? "#64748b";
                  return (
                    <div key={status}>
                      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 5 }}>
                        <span style={{ fontSize: 12, color: "#94a3b8", textTransform: "capitalize" }}>{status}</span>
                        <span style={{ fontSize: 12, fontWeight: 600, color }}>{count} ({pct}%)</span>
                      </div>
                      <div style={{ height: 6, borderRadius: 3, background: "rgba(255,255,255,0.06)", overflow: "hidden" }}>
                        <div style={{ height: "100%", width: `${pct}%`, background: color, borderRadius: 3, transition: "width 0.6s ease" }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div style={{ color: "#334155", fontSize: 13, textAlign: "center", padding: "20px 0" }}>No orders in period</div>
            )}
          </div>

          {/* Top selling games */}
          <div style={CARD}>
            <div style={{ fontSize: 13, fontWeight: 600, color: "#e2e8f0", marginBottom: 18 }}>Top Selling Games</div>
            {loading ? (
              <div style={{ height: 120, background: "rgba(255,255,255,0.02)", borderRadius: 6 }} />
            ) : topGames.length > 0 ? (
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                {topGames.map((g, i) => (
                  <div key={g.id} style={{ display: "flex", alignItems: "center", gap: 10 }}>
                    <span style={{ width: 18, fontSize: 11, color: i < 3 ? "#F97316" : "#334155", fontWeight: 700, flexShrink: 0, textAlign: "right" }}>
                      {i + 1}
                    </span>
                    <div style={{ flex: 1, overflow: "hidden" }}>
                      <div style={{ fontSize: 12, color: "#e2e8f0", fontWeight: 500, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", marginBottom: 3 }}>
                        {g.name}
                      </div>
                      <div style={{ height: 4, borderRadius: 2, background: "rgba(255,255,255,0.06)", overflow: "hidden" }}>
                        <div style={{ height: "100%", width: `${(g.count / maxGameCount) * 100}%`, background: i < 3 ? "#F97316" : "#4F46E5", borderRadius: 2 }} />
                      </div>
                    </div>
                    <span style={{ fontSize: 12, fontWeight: 700, color: i < 3 ? "#F97316" : "#64748b", flexShrink: 0 }}>{g.count}</span>
                  </div>
                ))}
              </div>
            ) : (
              <div style={{ color: "#334155", fontSize: 13, textAlign: "center", padding: "20px 0" }}>No order data</div>
            )}
          </div>

        </div>
      </div>
    </AdminShell>
  );
}
