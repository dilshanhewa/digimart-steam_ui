"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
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
    background: "var(--surface-2)",
    border: "1px solid var(--border)",
    boxShadow: "0 20px 60px rgba(0,0,0,0.95)",
  };

  return (
    <nav className="sticky top-0 z-50" style={{
      background: "rgba(0,0,0,0.95)",
      backdropFilter: "blur(16px)",
      borderBottom: "1px solid var(--border)",
    }}>
      <div className="max-w-7xl mx-auto px-5 py-3.5 flex items-center justify-between gap-5 relative z-20">

        {/* ── Logo ─────────────────────────────────────────────────────── */}
        <Link href="/" className="flex items-center gap-2.5 shrink-0 group cursor-pointer">
          <div
            className="relative w-8 h-8 shrink-0 flex items-center justify-center"
            style={{
              background: "var(--red)",
              boxShadow: "0 0 12px var(--red), 0 0 28px rgba(223,37,49,0.25)",
              border: "2px solid rgba(223,37,49,0.5)",
              transform: "rotate(45deg)",
              borderRadius: 4,
              transition: "transform 0.5s ease",
            }}
            onMouseEnter={e => (e.currentTarget as HTMLElement).style.transform = "rotate(135deg)"}
            onMouseLeave={e => (e.currentTarget as HTMLElement).style.transform = "rotate(45deg)"}
          >
            <span className="text-[8px] font-black text-white" style={{ fontFamily: "var(--font-bc)", transform: "rotate(-45deg)", display: "block" }}>GV</span>
          </div>
          <div className="leading-none">
            <span className="text-xl font-black tracking-tight" style={{ fontFamily: "var(--font-bc)", letterSpacing: "0.05em" }}>
              <span style={{ color: "var(--text)" }}>GAME</span>
              <span style={{ color: "var(--red)" }}>VAULT</span>
              <span style={{ color: "var(--muted)", fontSize: "0.6em", marginLeft: 4, verticalAlign: "middle" }}>LK</span>
            </span>
          </div>
        </Link>

        {/* ── Search ───────────────────────────────────────────────────── */}
        <div className="relative flex-1 max-w-xl">
          <form onSubmit={e => { e.preventDefault(); goToSearch(); }}>
            <div className="flex rounded-xl overflow-hidden" style={{
              background: "var(--surface-2)",
              border: focused ? "1px solid var(--border-red)" : "1px solid var(--border)",
              boxShadow: focused ? "0 0 0 2px rgba(223,37,49,0.1)" : "none",
              transition: "all 0.2s ease",
            }}>
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={e => handleChange(e.target.value)}
                onFocus={() => setFocused(true)}
                placeholder="Search premium catalogue..."
                className="flex-1 px-4 py-2.5 text-sm bg-transparent placeholder-gray-600 focus:outline-none"
                style={{ fontFamily: "var(--font-barlow)", color: "var(--text)", minHeight: 44 }}
              />
              <button
                type="submit"
                className="px-5 py-2.5 text-xs rounded-none rounded-r-[10px] shrink-0 cursor-pointer"
                style={{
                  background: "var(--red)",
                  color: "#FFFFFF",
                  fontFamily: "var(--font-bc)",
                  fontWeight: 900,
                  letterSpacing: "0.12em",
                  textTransform: "uppercase",
                  border: "none",
                  minHeight: 44,
                  transition: "background 150ms ease",
                }}
                onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = "rgba(223,37,49,0.85)"}
                onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = "var(--red)"}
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
                    style={{ color: "var(--muted)", fontFamily: "var(--font-bc)" }}>
                    // Suggestions
                  </p>
                  {suggestions.map(s => (
                    <button key={s.id} onMouseDown={() => goToGame(s.id)}
                      className="flex items-center gap-3 w-full px-4 py-2.5 text-left transition-colors cursor-pointer"
                      style={{ minHeight: 44 }}
                      onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = "rgba(223,37,49,0.06)"}
                      onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = "transparent"}>
                      <img src={s.tiny_image} alt="" className="w-14 h-5 object-cover rounded opacity-80 shrink-0" />
                      <span className="text-sm truncate font-semibold" style={{ color: "var(--text)" }}>{s.name}</span>
                    </button>
                  ))}
                  {query.trim() && (
                    <button onMouseDown={() => goToSearch()}
                      className="flex items-center gap-2 w-full px-4 py-3 text-sm font-bold transition-colors cursor-pointer"
                      style={{ borderTop: "1px solid var(--border)", color: "var(--red)", fontFamily: "var(--font-bc)", letterSpacing: "0.05em", minHeight: 44 }}
                      onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = "rgba(223,37,49,0.06)"}
                      onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = "transparent"}>
                      → See all results for &ldquo;{query}&rdquo;
                    </button>
                  )}
                </div>
              )}

              {recent.length > 0 && suggestions.length === 0 && (
                <div>
                  <div className="flex items-center justify-between px-4 pt-3 pb-1">
                    <p className="text-xs uppercase tracking-[0.1em] font-black" style={{ color: "var(--muted)", fontFamily: "var(--font-bc)" }}>// Recent</p>
                    <button onMouseDown={() => { localStorage.removeItem(STORAGE_KEY); setRecent([]); }}
                      className="text-xs transition-colors cursor-pointer" style={{ color: "var(--muted)" }}>
                      Clear all
                    </button>
                  </div>
                  {recent.map(t => (
                    <button key={t} onMouseDown={() => goToSearch(t)}
                      className="flex items-center justify-between w-full px-4 py-2.5 text-sm transition-colors cursor-pointer"
                      style={{ color: "var(--muted)", minHeight: 44 }}
                      onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = "rgba(255,255,255,0.03)"}
                      onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = "transparent"}>
                      <span className="flex items-center gap-2">
                        <span className="text-xs" style={{ color: "var(--muted)" }}>◷</span>{t}
                      </span>
                      <span onMouseDown={e => delRecent(e, t)} className="text-xs px-1 cursor-pointer" style={{ color: "var(--muted)" }}>✕</span>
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
            className="hidden md:block text-xs font-black uppercase tracking-widest transition-colors cursor-pointer px-3 py-1.5 rounded-lg"
            style={{ fontFamily: "var(--font-bc)", color: "var(--muted)" }}
            onMouseEnter={e => {
              (e.currentTarget as HTMLElement).style.color = "var(--text)";
              (e.currentTarget as HTMLElement).style.background = "var(--surface-3)";
            }}
            onMouseLeave={e => {
              (e.currentTarget as HTMLElement).style.color = "var(--muted)";
              (e.currentTarget as HTMLElement).style.background = "transparent";
            }}>
            Browse Store
          </Link>

          {/* Cart */}
          <div ref={cartRef} className="relative">
            <button
              onClick={() => { setShowCartDrop(!showCartDrop); setShowUserDrop(false); }}
              className="flex items-center gap-2 px-3 py-2 rounded-xl border transition-all duration-200 cursor-pointer"
              style={{
                background: showCartDrop ? "rgba(223,37,49,0.08)" : "transparent",
                borderColor: showCartDrop ? "var(--red)" : "var(--border)",
                color: showCartDrop ? "var(--red)" : "var(--muted)",
                minHeight: 44,
              }}
              aria-label="Shopping cart"
            >
              <IconCart />
              <span className="text-xs font-black" style={{ fontFamily: "var(--font-bc)", color: "var(--text)" }}>CARTRIDGE</span>
              {cartItems.length > 0 && (
                <span className="w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-black text-white"
                  style={{ background: "var(--red)", boxShadow: "0 0 8px rgba(223,37,49,0.5)" }}>
                  {cartItems.length}
                </span>
              )}
            </button>

            {showCartDrop && (
              <div className="absolute right-0 mt-2.5 w-80 rounded-xl overflow-hidden z-50 text-left" style={dropStyle}>
                <div className="p-4" style={{ borderBottom: "1px solid var(--border)" }}>
                  <p className="text-xs font-black uppercase tracking-[0.1em]" style={{ color: "var(--muted)", fontFamily: "var(--font-bc)" }}>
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
                            <p className="text-xs font-bold truncate" style={{ color: "var(--text)" }}>{item.name}</p>
                            <p className="text-[10px] font-black tracking-wide" style={{ color: "var(--red)", fontFamily: "var(--font-bc)" }}>
                              {item.priceFormatted} / MO
                            </p>
                          </div>
                          <button
                            onClick={(e) => removeFromCart(item.id, e)}
                            className="text-gray-600 hover:text-red-400 transition-colors text-xs p-1 cursor-pointer"
                            aria-label={`Remove ${item.name}`}
                          >
                            ✕
                          </button>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="p-8 text-center space-y-3">
                      <div className="flex justify-center" style={{ color: "rgba(223,37,49,0.35)" }}>
                        <IconBolt />
                      </div>
                      <p className="text-xs font-black" style={{ fontFamily: "var(--font-bc)", color: "var(--muted)" }}>DECK EMPTY. READY FOR DIRECTIVE.</p>
                    </div>
                  )}
                </div>

                {cartItems.length > 0 && (
                  <div className="p-4 space-y-2.5" style={{ background: "rgba(0,0,0,0.3)", borderTop: "1px solid var(--border)" }}>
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
                  background: showUserDrop ? "rgba(223,37,49,0.08)" : "transparent",
                  borderColor: showUserDrop ? "var(--red)" : "var(--border)",
                  minHeight: 44,
                }}
              >
                <span className="w-2 h-2 rounded-full bg-green-400 animate-pulse" style={{ boxShadow: "0 0 6px #4ade80" }} />
                <span className="text-xs font-black uppercase tracking-widest" style={{ fontFamily: "var(--font-bc)", color: "var(--text)" }}>
                  {displayName}
                </span>
                <span className="text-[10px]" style={{ color: "var(--muted)" }}>▼</span>
              </button>
            ) : (
              <button
                onClick={() => setShowLoginModal(true)}
                className="text-xs font-black uppercase tracking-widest px-4 py-2.5 rounded-xl transition-all duration-200 border cursor-pointer"
                style={{
                  borderColor: "var(--border)",
                  color: "var(--muted)",
                  minHeight: 44,
                }}
                onMouseEnter={e => {
                  (e.currentTarget as HTMLElement).style.background = "rgba(255,255,255,0.04)";
                  (e.currentTarget as HTMLElement).style.borderColor = "rgba(255,255,255,0.18)";
                  (e.currentTarget as HTMLElement).style.color = "var(--text)";
                }}
                onMouseLeave={e => {
                  (e.currentTarget as HTMLElement).style.background = "transparent";
                  (e.currentTarget as HTMLElement).style.borderColor = "var(--border)";
                  (e.currentTarget as HTMLElement).style.color = "var(--muted)";
                }}
              >
                // LOGIN
              </button>
            )}

            {user && showUserDrop && (
              <div className="absolute right-0 mt-2.5 w-60 rounded-xl overflow-hidden z-50 text-left" style={dropStyle}>
                <div className="p-4" style={{ borderBottom: "1px solid var(--border)" }}>
                  <p className="text-xs font-black uppercase tracking-[0.1em]" style={{ color: "var(--muted)", fontFamily: "var(--font-bc)" }}>
                    // USER TERMINAL SECURE
                  </p>
                  <p className="text-[10px] font-extrabold mt-1 uppercase truncate" style={{ fontFamily: "var(--font-bc)", color: "var(--muted)" }}>
                    {user.email}
                  </p>
                </div>

                <div className="p-2 space-y-1 text-xs">
                  <Link href="/account" onClick={() => setShowUserDrop(false)}
                    className="w-full text-left px-3 py-2.5 hover:bg-white/[0.03] transition-all rounded-lg font-semibold flex items-center gap-2 cursor-pointer"
                    style={{ color: "var(--muted)", minHeight: 44 }}
                    onMouseEnter={e => (e.currentTarget as HTMLElement).style.color = "var(--text)"}
                    onMouseLeave={e => (e.currentTarget as HTMLElement).style.color = "var(--muted)"}>
                    <IconUser /> <span>USER CONSOLE</span>
                  </Link>
                  <Link href="/orders" onClick={() => setShowUserDrop(false)}
                    className="w-full text-left px-3 py-2.5 hover:bg-white/[0.03] transition-all rounded-lg font-semibold flex items-center gap-2 cursor-pointer"
                    style={{ color: "var(--muted)", minHeight: 44 }}
                    onMouseEnter={e => (e.currentTarget as HTMLElement).style.color = "var(--text)"}
                    onMouseLeave={e => (e.currentTarget as HTMLElement).style.color = "var(--muted)"}>
                    <IconOrders /> <span>PAYMENT LOGS</span>
                  </Link>
                  <button onClick={handleLogout}
                    className="w-full text-left px-3 py-2.5 text-red-400 hover:text-red-300 hover:bg-red-500/[0.05] transition-all rounded-lg font-bold flex items-center gap-2 cursor-pointer"
                    style={{ borderTop: "1px solid var(--border)", marginTop: 4, minHeight: 44 }}>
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
        <AuthModal onClose={() => setShowLoginModal(false)} onSuccess={() => setShowLoginModal(false)} />
      )}

      {/* Red scan line */}
      <div style={{
        position: "absolute",
        bottom: "-1px",
        left: 0,
        width: 120,
        height: 1,
        background: "var(--red)",
        animation: "cp-scan 4s linear infinite",
        boxShadow: "0 0 8px var(--red)",
      }} />
    </nav>
  );
}
