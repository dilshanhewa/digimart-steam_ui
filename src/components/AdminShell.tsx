"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { supabase } from "@/utils/supabase";

/* ── Inline SVG HUD Icons ────────────────────────────────────────────────── */
const I = {
  dashboard: (
    <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
      <rect x="3" y="3" width="7" height="7" rx="1.5" strokeLinecap="round" strokeLinejoin="round"/>
      <rect x="14" y="3" width="7" height="7" rx="1.5" strokeLinecap="round" strokeLinejoin="round"/>
      <rect x="3" y="14" width="7" height="7" rx="1.5" strokeLinecap="round" strokeLinejoin="round"/>
      <rect x="14" y="14" width="7" height="7" rx="1.5" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  ),
  orders: (
    <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"/>
    </svg>
  ),
  products: (
    <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4"/>
    </svg>
  ),
  customers: (
    <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/>
      <circle cx="9" cy="7" r="4" strokeLinecap="round" strokeLinejoin="round"/>
      <path strokeLinecap="round" strokeLinejoin="round" d="M23 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75"/>
    </svg>
  ),
  analytics: (
    <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" d="M18 20V10m-6 10V4M6 20v-6"/>
    </svg>
  ),
  store: (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z"/>
      <polyline points="9 22 9 12 15 12 15 22" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  ),
  logout: (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4"/>
      <polyline points="16 17 21 12 16 7" strokeLinecap="round" strokeLinejoin="round"/>
      <line x1="21" y1="12" x2="9" y2="12" strokeLinecap="round" strokeLinejoin="round"/>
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
  const pathname = usePathname();
  const [pendingCount, setPending] = useState(0);
  const [ping, setPing] = useState<number | null>(null);

  useEffect(() => {
    // Check db latency and update pending counts
    const start = performance.now();
    supabase.from("orders")
      .select("id", { count: "exact", head: true })
      .eq("status", "pending")
      .then(({ count }) => {
        setPending(count ?? 0);
        setPing(Math.round(performance.now() - start));
      });
  }, [pathname]);

  return (
    <div className="min-h-screen flex text-[#e2e8f0]">
      {/* ── Side HUD Navigation Drawer ────────────────────────────────────────── */}
      <aside className="w-64 min-h-screen bg-[#02040b] border-r border-[#00ffff]/10 flex flex-col shrink-0 sticky top-0 h-screen overflow-hidden">
        {/* Futuristic Scanline Overlay inside Sidebar */}
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-indigo-950/20 via-transparent to-transparent pointer-events-none" />
        
        {/* Core Logo HUD Banner */}
        <div className="p-5 border-b border-[#00ffff]/10 relative z-10">
          <div className="flex items-center gap-3">
            {/* Pulsing neon grid core logo */}
            <div className="w-10 h-10 bg-gradient-to-br from-[#ff5e00] to-[#c2410c] border border-[#ff5e00] rounded-lg flex items-center justify-center text-white font-extrabold text-sm shrink-0 shadow-[0_0_15px_rgba(255,94,0,0.4)]">
              GV
            </div>
            <div>
              <h2 className="hud-title text-sm font-black text-white leading-tight tracking-wider">
                GAMEVAULT
              </h2>
              <p className="text-[9px] font-mono tracking-[0.16em] text-[#00ffff]/50">
                [SYS.DASHBOARD.v2]
              </p>
            </div>
          </div>
          
          {/* Hardware & System Info Block */}
          <div className="mt-4 p-2 bg-black/60 rounded border border-[#00ffff]/5 text-[9px] font-mono space-y-1">
            <div className="flex items-center justify-between">
              <span className="text-[#64748b]">NETWORK STATUS:</span>
              <span className="text-[#00ffff] flex items-center gap-1">
                <span className="hud-dot cyan inline-block w-1.5 h-1.5 rounded-full" />
                ONLINE
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[#64748b]">DB LATENCY:</span>
              <span className="text-[#ff5e00]">
                {ping !== null ? `${ping}ms` : "checking..."}
              </span>
            </div>
          </div>
        </div>

        {/* High-Tech HUD Navigation Links */}
        <nav className="p-4 flex-1 overflow-y-auto space-y-1 relative z-10 hud-scrollbar hud-scrollbar-orange">
          {NAV.map(({ href, label, icon, badge }) => {
            const active = href === "/admin" ? pathname === "/admin" : pathname.startsWith(href);
            const showBadge = badge && pendingCount > 0;
            return (
              <Link
                key={href}
                href={href}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-lg border text-sm font-medium transition-all duration-200 relative group overflow-hidden ${
                  active
                    ? "bg-[#ff5e00]/10 border-[#ff5e00]/30 text-white shadow-[inset_0_0_10px_rgba(255,94,0,0.1)]"
                    : "border-transparent text-[#64748b] hover:text-white hover:bg-white/[0.02]"
                }`}
              >
                {/* Active left border highlighter */}
                {active && (
                  <span className="absolute left-0 top-0 bottom-0 w-1 bg-[#ff5e00] shadow-[0_0_10px_#ff5e00]" />
                )}
                
                <span className={`transition-transform duration-200 group-hover:scale-110 ${
                  active ? "text-[#ff5e00]" : "text-[#475569] group-hover:text-[#00ffff]"
                }`}>
                  {icon}
                </span>
                
                <span className={`font-semibold flex-1 tracking-wider ${active ? "font-hud-title text-xs" : ""}`}>
                  {label}
                </span>

                {showBadge && (
                  <span className="px-2 py-0.5 text-[9px] font-bold font-mono rounded-full bg-[#ef4444] text-white animate-pulse shadow-[0_0_8px_#ef4444]">
                    {pendingCount}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        {/* System Operations Actions Drawer Footer */}
        <div className="p-4 border-t border-[#00ffff]/10 relative z-10 bg-black/40">
          <Link
            href="/"
            className="flex items-center gap-3 px-3 py-2 rounded-lg text-xs font-semibold text-[#64748b] hover:text-white hover:bg-white/[0.02] transition-colors"
          >
            <span className="text-[#475569]">{I.store}</span>
            <span>Return to Storefront</span>
          </Link>
          <button
            onClick={async () => {
              await supabase.auth.signOut();
              window.location.replace("/admin/login");
            }}
            className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-xs font-semibold text-[#ef4444]/70 hover:text-white hover:bg-[#ef4444]/15 transition-all mt-1"
          >
            <span className="text-[#ef4444]/60">{I.logout}</span>
            <span>Terminate Session</span>
          </button>
        </div>
      </aside>

      {/* ── Main Data Viewport Container ────────────────────────────────────── */}
      <main className="flex-1 min-h-screen overflow-auto relative scanlines">
        {/* Background glow matrix nodes */}
        <div className="absolute top-0 right-0 w-96 h-96 bg-[#00ffff]/2.5 rounded-full filter blur-[120px] pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-96 h-96 bg-[#ff5e00]/2 rounded-full filter blur-[120px] pointer-events-none" />
        <div className="relative z-10 w-full min-h-full flex flex-col">
          {children}
        </div>
      </main>
    </div>
  );
}
