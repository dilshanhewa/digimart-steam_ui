"use client";

import { useEffect, useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import Link from "next/link";
import { useAuth } from "@/contexts/AuthContext";

const ADMIN_EMAIL = process.env.NEXT_PUBLIC_ADMIN_EMAIL ?? "admin@gamevaultlk.com";

const NAV = [
  { href: "/admin", label: "Dashboard", icon: "▦" },
  { href: "/admin/products", label: "Products", icon: "⊞" },
  { href: "/admin/orders", label: "Orders", icon: "≡" },
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const isLoginPage = pathname === "/admin/login";

  useEffect(() => {
    if (isLoginPage) return;
    if (loading) return;
    const t = setTimeout(() => {
      if (!user || user.email !== ADMIN_EMAIL) {
        router.replace("/admin/login");
      }
    }, 200);
    return () => clearTimeout(t);
  }, [user, loading, router, isLoginPage]);

  // Login page renders standalone — no sidebar, no auth check
  if (isLoginPage) return <>{children}</>;

  if (loading || !user || user.email !== ADMIN_EMAIL) {
    return (
      <div style={{ minHeight: "100vh", background: "#0f172a", display: "flex", alignItems: "center", justifyContent: "center" }}>
        <div style={{ color: "#64748b", fontSize: 13, fontFamily: "monospace" }}>Verifying access...</div>
      </div>
    );
  }

  return (
    <div style={{ minHeight: "100vh", background: "#0f172a", display: "flex", fontFamily: "system-ui, -apple-system, sans-serif" }}>
      {/* Sidebar */}
      <aside style={{
        width: sidebarOpen ? 220 : 60,
        minHeight: "100vh",
        background: "#020617",
        borderRight: "1px solid rgba(255,255,255,0.06)",
        display: "flex",
        flexDirection: "column",
        transition: "width 0.2s ease",
        overflow: "hidden",
        flexShrink: 0,
        position: "sticky",
        top: 0,
        height: "100vh",
      }}>
        {/* Logo */}
        <div style={{ padding: "20px 16px", borderBottom: "1px solid rgba(255,255,255,0.06)", display: "flex", alignItems: "center", gap: 10 }}>
          <div style={{
            width: 28, height: 28, background: "#2563eb", borderRadius: 6,
            display: "flex", alignItems: "center", justifyContent: "center",
            fontSize: 13, color: "#fff", fontWeight: 700, flexShrink: 0,
          }}>G</div>
          {sidebarOpen && (
            <div>
              <div style={{ color: "#f1f5f9", fontSize: 13, fontWeight: 700, lineHeight: 1 }}>GameVault</div>
              <div style={{ color: "#475569", fontSize: 10, marginTop: 2 }}>Admin Panel</div>
            </div>
          )}
        </div>

        {/* Nav */}
        <nav style={{ padding: "12px 8px", flex: 1 }}>
          {NAV.map(({ href, label, icon }) => {
            const active = href === "/admin" ? pathname === "/admin" : pathname.startsWith(href);
            return (
              <Link key={href} href={href} style={{
                display: "flex", alignItems: "center", gap: 10, padding: "9px 10px",
                borderRadius: 7, marginBottom: 2, textDecoration: "none",
                background: active ? "rgba(37,99,235,0.15)" : "transparent",
                border: active ? "1px solid rgba(37,99,235,0.25)" : "1px solid transparent",
                transition: "all 0.15s",
              }}>
                <span style={{ fontSize: 14, color: active ? "#60a5fa" : "#475569", flexShrink: 0, width: 18, textAlign: "center" }}>{icon}</span>
                {sidebarOpen && <span style={{ fontSize: 13, fontWeight: 500, color: active ? "#e2e8f0" : "#64748b" }}>{label}</span>}
              </Link>
            );
          })}
        </nav>

        {/* Footer */}
        <div style={{ padding: "12px 8px", borderTop: "1px solid rgba(255,255,255,0.06)" }}>
          <Link href="/" style={{
            display: "flex", alignItems: "center", gap: 10, padding: "8px 10px",
            borderRadius: 7, textDecoration: "none", marginBottom: 6,
          }}>
            <span style={{ fontSize: 13, color: "#475569", flexShrink: 0, width: 18, textAlign: "center" }}>↗</span>
            {sidebarOpen && <span style={{ fontSize: 12, color: "#475569" }}>Back to Store</span>}
          </Link>
          {sidebarOpen && (
            <div style={{ padding: "8px 10px" }}>
              <div style={{ fontSize: 11, color: "#334155", wordBreak: "break-all" }}>{user.email}</div>
            </div>
          )}
        </div>

        {/* Collapse toggle */}
        <button
          onClick={() => setSidebarOpen(o => !o)}
          style={{
            position: "absolute", top: 22, right: -10, width: 20, height: 20,
            background: "#1e293b", border: "1px solid rgba(255,255,255,0.08)",
            borderRadius: "50%", cursor: "pointer", color: "#64748b",
            fontSize: 10, display: "flex", alignItems: "center", justifyContent: "center",
          }}
        >{sidebarOpen ? "‹" : "›"}</button>
      </aside>

      {/* Main */}
      <main style={{ flex: 1, overflow: "auto", minWidth: 0 }}>
        {children}
      </main>
    </div>
  );
}
