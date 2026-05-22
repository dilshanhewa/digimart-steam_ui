"use client";

import { useEffect, useState, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { supabase } from "@/utils/supabase";

const STATUSES = ["pending", "processing", "delivered", "cancelled"];

const STATUS_COLORS: Record<string, string> = {
  pending: "#f59e0b",
  processing: "#3b82f6",
  delivered: "#22c55e",
  cancelled: "#ef4444",
};

const CARD: React.CSSProperties = {
  background: "rgba(255,255,255,0.03)",
  border: "1px solid rgba(255,255,255,0.07)",
  borderRadius: 10,
  padding: "20px 24px",
};

export default function OrderDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [order, setOrder] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [copied, setCopied] = useState<string | null>(null);

  const authHeader = useCallback(async () => {
    const { data: { session } } = await supabase.auth.getSession();
    return { "Authorization": `Bearer ${session?.access_token ?? ""}`, "Content-Type": "application/json" };
  }, []);

  useEffect(() => {
    (async () => {
      const h = await authHeader();
      const res = await fetch(`/api/admin/orders/${id}`, { headers: h });
      const data = await res.json();
      setOrder(data.order);
      setLoading(false);
    })();
  }, [id, authHeader]);

  const updateStatus = async (status: string) => {
    setUpdating(true);
    const h = await authHeader();
    await fetch(`/api/admin/orders/${id}`, { method: "PATCH", headers: h, body: JSON.stringify({ status }) });
    setOrder((o: any) => ({ ...o, status }));
    setUpdating(false);
  };

  const copy = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopied(key);
    setTimeout(() => setCopied(null), 1800);
  };

  const copyAll = () => {
    if (!order) return;
    const items = (order.items ?? []).map((item: any) => `• ${item.name} (App #${item.id}) — ${item.priceFormatted}`).join("\n");
    const text = [
      `ORDER: ${order.id}`,
      ``,
      `CUSTOMER`,
      `Name:  ${order.customer_name}`,
      `Phone: ${order.customer_phone}`,
      `Email: ${order.customer_email ?? "—"}`,
      ``,
      `GAMES`,
      items,
      ``,
      `TOTAL: Rs. ${(order.grand_total ?? 0).toLocaleString()}`,
      `INSTALLMENT: Rs. ${(order.installment ?? 0).toLocaleString()} × 3`,
    ].join("\n");
    copy(text, "all");
  };

  if (loading) return (
    <div style={{ padding: "28px 32px", color: "#475569", fontSize: 13 }}>Loading order...</div>
  );

  if (!order) return (
    <div style={{ padding: "28px 32px" }}>
      <p style={{ color: "#ef4444", fontSize: 13 }}>Order not found.</p>
      <Link href="/admin/orders" style={{ color: "#3b82f6", fontSize: 13 }}>← Back to Orders</Link>
    </div>
  );

  const items: any[] = order.items ?? [];

  return (
    <div style={{ padding: "28px 32px", maxWidth: 900 }}>
      {/* Header */}
      <div style={{ display: "flex", alignItems: "center", gap: 14, marginBottom: 28 }}>
        <Link href="/admin/orders" style={{ color: "#475569", textDecoration: "none", fontSize: 20, lineHeight: 1 }}>←</Link>
        <div style={{ flex: 1 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <h1 style={{ fontSize: 18, fontWeight: 700, color: "#f1f5f9", margin: 0 }}>Order Detail</h1>
            <StatusBadge status={order.status} />
          </div>
          <div style={{ fontSize: 11, fontFamily: "monospace", color: "#334155", marginTop: 3 }}>{order.id}</div>
        </div>
        <button
          onClick={copyAll}
          style={{
            padding: "8px 16px", borderRadius: 7, border: "1px solid rgba(255,255,255,0.1)",
            background: copied === "all" ? "rgba(34,197,94,0.1)" : "rgba(255,255,255,0.04)",
            color: copied === "all" ? "#4ade80" : "#94a3b8", cursor: "pointer", fontSize: 12, fontWeight: 600,
          }}
        >{copied === "all" ? "✓ Copied!" : "⎘ Copy All Details"}</button>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 300px", gap: 18, alignItems: "start" }}>
        {/* Left col */}
        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          {/* Customer */}
          <div style={CARD}>
            <SectionTitle>Customer</SectionTitle>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginTop: 14 }}>
              {[
                { label: "Name", value: order.customer_name, key: "name" },
                { label: "Phone", value: order.customer_phone, key: "phone" },
                { label: "Email", value: order.customer_email ?? "—", key: "email" },
              ].map(({ label, value, key }) => (
                <div key={key}>
                  <div style={{ fontSize: 10, color: "#475569", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 4 }}>{label}</div>
                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <span style={{ fontSize: 14, color: "#e2e8f0", fontWeight: 500 }}>{value}</span>
                    {value !== "—" && (
                      <button onClick={() => copy(value, key)}
                        style={{ background: "none", border: "none", cursor: "pointer", color: copied === key ? "#4ade80" : "#475569", fontSize: 12, padding: 2 }}>
                        {copied === key ? "✓" : "⎘"}
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {/* WhatsApp re-open */}
            <div style={{ marginTop: 16, paddingTop: 14, borderTop: "1px solid rgba(255,255,255,0.05)" }}>
              <a
                href={`https://wa.me/${order.customer_phone?.replace(/\D/g, "")}?text=${encodeURIComponent(`Hi ${order.customer_name}, your GameVault LK order is ready!`)}`}
                target="_blank" rel="noopener noreferrer"
                style={{
                  display: "inline-flex", alignItems: "center", gap: 7, padding: "7px 14px",
                  borderRadius: 7, background: "rgba(37,211,102,0.1)", border: "1px solid rgba(37,211,102,0.25)",
                  color: "#4ade80", fontSize: 12, fontWeight: 600, textDecoration: "none",
                }}
              >
                <span>✆</span> WhatsApp Customer
              </a>
            </div>
          </div>

          {/* Games */}
          <div style={CARD}>
            <SectionTitle>Games — {items.length}</SectionTitle>
            <div style={{ marginTop: 14, display: "flex", flexDirection: "column", gap: 12 }}>
              {items.map((item: any) => (
                <div key={item.id} style={{
                  padding: "14px 16px", borderRadius: 8,
                  background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.05)",
                }}>
                  <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 12, marginBottom: 12 }}>
                    <div>
                      <div style={{ fontSize: 14, color: "#e2e8f0", fontWeight: 600 }}>{item.name}</div>
                      <div style={{ fontSize: 11, color: "#475569", marginTop: 2 }}>App ID: {item.id} · {item.priceFormatted}</div>
                    </div>
                    <button onClick={() => copy(`${item.name}\nhttps://store.steampowered.com/app/${item.id}/`, `copy-${item.id}`)}
                      style={{ background: "none", border: "none", cursor: "pointer", color: copied === `copy-${item.id}` ? "#4ade80" : "#475569", fontSize: 12, padding: 4, flexShrink: 0 }}>
                      {copied === `copy-${item.id}` ? "✓" : "⎘"}
                    </button>
                  </div>

                  {/* Steam Deep Links */}
                  <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                    <a
                      href={`steam://store/${item.id}`}
                      style={{
                        display: "inline-flex", alignItems: "center", gap: 6, padding: "6px 12px",
                        borderRadius: 6, background: "rgba(23,108,193,0.15)", border: "1px solid rgba(23,108,193,0.35)",
                        color: "#60a5fa", fontSize: 12, fontWeight: 600, textDecoration: "none",
                      }}
                    >
                      <SteamIcon /> Open in Steam Client
                    </a>
                    <a
                      href={`https://store.steampowered.com/app/${item.id}/`}
                      target="_blank" rel="noopener noreferrer"
                      style={{
                        display: "inline-flex", alignItems: "center", gap: 6, padding: "6px 12px",
                        borderRadius: 6, background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)",
                        color: "#94a3b8", fontSize: 12, fontWeight: 600, textDecoration: "none",
                      }}
                    >
                      ↗ Web Store
                    </a>
                    <a
                      href={`https://store.steampowered.com/search/?term=${encodeURIComponent(item.name)}`}
                      target="_blank" rel="noopener noreferrer"
                      style={{
                        display: "inline-flex", alignItems: "center", gap: 6, padding: "6px 12px",
                        borderRadius: 6, background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)",
                        color: "#94a3b8", fontSize: 12, fontWeight: 600, textDecoration: "none",
                      }}
                    >
                      ⌕ Search Steam
                    </a>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right col */}
        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          {/* Summary */}
          <div style={CARD}>
            <SectionTitle>Summary</SectionTitle>
            <div style={{ marginTop: 14, display: "flex", flexDirection: "column", gap: 10 }}>
              <Row label="Grand Total" value={`Rs. ${(order.grand_total ?? 0).toLocaleString()}`} highlight />
              <Row label="Installment" value={`Rs. ${(order.installment ?? 0).toLocaleString()} × 3`} />
              <Row label="Date" value={new Date(order.created_at).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })} />
              <Row label="Time" value={new Date(order.created_at).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })} />
            </div>
          </div>

          {/* Status */}
          <div style={CARD}>
            <SectionTitle>Status</SectionTitle>
            <div style={{ marginTop: 14, display: "flex", flexDirection: "column", gap: 6 }}>
              {STATUSES.map(s => (
                <button
                  key={s}
                  onClick={() => updateStatus(s)}
                  disabled={updating || order.status === s}
                  style={{
                    padding: "9px 14px", borderRadius: 7, border: "1px solid",
                    cursor: order.status === s ? "default" : "pointer",
                    textAlign: "left", fontSize: 13, fontWeight: 500, textTransform: "capitalize",
                    background: order.status === s ? `${STATUS_COLORS[s]}18` : "transparent",
                    borderColor: order.status === s ? `${STATUS_COLORS[s]}50` : "rgba(255,255,255,0.06)",
                    color: order.status === s ? STATUS_COLORS[s] : "#475569",
                    opacity: updating ? 0.6 : 1,
                  }}
                >
                  {order.status === s ? "● " : "○ "}{s}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return <div style={{ fontSize: 11, fontWeight: 600, color: "#475569", textTransform: "uppercase", letterSpacing: "0.08em" }}>{children}</div>;
}

function Row({ label, value, highlight }: { label: string; value: string; highlight?: boolean }) {
  return (
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
      <span style={{ fontSize: 12, color: "#475569" }}>{label}</span>
      <span style={{ fontSize: highlight ? 16 : 13, fontWeight: highlight ? 700 : 500, color: highlight ? "#f1f5f9" : "#94a3b8" }}>{value}</span>
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const color = STATUS_COLORS[status] ?? "#64748b";
  return (
    <span style={{
      fontSize: 11, fontWeight: 600, padding: "3px 9px", borderRadius: 20,
      background: `${color}18`, color, border: `1px solid ${color}40`, textTransform: "capitalize",
    }}>{status}</span>
  );
}

function SteamIcon() {
  return (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor">
      <path d="M11.979 0C5.678 0 .511 4.86.022 11.037l6.432 2.658c.545-.371 1.203-.59 1.912-.59.063 0 .125.004.188.006l2.861-4.142V8.91c0-2.495 2.028-4.524 4.524-4.524 2.494 0 4.524 2.029 4.524 4.524s-2.03 4.525-4.524 4.525h-.105l-4.076 2.911c0 .052.004.105.004.159 0 1.875-1.515 3.396-3.39 3.396-1.635 0-3.016-1.173-3.331-2.727L.436 15.27C1.862 20.307 6.486 24 11.979 24c6.627 0 11.999-5.373 11.999-12S18.606 0 11.979 0z"/>
    </svg>
  );
}
