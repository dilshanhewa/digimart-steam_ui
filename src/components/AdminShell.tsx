"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { supabase } from "@/utils/supabase";

const ADMIN_EMAIL = process.env.NEXT_PUBLIC_ADMIN_EMAIL ?? "admin@gamevaultlk.com";

const NAV = [
  { href: "/admin",          label: "Dashboard", icon: "▦" },
  { href: "/admin/products", label: "Products",  icon: "⊞" },
  { href: "/admin/orders",   label: "Orders",    icon: "≡" },
];

export default function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [ready, setReady] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!session || session.user?.email !== ADMIN_EMAIL) {
        window.location.replace("/admin/login");
      } else {
        setReady(true);
      }
    });
  }, []);

  if (!ready) return (
    <div style={{ minHeight: "100vh", background: "#0f172a", display: "flex", alignItems: "center", justifyContent: "center" }}>
      <div style={{ color: "#475569", fontSize: 13, fontFamily: "monospace" }}>Loading…</div>
    </div>
  );

  return (
    <div style={{ minHeight: "100vh", background: "#0f172a", display: "flex", fontFamily: "system-ui,sans-serif" }}>
      {/* Sidebar */}
      <aside style={{ width: 200, minHeight: "100vh", background: "#020617", borderRight: "1px solid #0f172a", display: "flex", flexDirection: "column", flexShrink: 0, position: "sticky", top: 0, height: "100vh" }}>
        <div style={{ padding: "18px 16px", borderBottom: "1px solid #1e293b", display: "flex", alignItems: "center", gap: 8 }}>
          <div style={{ width: 28, height: 28, background: "#2563eb", borderRadius: 6, display: "flex", alignItems: "center", justifyContent: "center", color: "#fff", fontWeight: 700, fontSize: 13 }}>G</div>
          <span style={{ color: "#e2e8f0", fontWeight: 700, fontSize: 13 }}>Admin</span>
        </div>

        <nav style={{ padding: "10px 8px", flex: 1 }}>
          {NAV.map(({ href, label, icon }) => {
            const active = href === "/admin" ? pathname === "/admin" : pathname.startsWith(href);
            return (
              <Link key={href} href={href} style={{
                display: "flex", alignItems: "center", gap: 9, padding: "8px 10px", borderRadius: 7, marginBottom: 2,
                textDecoration: "none", background: active ? "rgba(37,99,235,0.15)" : "transparent",
                border: active ? "1px solid rgba(37,99,235,0.25)" : "1px solid transparent",
              }}>
                <span style={{ fontSize: 13, color: active ? "#60a5fa" : "#475569" }}>{icon}</span>
                <span style={{ fontSize: 13, color: active ? "#e2e8f0" : "#64748b", fontWeight: 500 }}>{label}</span>
              </Link>
            );
          })}
        </nav>

        <div style={{ padding: "10px 8px", borderTop: "1px solid #1e293b" }}>
          <Link href="/" style={{ display: "flex", alignItems: "center", gap: 9, padding: "8px 10px", borderRadius: 7, textDecoration: "none" }}>
            <span style={{ fontSize: 13, color: "#475569" }}>↗</span>
            <span style={{ fontSize: 12, color: "#475569" }}>Back to Store</span>
          </Link>
          <button onClick={async () => { await supabase.auth.signOut(); window.location.replace("/admin/login"); }}
            style={{ width: "100%", marginTop: 4, padding: "8px 10px", borderRadius: 7, border: "none", background: "transparent", textAlign: "left", cursor: "pointer", color: "#475569", fontSize: 12 }}>
            Sign out
          </button>
        </div>
      </aside>

      <main style={{ flex: 1, overflow: "auto" }}>{children}</main>
    </div>
  );
}
