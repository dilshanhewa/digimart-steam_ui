"use client";

import { useEffect, useState, useMemo } from "react";
import { useParams } from "next/navigation";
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

interface OrderRow {
  id: string;
  customer_name: string;
  customer_email: string | null;
  grand_total: number;
  status: string;
  items: Array<{ id: number; name: string; priceFormatted?: string }> | null;
  created_at: string;
}

interface CustomerMeta {
  phone: string;
  notes: string;
  is_blocked: boolean;
  tags: string[];
}

export default function CustomerDetailPage() {
  const { phone } = useParams<{ phone: string }>();
  const phoneKey = decodeURIComponent(phone);

  const [orders, setOrders] = useState<OrderRow[]>([]);
  const [meta, setMeta] = useState<CustomerMeta>({ phone: phoneKey, notes: "", is_blocked: false, tags: [] });
  const [loading, setLoading] = useState(true);
  const [savingMeta, setSavingMeta] = useState(false);
  const [metaSaved, setMetaSaved] = useState(false);
  const [tagInput, setTagInput] = useState("");

  useEffect(() => {
    (async () => {
      setLoading(true);
      const [ordersRes, metaRes] = await Promise.all([
        supabase
          .from("orders")
          .select("id,customer_name,customer_email,grand_total,status,items,created_at")
          .eq("customer_phone", phoneKey)
          .order("created_at", { ascending: false }),
        supabase
          .from("customer_meta")
          .select("*")
          .eq("phone", phoneKey)
          .maybeSingle(),
      ]);

      setOrders((ordersRes.data ?? []) as OrderRow[]);
      if (metaRes.data) {
        setMeta({
          phone: phoneKey,
          notes: metaRes.data.notes ?? "",
          is_blocked: metaRes.data.is_blocked ?? false,
          tags: metaRes.data.tags ?? [],
        });
      }
      setLoading(false);
    })();
  }, [phoneKey]);

  const stats = useMemo(() => {
    const totalSpent = orders.reduce((s, o) => s + (o.grand_total ?? 0), 0);
    const statusCounts: Record<string, number> = {};
    orders.forEach(o => { statusCounts[o.status] = (statusCounts[o.status] ?? 0) + 1; });
    const aov = orders.length ? totalSpent / orders.length : 0;
    const firstOrder = orders[orders.length - 1]?.created_at;
    const lastOrder = orders[0]?.created_at;

    // Aggregate items by appid to find top games
    const gameMap = new Map<number, { name: string; count: number }>();
    orders.forEach(o => {
      (o.items ?? []).forEach(item => {
        if (!item?.id) return;
        const existing = gameMap.get(item.id);
        if (existing) existing.count++;
        else gameMap.set(item.id, { name: item.name, count: 1 });
      });
    });
    const topGames = Array.from(gameMap.entries())
      .map(([id, v]) => ({ id, ...v }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);

    const totalGames = Array.from(gameMap.values()).reduce((s, g) => s + g.count, 0);

    return { totalSpent, statusCounts, aov, firstOrder, lastOrder, topGames, totalGames };
  }, [orders]);

  const customerName = orders[0]?.customer_name ?? "Unknown";
  const customerEmail = orders[0]?.customer_email ?? "";

  const saveMeta = async () => {
    setSavingMeta(true);
    await supabase.from("customer_meta").upsert({
      phone: phoneKey,
      notes: meta.notes,
      is_blocked: meta.is_blocked,
      tags: meta.tags,
      updated_at: new Date().toISOString(),
    });
    setSavingMeta(false);
    setMetaSaved(true);
    setTimeout(() => setMetaSaved(false), 2000);
  };

  const addTag = () => {
    const t = tagInput.trim().toLowerCase();
    if (!t || meta.tags.includes(t)) return;
    setMeta(m => ({ ...m, tags: [...m.tags, t] }));
    setTagInput("");
  };

  const removeTag = (t: string) => {
    setMeta(m => ({ ...m, tags: m.tags.filter(x => x !== t) }));
  };

  return (
    <AdminShell>
      <div style={{ padding: "28px 32px", maxWidth: 1100 }}>

        {/* Header */}
        <div style={{ display: "flex", alignItems: "flex-start", gap: 14, marginBottom: 24 }}>
          <Link href="/admin/customers" style={{ color: "#475569", textDecoration: "none", fontSize: 18, marginTop: 2 }}>←</Link>
          <div style={{ flex: 1 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 4 }}>
              <div style={{
                width: 44, height: 44, borderRadius: "50%",
                background: meta.is_blocked ? "rgba(239,68,68,0.15)" : "rgba(249,115,22,0.15)",
                border: `1px solid ${meta.is_blocked ? "rgba(239,68,68,0.3)" : "rgba(249,115,22,0.3)"}`,
                display: "flex", alignItems: "center", justifyContent: "center",
                fontSize: 18, fontWeight: 700, color: meta.is_blocked ? "#ef4444" : "#F97316",
              }}>
                {customerName[0]?.toUpperCase() ?? "?"}
              </div>
              <div>
                <h1 style={{ fontSize: 20, fontWeight: 700, color: "#f1f5f9", margin: 0 }}>{customerName}</h1>
                <div style={{ display: "flex", gap: 10, marginTop: 3, fontSize: 12, color: "#64748b" }}>
                  <a href={`https://wa.me/${phoneKey.replace(/\D/g, "")}`} target="_blank" rel="noopener noreferrer" style={{ color: "#4ade80", textDecoration: "none" }}>{phoneKey}</a>
                  {customerEmail && <span>· {customerEmail}</span>}
                  {meta.is_blocked && <span style={{ color: "#ef4444", fontWeight: 600 }}>· BLOCKED</span>}
                </div>
              </div>
            </div>
          </div>
        </div>

        {loading ? (
          <div style={{ color: "#475569", fontSize: 13 }}>Loading…</div>
        ) : orders.length === 0 ? (
          <div style={{ ...CARD, padding: 32, textAlign: "center", color: "#334155", fontSize: 13 }}>
            No orders found for this phone number.
          </div>
        ) : (<>

          {/* Stats grid */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 14, marginBottom: 22 }}>
            {[
              { label: "Lifetime Spend", value: `Rs. ${stats.totalSpent.toLocaleString()}`, color: "#F97316" },
              { label: "Orders", value: orders.length, color: "#818CF8" },
              { label: "Avg Order Value", value: `Rs. ${Math.round(stats.aov).toLocaleString()}`, color: "#22c55e" },
              { label: "Total Games", value: stats.totalGames, color: "#3b82f6" },
            ].map(({ label, value, color }) => (
              <div key={label} style={{ ...CARD, padding: "16px 18px" }}>
                <div style={{ fontSize: 10, color: "#475569", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 8 }}>{label}</div>
                <div style={{ fontSize: 20, fontWeight: 700, color }}>{value}</div>
              </div>
            ))}
          </div>

          {/* Two column layout */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 320px", gap: 18 }}>

            {/* Left column */}
            <div>
              {/* Status breakdown */}
              <div style={{ ...CARD, padding: "16px 18px", marginBottom: 16 }}>
                <div style={{ fontSize: 10, color: "#475569", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 10 }}>Status Breakdown</div>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                  {Object.entries(stats.statusCounts).map(([status, count]) => (
                    <div key={status} style={{
                      padding: "5px 10px", borderRadius: 6, fontSize: 11, fontWeight: 600,
                      background: `${STATUS_COLORS[status] ?? "#64748b"}22`,
                      color: STATUS_COLORS[status] ?? "#64748b",
                      border: `1px solid ${STATUS_COLORS[status] ?? "#64748b"}44`,
                      textTransform: "capitalize",
                    }}>
                      {status}: {count}
                    </div>
                  ))}
                </div>
              </div>

              {/* Top games */}
              {stats.topGames.length > 0 && (
                <div style={{ ...CARD, padding: "16px 18px", marginBottom: 16 }}>
                  <div style={{ fontSize: 10, color: "#475569", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 10 }}>Top Games</div>
                  {stats.topGames.map(g => (
                    <div key={g.id} style={{ display: "flex", justifyContent: "space-between", padding: "6px 0", fontSize: 13, color: "#e2e8f0", borderBottom: "1px solid rgba(255,255,255,0.03)" }}>
                      <Link href={`/game/${g.id}`} style={{ color: "#e2e8f0", textDecoration: "none" }}>{g.name}</Link>
                      <span style={{ color: "#F97316", fontWeight: 600 }}>×{g.count}</span>
                    </div>
                  ))}
                </div>
              )}

              {/* Order history */}
              <div style={{ ...CARD, overflow: "hidden" }}>
                <div style={{ padding: "12px 18px", borderBottom: "1px solid rgba(255,255,255,0.06)" }}>
                  <div style={{ fontSize: 10, color: "#475569", textTransform: "uppercase", letterSpacing: "0.08em" }}>Order History ({orders.length})</div>
                </div>
                <table style={{ width: "100%", borderCollapse: "collapse" }}>
                  <thead>
                    <tr style={{ borderBottom: "1px solid rgba(255,255,255,0.06)" }}>
                      {["Order ID", "Date", "Items", "Status", "Total"].map(h => (
                        <th key={h} style={{ padding: "10px 16px", textAlign: "left", fontSize: 10, color: "#475569", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.06em" }}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {orders.map(o => (
                      <tr key={o.id} style={{ borderBottom: "1px solid rgba(255,255,255,0.03)" }}>
                        <td style={{ padding: "12px 16px" }}>
                          <Link href={`/admin/orders/${o.id}`} style={{ fontSize: 12, color: "#F97316", textDecoration: "none", fontFamily: "monospace" }}>
                            {String(o.id).slice(0, 8)}…
                          </Link>
                        </td>
                        <td style={{ padding: "12px 16px", fontSize: 12, color: "#94a3b8", whiteSpace: "nowrap" }}>
                          {new Date(o.created_at).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}
                        </td>
                        <td style={{ padding: "12px 16px", fontSize: 12, color: "#94a3b8" }}>
                          {(o.items?.length ?? 0)} game{(o.items?.length ?? 0) === 1 ? "" : "s"}
                        </td>
                        <td style={{ padding: "12px 16px" }}>
                          <span style={{
                            padding: "3px 8px", borderRadius: 5, fontSize: 10, fontWeight: 600,
                            background: `${STATUS_COLORS[o.status] ?? "#64748b"}22`,
                            color: STATUS_COLORS[o.status] ?? "#64748b",
                            textTransform: "uppercase",
                          }}>{o.status}</span>
                        </td>
                        <td style={{ padding: "12px 16px", fontSize: 13, fontWeight: 600, color: "#F97316", whiteSpace: "nowrap" }}>
                          Rs. {(o.grand_total ?? 0).toLocaleString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Right column */}
            <div>
              {/* Quick info */}
              <div style={{ ...CARD, padding: "16px 18px", marginBottom: 16 }}>
                <div style={{ fontSize: 10, color: "#475569", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 10 }}>Timeline</div>
                <div style={{ fontSize: 12, color: "#94a3b8", marginBottom: 6 }}>
                  <div style={{ color: "#475569", fontSize: 10, marginBottom: 2 }}>FIRST ORDER</div>
                  {stats.firstOrder ? new Date(stats.firstOrder).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : "—"}
                </div>
                <div style={{ fontSize: 12, color: "#94a3b8" }}>
                  <div style={{ color: "#475569", fontSize: 10, marginBottom: 2 }}>LAST ORDER</div>
                  {stats.lastOrder ? new Date(stats.lastOrder).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : "—"}
                </div>
              </div>

              {/* Tags */}
              <div style={{ ...CARD, padding: "16px 18px", marginBottom: 16 }}>
                <div style={{ fontSize: 10, color: "#475569", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 10 }}>Tags</div>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 10 }}>
                  {meta.tags.length === 0 && <span style={{ fontSize: 11, color: "#334155" }}>No tags</span>}
                  {meta.tags.map(t => (
                    <button key={t} onClick={() => removeTag(t)} style={{
                      padding: "3px 8px", borderRadius: 5, fontSize: 11, fontWeight: 500,
                      background: "rgba(249,115,22,0.12)", color: "#F97316",
                      border: "1px solid rgba(249,115,22,0.3)", cursor: "pointer",
                    }}>
                      {t} ×
                    </button>
                  ))}
                </div>
                <div style={{ display: "flex", gap: 6 }}>
                  <input
                    type="text"
                    placeholder="Add tag…"
                    value={tagInput}
                    onChange={e => setTagInput(e.target.value)}
                    onKeyDown={e => { if (e.key === "Enter") { e.preventDefault(); addTag(); } }}
                    style={{ flex: 1, padding: "6px 10px", borderRadius: 6, border: "1px solid rgba(255,255,255,0.08)", background: "rgba(255,255,255,0.04)", color: "#e2e8f0", fontSize: 12, outline: "none" }}
                  />
                  <button onClick={addTag} style={{
                    padding: "6px 10px", borderRadius: 6, fontSize: 11, fontWeight: 600,
                    background: "rgba(255,255,255,0.04)", color: "#94a3b8",
                    border: "1px solid rgba(255,255,255,0.08)", cursor: "pointer",
                  }}>Add</button>
                </div>
              </div>

              {/* Notes */}
              <div style={{ ...CARD, padding: "16px 18px", marginBottom: 16 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
                  <div style={{ fontSize: 10, color: "#475569", textTransform: "uppercase", letterSpacing: "0.08em" }}>Internal Notes</div>
                  {metaSaved && <span style={{ fontSize: 10, color: "#22c55e" }}>SAVED</span>}
                </div>
                <textarea
                  value={meta.notes}
                  onChange={e => setMeta(m => ({ ...m, notes: e.target.value }))}
                  placeholder="Notes about this customer…"
                  rows={5}
                  style={{ width: "100%", padding: 10, borderRadius: 6, border: "1px solid rgba(255,255,255,0.08)", background: "rgba(0,0,0,0.2)", color: "#e2e8f0", fontSize: 12, outline: "none", resize: "vertical", fontFamily: "inherit", boxSizing: "border-box" }}
                />
              </div>

              {/* Block toggle */}
              <div style={{ ...CARD, padding: "16px 18px", marginBottom: 16 }}>
                <label style={{ display: "flex", alignItems: "center", gap: 10, cursor: "pointer" }}>
                  <input
                    type="checkbox"
                    checked={meta.is_blocked}
                    onChange={e => setMeta(m => ({ ...m, is_blocked: e.target.checked }))}
                    style={{ accentColor: "#ef4444" }}
                  />
                  <span style={{ fontSize: 12, color: meta.is_blocked ? "#ef4444" : "#94a3b8", fontWeight: meta.is_blocked ? 600 : 400 }}>
                    Block this customer
                  </span>
                </label>
                {meta.is_blocked && (
                  <div style={{ marginTop: 8, fontSize: 11, color: "#64748b" }}>
                    New orders from this phone will be flagged.
                  </div>
                )}
              </div>

              {/* Save button */}
              <button
                onClick={saveMeta}
                disabled={savingMeta}
                style={{
                  width: "100%", padding: "10px 16px", borderRadius: 7,
                  background: "#F97316", color: "#fff", fontWeight: 600, fontSize: 13,
                  border: "none", cursor: savingMeta ? "default" : "pointer",
                  opacity: savingMeta ? 0.6 : 1,
                }}
              >
                {savingMeta ? "Saving…" : "Save changes"}
              </button>
            </div>
          </div>
        </>)}
      </div>
    </AdminShell>
  );
}
