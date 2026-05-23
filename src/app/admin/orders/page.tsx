"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import Link from "next/link";
import { supabase } from "@/utils/supabase";
import AdminShell from "@/components/AdminShell";

const STATUS_COLORS: Record<string, string> = {
  pending: "#f59e0b", processing: "#3b82f6", delivered: "#22c55e", cancelled: "#ef4444", refunded: "#a855f7",
};

const CARD: React.CSSProperties = {
  background: "rgba(255,255,255,0.03)",
  border: "1px solid rgba(255,255,255,0.07)",
  borderRadius: 10,
};

const PAGE_SIZE = 50;

export default function OrdersPage() {
  const [orders, setOrders]           = useState<any[]>([]);
  const [total, setTotal]             = useState(0);
  const [page, setPage]               = useState(0);
  const [statusFilter, setStatusFilter] = useState("");
  const [search, setSearch]           = useState("");
  const [loading, setLoading]         = useState(true);
  const searchTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const load = useCallback(async (pg: number, status: string, q: string) => {
    setLoading(true);
    let query = supabase
      .from("orders")
      .select("*", { count: "exact" })
      .order("created_at", { ascending: false })
      .range(pg * PAGE_SIZE, (pg + 1) * PAGE_SIZE - 1);

    if (status) query = query.eq("status", status);
    if (q.trim()) {
      // Search by name or phone
      query = query.or(`customer_name.ilike.%${q.trim()}%,customer_phone.ilike.%${q.trim()}%`);
    }

    const { data, count } = await query;
    setOrders(data ?? []);
    setTotal(count ?? 0);
    setLoading(false);
  }, []);

  useEffect(() => { load(page, statusFilter, search); }, [page, statusFilter, load]); // eslint-disable-line

  function handleSearch(val: string) {
    setSearch(val);
    clearTimeout(searchTimer.current);
    searchTimer.current = setTimeout(() => { setPage(0); load(0, statusFilter, val); }, 300);
  }

  const totalPages = Math.ceil(total / PAGE_SIZE);

  return (
    <AdminShell>
      <div style={{ padding: "28px 32px", maxWidth: 1200 }}>

        {/* Header */}
        <div style={{ marginBottom: 22 }}>
          <h1 style={{ fontSize: 20, fontWeight: 700, color: "#f1f5f9", margin: 0 }}>Orders</h1>
          <p style={{ fontSize: 12, color: "#475569", margin: "4px 0 0" }}>{total.toLocaleString()} total</p>
        </div>

        {/* Filters row */}
        <div style={{ display: "flex", gap: 8, marginBottom: 16, flexWrap: "wrap" }}>
          {/* Search */}
          <div style={{ position: "relative", flex: "1 1 220px" }}>
            <svg style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)", color: "#475569" }}
              width="13" height="13" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
              <circle cx="11" cy="11" r="8"/><path d="M21 21l-4.35-4.35"/>
            </svg>
            <input
              type="text"
              placeholder="Search by name or phone…"
              value={search}
              onChange={e => handleSearch(e.target.value)}
              style={{ width: "100%", paddingLeft: 30, paddingRight: 12, paddingTop: 8, paddingBottom: 8, borderRadius: 7, border: "1px solid rgba(255,255,255,0.08)", background: "rgba(255,255,255,0.04)", color: "#e2e8f0", fontSize: 13, outline: "none", boxSizing: "border-box" }}
            />
          </div>

          {/* Status filters */}
          {[{ v: "", l: "All" }, { v: "pending", l: "Pending" }, { v: "processing", l: "Processing" }, { v: "delivered", l: "Delivered" }, { v: "cancelled", l: "Cancelled" }, { v: "refunded", l: "Refunded" }].map(({ v, l }) => (
            <button key={v} onClick={() => { setStatusFilter(v); setPage(0); load(0, v, search); }}
              style={{
                padding: "7px 14px", borderRadius: 7, cursor: "pointer", fontSize: 12, fontWeight: 600, border: "1px solid",
                background: statusFilter === v ? `${STATUS_COLORS[v] ?? "rgba(249,115,22"}18` : "transparent",
                borderColor: statusFilter === v ? `${STATUS_COLORS[v] ?? "#F97316"}40` : "rgba(255,255,255,0.08)",
                color: statusFilter === v ? (STATUS_COLORS[v] ?? "#F97316") : "#64748b",
              }}>{l}
            </button>
          ))}
        </div>

        {/* Table */}
        <div style={{ ...CARD, overflow: "hidden" }}>
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead>
              <tr style={{ borderBottom: "1px solid rgba(255,255,255,0.06)" }}>
                {["Customer", "Games", "Grand Total", "Status", "Date", ""].map(h => (
                  <th key={h} style={{ padding: "10px 16px", textAlign: "left", fontSize: 10, color: "#475569", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.06em" }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading
                ? Array.from({ length: 10 }).map((_, i) => (
                  <tr key={i}><td colSpan={6} style={{ padding: "14px 16px" }}>
                    <div style={{ height: 14, borderRadius: 4, background: "rgba(255,255,255,0.04)", width: `${60 + (i % 3) * 15}%` }} />
                  </td></tr>
                ))
                : orders.map(o => (
                  <tr key={o.id} style={{ borderBottom: "1px solid rgba(255,255,255,0.03)" }}
                    onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = "rgba(255,255,255,0.01)"}
                    onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = "transparent"}>

                    <td style={{ padding: "12px 16px" }}>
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

                    <td style={{ padding: "12px 16px" }}>
                      <div style={{ fontSize: 12, color: "#94a3b8", maxWidth: 220, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                        {(o.items ?? []).map((i: any) => i.name).join(", ")}
                      </div>
                      <div style={{ fontSize: 11, color: "#475569" }}>
                        {(o.items ?? []).length} item{(o.items ?? []).length !== 1 ? "s" : ""}
                      </div>
                    </td>

                    <td style={{ padding: "12px 16px", fontSize: 13, fontWeight: 600, color: "#e2e8f0", whiteSpace: "nowrap" }}>
                      Rs. {(o.grand_total ?? 0).toLocaleString()}
                    </td>

                    <td style={{ padding: "12px 16px" }}><Badge status={o.status} /></td>

                    <td style={{ padding: "12px 16px", fontSize: 12, color: "#475569", whiteSpace: "nowrap" }}>
                      {new Date(o.created_at).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}
                    </td>

                    <td style={{ padding: "12px 16px" }}>
                      <Link href={`/admin/orders/${o.id}`} style={{ fontSize: 12, color: "#64748b", textDecoration: "none", padding: "5px 12px", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 6, whiteSpace: "nowrap" }}>
                        Open →
                      </Link>
                    </td>
                  </tr>
                ))
              }
              {!loading && orders.length === 0 && (
                <tr>
                  <td colSpan={6} style={{ padding: "36px", textAlign: "center" }}>
                    <div style={{ color: "#334155", fontSize: 13 }}>
                      {search ? `No orders matching "${search}"` : "No orders found."}
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div style={{ display: "flex", gap: 8, justifyContent: "flex-end", marginTop: 16, alignItems: "center" }}>
            <PBtn onClick={() => setPage(p => Math.max(0, p - 1))} disabled={page === 0}>← Prev</PBtn>
            <span style={{ padding: "6px 14px", fontSize: 12, color: "#475569" }}>
              {page + 1} / {totalPages} · {total} orders
            </span>
            <PBtn onClick={() => setPage(p => Math.min(totalPages - 1, p + 1))} disabled={page >= totalPages - 1}>Next →</PBtn>
          </div>
        )}
      </div>
    </AdminShell>
  );
}

function Badge({ status }: { status: string }) {
  const color = STATUS_COLORS[status] ?? "#64748b";
  return (
    <span style={{ fontSize: 11, fontWeight: 600, padding: "3px 9px", borderRadius: 20, background: `${color}18`, color, border: `1px solid ${color}40`, textTransform: "capitalize" }}>
      {status}
    </span>
  );
}

function PBtn({ onClick, disabled, children }: { onClick: () => void; disabled: boolean; children: React.ReactNode }) {
  return (
    <button onClick={onClick} disabled={disabled} style={{ padding: "6px 14px", borderRadius: 6, border: "1px solid rgba(255,255,255,0.08)", background: "transparent", color: disabled ? "#334155" : "#94a3b8", cursor: disabled ? "not-allowed" : "pointer", fontSize: 12 }}>
      {children}
    </button>
  );
}
