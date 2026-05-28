"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import AuthModal from "./AuthModal";
import { useAuth } from "@/contexts/AuthContext";

const MAX_RECENT = 8;
const STORAGE_KEY = "gv_recent_searches";

function loadRecent(): string[] {
  if (typeof window === "undefined") return [];
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "[]"); } catch { return []; }
}
function saveRecent(term: string) {
  const prev = loadRecent().filter(t => t !== term);
  localStorage.setItem(STORAGE_KEY, JSON.stringify([term, ...prev].slice(0, MAX_RECENT)));
}
function removeRecent(term: string) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(loadRecent().filter(t => t !== term)));
}

interface Suggestion { id: number; name: string; tiny_image: string }

export interface CartItem {
  id: number;
  name: string;
  image: string;
  priceFormatted: string;
}

/* ── Inline SVG icons ─────────────────────────────────────────────────── */
const IconCart = () => (
  <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24" aria-hidden>
    <path d="M6 2L3 6v14a2 2 0 002 2h14a2 2 0 002-2V6l-3-4z"/>
    <line x1="3" y1="6" x2="21" y2="6"/>
    <path d="M16 10a4 4 0 01-8 0"/>
  </svg>
);
const IconUser = () => (
  <svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24" aria-hidden>
    <path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2"/>
    <circle cx="12" cy="7" r="4"/>
  </svg>
);
const IconOrders = () => (
  <svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24" aria-hidden>
    <path d="M9 11l3 3L22 4"/>
    <path d="M21 12v7a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2h11"/>
  </svg>
);
const IconLogout = () => (
  <svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24" aria-hidden>
    <path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4"/>
    <polyline points="16 17 21 12 16 7"/>
    <line x1="21" y1="12" x2="9" y2="12"/>
  </svg>
);
const IconBolt = () => (
  <svg width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24" aria-hidden>
    <path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z"/>
  </svg>
);

