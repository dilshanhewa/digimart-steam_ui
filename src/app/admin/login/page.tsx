"use client";
import { useState } from "react";
import { supabase } from "@/utils/supabase";

export default function AdminLogin() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function login(em: string, pw: string) {
    setBusy(true);
    setError("");
    const { error: e } = await supabase.auth.signInWithPassword({ email: em, password: pw });
    if (e) {
      setError(e.message);
      setBusy(false);
      return;
    }
    window.location.replace("/admin");
  }

  return (
    <div className="scanlines min-h-screen bg-[#060814] flex items-center justify-center p-4 relative overflow-hidden font-mono">
      {/* Dynamic Background Glows */}
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-[#ff5e00]/5 rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-[#00ffff]/5 rounded-full blur-[120px] pointer-events-none" />

      <div className="w-full max-w-[420px] cyber-card orange p-8 md:p-10 shadow-[0_0_50px_rgba(255,94,0,0.15)] relative z-10">
        
        {/* Decorative corner brackets */}
        <div className="absolute top-2 left-2 text-[10px] text-[#ff5e00]/40 select-none">┌ TERMINAL.SYS ┐</div>
        <div className="absolute bottom-2 right-2 text-[10px] text-[#00ffff]/30 select-none">└ SECURE.LINK ┘</div>

        {/* Brand Header */}
        <div className="text-center mb-8">
          <div className="hud-title text-2xl font-black text-white tracking-widest flex items-center justify-center gap-2">
            GAME<span className="text-[#ff5e00]">VAULT</span>
          </div>
          <div className="text-[9px] text-[#ff5e00]/80 tracking-[0.2em] font-bold uppercase mt-1">
            [ADMINISTRATOR AUTHENTICATION]
          </div>
        </div>

        <form onSubmit={e => { e.preventDefault(); login(email, password); }} className="space-y-5">
          {/* Email input field */}
          <div className="space-y-1.5">
            <label className="text-[10px] text-[#64748b] font-bold uppercase tracking-wider block">
              Identity Descriptor (Email)
            </label>
            <div className="relative">
              <input 
                required 
                type="email" 
                placeholder="e.g. admin@gamevaultlk.com" 
                value={email} 
                onChange={e => setEmail(e.target.value)}
                disabled={busy}
                className="w-full p-3 bg-black/60 border border-[#00ffff]/15 rounded-lg text-sm text-[#00ffff] outline-none placeholder-[#334155] focus:border-[#ff5e00]/40 focus:ring-1 focus:ring-[#ff5e00]/20 transition-all duration-200" 
              />
            </div>
          </div>

          {/* Password input field */}
          <div className="space-y-1.5">
            <label className="text-[10px] text-[#64748b] font-bold uppercase tracking-wider block">
              Access Matrix Key (Password)
            </label>
            <input 
              required 
              type="password" 
              placeholder="••••••••" 
              value={password} 
              onChange={e => setPassword(e.target.value)}
              disabled={busy}
              className="w-full p-3 bg-black/60 border border-[#00ffff]/15 rounded-lg text-sm text-white outline-none placeholder-[#334155] focus:border-[#ff5e00]/40 focus:ring-1 focus:ring-[#ff5e00]/20 transition-all duration-200" 
            />
          </div>

          {/* Authentication Error Log */}
          {error && (
            <div className="p-3.5 rounded-lg bg-red-950/20 border border-red-500/25 text-red-400 text-xs flex gap-2 items-center animate-shake">
              <span className="hud-dot orange shrink-0 animate-pulse" />
              <span className="leading-tight">SYS.ERR: {error}</span>
            </div>
          )}

          {/* Action Trigger Button */}
          <button 
            type="submit" 
            disabled={busy}
            className={`w-full cyber-btn py-3 justify-center text-sm ${busy ? "disabled" : "orange"}`}
          >
            {busy ? (
              <span className="flex items-center gap-2">
                <span className="circle-loader-hud w-4 h-4 border-2 shrink-0" style={{ animationDuration: '0.6s' }} />
                ESTABLISHING SECURE CONNECTION...
              </span>
            ) : (
              "ESTABLISH ACCESS PROTOCOL"
            )}
          </button>
        </form>

        {/* Live system metadata footer */}
        <div className="mt-8 pt-4 border-t border-[#ff5e00]/10 flex justify-between items-center text-[9px] text-[#475569] font-mono">
          <div className="flex items-center gap-1.5">
            <span className="hud-dot cyan shrink-0" />
            <span>SECURE LINK: ACTIVE</span>
          </div>
          <span>NODE: COLOMBO_LK</span>
        </div>

      </div>
    </div>
  );
}

