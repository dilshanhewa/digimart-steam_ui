"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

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

interface ActiveUser {
  name: string;
  rank: string;
}

export default function Navbar() {
  const [query, setQuery]             = useState("");
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const [recent, setRecent]           = useState<string[]>([]);
  const [focused, setFocused]         = useState(false);
  const router   = useRouter();
  
  // Refs
  const inputRef = useRef<HTMLInputElement>(null);
  const dropRef  = useRef<HTMLDivElement>(null);
  const cartRef  = useRef<HTMLDivElement>(null);
  const userRef  = useRef<HTMLDivElement>(null);
  const timer    = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Dynamic Ecommerce States
  const [cartItems, setCartItems]     = useState<CartItem[]>([]);
  const [showCartDrop, setShowCartDrop] = useState(false);
  const [user, setUser]               = useState<ActiveUser | null>(null);
  const [showUserDrop, setShowUserDrop] = useState(false);
  const [showLoginModal, setShowLoginModal] = useState(false);
  
  // Login input states
  const [usernameInput, setUsernameInput] = useState("");
  const [passwordInput, setPasswordInput] = useState("");
  const [isAuthorizing, setIsAuthorizing] = useState(false);
  const [authLogs, setAuthLogs]           = useState<string[]>([]);

  // Synchronize dynamic client-side states
  useEffect(() => {
    setRecent(loadRecent());

    const syncCart = () => {
      try {
        setCartItems(JSON.parse(localStorage.getItem("gv_cart") ?? "[]"));
      } catch {
        setCartItems([]);
      }
    };
    const syncUser = () => {
      try {
        const u = localStorage.getItem("gv_user");
        setUser(u ? JSON.parse(u) : null);
      } catch {
        setUser(null);
      }
    };

    syncCart();
    syncUser();

    window.addEventListener("gv-cart-updated", syncCart);
    window.addEventListener("gv-user-updated", syncUser);
    window.addEventListener("storage", () => {
      syncCart();
      syncUser();
    });

    return () => {
      window.removeEventListener("gv-cart-updated", syncCart);
      window.removeEventListener("gv-user-updated", syncUser);
    };
  }, []);

  // Close dropdowns on outside clicks
  useEffect(() => {
    const fn = (e: MouseEvent) => {
      const target = e.target as Node;
      if (!dropRef.current?.contains(target) && !inputRef.current?.contains(target)) {
        setFocused(false);
      }
      if (!cartRef.current?.contains(target)) {
        setShowCartDrop(false);
      }
      if (!userRef.current?.contains(target)) {
        setShowUserDrop(false);
      }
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

  // Cart Interactions
  function removeFromCart(id: number, e: React.MouseEvent) {
    e.stopPropagation();
    const updated = cartItems.filter(item => item.id !== id);
    localStorage.setItem("gv_cart", JSON.stringify(updated));
    setCartItems(updated);
    window.dispatchEvent(new Event("gv-cart-updated"));
  }

  function handleCheckout() {
    setIsAuthorizing(true);
    setShowCartDrop(false);
    
    // Cyberpunk simulated purchase flow
    const audio = new Audio("data:audio/wav;base64,UklGRigAAABXQVZFZm10IBAAAAABAAEAESsAACJWAAACABAAZGF0YQQAAAAAAA== ");
    audio.play().catch(() => {});

    setTimeout(() => {
      localStorage.setItem("gv_cart", "[]");
      setCartItems([]);
      setIsAuthorizing(false);
      window.dispatchEvent(new Event("gv-cart-updated"));
      alert("/// TRANSACTION GRANTED ::: SECURE NODE CONFIRMED. DECK CHARGED SUCCESSFULLY VIA KOKO BNPL GATEWAY.");
    }, 1500);
  }

  // Auth Interactions
  function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    if (!usernameInput.trim()) return;
    setIsAuthorizing(true);
    setAuthLogs(["SYS_NET: ESTABLISHING SECURE PORTAL...", "SYS_NET: DECRYPTING TRANSACTION CREDENTIALS..."]);
    
    setTimeout(() => {
      setAuthLogs(prev => [...prev, "SYS_AUTH: CHECKING ACCESS TOKENS...", "SYS_AUTH: DECK SIGNATURE VALIDATED."]);
      setTimeout(() => {
        const u = { name: usernameInput.trim().toUpperCase(), rank: "ELITE RUNNER" };
        localStorage.setItem("gv_user", JSON.stringify(u));
        setUser(u);
        setIsAuthorizing(false);
        setShowLoginModal(false);
        setUsernameInput("");
        setPasswordInput("");
        setAuthLogs([]);
        window.dispatchEvent(new Event("gv-user-updated"));
      }, 1000);
    }, 1000);
  }

  function handleLogout() {
    localStorage.removeItem("gv_user");
    setUser(null);
    setShowUserDrop(false);
    window.dispatchEvent(new Event("gv-user-updated"));
  }

  const showDrop = focused && (suggestions.length > 0 || recent.length > 0);

  return (
    <nav className="sticky top-0 z-50" style={{
      background: 'rgba(7,7,9,0.95)',
      backdropFilter: 'blur(20px)',
      borderBottom: '1px solid rgba(244,255,0,0.2)',
      boxShadow: '0 1px 0 rgba(244,255,0,0.1), 0 4px 25px rgba(0,0,0,0.95)',
    }}>
      <div className="max-w-7xl mx-auto px-5 py-3.5 flex items-center justify-between gap-5 relative z-20">

        {/* ── Logo ─────────────────────────────────────────────────────── */}
        <Link href="/" className="flex items-center gap-2.5 shrink-0 group">
          <div className="relative w-7.5 h-7.5 shrink-0 flex items-center justify-center"
            style={{
              background: '#f4ff00',
              boxShadow: '0 0 12px #f4ff00, 0 0 30px rgba(244,255,0,0.4)',
              transform: 'rotate(45deg)',
              borderRadius: 3,
              transition: 'transform 0.5s ease',
            }}
            onMouseEnter={e => (e.currentTarget as HTMLElement).style.transform='rotate(135deg)'}
            onMouseLeave={e => (e.currentTarget as HTMLElement).style.transform='rotate(45deg)'}>
            <span className="text-[9px] font-black text-black" style={{fontFamily:'var(--font-bc)', transform:'rotate(-45deg)', display:'block'}}>GV</span>
          </div>
          <div className="leading-none">
            <span className="text-xl font-black tracking-tight" style={{fontFamily:'var(--font-bc)', letterSpacing:'0.05em'}}>
              <span className="text-white">GAME</span>
              <span style={{color:'#f4ff00'}}>VAULT</span>
            </span>
          </div>
        </Link>

        {/* ── Search ───────────────────────────────────────────────────── */}
        <div className="relative flex-1 max-w-xl">
          <form onSubmit={e => { e.preventDefault(); goToSearch(); }}>
            <div className="flex rounded-xl overflow-hidden" style={{
              background: '#0a0a0c',
              border: focused ? '1px solid rgba(244,255,0,0.5)' : '1px solid rgba(255,255,255,0.06)',
              boxShadow: focused ? '0 0 0 3px rgba(244,255,0,0.08), 0 0 20px rgba(244,255,0,0.06)' : 'none',
              transition: 'all 0.2s ease',
            }}>
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={e => handleChange(e.target.value)}
                onFocus={() => setFocused(true)}
                placeholder="Search premium catalogue..."
                className="flex-1 px-4 py-2 text-sm text-white bg-transparent placeholder-gray-700 focus:outline-none"
                style={{fontFamily:'var(--font-barlow)'}}
              />
              <button type="submit" className="px-5 py-2 text-xs rounded-none rounded-r-[10px] shrink-0"
                style={{
                  background: '#f4ff00',
                  color: '#000',
                  fontFamily: 'var(--font-bc)',
                  fontWeight: 900,
                  letterSpacing: '0.12em',
                  textTransform: 'uppercase',
                  border: 'none',
                }}>
                SEARCH
              </button>
            </div>
          </form>

          {showDrop && (
            <div ref={dropRef} className="absolute top-full mt-2 w-full rounded-xl overflow-hidden z-50"
              style={{
                background: '#0d0d0f',
                border: '1px solid rgba(244,255,0,0.15)',
                boxShadow: '0 20px 60px rgba(0,0,0,0.95), 0 0 0 1px rgba(244,255,0,0.06)',
              }}>

              {suggestions.length > 0 && (
                <div>
                  <p className="px-4 pt-3 pb-1 text-xs uppercase tracking-[0.1em] font-black"
                    style={{color:'rgba(244,255,0,0.7)', fontFamily:'var(--font-bc)'}}>
                    // Suggestions
                  </p>
                  {suggestions.map(s => (
                    <button key={s.id} onMouseDown={() => goToGame(s.id)}
                      className="flex items-center gap-3 w-full px-4 py-2.5 text-left transition-colors"
                      onMouseEnter={e=>(e.currentTarget as HTMLElement).style.background='rgba(244,255,0,0.06)'}
                      onMouseLeave={e=>(e.currentTarget as HTMLElement).style.background='transparent'}>
                      <img src={s.tiny_image} alt="" className="w-14 h-5 object-cover rounded opacity-80 shrink-0" />
                      <span className="text-sm text-gray-200 truncate font-semibold">{s.name}</span>
                    </button>
                  ))}
                  {query.trim() && (
                    <button onMouseDown={() => goToSearch()}
                      className="flex items-center gap-2 w-full px-4 py-3 text-sm font-bold transition-colors"
                      style={{borderTop:'1px solid rgba(255,255,255,0.04)', color:'#f4ff00', fontFamily:'var(--font-bc)', letterSpacing:'0.05em'}}
                      onMouseEnter={e=>(e.currentTarget as HTMLElement).style.background='rgba(244,255,0,0.06)'}
                      onMouseLeave={e=>(e.currentTarget as HTMLElement).style.background='transparent'}>
                      → See all results for &ldquo;{query}&rdquo;
                    </button>
                  )}
                </div>
              )}

              {recent.length > 0 && suggestions.length === 0 && (
                <div>
                  <div className="flex items-center justify-between px-4 pt-3 pb-1">
                    <p className="text-xs uppercase tracking-[0.1em] font-black" style={{color:'rgba(244,255,0,0.7)',fontFamily:'var(--font-bc)'}}>// Recent</p>
                    <button onMouseDown={() => { localStorage.removeItem(STORAGE_KEY); setRecent([]); }}
                      className="text-xs text-gray-600 hover:text-gray-400 transition-colors">Clear all</button>
                  </div>
                  {recent.map(t => (
                    <button key={t} onMouseDown={() => goToSearch(t)}
                      className="flex items-center justify-between w-full px-4 py-2.5 text-sm text-gray-400 transition-colors"
                      onMouseEnter={e=>(e.currentTarget as HTMLElement).style.background='rgba(244,255,0,0.06)'}
                      onMouseLeave={e=>(e.currentTarget as HTMLElement).style.background='transparent'}>
                      <span className="flex items-center gap-2">
                        <span className="text-gray-700 text-xs">◷</span>{t}
                      </span>
                      <span onMouseDown={e => delRecent(e, t)} className="text-gray-700 hover:text-gray-400 text-xs px-1">✕</span>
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
            className="hidden md:block text-xs font-black uppercase tracking-widest text-gray-400 transition-colors"
            style={{fontFamily:'var(--font-bc)'}}
            onMouseEnter={e=>(e.currentTarget as HTMLElement).style.color='#f4ff00'}
            onMouseLeave={e=>(e.currentTarget as HTMLElement).style.color=''}>
            Browse Store
          </Link>

          {/* 🛒 Cart Dropper Anchor */}
          <div ref={cartRef} className="relative">
            <button onClick={() => { setShowCartDrop(!showCartDrop); setShowUserDrop(false); }}
              className="flex items-center gap-2 px-3 py-2 rounded-xl border transition-all duration-200"
              style={{
                background: showCartDrop ? "rgba(244,255,0,0.08)" : "transparent",
                borderColor: showCartDrop ? "#f4ff00" : "rgba(255,255,255,0.08)",
              }}>
              <span className="text-sm">🛒</span>
              <span className="text-xs font-black text-white" style={{fontFamily:'var(--font-bc)'}}>CARTRIDGE</span>
              {cartItems.length > 0 && (
                <span className="w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-black text-black"
                  style={{
                    background: '#f4ff00',
                    boxShadow: '0 0 8px #f4ff00',
                  }}>{cartItems.length}</span>
              )}
            </button>

            {showCartDrop && (
              <div className="absolute right-0 mt-2.5 w-80 rounded-xl overflow-hidden z-50 text-left"
                style={{
                  background: '#0d0d0f',
                  border: '1px solid rgba(244,255,0,0.15)',
                  boxShadow: '0 20px 60px rgba(0,0,0,0.95), 0 0 0 1px rgba(244,255,0,0.06)',
                }}>
                <div className="p-4" style={{borderBottom: '1px solid rgba(255,255,255,0.03)'}}>
                  <p className="text-xs font-black uppercase tracking-[0.1em] text-[#f4ff00]" style={{fontFamily:'var(--font-bc)'}}>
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
                            <p className="text-[10px] text-[#f4ff00] font-black tracking-wide" style={{fontFamily:'var(--font-bc)'}}>{item.priceFormatted} TODAY</p>
                          </div>
                          <button onClick={(e) => removeFromCart(item.id, e)}
                            className="text-gray-600 hover:text-red-400 transition-colors text-xs p-1">
                            ✕
                          </button>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="p-8 text-center text-gray-600 space-y-2">
                      <p className="text-2xl">⚡</p>
                      <p className="text-xs font-black" style={{fontFamily:'var(--font-bc)'}}>DECK EMPTY. READY FOR DIRECTIVE.</p>
                    </div>
                  )}
                </div>

                {cartItems.length > 0 && (
                  <div className="p-4 bg-black/40 space-y-2.5" style={{borderTop: '1px solid rgba(255,255,255,0.03)'}}>
                    <button onClick={handleCheckout} disabled={isAuthorizing}
                      className="btn-epic w-full py-3 text-xs justify-center font-black rounded-lg">
                      {isAuthorizing ? "SYNCHRONIZING..." : "ACCESS KOKO BNPL GATEWAY"}
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* 👤 Account Menu / Login Anchor */}
          <div ref={userRef} className="relative">
            {user ? (
              <button onClick={() => { setShowUserDrop(!showUserDrop); setShowCartDrop(false); }}
                className="flex items-center gap-2 px-3 py-2 rounded-xl border transition-all duration-200"
                style={{
                  background: showUserDrop ? "rgba(244,255,0,0.08)" : "transparent",
                  borderColor: showUserDrop ? "#f4ff00" : "rgba(255,255,255,0.08)",
                }}>
                <span className="w-2 h-2 rounded-full bg-green-400 animate-pulse" style={{boxShadow: "0 0 6px #4ade80"}} />
                <span className="text-xs font-black text-gray-200 uppercase tracking-widest" style={{fontFamily:'var(--font-bc)'}}>{user.name}</span>
                <span className="text-[10px] text-gray-600">▼</span>
              </button>
            ) : (
              <button onClick={() => setShowLoginModal(true)}
                className="text-xs font-black uppercase tracking-widest px-4 py-2.5 rounded-xl transition-all duration-200 border border-dashed border-[#f4ff00]/40 text-[#f4ff00] hover:bg-[#f4ff00]/10 hover:border-[#f4ff00]">
                // LOGIN
              </button>
            )}

            {user && showUserDrop && (
              <div className="absolute right-0 mt-2.5 w-60 rounded-xl overflow-hidden z-50 text-left"
                style={{
                  background: '#0d0d0f',
                  border: '1px solid rgba(244,255,0,0.15)',
                  boxShadow: '0 20px 60px rgba(0,0,0,0.95), 0 0 0 1px rgba(244,255,0,0.06)',
                }}>
                <div className="p-4" style={{borderBottom: '1px solid rgba(255,255,255,0.03)'}}>
                  <p className="text-xs font-black uppercase tracking-[0.1em] text-[#f4ff00]" style={{fontFamily:'var(--font-bc)'}}>
                    // USER TERMINAL SECURE
                  </p>
                  <p className="text-[10px] text-gray-500 font-extrabold mt-1 uppercase" style={{fontFamily:'var(--font-bc)'}}>ROLE: {user.rank}</p>
                </div>

                <div className="p-2 space-y-1 text-xs">
                  <button className="w-full text-left px-3 py-2 text-gray-300 hover:text-[#f4ff00] hover:bg-white/[0.02] transition-all rounded-lg font-semibold flex items-center gap-2">
                    <span>📡</span> <span>USER CONSOLE</span>
                  </button>
                  <button className="w-full text-left px-3 py-2 text-gray-300 hover:text-[#f4ff00] hover:bg-white/[0.02] transition-all rounded-lg font-semibold flex items-center gap-2">
                    <span>⛓️</span> <span>PAYMENT LOGS</span>
                  </button>
                  <button onClick={handleLogout}
                    className="w-full text-left px-3 py-2 text-red-400 hover:text-red-300 hover:bg-red-500/[0.05] transition-all rounded-lg font-bold flex items-center gap-2"
                    style={{borderTop: "1px solid rgba(255,255,255,0.03)", marginTop: 4}}>
                    <span>🚨</span> <span>SHUTDOWN LINK</span>
                  </button>
                </div>
              </div>
            )}
          </div>



        </div>

      </div>

      {/* ── Floating Cyberpunk Login Modal ──────────────────────────────── */}
      {showLoginModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md">
          <div className="w-full max-w-md p-6 rounded-2xl relative overflow-hidden text-left"
            style={{
              background: '#0d0d0f',
              border: '1px solid rgba(244,255,0,0.25)',
              boxShadow: '0 0 40px rgba(244,255,0,0.15)',
            }}>
            
            {/* Top yellow tech strip */}
            <div className="absolute top-0 left-0 right-0 h-1 bg-[#f4ff00]" />

            <div className="flex justify-between items-center mb-6">
              <h3 className="text-lg font-black uppercase tracking-[0.1em] text-white" style={{fontFamily:'var(--font-bc)'}}>
                <span className="text-[#f4ff00] font-black">// </span>SYS_CREDENTIAL_DECK
              </h3>
              <button onClick={() => { setShowLoginModal(false); setAuthLogs([]); }} className="text-gray-500 hover:text-white transition-colors text-sm">✕</button>
            </div>

            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="block text-[11px] font-black text-[#f4ff00] uppercase tracking-wider mb-1.5" style={{fontFamily:'var(--font-bc)'}}>
                  RUNNER CODENAME
                </label>
                <input
                  type="text"
                  required
                  value={usernameInput}
                  onChange={e => setUsernameInput(e.target.value)}
                  placeholder="e.g. NEO_RUNNER"
                  className="w-full px-4 py-2.5 text-sm text-white rounded-xl focus:outline-none"
                  style={{
                    background: '#060608',
                    border: '1px solid rgba(255,255,255,0.06)',
                    fontFamily: 'var(--font-barlow)',
                  }}
                />
              </div>

              <div>
                <label className="block text-[11px] font-black text-[#f4ff00] uppercase tracking-wider mb-1.5" style={{fontFamily:'var(--font-bc)'}}>
                  SECURITY DECK PASSKEY
                </label>
                <input
                  type="password"
                  required
                  value={passwordInput}
                  onChange={e => setPasswordInput(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full px-4 py-2.5 text-sm text-white rounded-xl focus:outline-none"
                  style={{
                    background: '#060608',
                    border: '1px solid rgba(255,255,255,0.06)',
                    fontFamily: 'var(--font-barlow)',
                  }}
                />
              </div>

              {authLogs.length > 0 && (
                <div className="p-3.5 rounded-xl space-y-1.5 text-[10px]" style={{
                  background: 'rgba(244,255,0,0.02)',
                  border: '1px solid rgba(244,255,0,0.08)',
                  fontFamily: 'var(--font-bc)',
                  letterSpacing: '0.05em',
                  color: 'rgba(244,255,0,0.7)',
                }}>
                  {authLogs.map((log, i) => (
                    <div key={i} className="flex gap-1.5">
                      <span className="text-gray-600">❯</span>
                      <span className="font-extrabold">{log}</span>
                    </div>
                  ))}
                </div>
              )}

              <button type="submit" disabled={isAuthorizing}
                className="btn-epic w-full py-3.5 text-sm font-black justify-center rounded-xl mt-6">
                {isAuthorizing ? "SYS_AUTHORIZING..." : "ACCESS RUNNER DECK"}
              </button>
            </form>

          </div>
        </div>
      )}

      {/* Thin yellow scan line below navbar */}
      <div style={{
        position: 'absolute',
        bottom: '-1px',
        left: 0,
        width: 120,
        height: 1,
        background: '#f4ff00',
        animation: 'cp-scan 4s linear infinite',
        boxShadow: '0 0 8px #f4ff00',
      }} />
    </nav>
  );
}
