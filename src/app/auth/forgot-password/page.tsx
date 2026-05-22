"use client";

import { useState } from "react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { supabase } from "@/utils/supabase";
import Link from "next/link";

const LOGS_SEQUENCE = [
  "SYS_NET: INITIALIZING SECURE CHANNEL...",
  "SYS_AUTH: LOCATING RUNNER IDENTITY...",
  "SYS_MAIL: GENERATING RESET TOKEN...",
  "SYS_MAIL: ENCRYPTING RESET LINK...",
  "SYS_MAIL: TRANSMITTING TO RUNNER...",
];

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [logs, setLogs] = useState<string[]>([]);
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim()) return;
    setError("");
    setBusy(true);
    setLogs([]);
    setDone(false);

    const authPromise = supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: window.location.origin + "/auth/reset-password",
    });

    let completed = false;
    LOGS_SEQUENCE.forEach((line, i) => {
      setTimeout(() => {
        setLogs(prev => [...prev, line]);
        if (i === LOGS_SEQUENCE.length - 1) {
          authPromise.then(({ error: authError }) => {
            if (completed) return;
            completed = true;
            if (authError) {
              setBusy(false);
              setLogs([]);
              setError(authError.message);
            } else {
              setTimeout(() => setDone(true), 300);
            }
          });
        }
      }, i * 340);
    });
  }

  const CARD = {
    background: "linear-gradient(160deg,#0d0d10,#080809)",
    border: "1px solid rgba(255,255,255,0.05)",
    borderRadius: 16,
  } as const;

  return (
    <div style={{ minHeight: "100vh", backgroundColor: "#070709" }}>
      <Navbar />

      <main className="max-w-xl mx-auto px-4 py-20">

        {/* Header */}
        <div className="flex items-center gap-3 mb-10">
          <div className="relative w-0.5 h-6 rounded-full shrink-0">
            <div className="absolute inset-0 rounded-full" style={{ background: "linear-gradient(180deg,#f4ff00,rgba(244,255,0,0.15))" }} />
          </div>
          <span className="font-black" style={{ fontFamily: "var(--font-bc)", color: "rgba(244,255,0,0.45)", fontSize: "0.8rem", letterSpacing: "0.1em" }}>//</span>
          <h1 className="font-black uppercase tracking-[0.08em] text-white" style={{ fontFamily: "var(--font-bc)", fontSize: "1.5rem" }}>
            PASSKEY RECOVERY
          </h1>
          <div style={{ flex: 1, height: 1, background: "linear-gradient(90deg,rgba(244,255,0,0.4),rgba(0,200,255,0.15),transparent)" }} />
        </div>

        <div style={{ ...CARD, border: "1px solid rgba(244,255,0,0.15)" }} className="overflow-hidden relative">
          <div className="h-[2px]" style={{ background: "linear-gradient(90deg,transparent,#f4ff00 35%,#00c8ff 65%,transparent)" }} />

          {/* Corner brackets */}
          <span className="absolute top-4 left-4 text-[10px] pointer-events-none select-none"
            style={{ color: "rgba(244,255,0,0.2)", fontFamily: "var(--font-bc)", fontWeight: 900 }}>◤</span>
          <span className="absolute top-4 right-4 text-[10px] pointer-events-none select-none"
            style={{ color: "rgba(244,255,0,0.2)", fontFamily: "var(--font-bc)", fontWeight: 900 }}>◥</span>
          <span className="absolute bottom-4 left-4 text-[10px] pointer-events-none select-none"
            style={{ color: "rgba(244,255,0,0.2)", fontFamily: "var(--font-bc)", fontWeight: 900 }}>◣</span>
          <span className="absolute bottom-4 right-4 text-[10px] pointer-events-none select-none"
            style={{ color: "rgba(244,255,0,0.2)", fontFamily: "var(--font-bc)", fontWeight: 900 }}>◢</span>

          {/* Grid bg */}
          <div className="absolute inset-0 pointer-events-none opacity-[0.02]"
            style={{ backgroundImage: "linear-gradient(rgba(244,255,0,1) 1px,transparent 1px),linear-gradient(90deg,rgba(244,255,0,1) 1px,transparent 1px)", backgroundSize: "40px 40px" }} />

          <div className="relative p-7">
            {!done ? (
              <>
                <p className="text-gray-500 text-sm mb-6 leading-relaxed" style={{ fontFamily: "var(--font-barlow)" }}>
                  Enter your email address and we will transmit a secure reset link to your inbox.
                </p>

                {/* Terminal logs */}
                {logs.length > 0 && (
                  <div className="mb-5 p-4 rounded-xl space-y-1.5"
                    style={{ background: "rgba(0,0,0,0.5)", border: "1px solid rgba(244,255,0,0.1)" }}>
                    {logs.map((line, i) => (
                      <div key={i} className="flex items-start gap-2 text-[10px]" style={{ fontFamily: "var(--font-bc)", letterSpacing: "0.04em" }}>
                        <span style={{ color: "rgba(0,200,255,0.6)" }}>❯</span>
                        <span style={{ color: i === logs.length - 1 ? "rgba(244,255,0,0.9)" : "rgba(244,255,0,0.45)" }}>{line}</span>
                      </div>
                    ))}
                    {busy && (
                      <div className="flex items-center gap-1.5 pt-1">
                        <span className="text-[10px]" style={{ color: "rgba(244,255,0,0.5)", fontFamily: "var(--font-bc)" }}>❯</span>
                        <span className="inline-flex gap-1">
                          {[0, 1, 2].map(i => (
                            <span key={i} className="w-1 h-1 rounded-full bg-yellow-400 animate-bounce" style={{ animationDelay: `${i * 0.15}s` }} />
                          ))}
                        </span>
                      </div>
                    )}
                  </div>
                )}

                {error && (
                  <div className="mb-4 px-3 py-2.5 rounded-xl text-xs font-bold"
                    style={{ color: "#f87171", background: "rgba(248,113,113,0.08)", border: "1px solid rgba(248,113,113,0.2)", fontFamily: "var(--font-bc)" }}>
                    ⚠ {error}
                  </div>
                )}

                {!busy && (
                  <form onSubmit={handleSubmit} className="space-y-5">
                    <div className="space-y-1.5">
                      <label className="block text-[10px] font-black uppercase tracking-[0.12em]"
                        style={{ color: "rgba(244,255,0,0.55)", fontFamily: "var(--font-bc)" }}>
                        EMAIL ADDRESS <span style={{ color: "#f4ff00" }}>*</span>
                      </label>
                      <input
                        type="email"
                        required
                        value={email}
                        onChange={e => setEmail(e.target.value)}
                        placeholder="you@example.com"
                        className="w-full px-4 py-2.5 text-sm text-white placeholder:text-gray-700 rounded-xl outline-none transition-all"
                        style={{
                          background: "rgba(6,6,8,0.9)",
                          border: "1px solid rgba(255,255,255,0.07)",
                          fontFamily: "var(--font-barlow)",
                        }}
                        onFocus={e => {
                          e.currentTarget.style.border = "1px solid rgba(244,255,0,0.4)";
                          e.currentTarget.style.boxShadow = "0 0 0 2px rgba(244,255,0,0.08)";
                        }}
                        onBlur={e => {
                          e.currentTarget.style.border = "1px solid rgba(255,255,255,0.07)";
                          e.currentTarget.style.boxShadow = "none";
                        }}
                      />
                    </div>

                    <button type="submit"
                      className="w-full py-3.5 rounded-xl font-black uppercase tracking-widest text-sm transition-all duration-200 relative overflow-hidden group"
                      style={{ fontFamily: "var(--font-bc)", background: "#f4ff00", color: "#000", boxShadow: "0 0 22px rgba(244,255,0,0.3)" }}>
                      <span className="absolute inset-0 bg-white/10 -translate-x-full group-hover:translate-x-full transition-transform duration-500 pointer-events-none" />
                      📡 SEND RESET LINK
                    </button>

                    <p className="text-center text-[10px] text-gray-700">
                      Remembered it?{" "}
                      <Link href="/"
                        className="font-black transition-colors"
                        style={{ color: "rgba(244,255,0,0.6)" }}
                        onMouseEnter={e => (e.currentTarget as HTMLElement).style.color = "#f4ff00"}
                        onMouseLeave={e => (e.currentTarget as HTMLElement).style.color = "rgba(244,255,0,0.6)"}>
                        BACK TO HOME →
                      </Link>
                    </p>
                  </form>
                )}
              </>
            ) : (
              /* Success screen */
              <div className="text-center space-y-5 py-4">
                {/* Terminal success */}
                <div className="p-4 rounded-xl space-y-1.5 text-left mb-4"
                  style={{ background: "rgba(0,0,0,0.5)", border: "1px solid rgba(74,222,128,0.15)" }}>
                  {LOGS_SEQUENCE.map((line, i) => (
                    <div key={i} className="flex items-start gap-2 text-[10px]" style={{ fontFamily: "var(--font-bc)", letterSpacing: "0.04em" }}>
                      <span style={{ color: "rgba(0,200,255,0.6)" }}>❯</span>
                      <span style={{ color: "rgba(244,255,0,0.45)" }}>{line}</span>
                    </div>
                  ))}
                  <div className="flex items-center gap-2 pt-1">
                    <span className="w-3 h-3 rounded-full bg-green-400 flex items-center justify-center text-[8px] text-black font-black">✓</span>
                    <span className="text-[10px] font-black text-green-400" style={{ fontFamily: "var(--font-bc)" }}>
                      RESET LINK TRANSMITTED
                    </span>
                  </div>
                </div>

                <div className="w-16 h-16 mx-auto rounded-full flex items-center justify-center text-2xl"
                  style={{ background: "rgba(74,222,128,0.08)", border: "1px solid rgba(74,222,128,0.25)" }}>
                  ✓
                </div>
                <div>
                  <p className="font-black text-green-400 uppercase tracking-wider text-sm mb-2" style={{ fontFamily: "var(--font-bc)" }}>
                    RESET LINK TRANSMITTED
                  </p>
                  <p className="text-xs text-gray-400 leading-relaxed">
                    A password reset link has been sent to{" "}
                    <span style={{ color: "#f4ff00" }}>{email}</span>.
                    Check your inbox and follow the link.
                  </p>
                </div>
                <Link href="/"
                  className="inline-block py-3 px-8 rounded-xl font-black uppercase tracking-widest text-sm transition-all"
                  style={{ fontFamily: "var(--font-bc)", background: "#f4ff00", color: "#000", boxShadow: "0 0 18px rgba(244,255,0,0.25)" }}>
                  BACK TO STORE
                </Link>
              </div>
            )}
          </div>

          <div className="h-[1px]" style={{ background: "linear-gradient(90deg,transparent,rgba(244,255,0,0.1),transparent)" }} />
        </div>
      </main>

      <Footer />
    </div>
  );
}
