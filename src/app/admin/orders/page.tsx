"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { supabase } from "@/utils/supabase";
import AdminShell from "@/components/AdminShell";

const STATUS_COLORS: Record<string, string> = {
  pending: "#f59e0b", processing: "#3b82f6", delivered: "#22c55e", cancelled: "#ef4444",
};

const CARD: React.CSSProperties = {
  background: "rgba(255,255,255,0.03)",
  border: "1px solid rgba(255,255,255,0.07)",
  borderRadius: 10,
};

const PAGE_SIZE = 50;

export default function OrdersPage() {
  const [orders, setOrders] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(0);
  const [statusFilter, setStatusFilter] = useState("");
  const [loading, setLoading] = useState(true);

  const load = useCallback(async (pg: number, status: string) => {
    setLoading(true);
    let q = supabase
      .from("orders")
      .select("*", { count: "exact" })
      .order("created_at", { ascending: false })
      .range(pg * PAGE_SIZE, (pg + 1) * PAGE_SIZE - 1);

    if (status) q = q.eq("status", status);

    const { data, count } = await q;
    setOrders(data ?? []);
    setTotal(count ?? 0);
    setLoading(false);
  }, []);

  useEffect(() => { load(page, statusFilter); }, [page, statusFilter, load]);

  const totalPages = Math.ceil(total / PAGE_SIZE);

  return (
    <AdminShell>
    <div style={{ padding: "28px 32px", maxWidth: 1200 }}>
      <div style={{ marginBottom: 24 }}>
        <h1 style={{ fontSize: 20, fontWeight: 700, color: "#f1f5f9", margin: 0 }}>Orders</h1>
        <p style={{ fontSize: 12, color: "#475569", margin: "4px 0 0" }}>{total.toLocaleString()} total</p>
      </div>

      <div style={{ display: "flex", gap: 8, marginBottom: 18 }}>
        {[{ v: "", l: "All" }, { v: "pending", l: "Pending" }, { v: "processing", l: "Processing" }, { v: "delivered", l: "Delivered" }, { v: "cancelled", l: "Cancelled" }].map(({ v, l }) => (
          <button key={v} onClick={() => { setStatusFilter(v); setPage(0); }} style={{
            padding: "7px 14px", borderRadius: 7, cursor: "pointer", fontSize: 12, fontWeight: 600, border: "1px solid",
            background: statusFilter === v ? `${STATUS_COLORS[v] ?? "rgba(37,99,235"}18` : "transparent",
            borderColor: statusFilter === v ? `${STATUS_COLORS[v] ?? "rgba(37,99,235"}40` : "rgba(255,255,255,0.08)",
            color: statusFilter === v ? (STATUS_COLORS[v] ?? "#60a5fa") : "#64748b",
          }}>{l}</button>
        ))}
      </div>

      <div style={{ ...CARD, overflow: "hidden" }}>
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead>
            <tr style={{ borderBottom: "1px solid rgba(255,255,255,0.06)" }}>
              {["Customer", "Games", "Grand Total", "Status", "Date", ""].map(h => (
                <th key={h} style={{ padding: "10px 16px", textAlign: "left", fontSize: 11, color: "#475569", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.06em" }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {loading
              ? Array.from({ length: 10 }).map((_, i) => <tr key={i}><td colSpan={6} style={{ height: 52 }} /></tr>)
              : orders.map(o => (
                <tr key={o.id} style={{ borderBottom: "1px solid rgba(255,255,255,0.03)" }}>
                  <td style={{ padding: "12px 16px" }}>
                    <div style={{ fontSize: 13, color: "#e2e8f0", fontWeight: 500 }}>{o.customer_name}</div>
                    <div style={{ fontSize: 11, color: "#475569" }}>{o.customer_phone}</div>
                  </td>
                  <td style={{ padding: "12px 16px", fontSize: 12, color: "#94a3b8" }}>
                    {(o.items ?? []).map((i: any) => i.name).join(", ").slice(0, 50)}
                    <div style={{ fontSize: 11, color: "#475569" }}>{(o.items ?? []).length} item{(o.items ?? []).length !== 1 ? "s" : ""}</div>
                  </td>
                  <td style={{ padding: "12px 16px", fontSize: 13, fontWeight: 600, color: "#e2e8f0" }}>
                    Rs. {(o.grand_total ?? 0).toLocaleString()}
                  </td>
                  <td style={{ padding: "12px 16px" }}><Badge status={o.status} /></td>
                  <td style={{ padding: "12px 16px", fontSize: 12, color: "#475569" }}>
                    {new Date(o.created_at).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}
                  </td>
                  <td style={{ padding: "12px 16px" }}>
                    <Link href={`/admin/orders/${o.id}`} style={{ fontSize: 12, color: "#3b82f6", textDecoration: "none", padding: "5px 12px", border: "1px solid rgba(59,130,246,0.3)", borderRadius: 6 }}>
                      Open →
                    </Link>
                  </td>
                </tr>
              ))}
            {!loading && orders.length === 0 && (
              <tr><td colSpan={6} style={{ padding: "32px", textAlign: "center", color: "#334155", fontSize: 13 }}>No orders found.</td></tr>
            )}
          </tbody>
        </table>
      </div>

      {totalPages > 1 && (
        <div style={{ display: "flex", gap: 8, justifyContent: "flex-end", marginTop: 16 }}>
          <Btn onClick={() => setPage(p => Math.max(0, p - 1))} disabled={page === 0}>← Prev</Btn>
          <span style={{ padding: "6px 14px", fontSize: 13, color: "#475569" }}>{page + 1} / {totalPages}</span>
          <Btn onClick={() => setPage(p => Math.min(totalPages - 1, p + 1))} disabled={page >= totalPages - 1}>Next →</Btn>
        </div>
      )}
    </div>
    </AdminShell>
  );
}

function Badge({ status }: { status: string }) {
  const color = STATUS_COLORS[status] ?? "#64748b";
  return <span style={{ fontSize: 11, fontWeight: 600, padding: "3px 9px", borderRadius: 20, background: `${color}18`, color, border: `1px solid ${color}40`, textTransform: "capitalize" }}>{status}</span>;
}

function Btn({ onClick, disabled, children }: { onClick: () => void; disabled: boolean; children: React.ReactNode }) {
  return <button onClick={onClick} disabled={disabled} style={{ padding: "6px 14px", borderRadius: 6, border: "1px solid rgba(255,255,255,0.08)", background: "transparent", color: disabled ? "#334155" : "#94a3b8", cursor: disabled ? "not-allowed" : "pointer", fontSize: 13 }}>{children}</button>;
}
