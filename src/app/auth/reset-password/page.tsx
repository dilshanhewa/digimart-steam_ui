"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { supabase } from "@/utils/supabase";

export default function ResetPasswordPage() {
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const [newPass, setNewPass] = useState("");
  const [confirmPass, setConfirmPass] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY") {
        setReady(true);
      }
    });
    return () => subscription.unsubscribe();
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (newPass.length < 6) { setError("Password must be at least 6 characters."); return; }
    if (newPass !== confirmPass) { setError("Passwords do not match."); return; }

    setBusy(true);
    const { error: updateError } = await supabase.auth.updateUser({ password: newPass });
    setBusy(false);

    if (updateError) {
      setError(updateError.message);
    } else {
      setSuccess(true);
      setTimeout(() => router.replace("/account"), 2000);
    }
  }

  const CARD = {
    background: "linear-gradient(160deg,#0d0d10,#080809)",
    border: "1px solid rgba(244,255,0,0.15)",
    borderRadius: 16,
  } as const;

  const inputStyle = {
    background: "rgba(6,6,8,0.9)",
    border: "1px solid rgba(255,255,255,0.07)",
    fontFamily: "var(--font-barlow)",
  };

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
            RESET PASSKEY
          </h1>
          <div style={{ flex: 1, height: 1, background: "linear-gradient(90deg,rgba(244,255,0,0.4),rgba(0,200,255,0.15),transparent)" }} />
        </div>

        <div style={CARD} className="overflow-hidden relative">
          <div className="h-[2px]" style={{ background: "linear-gradient(90deg,transparent,#f4ff00 35%,#00c8ff 65%,transparent)" }} />

          <span className="absolute top-4 left-4 text-[10px] pointer-events-none select-none font-black"
            style={{ color: "rgba(244,255,0,0.2)", fontFamily: "var(--font-bc)" }}>◤</span>
          <span className="absolute top-4 right-4 text-[10px] pointer-events-none select-none font-black"
            style={{ color: "rgba(244,255,0,0.2)", fontFamily: "var(--font-bc)" }}>◥</span>
          <span className="absolute bottom-4 left-4 text-[10px] pointer-events-none select-none font-black"
            style={{ color: "rgba(244,255,0,0.2)", fontFamily: "var(--font-bc)" }}>◣</span>
          <span className="absolute bottom-4 right-4 text-[10px] pointer-events-none select-none font-black"
            style={{ color: "rgba(244,255,0,0.2)", fontFamily: "var(--font-bc)" }}>◢</span>

          <div className="relative p-7">

            {success ? (
              <div className="text-center space-y-5 py-4">
                <div className="w-16 h-16 mx-auto rounded-full flex items-center justify-center text-2xl text-green-400"
                  style={{ background: "rgba(74,222,128,0.08)", border: "1px solid rgba(74,222,128,0.25)" }}>
                  ✓
                </div>
                <p className="font-black text-green-400 uppercase tracking-wider text-sm" style={{ fontFamily: "var(--font-bc)" }}>
                  PASSKEY UPDATED
                </p>
                <p className="text-xs text-gray-400">Redirecting to your account...</p>
                <div className="flex gap-1 justify-center">
                  {[0, 1, 2].map(i => (
                    <span key={i} className="w-1.5 h-1.5 rounded-full bg-green-400 animate-bounce" style={{ animationDelay: `${i * 0.15}s` }} />
                  ))}
                </div>
              </div>
            ) : !ready ? (
              <div className="text-center space-y-4 py-4">
                <div className="relative w-14 h-14 mx-auto">
                  <div className="absolute inset-0 rounded-full border border-dashed border-cyan-500/30 animate-spin" />
                  <div className="absolute inset-2 rounded-full border border-yellow-400/20" />
                  <div className="absolute inset-0 flex items-center justify-center">
                    <div className="w-2 h-2 rounded-full bg-yellow-400 animate-pulse" style={{ filter: "blur(1px)" }} />
                  </div>
                </div>
                <p className="text-xs font-black uppercase tracking-widest text-yellow-400" style={{ fontFamily: "var(--font-bc)" }}>
                  AWAITING RECOVERY TOKEN...
                </p>
                <p className="text-[10px] text-gray-600" style={{ fontFamily: "var(--font-bc)" }}>
                  Please use the link from your email
                </p>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-5">
                <p className="text-gray-500 text-sm mb-2 leading-relaxed" style={{ fontFamily: "var(--font-barlow)" }}>
                  Enter your new passkey below.
                </p>

                {error && (
                  <div className="px-3 py-2.5 rounded-xl text-xs font-bold"
                    style={{ color: "#f87171", background: "rgba(248,113,113,0.08)", border: "1px solid rgba(248,113,113,0.2)", fontFamily: "var(--font-bc)" }}>
                    ⚠ {error}
                  </div>
                )}

                {/* New Password */}
                <div className="space-y-1.5">
                  <label className="block text-[10px] font-black uppercase tracking-[0.12em]"
                    style={{ color: "rgba(244,255,0,0.55)", fontFamily: "var(--font-bc)" }}>
                    NEW PASSKEY <span style={{ color: "#f4ff00" }}>*</span>
                  </label>
                  <div className="relative">
                    <input
                      type={showNew ? "text" : "password"}
                      required
                      value={newPass}
                      onChange={e => setNewPass(e.target.value)}
                      placeholder="Min. 6 characters"
                      className="w-full px-4 py-2.5 pr-10 text-sm text-white placeholder:text-gray-700 rounded-xl outline-none transition-all"
                      style={inputStyle}
                      onFocus={e => { e.currentTarget.style.border = "1px solid rgba(244,255,0,0.4)"; e.currentTarget.style.boxShadow = "0 0 0 2px rgba(244,255,0,0.08)"; }}
                      onBlur={e => { e.currentTarget.style.border = "1px solid rgba(255,255,255,0.07)"; e.currentTarget.style.boxShadow = "none"; }}
                    />
                    <button type="button" tabIndex={-1} onClick={() => setShowNew(s => !s)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-600 hover:text-gray-400 text-xs">
                      {showNew ? "🙈" : "👁"}
                    </button>
                  </div>
                </div>

                {/* Confirm Password */}
                <div className="space-y-1.5">
                  <label className="block text-[10px] font-black uppercase tracking-[0.12em]"
                    style={{ color: "rgba(244,255,0,0.55)", fontFamily: "var(--font-bc)" }}>
                    CONFIRM PASSKEY <span style={{ color: "#f4ff00" }}>*</span>
                  </label>
                  <div className="relative">
                    <input
                      type={showConfirm ? "text" : "password"}
                      required
                      value={confirmPass}
                      onChange={e => setConfirmPass(e.target.value)}
                      placeholder="Repeat passkey"
                      className="w-full px-4 py-2.5 pr-10 text-sm text-white placeholder:text-gray-700 rounded-xl outline-none transition-all"
                      style={inputStyle}
                      onFocus={e => { e.currentTarget.style.border = "1px solid rgba(244,255,0,0.4)"; e.currentTarget.style.boxShadow = "0 0 0 2px rgba(244,255,0,0.08)"; }}
                      onBlur={e => { e.currentTarget.style.border = "1px solid rgba(255,255,255,0.07)"; e.currentTarget.style.boxShadow = "none"; }}
                    />
                    <button type="button" tabIndex={-1} onClick={() => setShowConfirm(s => !s)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-600 hover:text-gray-400 text-xs">
                      {showConfirm ? "🙈" : "👁"}
                    </button>
                  </div>
                </div>

                {/* Password strength */}
                {newPass.length > 0 && (() => {
                  const s = newPass.length >= 10 ? 3 : newPass.length >= 6 ? 2 : 1;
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

                <button type="submit" disabled={busy}
                  className="w-full py-3.5 rounded-xl font-black uppercase tracking-widest text-sm transition-all duration-200 relative overflow-hidden group disabled:opacity-50 disabled:cursor-not-allowed"
                  style={{ fontFamily: "var(--font-bc)", background: "#f4ff00", color: "#000", boxShadow: "0 0 22px rgba(244,255,0,0.3)" }}>
                  <span className="absolute inset-0 bg-white/10 -translate-x-full group-hover:translate-x-full transition-transform duration-500 pointer-events-none" />
                  {busy ? "UPDATING..." : "⚡ UPDATE PASSKEY"}
                </button>
              </form>
            )}
          </div>

          <div className="h-[1px]" style={{ background: "linear-gradient(90deg,transparent,rgba(244,255,0,0.1),transparent)" }} />
        </div>
      </main>

      <Footer />
    </div>
  );
}
