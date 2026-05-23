"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

export default function Footer() {
  const [systemTime, setSystemTime] = useState("");
  const [ping, setPing] = useState(24);
  const [currentYear, setCurrentYear] = useState(2026);

  useEffect(() => {
    setCurrentYear(new Date().getFullYear());
    const updateTime = () => {
      const now = new Date();
      setSystemTime(now.toLocaleTimeString("en-US", { hour12: false }));
    };
    updateTime();
    const interval = setInterval(updateTime, 1000);

    // Random slight ping fluctuation for cyberpunk realism
    const pingInterval = setInterval(() => {
      setPing(p => Math.max(12, Math.min(68, p + (Math.random() > 0.5 ? 4 : -4))));
    }, 4000);

    return () => {
      clearInterval(interval);
      clearInterval(pingInterval);
    };
  }, []);

  return (
    <footer className="w-full mt-20 relative overflow-hidden" style={{
      borderTop: "1px solid rgba(244,255,0,0.18)",
      background: "linear-gradient(180deg, #070709 0%, #030304 100%)",
    }}>
      {/* Background Grid Pattern Overlay */}
      <div className="absolute inset-0 pointer-events-none opacity-[0.02]" style={{
        backgroundImage: "radial-gradient(#f4ff00 1px, transparent 1px)",
        backgroundSize: "20px 20px"
      }} />

      {/* Cyberpunk Top Glowing Scan Line */}
      <div className="w-full h-[1px] absolute top-0 left-0" style={{
        background: "linear-gradient(90deg, transparent, #f4ff00 50%, transparent)",
        boxShadow: "0 0 10px rgba(244,255,0,0.4)"
      }} />

      <div className="max-w-7xl mx-auto px-6 py-12 relative z-10">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
          
          {/* ── COLUMN 1: Brand & Specs ────────────────────────────────────── */}
          <div className="space-y-4">
            <div className="flex items-center gap-2.5">
              <div className="w-6 h-6 flex items-center justify-center" style={{
                background: "#f4ff00",
                transform: "rotate(45deg)",
                borderRadius: 2,
                boxShadow: "0 0 10px #f4ff00"
              }}>
                <span className="text-[8px] font-black text-black" style={{ fontFamily: "var(--font-bc)", transform: "rotate(-45deg)" }}>GV</span>
              </div>
              <span className="text-lg font-black tracking-tight" style={{ fontFamily: "var(--font-bc)", letterSpacing: "0.05em" }}>
                <span className="text-white">GAME</span><span style={{ color: "#f4ff00" }}>VAULT</span>
              </span>
            </div>
            <p className="text-xs text-gray-500 leading-relaxed max-w-sm">
              /// THE ULTIMATE STEAM STOREFRONT FOR SRI LANKAN RUNNERS. 
              SECURE DECK TRANSACTIONS, 3-INSTALLMENT KOKO INTEREST-FREE PAYMENT INTEGRATION, AND REAL-TIME EXCHANGE MARKUPS.
            </p>
            <div className="pt-2 flex items-center gap-3">
              {["STEAM_FED", "SECURE_LNK", "KOKO_PAY"].map(tag => (
                <span key={tag} className="text-[9px] px-2 py-0.5 rounded font-black tracking-widest" style={{
                  border: "1px solid rgba(244,255,0,0.12)",
                  background: "rgba(244,255,0,0.02)",
                  color: "rgba(244,255,0,0.5)",
                  fontFamily: "var(--font-bc)"
                }}>{tag}</span>
              ))}
            </div>
          </div>

          {/* ── COLUMN 2: Store Sectors ────────────────────────────────────── */}
          <div>
            <h3 className="text-xs font-black uppercase tracking-[0.15em] mb-4 text-[#f4ff00]" style={{ fontFamily: "var(--font-bc)" }}>
              // STORE SECTORS
            </h3>
            <ul className="space-y-2.5 text-xs">
              {[
                { label: "Specials Hotlist", href: "/search?sale=1" },
                { label: "Top Sellers Deck", href: "/search?sort=topsellers" },
                { label: "Action Category", href: "/search?genre=action" },
                { label: "RPG Category", href: "/search?genre=rpg" },
                { label: "Strategy Category", href: "/search?genre=strategy" }
              ].map(link => (
                <li key={link.label}>
                  <Link href={link.href} className="text-gray-400 hover:text-white transition-colors flex items-center gap-1.5 group">
                    <span className="text-[10px] text-gray-700 group-hover:text-[#f4ff00] transition-colors">⫸</span>
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* ── COLUMN 3: Transaction Hub ──────────────────────────────────── */}
          <div>
            <h3 className="text-xs font-black uppercase tracking-[0.15em] mb-4 text-[#f4ff00]" style={{ fontFamily: "var(--font-bc)" }}>
              // TRANSACTION HUB
            </h3>
            <ul className="space-y-2.5 text-xs">
              {[
                { label: "Sri Lankan Koko Gateway", href: "#" },
                { label: "Dynamic LKR Markup", href: "#" },
                { label: "Security & Refund Protocol", href: "#" },
                { label: "API Service Level Agreements", href: "#" },
                { label: "Privacy Policy", href: "#" }
              ].map(link => (
                <li key={link.label}>
                  <Link href={link.href} className="text-gray-400 hover:text-white transition-colors flex items-center gap-1.5 group">
                    <span className="text-[10px] text-gray-700 group-hover:text-[#f4ff00] transition-colors">⫸</span>
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* ── COLUMN 4: Active Node Terminal ─────────────────────────────── */}
          <div className="space-y-4">
            <h3 className="text-xs font-black uppercase tracking-[0.15em] text-[#f4ff00]" style={{ fontFamily: "var(--font-bc)" }}>
              // DECK TERMINAL
            </h3>
            <div className="p-3.5 rounded-xl space-y-2 text-[10px]" style={{
              background: "rgba(244,255,0,0.02)",
              border: "1px solid rgba(244,255,0,0.08)",
              fontFamily: "var(--font-bc)",
              letterSpacing: "0.08em"
            }}>
              <div className="flex justify-between text-gray-500">
                <span>NODE_CLUSTER:</span>
                <span className="text-white">GV_CMB_PRIMARY</span>
              </div>
              <div className="flex justify-between text-gray-500">
                <span>SYS_STATUS:</span>
                <span className="text-green-400 font-extrabold flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse" />
                  ONLINE
                </span>
              </div>
              <div className="flex justify-between text-gray-500">
                <span>SYS_TIME:</span>
                <span className="text-gray-300">{systemTime || "00:00:00"}</span>
              </div>
              <div className="flex justify-between text-gray-500">
                <span>SYS_PING:</span>
                <span className={ping > 50 ? "text-yellow-400" : "text-cyan-400"}>{ping} MS</span>
              </div>
              <div className="flex justify-between text-gray-500">
                <span>SECURE_LINK:</span>
                <span className="text-purple-400">AES_256_GCM</span>
              </div>
            </div>
          </div>

        </div>

        {/* ── Sub-footer ─────────────────────────────────────────────────── */}
        <div className="mt-12 pt-8" style={{ borderTop: "1px solid rgba(255,255,255,0.04)" }}>
          <div className="flex flex-col md:flex-row items-center justify-between gap-6">
            <div className="flex items-center gap-3.5 flex-wrap justify-center text-center md:text-left text-[11px] text-gray-600">
              <span>© {currentYear} GAMEVAULT.SYS</span>
              <span className="hidden md:inline">|</span>
              <span>POWERED BY STEAM WORKSPACE API</span>
              <span className="hidden md:inline">|</span>
              <span className="text-gray-700">NOT AFFILIATED WITH VALVE CORP</span>
            </div>
            
            <div className="flex items-center gap-2">
              <div className="w-14 h-1.5 rounded bg-gray-900 border border-white/5 overflow-hidden">
                <div className="h-full bg-[#f4ff00] rounded" style={{
                  width: "75%",
                  boxShadow: "0 0 8px #f4ff00"
                }} />
              </div>
              <span className="text-[10px] text-gray-500 font-bold uppercase tracking-widest" style={{ fontFamily: "var(--font-bc)" }}>
                CONN_ESTABLISHED
              </span>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
