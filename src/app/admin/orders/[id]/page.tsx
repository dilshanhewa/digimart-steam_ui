"use client";
/* eslint-disable @typescript-eslint/no-explicit-any */


import { useEffect, useState, useCallback, Suspense } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import AdminShell from "@/components/AdminShell";
import { getOrderDetail, updateOrder } from "../../actions";

const STATUSES = ["pending", "processing", "delivered", "cancelled", "refunded"];
const DESTRUCTIVE = new Set(["cancelled", "refunded"]);
const STATUS_COLORS: Record<string, string> = {
  pending: "var(--neon-orange)", processing: "var(--neon-cyan)", delivered: "var(--neon-green)", cancelled: "var(--neon-red)", refunded: "var(--neon-purple)",
};
const CARD: React.CSSProperties = {
  background: "rgba(255,255,255,0.03)",
  border: "1px solid rgba(255,255,255,0.07)",
  borderRadius: 10, padding: "20px 24px",
};

interface StatusHistoryEntry { status: string; at: string; reason?: string; }

function OrderDetailPageContent() {
  const { id } = useParams<{ id: string }>();
  const [order, setOrder]     = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [copied, setCopied]   = useState<string | null>(null);
  const [notes, setNotes]     = useState("");
  const [notesSaving, setNotesSaving] = useState(false);
  const [notesSaved, setNotesSaved] = useState(false);
  const [confirmStatus, setConfirmStatus] = useState<string | null>(null);
  const [reasonText, setReasonText] = useState("");

  useEffect(() => {
    getOrderDetail(id).then(res => {
      if (res.success && res.data) {
        setOrder(res.data);
        setNotes(res.data.admin_notes ?? "");
      }
      setLoading(false);
    });
  }, [id]);

  const applyStatus = useCallback(async (status: string, reason?: string) => {
    setUpdating(true);
    const now = new Date().toISOString();
    const prevHistory: StatusHistoryEntry[] = order?.status_history ?? [];
    const nextHistory: StatusHistoryEntry[] = [
      ...prevHistory,
      { status, at: now, ...(reason ? { reason } : {}) },
    ];

    const patch: Record<string, any> = { status, status_history: nextHistory };
    if (status === "delivered") patch.delivered_at = now;
    if (status === "refunded") patch.refund_reason = reason ?? "";

    await updateOrder(id, patch);
    setOrder((o: any) => ({ ...o, ...patch }));
    setUpdating(false);
    setConfirmStatus(null);
    setReasonText("");
  }, [id, order]);

  const updateStatus = useCallback((status: string) => {
    if (order?.status === status) return;
    if (DESTRUCTIVE.has(status)) {
      setConfirmStatus(status);
      setReasonText("");
      return;
    }
    applyStatus(status);
  }, [order, applyStatus]);

  const saveNotes = async () => {
    setNotesSaving(true);
    await updateOrder(id, { admin_notes: notes });
    setNotesSaving(false);
    setNotesSaved(true);
    setTimeout(() => setNotesSaved(false), 2000);
  };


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
      `TOTAL:       Rs. ${(order.grand_total ?? 0).toLocaleString()}`,
      `INSTALLMENT: Rs. ${(order.installment ?? 0).toLocaleString()} × 3`,
    ];
    copy(lines.join("\n"), "all");
  };

  const items: any[] = order?.items ?? [];

  return (
    <AdminShell>
      <div style={{ padding: "28px 32px", maxWidth: 960 }}>

        {loading && <div style={{ color: "#475569", fontSize: 13 }}>Loading…</div>}

        {!loading && !order && (
          <div style={{ color: "#ef4444", fontSize: 13 }}>
            Order not found. <Link href="/admin/orders" style={{ color: "#F97316" }}>← Back</Link>
          </div>
        )}

        {!loading && order && (<>
          {/* Header */}
          <div style={{ display: "flex", alignItems: "flex-start", gap: 14, marginBottom: 28 }}>
            <Link href="/admin/orders" style={{ color: "#475569", textDecoration: "none", fontSize: 18, marginTop: 2 }}>←</Link>
            <div style={{ flex: 1 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 3 }}>
                <h1 style={{ fontSize: 18, fontWeight: 700, color: "#f1f5f9", margin: 0 }}>Order</h1>
                <StatusBadge status={order.status} />
              </div>
              <div style={{ fontSize: 11, fontFamily: "monospace", color: "#334155" }}>{order.id}</div>
            </div>
            <button onClick={copyAll} style={{
              padding: "8px 16px", borderRadius: 7, border: "1px solid rgba(255,255,255,0.1)",
              background: copied === "all" ? "rgba(34,197,94,0.1)" : "rgba(255,255,255,0.04)",
              color: copied === "all" ? "#4ade80" : "#94a3b8", cursor: "pointer", fontSize: 12, fontWeight: 600,
            }}>
              {copied === "all" ? "✓ Copied!" : "⎘ Copy All"}
            </button>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 280px", gap: 18, alignItems: "start" }}>

            {/* Left column */}
            <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>

              {/* Customer info */}
              <div style={CARD}>
                <SectionLabel>Customer</SectionLabel>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 12, marginTop: 14 }}>
                  {[
                    { label: "Name",  value: order.customer_name,          key: "name" },
                    { label: "Phone", value: order.customer_phone,         key: "phone" },
                    { label: "Email", value: order.customer_email ?? "—",  key: "email" },
                  ].map(({ label, value, key }) => (
                    <div key={key}>
                      <div style={{ fontSize: 10, color: "#475569", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 4 }}>{label}</div>
                      <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                        <span style={{ fontSize: 13, color: "#e2e8f0", fontWeight: 500 }}>{value}</span>
                        {value !== "—" && (
                          <button onClick={() => copy(value, key)} style={{ background: "none", border: "none", cursor: "pointer", color: copied === key ? "#4ade80" : "#475569", fontSize: 12, padding: 2 }}>
                            {copied === key ? "✓" : "⎘"}
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
                {/* WhatsApp button */}
                <div style={{ marginTop: 14, paddingTop: 12, borderTop: "1px solid rgba(255,255,255,0.05)", display: "flex", gap: 8 }}>
                  <a
                    href={`https://wa.me/${(order.customer_phone ?? "").replace(/\D/g, "")}?text=${encodeURIComponent(`Hi ${order.customer_name}, your GameVault LK order is ready!`)}`}
                    target="_blank" rel="noopener noreferrer"
                    style={{ display: "inline-flex", alignItems: "center", gap: 7, padding: "6px 14px", borderRadius: 7, background: "rgba(37,211,102,0.1)", border: "1px solid rgba(37,211,102,0.25)", color: "#4ade80", fontSize: 12, fontWeight: 600, textDecoration: "none" }}
                  >
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor">
                      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
                    </svg>
                    WhatsApp Customer
                  </a>
                  <a
                    href={`tel:${order.customer_phone}`}
                    style={{ display: "inline-flex", alignItems: "center", gap: 7, padding: "6px 14px", borderRadius: 7, background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.08)", color: "#94a3b8", fontSize: 12, fontWeight: 600, textDecoration: "none" }}
                  >
                    Call
                  </a>
                </div>
              </div>

              {/* Games */}
              <div style={CARD}>
                <SectionLabel>Games — {items.length}</SectionLabel>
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
                        <GameLink href={`steam://store/${item.id}`} primary>
                          <SteamIcon /> Open in Steam
                        </GameLink>
                        <GameLink href={`https://store.steampowered.com/app/${item.id}/`} external>↗ Web Store</GameLink>
                        <GameLink href={`https://store.steampowered.com/search/?term=${encodeURIComponent(item.name)}`} external>⌕ Search</GameLink>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Admin Notes */}
              <div style={CARD}>
                <SectionLabel>Admin Notes</SectionLabel>
                <p style={{ fontSize: 11, color: "#334155", marginTop: 6, marginBottom: 12 }}>
                  Internal notes — only visible to admin. Saved to the order.
                </p>
                <textarea
                  value={notes}
                  onChange={e => setNotes(e.target.value)}
                  placeholder="Add delivery details, Steam account used, payment notes…"
                  rows={4}
                  style={{ width: "100%", padding: "10px 12px", borderRadius: 7, border: "1px solid rgba(255,255,255,0.08)", background: "rgba(255,255,255,0.03)", color: "#e2e8f0", fontSize: 13, outline: "none", resize: "vertical", fontFamily: "system-ui, sans-serif", boxSizing: "border-box" }}
                  onFocus={e => { e.currentTarget.style.borderColor = "rgba(249,115,22,0.4)"; }}
                  onBlur={e => { e.currentTarget.style.borderColor = "rgba(255,255,255,0.08)"; }}
                />
                <div style={{ marginTop: 10, display: "flex", justifyContent: "flex-end" }}>
                  <button onClick={saveNotes} disabled={notesSaving} style={{
                    padding: "7px 16px", borderRadius: 7, border: "none", cursor: notesSaving ? "default" : "pointer", fontSize: 12, fontWeight: 600,
                    background: notesSaved ? "rgba(34,197,94,0.15)" : "rgba(249,115,22,0.15)",
                    color: notesSaved ? "#4ade80" : "#F97316",
                    transition: "all 0.2s", opacity: notesSaving ? 0.6 : 1,
                  }}>
                    {notesSaving ? "Saving…" : notesSaved ? "✓ Saved" : "Save Notes"}
                  </button>
                </div>
              </div>
            </div>

            {/* Right column */}
            <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>

              {/* Summary */}
              <div style={CARD}>
                <SectionLabel>Summary</SectionLabel>
                <div style={{ marginTop: 14, display: "flex", flexDirection: "column", gap: 10 }}>
                  <SummaryRow label="Grand Total" value={`Rs. ${(order.grand_total ?? 0).toLocaleString()}`} highlight />
                  <SummaryRow label="Installment" value={`Rs. ${(order.installment ?? 0).toLocaleString()} × 3`} />
                  <SummaryRow label="Date" value={new Date(order.created_at).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })} />
                  <SummaryRow label="Items" value={`${items.length} game${items.length !== 1 ? "s" : ""}`} />
                </div>
              </div>

              {/* Status control */}
              <div style={CARD}>
                <SectionLabel>Update Status</SectionLabel>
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
                        display: "flex", alignItems: "center", gap: 8,
                      }}>
                      <span style={{ fontSize: 8 }}>{order.status === s ? "●" : "○"}</span>
                      <span>{s}</span>
                      {order.status === s && <span style={{ marginLeft: "auto", fontSize: 10, opacity: 0.6 }}>current</span>}
                    </button>
                  ))}
                </div>
                {updating && <div style={{ fontSize: 11, color: "#475569", marginTop: 8, textAlign: "center" }}>Updating…</div>}
              </div>

              {/* Refund reason (read-only display) */}
              {order.status === "refunded" && order.refund_reason && (
                <div style={CARD}>
                  <SectionLabel>Refund Reason</SectionLabel>
                  <div style={{ marginTop: 10, fontSize: 13, color: "#e2e8f0", lineHeight: 1.5 }}>
                    {order.refund_reason}
                  </div>
                </div>
              )}

              {/* Activity log */}
              {Array.isArray(order.status_history) && order.status_history.length > 0 && (
                <div style={CARD}>
                  <SectionLabel>Activity</SectionLabel>
                  <div style={{ marginTop: 12, display: "flex", flexDirection: "column", gap: 10 }}>
                    {order.status_history.slice().reverse().map((entry: StatusHistoryEntry, i: number) => (
                      <div key={i} style={{ display: "flex", gap: 10, fontSize: 12 }}>
                        <span style={{
                          width: 8, height: 8, borderRadius: "50%", marginTop: 5, flexShrink: 0,
                          background: STATUS_COLORS[entry.status] ?? "#64748b",
                        }} />
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
                            <span style={{ color: STATUS_COLORS[entry.status] ?? "#94a3b8", fontWeight: 600, textTransform: "capitalize" }}>
                              {entry.status}
                            </span>
                            <span style={{ color: "#475569", fontSize: 10, whiteSpace: "nowrap" }}>
                              {new Date(entry.at).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}
                            </span>
                          </div>
                          {entry.reason && (
                            <div style={{ marginTop: 2, fontSize: 11, color: "#64748b", lineHeight: 1.4 }}>
                              {entry.reason}
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

            </div>
          </div>
        </>)}
      </div>

      {/* Confirmation modal for destructive status changes */}
      {confirmStatus && (
        <div
          onClick={() => !updating && setConfirmStatus(null)}
          style={{
            position: "fixed", inset: 0, background: "rgba(0,0,0,0.6)",
            display: "flex", alignItems: "center", justifyContent: "center", zIndex: 100, padding: 20,
          }}
        >
          <div
            onClick={e => e.stopPropagation()}
            style={{
              background: "#0f172a", border: `1px solid ${STATUS_COLORS[confirmStatus]}40`,
              borderRadius: 12, padding: 24, maxWidth: 420, width: "100%",
            }}
          >
            <div style={{ fontSize: 14, fontWeight: 700, color: "#f1f5f9", marginBottom: 6, textTransform: "capitalize" }}>
              Mark order as {confirmStatus}?
            </div>
            <div style={{ fontSize: 12, color: "#64748b", marginBottom: 16 }}>
              {confirmStatus === "refunded"
                ? "This records a refund. Please add a reason — it will be saved with the order."
                : "This will cancel the order. You can optionally add a reason."}
            </div>
            <textarea
              value={reasonText}
              onChange={e => setReasonText(e.target.value)}
              placeholder={confirmStatus === "refunded" ? "Refund reason (required)…" : "Reason (optional)…"}
              rows={3}
              style={{ width: "100%", padding: "10px 12px", borderRadius: 7, border: "1px solid rgba(255,255,255,0.08)", background: "rgba(0,0,0,0.3)", color: "#e2e8f0", fontSize: 13, outline: "none", resize: "vertical", fontFamily: "inherit", boxSizing: "border-box", marginBottom: 14 }}
            />
            <div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}>
              <button
                onClick={() => setConfirmStatus(null)}
                disabled={updating}
                style={{ padding: "8px 16px", borderRadius: 7, border: "1px solid rgba(255,255,255,0.08)", background: "transparent", color: "#94a3b8", fontSize: 12, fontWeight: 600, cursor: updating ? "default" : "pointer" }}
              >
                Cancel
              </button>
              <button
                onClick={() => applyStatus(confirmStatus, reasonText.trim() || undefined)}
                disabled={updating || (confirmStatus === "refunded" && !reasonText.trim())}
                style={{
                  padding: "8px 16px", borderRadius: 7, border: "none", color: "#fff", fontSize: 12, fontWeight: 600,
                  background: STATUS_COLORS[confirmStatus],
                  cursor: updating ? "default" : "pointer",
                  opacity: (updating || (confirmStatus === "refunded" && !reasonText.trim())) ? 0.5 : 1,
                  textTransform: "capitalize",
                }}
              >
                {updating ? "Updating…" : confirmStatus}
              </button>
            </div>
          </div>
        </div>
      )}
    </AdminShell>
  );
}

export default function OrderDetailPage() {
  return (
    <Suspense fallback={<div style={{ color: "#475569", fontSize: 13, padding: 32 }}>Loading Order Terminal...</div>}>
      <OrderDetailPageContent />
    </Suspense>
  );
}

function SectionLabel({ children }: { children: React.ReactNode }) {
  return <div style={{ fontSize: 11, fontWeight: 600, color: "#475569", textTransform: "uppercase", letterSpacing: "0.08em" }}>{children}</div>;
}
function SummaryRow({ label, value, highlight }: { label: string; value: string; highlight?: boolean }) {
  return (
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
      <span style={{ fontSize: 12, color: "#475569" }}>{label}</span>
      <span style={{ fontSize: highlight ? 16 : 13, fontWeight: highlight ? 700 : 500, color: highlight ? "#F97316" : "#94a3b8" }}>{value}</span>
    </div>
  );
}
function StatusBadge({ status }: { status: string }) {
  const color = STATUS_COLORS[status] ?? "#64748b";
  return <span style={{ fontSize: 11, fontWeight: 600, padding: "3px 9px", borderRadius: 20, background: `${color}18`, color, border: `1px solid ${color}40`, textTransform: "capitalize" }}>{status}</span>;
}
function GameLink({ href, children, primary, external }: { href: string; children: React.ReactNode; primary?: boolean; external?: boolean }) {
  return (
    <a href={href} target={external ? "_blank" : undefined} rel={external ? "noopener noreferrer" : undefined}
      style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: "6px 12px", borderRadius: 6, textDecoration: "none", fontSize: 12, fontWeight: 600, background: primary ? "rgba(23,108,193,0.15)" : "rgba(255,255,255,0.04)", border: primary ? "1px solid rgba(23,108,193,0.35)" : "1px solid rgba(255,255,255,0.08)", color: primary ? "#60a5fa" : "#94a3b8" }}>
      {children}
    </a>
  );
}
function SteamIcon() {
  return <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor"><path d="M11.979 0C5.678 0 .511 4.86.022 11.037l6.432 2.658c.545-.371 1.203-.59 1.912-.59.063 0 .125.004.188.006l2.861-4.142V8.91c0-2.495 2.028-4.524 4.524-4.524 2.494 0 4.524 2.029 4.524 4.524s-2.03 4.525-4.524 4.525h-.105l-4.076 2.911c0 .052.004.105.004.159 0 1.875-1.515 3.396-3.39 3.396-1.635 0-3.016-1.173-3.331-2.727L.436 15.27C1.862 20.307 6.486 24 11.979 24c6.627 0 11.999-5.373 11.999-12S18.606 0 11.979 0z"/></svg>;
}