export default function Navbar() {
  const { user, signOut } = useAuth();

  const [query, setQuery]             = useState("");
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const [recent, setRecent]           = useState<string[]>([]);
  const [focused, setFocused]         = useState(false);
  const router   = useRouter();

  const inputRef = useRef<HTMLInputElement>(null);
  const dropRef  = useRef<HTMLDivElement>(null);
  const cartRef  = useRef<HTMLDivElement>(null);
  const userRef  = useRef<HTMLDivElement>(null);
  const timer    = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [cartItems, setCartItems]       = useState<CartItem[]>([]);
  const [showCartDrop, setShowCartDrop] = useState(false);
  const [showUserDrop, setShowUserDrop] = useState(false);
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [modalTab, setModalTab] = useState<"login" | "register">("login");

  useEffect(() => {
    setRecent(loadRecent());
    const syncCart = () => {
      try { setCartItems(JSON.parse(localStorage.getItem("gv_cart") ?? "[]")); }
      catch { setCartItems([]); }
    };
    syncCart();
    window.addEventListener("gv-cart-updated", syncCart);
    window.addEventListener("storage", syncCart);
    return () => {
      window.removeEventListener("gv-cart-updated", syncCart);
      window.removeEventListener("storage", syncCart);
    };
  }, []);

  useEffect(() => {
    const fn = (e: MouseEvent) => {
      const t = e.target as Node;
      if (!dropRef.current?.contains(t) && !inputRef.current?.contains(t)) setFocused(false);
      if (!cartRef.current?.contains(t)) setShowCartDrop(false);
      if (!userRef.current?.contains(t)) setShowUserDrop(false);
    };
    document.addEventListener("mousedown", fn);
    return () => document.removeEventListener("mousedown", fn);
  }, []);

  function handleChange(val: string) {
    setQuery(val);
    if (timer.current) clearTimeout(timer.current);
    if (val.length < 2) return setSuggestions([]);
    timer.current = setTimeout(async () => {
      const res  = await fetch(`/api/search?q=${encodeURIComponent(val)}`);
      const data = await res.json();
      setSuggestions((data.items ?? []).slice(0, 6));
    }, 250);
  }

  function goToGame(id: number) {
    setSuggestions([]); setFocused(false); setQuery("");
    router.push(`/game/${id}`);
  }

  function goToSearch(term?: string) {
    const t = term ?? query.trim();
    if (!t) return;
    saveRecent(t); setRecent(loadRecent());
    setSuggestions([]); setFocused(false); setQuery("");
    router.push(`/shop?q=${encodeURIComponent(t)}`);
  }

  function delRecent(e: React.MouseEvent, term: string) {
    e.stopPropagation(); removeRecent(term); setRecent(loadRecent());
  }

  function removeFromCart(id: number, e: React.MouseEvent) {
    e.stopPropagation();
    const updated = cartItems.filter(item => item.id !== id);
    localStorage.setItem("gv_cart", JSON.stringify(updated));
    setCartItems(updated);
    window.dispatchEvent(new Event("gv-cart-updated"));
  }

  function handleCheckout() { setShowCartDrop(false); router.push("/checkout"); }
  async function handleLogout() { setShowUserDrop(false); await signOut(); }

  const displayName = user
    ? (user.displayName || user.email?.split("@")[0].toUpperCase() || "RUNNER")
    : null;

  const showDrop = focused && (suggestions.length > 0 || recent.length > 0);

  /* ── Shared dropdown style ──────────────────────────────────────────── */
  const dropStyle = {
    background: "#111111",
    border: "1px solid rgba(232,25,44,0.25)",
    boxShadow: "0 20px 60px rgba(0,0,0,0.95), 0 0 0 1px rgba(232,25,44,0.1)",
  };

  return (
    <nav className="sticky top-0 z-50" style={{
      background: "rgba(15,15,35,0.95)",
      backdropFilter: "blur(20px)",
      borderBottom: "1px solid rgba(232,25,44,0.3)",
      boxShadow: "0 1px 0 rgba(232,25,44,0.15), 0 4px 25px rgba(0,0,0,0.95)",
    }}>
      <div className="max-w-7xl mx-auto px-5 py-3.5 flex items-center justify-between gap-5 relative z-20">

        {/* ── Logo ─────────────────────────────────────────────────────── */}
        <Link href="/" className="flex items-center shrink-0 group cursor-pointer">
          <Image
            src="/logo.png"
            alt="GameVault"
            width={140}
            height={40}
            className="h-10 w-auto object-contain transition-opacity duration-200 group-hover:opacity-85"
            priority
          />
        </Link>

        {/* ── Search ───────────────────────────────────────────────────── */}
        <div className="relative flex-1 max-w-xl">
          <form onSubmit={e => { e.preventDefault(); goToSearch(); }}>
            <div className="flex rounded-xl overflow-hidden" style={{
              background: "#111111",
              border: focused ? "1px solid rgba(232,25,44,0.6)" : "1px solid rgba(232,25,44,0.18)",
              boxShadow: focused ? "0 0 0 3px rgba(232,25,44,0.12), 0 0 20px rgba(232,25,44,0.08)" : "none",
              transition: "all 0.2s ease",
            }}>
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={e => handleChange(e.target.value)}
                onFocus={() => setFocused(true)}
                placeholder="Search premium catalogue..."
                className="flex-1 px-4 py-2.5 text-sm text-white bg-transparent placeholder-gray-600 focus:outline-none"
                style={{ fontFamily: "var(--font-barlow)", minHeight: 44 }}
              />
              <button
                type="submit"
                className="px-5 py-2.5 text-xs rounded-none rounded-r-[10px] shrink-0 cursor-pointer"
                style={{
                  background: "#E8192C",
                  color: "#FFFFFF",
                  fontFamily: "var(--font-bc)",
                  fontWeight: 900,
                  letterSpacing: "0.12em",
                  textTransform: "uppercase",
                  border: "none",
                  minHeight: 44,
                  transition: "background 150ms ease",
                }}
                onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = "#C4112A"}
                onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = "#E8192C"}
              >
                SEARCH
              </button>
            </div>
          </form>

          {showDrop && (
            <div ref={dropRef} className="absolute top-full mt-2 w-full rounded-xl overflow-hidden z-50" style={dropStyle}>

              {suggestions.length > 0 && (
                <div>
                  <p className="px-4 pt-3 pb-1 text-xs uppercase tracking-[0.1em] font-black"
                    style={{ color: "rgba(168,168,168,0.9)", fontFamily: "var(--font-bc)" }}>
                    // Suggestions
                  </p>
                  {suggestions.map(s => (
                    <button key={s.id} onMouseDown={() => goToGame(s.id)}
                      className="flex items-center gap-3 w-full px-4 py-2.5 text-left transition-colors cursor-pointer"
                      style={{ minHeight: 44 }}
                      onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = "rgba(232,25,44,0.1)"}
                      onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = "transparent"}>
                      <img src={s.tiny_image} alt="" className="w-14 h-5 object-cover rounded opacity-80 shrink-0" />
                      <span className="text-sm text-gray-200 truncate font-semibold">{s.name}</span>
                    </button>
                  ))}
                  {query.trim() && (
                    <button onMouseDown={() => goToSearch()}
                      className="flex items-center gap-2 w-full px-4 py-3 text-sm font-bold transition-colors cursor-pointer"
                      style={{ borderTop: "1px solid rgba(232,25,44,0.1)", color: "#A8A8A8", fontFamily: "var(--font-bc)", letterSpacing: "0.05em", minHeight: 44 }}
                      onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = "rgba(232,25,44,0.1)"}
                      onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = "transparent"}>
                      → See all results for &ldquo;{query}&rdquo;
                    </button>
                  )}
                </div>
              )}

              {recent.length > 0 && suggestions.length === 0 && (
                <div>
                  <div className="flex items-center justify-between px-4 pt-3 pb-1">
                    <p className="text-xs uppercase tracking-[0.1em] font-black" style={{ color: "rgba(168,168,168,0.9)", fontFamily: "var(--font-bc)" }}>// Recent</p>
                    <button onMouseDown={() => { localStorage.removeItem(STORAGE_KEY); setRecent([]); }}
                      className="text-xs text-[#525252] hover:text-[#A8A8A8] transition-colors cursor-pointer">
                      Clear all
                    </button>
                  </div>
                  {recent.map(t => (
                    <button key={t} onMouseDown={() => goToSearch(t)}
                      className="flex items-center justify-between w-full px-4 py-2.5 text-sm text-gray-400 transition-colors cursor-pointer"
                      style={{ minHeight: 44 }}
                      onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = "rgba(232,25,44,0.08)"}
                      onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = "transparent"}>
                      <span className="flex items-center gap-2">
                        <span className="text-gray-700 text-xs">◷</span>{t}
                      </span>
                      <span onMouseDown={e => delRecent(e, t)} className="text-gray-700 hover:text-[#A8A8A8] text-xs px-1 cursor-pointer">✕</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* ── Nav Links, Cart, Account ──────────────────────────────────── */}
        <div className="flex items-center gap-4 shrink-0">

          <Link href="/shop"
            className="hidden md:block text-xs font-black uppercase tracking-widest text-gray-400 transition-colors cursor-pointer"
            style={{ fontFamily: "var(--font-bc)" }}
            onMouseEnter={e => (e.currentTarget as HTMLElement).style.color = "#E8192C"}
            onMouseLeave={e => (e.currentTarget as HTMLElement).style.color = ""}>
            Browse Store
          </Link>

          {/* Cart */}
          <div ref={cartRef} className="relative">
            <button
              onClick={() => { setShowCartDrop(!showCartDrop); setShowUserDrop(false); }}
              className="flex items-center gap-2 px-3 py-2 rounded-xl border transition-all duration-200 cursor-pointer"
              style={{
                background: showCartDrop ? "rgba(232,25,44,0.1)" : "transparent",
                borderColor: showCartDrop ? "#E8192C" : "rgba(232,25,44,0.25)",
                minHeight: 44,
              }}
              aria-label="Shopping cart"
            >
              <span className="text-gray-300" style={{ color: showCartDrop ? "#E8192C" : undefined }}>
                <IconCart />
              </span>
              <span className="text-xs font-black text-white" style={{ fontFamily: "var(--font-bc)" }}>CART</span>
              {cartItems.length > 0 && (
                <span className="w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-black text-white"
                  style={{ background: "#E8192C", boxShadow: "0 0 8px rgba(232,25,44,0.6)" }}>
                  {cartItems.length}
                </span>
              )}
            </button>

            {showCartDrop && (
              <div className="absolute right-0 mt-2.5 w-80 rounded-xl overflow-hidden z-50 text-left" style={dropStyle}>
                <div className="p-4" style={{ borderBottom: "1px solid rgba(232,25,44,0.12)" }}>
                  <p className="text-xs font-black uppercase tracking-[0.1em]" style={{ color: "#A8A8A8", fontFamily: "var(--font-bc)" }}>
                    // LOADED MODULES ({cartItems.length})
                  </p>
                </div>

                <div className="max-h-64 overflow-y-auto">
                  {cartItems.length > 0 ? (
                    <div className="divide-y divide-white/5">
                      {cartItems.map(item => (
                        <div key={item.id} className="p-3.5 flex items-center gap-3.5 hover:bg-white/[0.02] transition-colors relative group">
                          <img src={item.image} alt="" className="w-16 h-7.5 object-cover rounded-lg shrink-0" />
                          <div className="flex-1 min-w-0">
                            <p className="text-xs font-bold text-white truncate">{item.name}</p>
                            <p className="text-[10px] font-black tracking-wide" style={{ color: "#E8192C", fontFamily: "var(--font-bc)" }}>
                              {item.priceFormatted} / MO
                            </p>
                          </div>
                          <button
                            onClick={(e) => removeFromCart(item.id, e)}
                            className="text-[#525252] hover:text-[#FF5561] transition-colors text-xs p-1 cursor-pointer"
                            aria-label={`Remove ${item.name}`}
                          >
                            ✕
                          </button>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="p-8 text-center text-[#525252] space-y-3">
                      <div className="flex justify-center" style={{ color: "rgba(232,25,44,0.4)" }}>
                        <IconBolt />
                      </div>
                      <p className="text-xs font-black" style={{ fontFamily: "var(--font-bc)" }}>DECK EMPTY. READY FOR DIRECTIVE.</p>
                    </div>
                  )}
                </div>

                {cartItems.length > 0 && (
                  <div className="p-4 space-y-2.5" style={{ background: "rgba(0,0,0,0.3)", borderTop: "1px solid rgba(232,25,44,0.1)" }}>
                    <button onClick={handleCheckout} className="btn-epic w-full py-3 text-xs justify-center font-black rounded-lg">
                      ACCESS KOKO BNPL GATEWAY
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Account */}
          <div ref={userRef} className="relative">
            {user ? (
              <button
                onClick={() => { setShowUserDrop(!showUserDrop); setShowCartDrop(false); }}
                className="flex items-center gap-2 px-3 py-2 rounded-xl border transition-all duration-200 cursor-pointer"
                style={{
                  background: showUserDrop ? "rgba(232,25,44,0.12)" : "transparent",
                  borderColor: showUserDrop ? "#E8192C" : "rgba(232,25,44,0.25)",
                  minHeight: 44,
                }}
              >
                <span className="w-2 h-2 rounded-full bg-green-400 animate-pulse" style={{ boxShadow: "0 0 6px #A8A8A8" }} />
                <span className="text-xs font-black text-gray-200 uppercase tracking-widest" style={{ fontFamily: "var(--font-bc)" }}>
                  {displayName}
                </span>
                <span className="text-[10px] text-[#525252]">▼</span>
              </button>
            ) : (
              <div className="flex items-center gap-2">
                {/* Sign In — outlined */}
                <button
                  onClick={() => { setModalTab("login"); setShowLoginModal(true); }}
                  className="text-xs font-black uppercase tracking-widest px-4 py-2 rounded-xl transition-all duration-200 border cursor-pointer"
                  style={{
                    background: "transparent",
                    borderColor: "rgba(232,25,44,0.4)",
                    color: "#FFFFFF",
                    minHeight: 40,
                    fontFamily: "var(--font-bc)",
                  }}
                  onMouseEnter={e => {
                    (e.currentTarget as HTMLElement).style.background = "rgba(232,25,44,0.08)";
                    (e.currentTarget as HTMLElement).style.borderColor = "#E8192C";
                  }}
                  onMouseLeave={e => {
                    (e.currentTarget as HTMLElement).style.background = "transparent";
                    (e.currentTarget as HTMLElement).style.borderColor = "rgba(232,25,44,0.4)";
                  }}
                >
                  Sign In
                </button>
                {/* Sign Up — filled */}
                <button
                  onClick={() => { setModalTab("register"); setShowLoginModal(true); }}
                  className="text-xs font-black uppercase tracking-widest px-4 py-2 rounded-xl transition-all duration-200 cursor-pointer"
                  style={{
                    background: "#E8192C",
                    color: "#FFFFFF",
                    minHeight: 40,
                    fontFamily: "var(--font-bc)",
                    boxShadow: "0 0 14px rgba(232,25,44,0.3)",
                  }}
                  onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = "#C4112A"}
                  onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = "#E8192C"}
                >
                  Sign Up
                </button>
              </div>
            )}

            {user && showUserDrop && (
              <div className="absolute right-0 mt-2.5 w-60 rounded-xl overflow-hidden z-50 text-left" style={dropStyle}>
                <div className="p-4" style={{ borderBottom: "1px solid rgba(232,25,44,0.12)" }}>
                  <p className="text-xs font-black uppercase tracking-[0.1em]" style={{ color: "#A8A8A8", fontFamily: "var(--font-bc)" }}>
                    // USER TERMINAL SECURE
                  </p>
                  <p className="text-[10px] text-gray-500 font-extrabold mt-1 uppercase truncate" style={{ fontFamily: "var(--font-bc)" }}>
                    {user.email}
                  </p>
                </div>

                <div className="p-2 space-y-1 text-xs">
                  <Link href="/account" onClick={() => setShowUserDrop(false)}
                    className="w-full text-left px-3 py-2.5 text-gray-300 hover:text-[#A8A8A8] hover:bg-white/[0.02] transition-all rounded-lg font-semibold flex items-center gap-2 cursor-pointer"
                    style={{ minHeight: 44 }}>
                    <IconUser /> <span>USER CONSOLE</span>
                  </Link>
                  <Link href="/orders" onClick={() => setShowUserDrop(false)}
                    className="w-full text-left px-3 py-2.5 text-gray-300 hover:text-[#A8A8A8] hover:bg-white/[0.02] transition-all rounded-lg font-semibold flex items-center gap-2 cursor-pointer"
                    style={{ minHeight: 44 }}>
                    <IconOrders /> <span>PAYMENT LOGS</span>
                  </Link>
                  <button onClick={handleLogout}
                    className="w-full text-left px-3 py-2.5 text-[#FF5561] hover:text-red-300 hover:bg-[#E8192C]/[0.05] transition-all rounded-lg font-bold flex items-center gap-2 cursor-pointer"
                    style={{ borderTop: "1px solid rgba(232,25,44,0.1)", marginTop: 4, minHeight: 44 }}>
                    <IconLogout /> <span>SHUTDOWN LINK</span>
                  </button>
                </div>
              </div>
            )}
          </div>

        </div>
      </div>

      {/* Auth Modal */}
      {showLoginModal && (
        <AuthModal onClose={() => setShowLoginModal(false)} onSuccess={() => setShowLoginModal(false)} defaultTab={modalTab} />
      )}

      {/* Orange scan line */}
      <div style={{
        position: "absolute",
        bottom: "-1px",
        left: 0,
        width: 120,
        height: 1,
        background: "#E8192C",
        animation: "cp-scan 4s linear infinite",
        boxShadow: "0 0 8px #E8192C",
      }} />
    </nav>
  );
}
