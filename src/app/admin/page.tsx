"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/utils/supabase";
import AdminShell from "@/components/AdminShell";

const CARD: React.CSSProperties = {
  background: "rgba(255,255,255,0.03)",
  border: "1px solid rgba(255,255,255,0.07)",
  borderRadius: 10,
  padding: "18px 20px",
};

const STATUS_COLORS: Record<string, string> = {
  pending: "#f59e0b", processing: "#3b82f6", delivered: "#22c55e", cancelled: "#ef4444", refunded: "#a855f7",
};

function fmt(n: number) {
  return `Rs. ${Math.round(n).toLocaleString("en-LK")}`;
}

function getDateStr(d: Date) {
  return d.toISOString().split("T")[0];
}

export default function AdminDashboard() {
  const [stats, setStats] = useState({
    totalProducts: 0, activeProducts: 0,
    totalOrders: 0, pendingOrders: 0, processingOrders: 0, deliveredOrders: 0,
    totalRevenue: 0, monthRevenue: 0, avgOrderValue: 0,
  });
  const [recentOrders, setRecentOrders] = useState<any[]>([]);
  const [chartData, setChartData] = useState<{ date: string; revenue: number; orders: number }[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const now = new Date();
      const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();
      const chartStart = new Date(now); chartStart.setDate(now.getDate() - 6);

      const [
        { count: totalProducts },
        { count: activeProducts },
        { count: totalOrders },
        { data: allOrders },
        { data: revenueData },
        { data: monthData },
      ] = await Promise.all([
        supabase.from("products").select("*", { count: "exact", head: true }),
        supabase.from("products").select("*", { count: "exact", head: true }).eq("is_active", true),
        supabase.from("orders").select("*", { count: "exact", head: true }),
        supabase.from("orders").select("id,status,grand_total,customer_name,customer_phone,items,created_at")
          .order("created_at", { ascending: false }).limit(8),
        supabase.from("orders").select("grand_total,status,created_at")
          .gte("created_at", chartStart.toISOString()),
        supabase.from("orders").select("grand_total")
          .eq("status", "delivered").gte("created_at", monthStart),
      ]);

      const orders = allOrders ?? [];
      const chart7 = revenueData ?? [];

      // Revenue calculations (count only delivered orders as revenue)
      const { data: deliveredAll } = await supabase
        .from("orders").select("grand_total").eq("status", "delivered");
      const totalRevenue = (deliveredAll ?? []).reduce((s: number, o: any) => s + (o.grand_total ?? 0), 0);
      const monthRevenue = (monthData ?? []).reduce((s: number, o: any) => s + (o.grand_total ?? 0), 0);
      const deliveredCount = (deliveredAll ?? []).length;

      // Last 7 days chart
      const last7 = Array.from({ length: 7 }, (_, i) => {
        const d = new Date(now); d.setDate(now.getDate() - (6 - i));
        return getDateStr(d);
      });
      const dayMap = new Map(last7.map(d => [d, { date: d, revenue: 0, orders: 0 }]));
      chart7.forEach((o: any) => {
        const day = o.created_at?.split("T")[0];
        if (day && dayMap.has(day) && o.status === "delivered") {
          dayMap.get(day)!.revenue += o.grand_total ?? 0;
          dayMap.get(day)!.orders++;
        }
      });

      setStats({
        totalProducts: totalProducts ?? 0,
        activeProducts: activeProducts ?? 0,
        totalOrders: totalOrders ?? 0,
        pendingOrders: orders.filter((x: any) => x.status === "pending").length,
        processingOrders: orders.filter((x: any) => x.status === "processing").length,
        deliveredOrders: orders.filter((x: any) => x.status === "delivered").length,
        totalRevenue,
        monthRevenue,
        avgOrderValue: deliveredCount ? totalRevenue / deliveredCount : 0,
      });
      setRecentOrders(orders);
      setChartData(last7.map(d => dayMap.get(d)!));
      setLoading(false);
    })();
  }, []);

  if (loading) return (
    <AdminShell>
      <div style={{ padding: "28px 32px" }}>
        <div style={{ color: "#334155", fontSize: 13 }}>Loading dashboard…</div>
      </div>
    </AdminShell>
  );

  const maxRev = Math.max(...chartData.map(d => d.revenue), 1);
  const today = getDateStr(new Date());

  return (
    <AdminShell>
      <div style={{ padding: "28px 32px", maxWidth: 1200 }}>

        {/* Header */}
        <div style={{ marginBottom: 28 }}>
          <h1 style={{ fontSize: 20, fontWeight: 700, color: "#f1f5f9", margin: 0 }}>Dashboard</h1>
          <p style={{ fontSize: 12, color: "#475569", margin: "4px 0 0" }}>
            {new Date().toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}
          </p>
        </div>

        {/* Revenue stats row */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 14, marginBottom: 14 }}>
          <StatCard label="Total Revenue" value={fmt(stats.totalRevenue)} color="#F97316" sub="All delivered orders" />
          <StatCard label="This Month" value={fmt(stats.monthRevenue)} color="#22c55e" sub="Delivered this month" />
          <StatCard label="Avg Order Value" value={fmt(stats.avgOrderValue)} color="#818CF8" sub="Per delivered order" />
        </div>

        {/* Order stats row */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(6, 1fr)", gap: 14, marginBottom: 24 }}>
          {[
            { label: "Products",  value: stats.totalProducts,   color: "#94a3b8" },
            { label: "Active",    value: stats.activeProducts,  color: "#22c55e" },
            { label: "Orders",    value: stats.totalOrders,     color: "#94a3b8" },
            { label: "Pending",   value: stats.pendingOrders,   color: "#f59e0b" },
            { label: "Processing",value: stats.processingOrders,color: "#3b82f6" },
            { label: "Delivered", value: stats.deliveredOrders, color: "#22c55e" },
          ].map(({ label, value, color }) => (
            <div key={label} style={CARD}>
              <div style={{ fontSize: 10, color: "#475569", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 8 }}>{label}</div>
              <div style={{ fontSize: 24, fontWeight: 700, color }}>{value}</div>
            </div>
          ))}
        </div>

        {/* Revenue chart + recent orders */}
        <div style={{ display: "grid", gridTemplateColumns: "280px 1fr", gap: 16, marginBottom: 24 }}>

          {/* 7-day bar chart */}
          <div style={{ ...CARD, padding: "18px 20px" }}>
            <div style={{ fontSize: 11, fontWeight: 600, color: "#475569", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 16 }}>
              Revenue — Last 7 Days
            </div>
            <svg viewBox="0 0 240 80" style={{ width: "100%", overflow: "visible" }}>
              {chartData.map((d, i) => {
                const barH = Math.max(2, (d.revenue / maxRev) * 64);
                const x = i * 34 + 4;
                const isToday = d.date === today;
                return (
                  <g key={d.date}>
                    <rect x={x} y={74 - barH} width={28} height={barH} rx={3}
                      fill={isToday ? "#F97316" : d.revenue > 0 ? "#4F46E5" : "#1e293b"} />
                    <text x={x + 14} y={78} textAnchor="middle" fill="#334155" fontSize={7}>
                      {new Date(d.date + "T00:00:00").toLocaleDateString("en-GB", { day: "numeric" })}
                    </text>
                  </g>
                );
              })}
            </svg>
            <div style={{ marginTop: 8, display: "flex", gap: 12, fontSize: 10, color: "#475569" }}>
              <span style={{ display: "flex", alignItems: "center", gap: 4 }}>
                <span style={{ width: 8, height: 8, borderRadius: 2, background: "#F97316", display: "inline-block" }} />
                Today
              </span>
              <span style={{ display: "flex", alignItems: "center", gap: 4 }}>
                <span style={{ width: 8, height: 8, borderRadius: 2, background: "#4F46E5", display: "inline-block" }} />
                Delivered
              </span>
            </div>
          </div>

          {/* Quick stats */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14, alignContent: "start" }}>
            <QuickStat label="Pending attention" value={stats.pendingOrders} color="#f59e0b" href="/admin/orders?status=pending" desc="Need processing" />
            <QuickStat label="In processing" value={stats.processingOrders} color="#3b82f6" href="/admin/orders?status=processing" desc="Being fulfilled" />
            <QuickStat label="Delivered today" value={chartData[6]?.orders ?? 0} color="#22c55e" href="/admin/orders?status=delivered" desc="Completed today" />
            <QuickStat label="Total products" value={stats.activeProducts} color="#818CF8" href="/admin/products" desc="In active catalog" />
          </div>
        </div>

        {/* Recent Orders table */}
        <div style={{ ...CARD, padding: 0, overflow: "hidden" }}>
          <div style={{ padding: "14px 20px", borderBottom: "1px solid rgba(255,255,255,0.06)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span style={{ fontSize: 13, fontWeight: 600, color: "#e2e8f0" }}>Recent Orders</span>
            <Link href="/admin/orders" style={{ fontSize: 12, color: "#F97316", textDecoration: "none" }}>View all →</Link>
          </div>
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead>
              <tr style={{ borderBottom: "1px solid rgba(255,255,255,0.05)" }}>
                {["Customer", "Items", "Total", "Status", "Date", ""].map(h => (
                  <th key={h} style={{ padding: "9px 16px", textAlign: "left", fontSize: 10, color: "#475569", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.06em" }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {recentOrders.map(o => (
                <tr key={o.id} style={{ borderBottom: "1px solid rgba(255,255,255,0.03)" }}>
                  <td style={{ padding: "11px 16px" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      <div style={{ width: 28, height: 28, borderRadius: "50%", background: "#1e293b", border: "1px solid #334155", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 11, fontWeight: 700, color: "#F97316", flexShrink: 0 }}>
                        {(o.customer_name ?? "?")[0].toUpperCase()}
                      </div>
                      <div>
                        <div style={{ fontSize: 13, color: "#e2e8f0", fontWeight: 500 }}>{o.customer_name}</div>
                        <div style={{ fontSize: 11, color: "#475569" }}>{o.customer_phone}</div>
                      </div>
                    </div>
                  </td>
                  <td style={{ padding: "11px 16px", fontSize: 12, color: "#64748b" }}>
                    {(o.items ?? []).slice(0, 1).map((i: any) => i.name).join("")}
                    {(o.items ?? []).length > 1 && <span style={{ color: "#334155" }}> +{(o.items ?? []).length - 1}</span>}
                  </td>
                  <td style={{ padding: "11px 16px", fontSize: 13, fontWeight: 600, color: "#e2e8f0" }}>
                    Rs. {(o.grand_total ?? 0).toLocaleString()}
                  </td>
                  <td style={{ padding: "11px 16px" }}><StatusBadge status={o.status} /></td>
                  <td style={{ padding: "11px 16px", fontSize: 12, color: "#475569" }}>
                    {new Date(o.created_at).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}
                  </td>
                  <td style={{ padding: "11px 16px" }}>
                    <Link href={`/admin/orders/${o.id}`} style={{ fontSize: 12, color: "#64748b", textDecoration: "none", padding: "4px 10px", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 5 }}>
                      Open
                    </Link>
                  </td>
                </tr>
              ))}
              {recentOrders.length === 0 && (
                <tr><td colSpan={6} style={{ padding: "28px", textAlign: "center", color: "#334155", fontSize: 13 }}>No orders yet.</td></tr>
              )}
            </tbody>
          </table>
        </div>

      </div>
    </AdminShell>
  );
}

function StatCard({ label, value, color, sub }: { label: string; value: string; color: string; sub: string }) {
  return (
    <div style={{ ...CARD, borderLeft: `3px solid ${color}` }}>
      <div style={{ fontSize: 10, color: "#475569", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 8 }}>{label}</div>
      <div style={{ fontSize: 22, fontWeight: 700, color, marginBottom: 4 }}>{value}</div>
      <div style={{ fontSize: 11, color: "#334155" }}>{sub}</div>
    </div>
  );
}

function QuickStat({ label, value, color, href, desc }: { label: string; value: number; color: string; href: string; desc: string }) {
  return (
    <Link href={href} style={{ ...CARD, textDecoration: "none", display: "block", transition: "border-color 0.15s" }}
      onMouseEnter={e => (e.currentTarget as HTMLElement).style.borderColor = "rgba(255,255,255,0.12)"}
      onMouseLeave={e => (e.currentTarget as HTMLElement).style.borderColor = "rgba(255,255,255,0.07)"}>
      <div style={{ fontSize: 10, color: "#475569", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 8 }}>{label}</div>
      <div style={{ fontSize: 24, fontWeight: 700, color }}>{value}</div>
      <div style={{ fontSize: 11, color: "#334155", marginTop: 4 }}>{desc}</div>
    </Link>
  );
}

function StatusBadge({ status }: { status: string }) {
  const color = STATUS_COLORS[status] ?? "#64748b";
  return (
    <span style={{ fontSize: 11, fontWeight: 600, padding: "3px 9px", borderRadius: 20, background: `${color}18`, color, border: `1px solid ${color}40`, textTransform: "capitalize" }}>
      {status}
    </span>
  );
}
