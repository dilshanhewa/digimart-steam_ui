"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/utils/supabase";
import AdminShell from "@/components/AdminShell";

const CARD: React.CSSProperties = {
  background: "rgba(255,255,255,0.03)",
  border: "1px solid rgba(255,255,255,0.07)",
  borderRadius: 10,
  padding: "20px 24px",
};

const STATUS_COLORS: Record<string, string> = {
  pending: "#f59e0b", processing: "#3b82f6", delivered: "#22c55e", cancelled: "#ef4444",
};

export default function AdminDashboard() {
  const [stats, setStats] = useState({ totalProducts: 0, activeProducts: 0, totalOrders: 0, pendingOrders: 0, processingOrders: 0, deliveredOrders: 0 });
  const [recentOrders, setRecentOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const [
        { count: totalProducts },
        { count: activeProducts },
        { count: totalOrders },
        { data: orders },
      ] = await Promise.all([
        supabase.from("products").select("*", { count: "exact", head: true }),
        supabase.from("products").select("*", { count: "exact", head: true }).eq("is_active", true),
        supabase.from("orders").select("*", { count: "exact", head: true }),
        supabase.from("orders").select("*").order("created_at", { ascending: false }).limit(8),
      ]);

      const o = orders ?? [];
      setStats({
        totalProducts: totalProducts ?? 0,
        activeProducts: activeProducts ?? 0,
        totalOrders: totalOrders ?? 0,
        pendingOrders: o.filter(x => x.status === "pending").length,
        processingOrders: o.filter(x => x.status === "processing").length,
        deliveredOrders: o.filter(x => x.status === "delivered").length,
      });
      setRecentOrders(o);
      setLoading(false);
    })();
  }, []);

  if (loading) return <Shell title="Dashboard"><div style={{ color: "#475569", fontSize: 13 }}>Loading...</div></Shell>;

  const { totalProducts, activeProducts, totalOrders, pendingOrders, processingOrders, deliveredOrders } = stats;

  return (
    <Shell title="Dashboard">
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))", gap: 14, marginBottom: 28 }}>
        {[
          { label: "Total Products", value: totalProducts, color: "#94a3b8" },
          { label: "Active Products", value: activeProducts, color: "#22c55e" },
          { label: "Total Orders", value: totalOrders, color: "#94a3b8" },
          { label: "Pending", value: pendingOrders, color: "#f59e0b" },
          { label: "Processing", value: processingOrders, color: "#3b82f6" },
          { label: "Delivered", value: deliveredOrders, color: "#22c55e" },
        ].map(({ label, value, color }) => (
          <div key={label} style={CARD}>
            <div style={{ fontSize: 11, color: "#475569", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 8 }}>{label}</div>
            <div style={{ fontSize: 28, fontWeight: 700, color }}>{value}</div>
          </div>
        ))}
      </div>

      <div style={{ ...CARD, padding: 0, overflow: "hidden" }}>
        <div style={{ padding: "14px 20px", borderBottom: "1px solid rgba(255,255,255,0.06)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <span style={{ fontSize: 13, fontWeight: 600, color: "#e2e8f0" }}>Recent Orders</span>
          <Link href="/admin/orders" style={{ fontSize: 12, color: "#3b82f6", textDecoration: "none" }}>View all →</Link>
        </div>
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead>
            <tr style={{ borderBottom: "1px solid rgba(255,255,255,0.05)" }}>
              {["Customer", "Items", "Total", "Status", "Date", ""].map(h => (
                <th key={h} style={{ padding: "9px 16px", textAlign: "left", fontSize: 11, color: "#475569", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.06em" }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {recentOrders.map(o => (
              <tr key={o.id} style={{ borderBottom: "1px solid rgba(255,255,255,0.03)" }}>
                <td style={{ padding: "11px 16px" }}>
                  <div style={{ fontSize: 13, color: "#e2e8f0", fontWeight: 500 }}>{o.customer_name}</div>
                  <div style={{ fontSize: 11, color: "#475569" }}>{o.customer_phone}</div>
                </td>
                <td style={{ padding: "11px 16px", fontSize: 13, color: "#94a3b8" }}>{(o.items ?? []).length}</td>
                <td style={{ padding: "11px 16px", fontSize: 13, fontWeight: 600, color: "#e2e8f0" }}>Rs. {(o.grand_total ?? 0).toLocaleString()}</td>
                <td style={{ padding: "11px 16px" }}><StatusBadge status={o.status} colors={STATUS_COLORS} /></td>
                <td style={{ padding: "11px 16px", fontSize: 12, color: "#475569" }}>
                  {new Date(o.created_at).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}
                </td>
                <td style={{ padding: "11px 16px" }}>
                  <Link href={`/admin/orders/${o.id}`} style={{ fontSize: 12, color: "#3b82f6", textDecoration: "none", padding: "4px 10px", border: "1px solid rgba(59,130,246,0.3)", borderRadius: 5 }}>Open</Link>
                </td>
              </tr>
            ))}
            {recentOrders.length === 0 && (
              <tr><td colSpan={6} style={{ padding: "24px", textAlign: "center", color: "#334155", fontSize: 13 }}>No orders yet.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </Shell>
  );
}

function Shell({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <AdminShell>
      <div style={{ padding: "28px 32px", maxWidth: 1100 }}>
        <h1 style={{ fontSize: 20, fontWeight: 700, color: "#f1f5f9", marginBottom: 24, marginTop: 0 }}>{title}</h1>
        {children}
      </div>
    </AdminShell>
  );
}

function StatusBadge({ status, colors }: { status: string; colors: Record<string, string> }) {
  const color = colors[status] ?? "#64748b";
  return (
    <span style={{ fontSize: 11, fontWeight: 600, padding: "3px 9px", borderRadius: 20, background: `${color}18`, color, border: `1px solid ${color}40`, textTransform: "capitalize" }}>
      {status}
    </span>
  );
}
