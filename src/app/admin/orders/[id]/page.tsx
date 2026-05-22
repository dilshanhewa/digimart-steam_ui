"use client";

import { useEffect, useState, useCallback } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { supabase } from "@/utils/supabase";
import AdminShell from "@/components/AdminShell";

const STATUSES = ["pending", "processing", "delivered", "cancelled"];
const STATUS_COLORS: Record<string, string> = {
  pending: "#f59e0b", processing: "#3b82f6", delivered: "#22c55e", cancelled: "#ef4444",
};
const CARD: React.CSSProperties = {
  background: "rgba(255,255,255,0.03)",
  border: "1px solid rgba(255,255,255,0.07)",
  borderRadius: 10, padding: "20px 24px",
};

export default function OrderDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [order, setOrder] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [copied, setCopied] = useState<string | null>(null);

  useEffect(() => {
    supabase.from("orders").select("*").eq("id", id).single()
      .then(({ data }) => { setOrder(data); setLoading(false); });
  }, [id]);

  const updateStatus = useCallback(async (status: string) => {
    setUpdating(true);
    await supabase.from("orders").update({ status }).eq("id", id);
    setOrder((o: any) => ({ ...o, status }));
    setUpdating(false);
  }, [id]);

  const copy = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopied(key);
    setTimeout(() => setCopied(null), 1800);
  };

  const copyAll = () => {
    if (!order) return;
    const lines = [
      `ORDER: ${order.id}`,
      ``,
      `CUSTOMER`,
      `Name:  ${order.customer_name}`,
      `Phone: ${order.customer_phone}`,
      `Email: ${order.customer_email ?? "—"}`,
      ``,
      `GAMES`,
      ...(order.items ?? []).map((i: any) => `• ${i.name} (App #${i.id}) — ${i.priceFormatted}`),
      ``,
      `TOTAL: Rs. ${(order.grand_total ?? 0).toLocaleString()}`,
      `INSTALLMENT: Rs. ${(order.installment ?? 0).toLocaleString()} × 3`,
    ];
    copy(lines.join("\n"), "all");
  };

  const items: any[] = order?.items ?? [];

  return (
    <AdminShell>
    <div style={{ padding: "28px 32px", maxWidth: 900 }}>
      {loading && <div style={{ color: "#475569", fontSize: 13 }}>Loading...</div>}
      {!loading && !order && <div style={{ color: "#ef4444", fontSize: 13 }}>Order not found. <Link href="/admin/orders" style={{ color: "#3b82f6" }}>← Back</Link></div>}
      {!loading && order && (<>
      {/* Header */}
      <div style={{ display: "flex", alignItems: "center", gap: 14, marginBottom: 28 }}>
        <Link href="/admin/orders" style={{ color: "#475569", textDecoration: "none", fontSize: 20 }}>←</Link>
        <div style={{ flex: 1 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <h1 style={{ fontSize: 18, fontWeight: 700, color: "#f1f5f9", margin: 0 }}>Order</h1>
            <Badge status={order.status} />
          </div>
          <div style={{ fontSize: 11, fontFamily: "monospace", color: "#334155", marginTop: 3 }}>{order.id}</div>
        </div>
        <button onClick={copyAll} style={{
          padding: "8px 16px", borderRadius: 7, border: "1px solid rgba(255,255,255,0.1)",
          background: copied === "all" ? "rgba(34,197,94,0.1)" : "rgba(255,255,255,0.04)",
          color: copied === "all" ? "#4ade80" : "#94a3b8", cursor: "pointer", fontSize: 12, fontWeight: 600,
        }}>{copied === "all" ? "✓ Copied!" : "⎘ Copy All"}</button>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 280px", gap: 18, alignItems: "start" }}>
        {/* Left */}
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          {/* Customer */}
          <div style={CARD}>
            <Label>Customer</Label>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginTop: 14 }}>
              {[
                { label: "Name", value: order.customer_name, key: "name" },
                { label: "Phone", value: order.customer_phone, key: "phone" },
                { label: "Email", value: order.customer_email ?? "—", key: "email" },
              ].map(({ label, value, key }) => (
                <div key={key}>
                  <div style={{ fontSize: 10, color: "#475569", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 4 }}>{label}</div>
                  <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                    <span style={{ fontSize: 14, color: "#e2e8f0", fontWeight: 500 }}>{value}</span>
                    {value !== "—" && (
                      <button onClick={() => copy(value, key)} style={{ background: "none", border: "none", cursor: "pointer", color: copied === key ? "#4ade80" : "#475569", fontSize: 12, padding: 2 }}>
                        {copied === key ? "✓" : "⎘"}
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
            <div style={{ marginTop: 14, paddingTop: 12, borderTop: "1px solid rgba(255,255,255,0.05)" }}>
              <a href={`https://wa.me/${(order.customer_phone ?? "").replace(/\D/g, "")}?text=${encodeURIComponent(`Hi ${order.customer_name}, your GameVault LK order is ready!`)}`}
                target="_blank" rel="noopener noreferrer"
                style={{ display: "inline-flex", alignItems: "center", gap: 7, padding: "6px 14px", borderRadius: 7, background: "rgba(37,211,102,0.1)", border: "1px solid rgba(37,211,102,0.25)", color: "#4ade80", fontSize: 12, fontWeight: 600, textDecoration: "none" }}>
                ✆ WhatsApp Customer
              </a>
            </div>
          </div>

          {/* Games */}
          <div style={CARD}>
            <Label>Games — {items.length}</Label>
            <div style={{ marginTop: 14, display: "flex", flexDirection: "column", gap: 10 }}>
              {items.map((item: any) => (
                <div key={item.id} style={{ padding: "14px 16px", borderRadius: 8, background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.05)" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 10 }}>
                    <div>
                      <div style={{ fontSize: 14, color: "#e2e8f0", fontWeight: 600 }}>{item.name}</div>
                      <div style={{ fontSize: 11, color: "#475569", marginTop: 2 }}>App #{item.id} · {item.priceFormatted}</div>
                    </div>
                    <button onClick={() => copy(`${item.name}\nhttps://store.steampowered.com/app/${item.id}/`, `c-${item.id}`)}
                      style={{ background: "none", border: "none", cursor: "pointer", color: copied === `c-${item.id}` ? "#4ade80" : "#475569", fontSize: 12, padding: 4, flexShrink: 0 }}>
                      {copied === `c-${item.id}` ? "✓" : "⎘"}
                    </button>
                  </div>
                  <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                    <DeepLink href={`steam://store/${item.id}`} primary>
                      <SteamIcon /> Open in Steam
                    </DeepLink>
                    <DeepLink href={`https://store.steampowered.com/app/${item.id}/`} external>
                      ↗ Web Store
                    </DeepLink>
                    <DeepLink href={`https://store.steampowered.com/search/?term=${encodeURIComponent(item.name)}`} external>
                      ⌕ Search
                    </DeepLink>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right */}
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <div style={CARD}>
            <Label>Summary</Label>
            <div style={{ marginTop: 14, display: "flex", flexDirection: "column", gap: 10 }}>
              <Row label="Grand Total" value={`Rs. ${(order.grand_total ?? 0).toLocaleString()}`} highlight />
              <Row label="Installment" value={`Rs. ${(order.installment ?? 0).toLocaleString()} × 3`} />
              <Row label="Date" value={new Date(order.created_at).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })} />
            </div>
          </div>

          <div style={CARD}>
            <Label>Status</Label>
            <div style={{ marginTop: 14, display: "flex", flexDirection: "column", gap: 6 }}>
              {STATUSES.map(s => (
                <button key={s} onClick={() => updateStatus(s)} disabled={updating || order.status === s}
                  style={{
                    padding: "9px 14px", borderRadius: 7, border: "1px solid", cursor: order.status === s ? "default" : "pointer",
                    textAlign: "left", fontSize: 13, fontWeight: 500, textTransform: "capitalize",
                    background: order.status === s ? `${STATUS_COLORS[s]}18` : "transparent",
                    borderColor: order.status === s ? `${STATUS_COLORS[s]}50` : "rgba(255,255,255,0.06)",
                    color: order.status === s ? STATUS_COLORS[s] : "#475569",
                    opacity: updating ? 0.6 : 1,
                  }}>
                  {order.status === s ? "● " : "○ "}{s}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
      </>)}
    </div>
    </AdminShell>
  );
}

function Label({ children }: { children: React.ReactNode }) {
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
function Badge({ status }: { status: string }) {
  const color = STATUS_COLORS[status] ?? "#64748b";
  return <span style={{ fontSize: 11, fontWeight: 600, padding: "3px 9px", borderRadius: 20, background: `${color}18`, color, border: `1px solid ${color}40`, textTransform: "capitalize" }}>{status}</span>;
}
function DeepLink({ href, children, primary, external }: { href: string; children: React.ReactNode; primary?: boolean; external?: boolean }) {
  return (
    <a href={href} target={external ? "_blank" : undefined} rel={external ? "noopener noreferrer" : undefined}
      style={{
        display: "inline-flex", alignItems: "center", gap: 6, padding: "6px 12px", borderRadius: 6, textDecoration: "none", fontSize: 12, fontWeight: 600,
        background: primary ? "rgba(23,108,193,0.15)" : "rgba(255,255,255,0.04)",
        border: primary ? "1px solid rgba(23,108,193,0.35)" : "1px solid rgba(255,255,255,0.08)",
        color: primary ? "#60a5fa" : "#94a3b8",
      }}>{children}</a>
  );
}
function SteamIcon() {
  return <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor"><path d="M11.979 0C5.678 0 .511 4.86.022 11.037l6.432 2.658c.545-.371 1.203-.59 1.912-.59.063 0 .125.004.188.006l2.861-4.142V8.91c0-2.495 2.028-4.524 4.524-4.524 2.494 0 4.524 2.029 4.524 4.524s-2.03 4.525-4.524 4.525h-.105l-4.076 2.911c0 .052.004.105.004.159 0 1.875-1.515 3.396-3.39 3.396-1.635 0-3.016-1.173-3.331-2.727L.436 15.27C1.862 20.307 6.486 24 11.979 24c6.627 0 11.999-5.373 11.999-12S18.606 0 11.979 0z"/></svg>;
}
