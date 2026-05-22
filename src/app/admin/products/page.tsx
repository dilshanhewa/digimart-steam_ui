"use client";

import { useEffect, useState, useCallback, useRef } from "react";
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
  is_free: boolean;
}

const CARD: React.CSSProperties = {
  background: "rgba(255,255,255,0.03)",
  border: "1px solid rgba(255,255,255,0.07)",
  borderRadius: 10,
};

export default function ProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(0);
  const [q, setQ] = useState("");
  const [activeFilter, setActiveFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [syncResult, setSyncResult] = useState<string | null>(null);
  const [toggling, setToggling] = useState<number | null>(null);
  const searchTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const PAGE_SIZE = 50;

  const authHeader = useCallback(async () => {
    const { data: { session } } = await supabase.auth.getSession();
    return { "Authorization": `Bearer ${session?.access_token ?? ""}`, "Content-Type": "application/json" };
  }, []);

  const load = useCallback(async (pg = page, query = q, active = activeFilter) => {
    setLoading(true);
    const h = await authHeader();
    const res = await fetch(`/api/admin/products?page=${pg}&q=${encodeURIComponent(query)}&active=${active}`, { headers: h });
    const data = await res.json();
    setProducts(data.products ?? []);
    setTotal(data.total ?? 0);
    setLoading(false);
  }, [page, q, activeFilter, authHeader]);

  useEffect(() => { load(page, q, activeFilter); }, [page, activeFilter]); // eslint-disable-line

  const handleSearch = (val: string) => {
    setQ(val);
    clearTimeout(searchTimer.current);
    searchTimer.current = setTimeout(() => { setPage(0); load(0, val, activeFilter); }, 350);
  };

  const toggleActive = async (product: Product) => {
    setToggling(product.id);
    const h = await authHeader();
    await fetch(`/api/admin/products/${product.id}`, {
      method: "PATCH", headers: h,
      body: JSON.stringify({ is_active: !product.is_active }),
    });
    setProducts(ps => ps.map(p => p.id === product.id ? { ...p, is_active: !p.is_active } : p));
    setToggling(null);
  };

  const sync = async () => {
    setSyncing(true);
    setSyncResult(null);
    const h = await authHeader();
    const res = await fetch("/api/admin/sync", { method: "POST", headers: h });
    const data = await res.json();
    setSyncResult(`Synced ${data.synced} games from Steam.`);
    setSyncing(false);
    load(0, q, activeFilter);
  };

  const totalPages = Math.ceil(total / PAGE_SIZE);

  return (
    <div style={{ padding: "28px 32px", maxWidth: 1200 }}>
      {/* Header */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 24 }}>
        <div>
          <h1 style={{ fontSize: 20, fontWeight: 700, color: "#f1f5f9", margin: 0 }}>Products</h1>
          <p style={{ fontSize: 12, color: "#475569", margin: "4px 0 0" }}>{total.toLocaleString()} total</p>
        </div>
        <button
          onClick={sync}
          disabled={syncing}
          style={{
            padding: "9px 18px", borderRadius: 7, border: "none", cursor: syncing ? "not-allowed" : "pointer",
            background: syncing ? "rgba(59,130,246,0.3)" : "#2563eb", color: "#fff",
            fontSize: 13, fontWeight: 600, display: "flex", alignItems: "center", gap: 7,
            opacity: syncing ? 0.7 : 1,
          }}
        >
          {syncing ? (
            <><span style={{ display: "inline-block", width: 12, height: 12, border: "2px solid rgba(255,255,255,0.3)", borderTop: "2px solid #fff", borderRadius: "50%", animation: "spin 0.7s linear infinite" }} />Syncing...</>
          ) : "↻ Sync from Steam"}
        </button>
      </div>

      {syncResult && (
        <div style={{ marginBottom: 16, padding: "10px 16px", borderRadius: 8, background: "rgba(34,197,94,0.08)", border: "1px solid rgba(34,197,94,0.2)", color: "#4ade80", fontSize: 13 }}>
          ✓ {syncResult}
        </div>
      )}

      {/* Filters */}
      <div style={{ display: "flex", gap: 10, marginBottom: 18 }}>
        <input
          type="text"
          placeholder="Search by name..."
          value={q}
          onChange={e => handleSearch(e.target.value)}
          style={{
            flex: 1, padding: "8px 14px", borderRadius: 7, border: "1px solid rgba(255,255,255,0.08)",
            background: "rgba(255,255,255,0.04)", color: "#e2e8f0", fontSize: 13, outline: "none",
          }}
        />
        {["all", "active", "inactive"].map(f => (
          <button key={f} onClick={() => { setActiveFilter(f); setPage(0); load(0, q, f); }}
            style={{
              padding: "8px 16px", borderRadius: 7, cursor: "pointer", fontSize: 12, fontWeight: 600,
              textTransform: "capitalize", border: "1px solid",
              background: activeFilter === f ? "rgba(37,99,235,0.15)" : "transparent",
              borderColor: activeFilter === f ? "rgba(37,99,235,0.4)" : "rgba(255,255,255,0.08)",
              color: activeFilter === f ? "#60a5fa" : "#64748b",
            }}>{f}
          </button>
        ))}
      </div>

      {/* Table */}
      <div style={{ ...CARD, overflow: "hidden" }}>
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead>
            <tr style={{ borderBottom: "1px solid rgba(255,255,255,0.06)" }}>
              {["Game", "Price (USD)", "Discount", "Metascore", "Genres", "Status"].map(h => (
                <th key={h} style={{ padding: "10px 14px", textAlign: "left", fontSize: 11, color: "#475569", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.06em" }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              Array.from({ length: 10 }).map((_, i) => (
                <tr key={i}><td colSpan={6} style={{ padding: "14px", height: 48, background: "rgba(255,255,255,0.01)" }} /></tr>
              ))
            ) : products.map(p => (
              <tr key={p.id} style={{ borderBottom: "1px solid rgba(255,255,255,0.03)" }}>
                <td style={{ padding: "10px 14px" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                    {p.image_url && (
                      <img src={p.image_url} alt="" style={{ width: 48, height: 22, objectFit: "cover", borderRadius: 4, flexShrink: 0 }} />
                    )}
                    <div>
                      <div style={{ fontSize: 13, color: "#e2e8f0", fontWeight: 500, maxWidth: 260, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{p.name}</div>
                      <div style={{ fontSize: 11, color: "#334155" }}>#{p.id}</div>
                    </div>
                  </div>
                </td>
                <td style={{ padding: "10px 14px", fontSize: 13, color: "#94a3b8" }}>
                  ${((p.final_price_usd ?? 0) / 100).toFixed(2)}
                  {p.discount_percent > 0 && <span style={{ fontSize: 11, color: "#475569", marginLeft: 4, textDecoration: "line-through" }}>${((p.initial_price_usd ?? 0) / 100).toFixed(2)}</span>}
                </td>
                <td style={{ padding: "10px 14px" }}>
                  {p.discount_percent > 0 && (
                    <span style={{ fontSize: 11, fontWeight: 700, color: "#4ade80", background: "rgba(34,197,94,0.1)", padding: "2px 7px", borderRadius: 4 }}>-{p.discount_percent}%</span>
                  )}
                </td>
                <td style={{ padding: "10px 14px", fontSize: 13, color: p.metascore && p.metascore >= 75 ? "#facc15" : "#64748b" }}>
                  {p.metascore ?? "—"}
                </td>
                <td style={{ padding: "10px 14px", fontSize: 11, color: "#475569", maxWidth: 180 }}>
                  {(p.genres ?? []).slice(0, 2).join(", ")}
                </td>
                <td style={{ padding: "10px 14px" }}>
                  <button
                    onClick={() => toggleActive(p)}
                    disabled={toggling === p.id}
                    title={p.is_active ? "Click to deactivate" : "Click to activate"}
                    style={{
                      position: "relative", display: "inline-flex", alignItems: "center",
                      width: 40, height: 22, borderRadius: 11, border: "none", cursor: "pointer",
                      background: p.is_active ? "#16a34a" : "#334155",
                      transition: "background 0.2s", padding: 0,
                      opacity: toggling === p.id ? 0.5 : 1,
                    }}
                  >
                    <span style={{
                      position: "absolute", width: 16, height: 16, borderRadius: "50%",
                      background: "#fff", top: 3,
                      left: p.is_active ? 21 : 3,
                      transition: "left 0.2s",
                    }} />
                  </button>
                </td>
              </tr>
            ))}
            {!loading && products.length === 0 && (
              <tr><td colSpan={6} style={{ padding: "32px", textAlign: "center", color: "#334155", fontSize: 13 }}>No products found.</td></tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div style={{ display: "flex", gap: 8, justifyContent: "flex-end", marginTop: 16 }}>
          <button onClick={() => setPage(p => Math.max(0, p - 1))} disabled={page === 0}
            style={{ padding: "6px 14px", borderRadius: 6, border: "1px solid rgba(255,255,255,0.08)", background: "transparent", color: page === 0 ? "#334155" : "#94a3b8", cursor: page === 0 ? "not-allowed" : "pointer", fontSize: 13 }}>
            ← Prev
          </button>
          <span style={{ padding: "6px 14px", fontSize: 13, color: "#475569" }}>{page + 1} / {totalPages}</span>
          <button onClick={() => setPage(p => Math.min(totalPages - 1, p + 1))} disabled={page >= totalPages - 1}
            style={{ padding: "6px 14px", borderRadius: 6, border: "1px solid rgba(255,255,255,0.08)", background: "transparent", color: page >= totalPages - 1 ? "#334155" : "#94a3b8", cursor: page >= totalPages - 1 ? "not-allowed" : "pointer", fontSize: 13 }}>
            Next →
          </button>
        </div>
      )}
    </div>
  );
}
