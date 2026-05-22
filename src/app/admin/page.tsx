"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { supabase } from "@/utils/supabase";

interface Stats {
  totalProducts: number;
  activeProducts: number;
  totalOrders: number;
  pendingOrders: number;
  processingOrders: number;
  deliveredOrders: number;
  recentOrders: any[];
}

const CARD: React.CSSProperties = {
  background: "rgba(255,255,255,0.03)",
  border: "1px solid rgba(255,255,255,0.07)",
  borderRadius: 10,
  padding: "20px 24px",
};

const STATUS_COLORS: Record<string, string> = {
  pending: "#f59e0b",
  processing: "#3b82f6",
  delivered: "#22c55e",
  cancelled: "#ef4444",
};

export default function AdminDashboard() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    const { data: { session } } = await supabase.auth.getSession();
    const h = { "Authorization": `Bearer ${session?.access_token ?? ""}` };

    const [pRes, oRes] = await Promise.all([
      fetch("/api/admin/products?page=0&active=all", { headers: h }),
      fetch("/api/admin/orders?page=0", { headers: h }),
    ]);

    const pData = await pRes.json();
    const oData = await oRes.json();

    const orders: any[] = oData.orders ?? [];
    setStats({
      totalProducts: pData.total ?? 0,
      activeProducts: 0,
      totalOrders: oData.total ?? 0,
      pendingOrders: orders.filter((o: any) => o.status === "pending").length,
      processingOrders: orders.filter((o: any) => o.status === "processing").length,
      deliveredOrders: orders.filter((o: any) => o.status === "delivered").length,
      recentOrders: orders.slice(0, 8),
    });
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  if (loading) return <PageShell title="Dashboard"><Skeleton /></PageShell>;

  const s = stats!;

  return (
    <PageShell title="Dashboard">
      {/* Stat cards */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 14, marginBottom: 28 }}>
        {[
          { label: "Total Products", value: s.totalProducts, color: "#94a3b8" },
          { label: "Total Orders", value: s.totalOrders, color: "#94a3b8" },
          { label: "Pending", value: s.pendingOrders, color: "#f59e0b" },
          { label: "Processing", value: s.processingOrders, color: "#3b82f6" },
          { label: "Delivered", value: s.deliveredOrders, color: "#22c55e" },
        ].map(({ label, value, color }) => (
          <div key={label} style={CARD}>
            <div style={{ fontSize: 11, color: "#475569", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 8 }}>{label}</div>
            <div style={{ fontSize: 28, fontWeight: 700, color }}>{value}</div>
          </div>
        ))}
      </div>

      {/* Recent orders */}
      <div style={{ ...CARD, padding: 0, overflow: "hidden" }}>
        <div style={{ padding: "16px 20px", borderBottom: "1px solid rgba(255,255,255,0.06)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <span style={{ fontSize: 13, fontWeight: 600, color: "#e2e8f0" }}>Recent Orders</span>
          <Link href="/admin/orders" style={{ fontSize: 12, color: "#3b82f6", textDecoration: "none" }}>View all →</Link>
        </div>
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead>
            <tr style={{ borderBottom: "1px solid rgba(255,255,255,0.05)" }}>
              {["Customer", "Items", "Total (LKR)", "Status", "Date", ""].map(h => (
                <th key={h} style={{ padding: "10px 16px", textAlign: "left", fontSize: 11, color: "#475569", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.06em" }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {s.recentOrders.map((o: any) => (
              <tr key={o.id} style={{ borderBottom: "1px solid rgba(255,255,255,0.03)" }}>
                <td style={{ padding: "12px 16px" }}>
                  <div style={{ fontSize: 13, color: "#e2e8f0", fontWeight: 500 }}>{o.customer_name}</div>
                  <div style={{ fontSize: 11, color: "#475569" }}>{o.customer_phone}</div>
                </td>
                <td style={{ padding: "12px 16px", fontSize: 13, color: "#94a3b8" }}>{(o.items ?? []).length} game{(o.items ?? []).length !== 1 ? "s" : ""}</td>
                <td style={{ padding: "12px 16px", fontSize: 13, color: "#e2e8f0", fontWeight: 600 }}>Rs. {(o.grand_total ?? 0).toLocaleString()}</td>
                <td style={{ padding: "12px 16px" }}>
                  <StatusBadge status={o.status} />
                </td>
                <td style={{ padding: "12px 16px", fontSize: 12, color: "#475569" }}>
                  {new Date(o.created_at).toLocaleDateString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}
                </td>
                <td style={{ padding: "12px 16px" }}>
                  <Link href={`/admin/orders/${o.id}`} style={{ fontSize: 12, color: "#3b82f6", textDecoration: "none", padding: "4px 10px", border: "1px solid rgba(59,130,246,0.3)", borderRadius: 5 }}>
                    Open
                  </Link>
                </td>
              </tr>
            ))}
            {s.recentOrders.length === 0 && (
              <tr><td colSpan={6} style={{ padding: "24px 16px", textAlign: "center", color: "#334155", fontSize: 13 }}>No orders yet.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </PageShell>
  );
}

function StatusBadge({ status }: { status: string }) {
  const color = STATUS_COLORS[status] ?? "#64748b";
  return (
    <span style={{
      fontSize: 11, fontWeight: 600, padding: "3px 9px", borderRadius: 20,
      background: `${color}18`, color, border: `1px solid ${color}40`,
      textTransform: "capitalize",
    }}>{status}</span>
  );
}

function PageShell({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div style={{ padding: "28px 32px", maxWidth: 1100 }}>
      <h1 style={{ fontSize: 20, fontWeight: 700, color: "#f1f5f9", marginBottom: 24, marginTop: 0 }}>{title}</h1>
      {children}
    </div>
  );
}

function Skeleton() {
  return (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(5, 1fr)", gap: 14 }}>
      {Array.from({ length: 5 }).map((_, i) => (
        <div key={i} style={{ ...CARD, height: 80, background: "rgba(255,255,255,0.02)", animation: "pulse 1.5s ease-in-out infinite" }} />
      ))}
    </div>
  );
}
