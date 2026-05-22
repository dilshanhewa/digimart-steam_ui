"use client";

import { useState, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { supabase } from "@/utils/supabase";

interface AuthModalProps {
  onClose: () => void;
  onSuccess: () => void;
  defaultTab?: "login" | "register";
}

const LOGS_LOGIN = [
  "SYS_NET: ESTABLISHING SECURE TUNNEL...",
  "SYS_NET: AES-256-GCM ENCRYPTION ACTIVE.",
  "SYS_AUTH: VALIDATING RUNNER CREDENTIALS...",
  "SYS_AUTH: DECK SIGNATURE CONFIRMED.",
  "SYS_ACCESS: CLEARANCE GRANTED — WELCOME BACK.",
];

const LOGS_REGISTER = [
  "SYS_NET: INITIALIZING NEW NODE...",
  "SYS_CORE: GENERATING RUNNER IDENTITY...",
  "SYS_VAULT: ALLOCATING SECURE DECK SLOT...",
  "SYS_AUTH: BINDING CREDENTIALS TO CHAIN...",
  "SYS_ACCESS: RUNNER PROFILE ACTIVATED.",
];

function EyeIcon({ open }: { open: boolean }) {
  return open ? (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="w-4 h-4">
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  ) : (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="w-4 h-4">
      <path d="M17.94 17.94A10.07 10.07 0 0112 20c-7 0-11-8-11-8a18.45 18.45 0 015.06-5.94M9.9 4.24A9.12 9.12 0 0112 4c7 0 11 8 11 8a18.5 18.5 0 01-2.16 3.19m-6.72-1.07a3 3 0 11-4.24-4.24" />
      <line x1="1" y1="1" x2="23" y2="23" />
    </svg>
  );
}

function Field({
  label, type, value, onChange, placeholder, required = true,
}: {
  label: string; type: string; value: string; onChange: (v: string) => void;
  placeholder: string; required?: boolean;
}) {
  const [show, setShow] = useState(false);
  const isPass = type === "password";
  const inputType = isPass && show ? "text" : type;

  return (
    <div className="space-y-1.5">
      <label className="block text-[10px] font-black uppercase tracking-[0.12em]"
        style={{ color: "rgba(244,255,0,0.55)", fontFamily: "var(--font-bc)" }}>
        {label}{required && <span style={{ color: "#f4ff00" }}> *</span>}
      </label>
      <div className="relative">
        <input
          type={inputType}
          required={required}
          value={value}
          onChange={e => onChange(e.target.value)}
          placeholder={placeholder}
          className="w-full px-4 py-2.5 pr-10 text-sm text-white placeholder:text-gray-700 rounded-xl outline-none transition-all"
          style={{
            background: "rgba(6,6,8,0.9)",
            border: "1px solid rgba(255,255,255,0.07)",
            fontFamily: "var(--font-barlow)",
          }}
          onFocus={e => {
            e.currentTarget.style.border = "1px solid rgba(244,255,0,0.4)";
            e.currentTarget.style.boxShadow = "0 0 0 2px rgba(244,255,0,0.08), 0 0 14px rgba(244,255,0,0.06)";
          }}
          onBlur={e => {
            e.currentTarget.style.border = "1px solid rgba(255,255,255,0.07)";
            e.currentTarget.style.boxShadow = "none";
          }}
        />
        {isPass && (
          <button type="button" tabIndex={-1}
            onClick={() => setShow(s => !s)}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-600 hover:text-gray-400 transition-colors">
            <EyeIcon open={show} />
          </button>
        )}
      </div>
    </div>
  );
}

export default function AuthModal({ onClose, onSuccess, defaultTab = "login" }: AuthModalProps) {
  const router = useRouter();
  const [tab, setTab] = useState<"login" | "register">(defaultTab);
  const [busy, setBusy] = useState(false);
  const [logs, setLogs] = useState<string[]>([]);
  const [done, setDone] = useState(false);
  const [emailConfirmScreen, setEmailConfirmScreen] = useState(false);
  const [error, setError] = useState("");
  const logsEndRef = useRef<HTMLDivElement>(null);

  // Login fields
  const [lEmail, setLEmail] = useState("");
  const [lPass, setLPass] = useState("");

  // Register fields
  const [rUser, setRUser] = useState("");
  const [rEmail, setREmail] = useState("");
  const [rPass, setRPass] = useState("");
  const [rPass2, setRPass2] = useState("");

  useEffect(() => {
    logsEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [logs]);

  // Close on Escape
  useEffect(() => {
    const fn = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", fn);
    return () => window.removeEventListener("keydown", fn);
  }, [onClose]);

  function runTerminalSequence(
    sequence: string[],
    onComplete: () => void
  ) {
    setLogs([]);
    setBusy(true);
    setDone(false);
    setError("");
    sequence.forEach((line, i) => {
      setTimeout(() => {
        setLogs(prev => [...prev, line]);
        if (i === sequence.length - 1) {
          setTimeout(() => {
            setDone(true);
            onComplete();
          }, 400);
        }
      }, i * 320);
    });
  }

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    if (!lEmail.trim() || !lPass) return;
    setError("");
    setBusy(true);
    setLogs([]);
    setDone(false);

    // Start terminal animation
    const sequence = LOGS_LOGIN;
    let completed = false;

    // Perform actual auth in parallel with animation
    const authPromise = supabase.auth.signInWithPassword({ email: lEmail, password: lPass });

    sequence.forEach((line, i) => {
      setTimeout(() => {
        setLogs(prev => [...prev, line]);
        if (i === sequence.length - 1) {
          // Wait for auth to finish then resolve
          authPromise.then(({ error: authError }) => {
            if (completed) return;
            completed = true;
            if (authError) {
              setBusy(false);
              setLogs([]);
              setError(authError.message);
            } else {
              setTimeout(() => {
                setDone(true);
                setTimeout(() => {
                  onSuccess();
                  onClose();
                }, 900);
              }, 200);
            }
          });
        }
      }, i * 320);
    });
  }

  async function handleRegister(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (rPass !== rPass2) { setError("Passkeys do not match."); return; }
    if (rPass.length < 6) { setError("Passkey must be at least 6 characters."); return; }
    if (!rUser.trim()) { setError("Runner codename is required."); return; }

    setBusy(true);
    setLogs([]);
    setDone(false);

    const sequence = LOGS_REGISTER;
    let completed = false;

    const authPromise = supabase.auth.signUp({
      email: rEmail,
      password: rPass,
      options: { data: { display_name: rUser.trim() } },
    });

    sequence.forEach((line, i) => {
      setTimeout(() => {
        setLogs(prev => [...prev, line]);
        if (i === sequence.length - 1) {
          authPromise.then(({ error: authError }) => {
            if (completed) return;
            completed = true;
            if (authError) {
              setBusy(false);
              setLogs([]);
              setError(authError.message);
            } else {
              setTimeout(() => {
                setDone(true);
                setTimeout(() => {
                  setEmailConfirmScreen(true);
                  setBusy(false);
                }, 900);
              }, 200);
            }
          });
        }
      }, i * 320);
    });
  }

  function handleForgotPassword() {
    onClose();
    router.push("/auth/forgot-password");
  }

  const CARD_BG = "linear-gradient(160deg,#0e0e11,#08080a)";

  const modal = (
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center p-4"
      style={{ background: "rgba(4,4,6,0.88)", backdropFilter: "blur(16px)" }}
      onMouseDown={e => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div className="relative w-full max-w-md overflow-hidden rounded-2xl"
        style={{
          background: CARD_BG,
          border: "1px solid rgba(244,255,0,0.22)",
          boxShadow: "0 0 0 1px rgba(244,255,0,0.06), 0 40px 100px rgba(0,0,0,0.95), 0 0 60px rgba(244,255,0,0.08)",
        }}>

        {/* Top accent strip */}
        <div className="h-[2px]" style={{ background: "linear-gradient(90deg,transparent,#f4ff00 35%,#00c8ff 65%,transparent)" }} />

        {/* Corner brackets */}
        <span className="absolute top-4 left-4 text-[10px] font-black pointer-events-none select-none"
          style={{ color: "rgba(244,255,0,0.2)", fontFamily: "var(--font-bc)", letterSpacing: 0 }}>◤</span>
        <span className="absolute top-4 right-4 text-[10px] font-black pointer-events-none select-none"
          style={{ color: "rgba(244,255,0,0.2)", fontFamily: "var(--font-bc)" }}>◥</span>
        <span className="absolute bottom-4 left-4 text-[10px] font-black pointer-events-none select-none"
          style={{ color: "rgba(244,255,0,0.2)", fontFamily: "var(--font-bc)" }}>◣</span>
        <span className="absolute bottom-4 right-4 text-[10px] font-black pointer-events-none select-none"
          style={{ color: "rgba(244,255,0,0.2)", fontFamily: "var(--font-bc)" }}>◢</span>

        {/* Subtle grid background */}
        <div className="absolute inset-0 pointer-events-none opacity-[0.025]"
          style={{ backgroundImage: "linear-gradient(rgba(244,255,0,1) 1px,transparent 1px),linear-gradient(90deg,rgba(244,255,0,1) 1px,transparent 1px)", backgroundSize: "40px 40px" }} />

        <div className="relative p-7">

          {/* Header */}
          <div className="flex items-center justify-between mb-6">
            <div>
              <div className="flex items-center gap-1.5 mb-1">
                <span className="font-black text-[11px]" style={{ fontFamily: "var(--font-bc)", color: "rgba(244,255,0,0.45)", letterSpacing: "0.1em" }}>//</span>
                <span className="font-black text-xs uppercase tracking-[0.1em] text-white" style={{ fontFamily: "var(--font-bc)" }}>
                  {emailConfirmScreen
                    ? "CHECK YOUR EMAIL"
                    : tab === "login" ? "RUNNER AUTHENTICATION" : "CREATE RUNNER PROFILE"}
                </span>
              </div>
              <p className="text-gray-700 text-[10px]" style={{ fontFamily: "var(--font-bc)" }}>
                GAMEVAULT LK · SECURE NODE ACTIVE
              </p>
            </div>
            <button onClick={onClose}
              className="w-7 h-7 rounded-lg flex items-center justify-center text-gray-600 hover:text-white transition-colors text-sm"
              style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.06)" }}>
              ✕
            </button>
          </div>

          {/* Email confirm screen */}
          {emailConfirmScreen && (
            <div className="space-y-5 text-center py-4">
              <div className="w-16 h-16 mx-auto rounded-full flex items-center justify-center text-3xl"
                style={{ background: "rgba(244,255,0,0.08)", border: "1px solid rgba(244,255,0,0.2)" }}>
                📧
              </div>
              <div>
                <p className="text-sm font-black text-white uppercase tracking-wider mb-2" style={{ fontFamily: "var(--font-bc)" }}>
                  CONFIRM YOUR EMAIL
                </p>
                <p className="text-xs text-gray-400 leading-relaxed">
                  A confirmation link has been sent to{" "}
                  <span style={{ color: "#f4ff00" }}>{rEmail}</span>.
                  Click the link to activate your runner profile.
                </p>
              </div>
              <div className="p-3 rounded-xl text-[10px] font-bold uppercase tracking-wider"
                style={{ background: "rgba(0,200,255,0.05)", border: "1px solid rgba(0,200,255,0.15)", color: "rgba(0,200,255,0.7)", fontFamily: "var(--font-bc)" }}>
                CHECK INBOX · THEN SIGN IN
              </div>
              <button onClick={onClose}
                className="w-full py-3 rounded-xl font-black uppercase tracking-widest text-sm transition-all"
                style={{ fontFamily: "var(--font-bc)", background: "#f4ff00", color: "#000", boxShadow: "0 0 18px rgba(244,255,0,0.25)" }}>
                CLOSE TERMINAL
              </button>
            </div>
          )}

          {/* Tab toggle */}
          {!busy && !emailConfirmScreen && (
            <div className="flex rounded-xl p-1 mb-6" style={{ background: "rgba(0,0,0,0.4)", border: "1px solid rgba(255,255,255,0.05)" }}>
              {(["login", "register"] as const).map(t => (
                <button key={t} onClick={() => { setTab(t); setLogs([]); setError(""); }}
                  className="flex-1 py-2 text-xs font-black uppercase tracking-[0.08em] rounded-lg transition-all duration-200"
                  style={{
                    fontFamily: "var(--font-bc)",
                    background: tab === t ? "rgba(244,255,0,0.12)" : "transparent",
                    color: tab === t ? "#f4ff00" : "rgba(255,255,255,0.25)",
                    border: tab === t ? "1px solid rgba(244,255,0,0.3)" : "1px solid transparent",
                    boxShadow: tab === t ? "0 0 14px rgba(244,255,0,0.1)" : "none",
                  }}>
                  {t === "login" ? "SIGN IN" : "REGISTER"}
                </button>
              ))}
            </div>
          )}

          {/* Auth log terminal */}
          {logs.length > 0 && (
            <div className="mb-5 p-4 rounded-xl space-y-1.5"
              style={{ background: "rgba(0,0,0,0.5)", border: "1px solid rgba(244,255,0,0.1)" }}>
              {logs.map((line, i) => (
                <div key={i} className="flex items-start gap-2 text-[10px]" style={{ fontFamily: "var(--font-bc)", letterSpacing: "0.04em" }}>
                  <span style={{ color: "rgba(0,200,255,0.6)" }}>❯</span>
                  <span style={{ color: i === logs.length - 1 ? "rgba(244,255,0,0.9)" : "rgba(244,255,0,0.45)" }}>{line}</span>
                </div>
              ))}
              {!done && (
                <div className="flex items-center gap-1.5 pt-1">
                  <span className="text-[10px]" style={{ color: "rgba(244,255,0,0.5)", fontFamily: "var(--font-bc)" }}>❯</span>
                  <span className="inline-flex gap-1">
                    {[0, 1, 2].map(i => (
                      <span key={i} className="w-1 h-1 rounded-full bg-yellow-400 animate-bounce" style={{ animationDelay: `${i * 0.15}s` }} />
                    ))}
                  </span>
                </div>
              )}
              {done && (
                <div className="flex items-center gap-2 pt-1">
                  <span className="w-3 h-3 rounded-full bg-green-400 flex items-center justify-center text-[8px] text-black font-black">✓</span>
                  <span className="text-[10px] font-black text-green-400" style={{ fontFamily: "var(--font-bc)" }}>
                    {tab === "login" ? "ACCESS GRANTED — REDIRECTING..." : "PROFILE ACTIVATED — CONFIRM EMAIL..."}
                  </span>
                </div>
              )}
              <div ref={logsEndRef} />
            </div>
          )}

          {/* Error display */}
          {error && !busy && (
            <div className="mb-4 px-3 py-2.5 rounded-xl text-xs font-bold"
              style={{ color: "#f87171", background: "rgba(248,113,113,0.08)", border: "1px solid rgba(248,113,113,0.2)", fontFamily: "var(--font-bc)" }}>
              ⚠ {error}
            </div>
          )}

          {/* Login Form */}
          {!busy && !emailConfirmScreen && tab === "login" && (
            <form onSubmit={handleLogin} className="space-y-4">
              <Field label="EMAIL ADDRESS" type="email" value={lEmail} onChange={setLEmail} placeholder="you@example.com" />
              <Field label="SECURITY PASSKEY" type="password" value={lPass} onChange={setLPass} placeholder="••••••••••" />

              <div className="flex justify-end">
                <button type="button"
                  onClick={handleForgotPassword}
                  className="text-[10px] font-bold transition-colors"
                  style={{ color: "rgba(0,200,255,0.5)", fontFamily: "var(--font-bc)" }}
                  onMouseEnter={e => (e.currentTarget as HTMLElement).style.color = "#00c8ff"}
                  onMouseLeave={e => (e.currentTarget as HTMLElement).style.color = "rgba(0,200,255,0.5)"}>
                  FORGOT PASSKEY?
                </button>
              </div>

              <button type="submit"
                className="w-full py-3.5 mt-2 rounded-xl font-black uppercase tracking-widest text-sm transition-all duration-200 relative overflow-hidden group"
                style={{ fontFamily: "var(--font-bc)", background: "#f4ff00", color: "#000", boxShadow: "0 0 22px rgba(244,255,0,0.3)" }}>
                <span className="absolute inset-0 bg-white/10 -translate-x-full group-hover:translate-x-full transition-transform duration-500 pointer-events-none" />
                ⚡ ACCESS RUNNER DECK
              </button>

              <div className="relative flex items-center gap-3 my-2">
                <div className="flex-1 h-px" style={{ background: "rgba(255,255,255,0.06)" }} />
                <span className="text-[10px] text-gray-700 font-bold uppercase tracking-widest" style={{ fontFamily: "var(--font-bc)" }}>OR CONNECT VIA</span>
                <div className="flex-1 h-px" style={{ background: "rgba(255,255,255,0.06)" }} />
              </div>

              <div className="grid grid-cols-2 gap-2">
                {[
                  { label: "STEAM", icon: "🎮" },
                  { label: "DISCORD", icon: "🎧" },
                ].map(({ label, icon }) => (
                  <button key={label} type="button"
                    className="flex items-center justify-center gap-2 py-2.5 rounded-xl text-xs font-black uppercase tracking-wide transition-all"
                    style={{
                      fontFamily: "var(--font-bc)",
                      background: "rgba(255,255,255,0.03)",
                      border: "1px solid rgba(255,255,255,0.07)",
                      color: "rgba(255,255,255,0.35)",
                    }}
                    onMouseEnter={e => {
                      (e.currentTarget as HTMLElement).style.background = "rgba(244,255,0,0.06)";
                      (e.currentTarget as HTMLElement).style.borderColor = "rgba(244,255,0,0.2)";
                      (e.currentTarget as HTMLElement).style.color = "rgba(244,255,0,0.8)";
                    }}
                    onMouseLeave={e => {
                      (e.currentTarget as HTMLElement).style.background = "rgba(255,255,255,0.03)";
                      (e.currentTarget as HTMLElement).style.borderColor = "rgba(255,255,255,0.07)";
                      (e.currentTarget as HTMLElement).style.color = "rgba(255,255,255,0.35)";
                    }}>
                    <span>{icon}</span> {label}
                  </button>
                ))}
              </div>

              <p className="text-center text-[10px] text-gray-700 pt-1">
                No account?{" "}
                <button type="button" onClick={() => setTab("register")}
                  className="font-black transition-colors"
                  style={{ color: "rgba(244,255,0,0.6)" }}
                  onMouseEnter={e => (e.currentTarget as HTMLElement).style.color = "#f4ff00"}
                  onMouseLeave={e => (e.currentTarget as HTMLElement).style.color = "rgba(244,255,0,0.6)"}>
                  CREATE RUNNER PROFILE →
                </button>
              </p>
            </form>
          )}

          {/* Register Form */}
          {!busy && !emailConfirmScreen && tab === "register" && (
            <form onSubmit={handleRegister} className="space-y-4">
              <Field label="RUNNER CODENAME" type="text" value={rUser} onChange={setRUser} placeholder="e.g. SHADOW_RUNNER" />
              <Field label="EMAIL ADDRESS" type="email" value={rEmail} onChange={setREmail} placeholder="you@example.com" />
              <Field label="SECURITY PASSKEY" type="password" value={rPass} onChange={setRPass} placeholder="Min. 6 characters" />
              <Field label="CONFIRM PASSKEY" type="password" value={rPass2} onChange={setRPass2} placeholder="Repeat passkey" />

              {/* Password strength meter */}
              {rPass.length > 0 && (() => {
                const s = rPass.length >= 10 ? 3 : rPass.length >= 6 ? 2 : 1;
                const colors = ["#f87171", "#fbbf24", "#4ade80"];
                const labels = ["WEAK", "MODERATE", "STRONG"];
                return (
                  <div className="space-y-1">
                    <div className="flex gap-1">
                      {[1, 2, 3].map(i => (
                        <div key={i} className="flex-1 h-1 rounded-full transition-all duration-300"
                          style={{ background: i <= s ? colors[s - 1] : "rgba(255,255,255,0.06)" }} />
                      ))}
                    </div>
                    <p className="text-[9px] font-black" style={{ color: colors[s - 1], fontFamily: "var(--font-bc)", letterSpacing: "0.08em" }}>
                      PASSKEY STRENGTH: {labels[s - 1]}
                    </p>
                  </div>
                );
              })()}

              <button type="submit"
                className="w-full py-3.5 mt-2 rounded-xl font-black uppercase tracking-widest text-sm transition-all duration-200 relative overflow-hidden group"
                style={{ fontFamily: "var(--font-bc)", background: "#f4ff00", color: "#000", boxShadow: "0 0 22px rgba(244,255,0,0.3)" }}>
                <span className="absolute inset-0 bg-white/10 -translate-x-full group-hover:translate-x-full transition-transform duration-500 pointer-events-none" />
                ⚡ ACTIVATE RUNNER PROFILE
              </button>

              <p className="text-center text-[10px] text-gray-700 pt-1">
                Already a runner?{" "}
                <button type="button" onClick={() => setTab("login")}
                  className="font-black transition-colors"
                  style={{ color: "rgba(244,255,0,0.6)" }}
                  onMouseEnter={e => (e.currentTarget as HTMLElement).style.color = "#f4ff00"}
                  onMouseLeave={e => (e.currentTarget as HTMLElement).style.color = "rgba(244,255,0,0.6)"}>
                  SIGN IN →
                </button>
              </p>
            </form>
          )}

          {/* Bottom note */}
          {!emailConfirmScreen && (
            <p className="text-center text-[9px] text-gray-800 mt-5" style={{ fontFamily: "var(--font-bc)", letterSpacing: "0.05em" }}>
              SECURED BY AES-256-GCM · NODE_CLUSTER: ACTIVE · GAMEVAULT LK
            </p>
          )}
        </div>

        {/* Bottom scan line */}
        <div className="h-[1px]" style={{ background: "linear-gradient(90deg,transparent,rgba(244,255,0,0.15),rgba(0,200,255,0.1),transparent)" }} />
      </div>
    </div>
  );

  return createPortal(modal, document.body);
}
