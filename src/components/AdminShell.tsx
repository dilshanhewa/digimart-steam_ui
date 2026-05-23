"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { supabase } from "@/utils/supabase";

const ADMIN_EMAIL = process.env.NEXT_PUBLIC_ADMIN_EMAIL ?? "admin@gamevaultlk.com";

/* ── Inline SVG icons ──────────────────────────────────────────────────── */
const I = {
  dashboard: (
    <svg width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
      <rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/>
      <rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>
    </svg>
  ),
  orders: (
    <svg width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
      <path d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"/>
    </svg>
  ),
  products: (
    <svg width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
      <path d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4"/>
    </svg>
  ),
  customers: (
    <svg width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
      <path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/>
      <circle cx="9" cy="7" r="4"/>
      <path d="M23 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75"/>
    </svg>
  ),
  analytics: (
    <svg width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
      <path d="M18 20V10m-6 10V4M6 20v-6"/>
    </svg>
  ),
  store: (
    <svg width="13" height="13" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
      <path d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z"/>
      <polyline points="9 22 9 12 15 12 15 22"/>
    </svg>
  ),
  logout: (
    <svg width="13" height="13" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
      <path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4"/>
      <polyline points="16 17 21 12 16 7"/>
      <line x1="21" y1="12" x2="9" y2="12"/>
    </svg>
  ),
};

const NAV = [
  { href: "/admin",            label: "Dashboard",  icon: I.dashboard },
  { href: "/admin/orders",     label: "Orders",     icon: I.orders, badge: true },
  { href: "/admin/products",   label: "Products",   icon: I.products },
  { href: "/admin/customers",  label: "Customers",  icon: I.customers },
  { href: "/admin/analytics",  label: "Analytics",  icon: I.analytics },
];

export default function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname    = usePathname();
  const [ready, setReady]           = useState(false);
  const [pendingCount, setPending]  = useState(0);

  useEffect(() => {
    supabase.auth.getSession().then(async ({ data: { session } }) => {
      if (!session || session.user?.email !== ADMIN_EMAIL) {
        window.location.replace("/admin/login");
        return;
      }
      setReady(true);
      const { count } = await supabase
        .from("orders")
        .select("*", { count: "exact", head: true })
        .eq("status", "pending");
      setPending(count ?? 0);
    });
  }, []);

  if (!ready) return (
    <div style={{ minHeight: "100vh", background: "#0f172a", display: "flex", alignItems: "center", justifyContent: "center" }}>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 12 }}>
        <div style={{ width: 32, height: 32, background: "#F97316", borderRadius: 8, border: "3px solid #C2410C", display: "flex", alignItems: "center", justifyContent: "center", color: "#fff", fontWeight: 700, fontSize: 12 }}>GV</div>
        <div style={{ color: "#475569", fontSize: 12, fontFamily: "monospace" }}>Authenticating…</div>
      </div>
    </div>
  );

  return (
    <div style={{ minHeight: "100vh", background: "#0f172a", display: "flex", fontFamily: "system-ui, sans-serif" }}>
      {/* Sidebar */}
      <aside style={{ width: 220, minHeight: "100vh", background: "#020617", borderRight: "1px solid rgba(255,255,255,0.06)", display: "flex", flexDirection: "column", flexShrink: 0, position: "sticky", top: 0, height: "100vh" }}>

        {/* Logo */}
        <div style={{ padding: "16px 16px 14px", borderBottom: "1px solid rgba(255,255,255,0.06)", display: "flex", alignItems: "center", gap: 10 }}>
          <div style={{ width: 30, height: 30, background: "#F97316", border: "2px solid #C2410C", borderRadius: 6, display: "flex", alignItems: "center", justifyContent: "center", color: "#fff", fontWeight: 700, fontSize: 11, flexShrink: 0 }}>GV</div>
          <div>
            <div style={{ color: "#f1f5f9", fontWeight: 700, fontSize: 12, lineHeight: 1.2 }}>GameVault LK</div>
            <div style={{ color: "#475569", fontSize: 10, letterSpacing: "0.06em" }}>ADMIN CONSOLE</div>
          </div>
        </div>

        {/* Nav */}
        <nav style={{ padding: "10px 8px", flex: 1, overflowY: "auto" }}>
          {NAV.map(({ href, label, icon, badge }) => {
            const active = href === "/admin" ? pathname === "/admin" : pathname.startsWith(href);
            const showBadge = badge && pendingCount > 0;
            return (
              <Link key={href} href={href} style={{
                display: "flex", alignItems: "center", gap: 9, padding: "8px 10px", borderRadius: 7,
                marginBottom: 2, textDecoration: "none",
                background: active ? "rgba(249,115,22,0.12)" : "transparent",
                border: active ? "1px solid rgba(249,115,22,0.22)" : "1px solid transparent",
                transition: "all 0.15s",
              }}>
                <span style={{ color: active ? "#F97316" : "#475569", flexShrink: 0 }}>{icon}</span>
                <span style={{ fontSize: 13, color: active ? "#e2e8f0" : "#64748b", fontWeight: 500, flex: 1 }}>{label}</span>
                {showBadge && (
                  <span style={{ fontSize: 10, fontWeight: 700, padding: "1px 6px", borderRadius: 10, background: "#F97316", color: "#fff", flexShrink: 0 }}>
                    {pendingCount}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        {/* Bottom actions */}
        <div style={{ padding: "10px 8px", borderTop: "1px solid rgba(255,255,255,0.06)" }}>
          <Link href="/" style={{ display: "flex", alignItems: "center", gap: 9, padding: "8px 10px", borderRadius: 7, textDecoration: "none", marginBottom: 2 }}>
            <span style={{ color: "#475569" }}>{I.store}</span>
            <span style={{ fontSize: 12, color: "#475569" }}>Back to Store</span>
          </Link>
          <button
            onClick={async () => { await supabase.auth.signOut(); window.location.replace("/admin/login"); }}
            style={{ width: "100%", display: "flex", alignItems: "center", gap: 9, padding: "8px 10px", borderRadius: 7, border: "none", background: "transparent", textAlign: "left", cursor: "pointer" }}
          >
            <span style={{ color: "#475569" }}>{I.logout}</span>
            <span style={{ fontSize: 12, color: "#475569" }}>Sign out</span>
          </button>
        </div>
      </aside>

      <main style={{ flex: 1, overflow: "auto" }}>{children}</main>
    </div>
  );
}
