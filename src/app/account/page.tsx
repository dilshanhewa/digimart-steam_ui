"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/utils/supabase";
import Link from "next/link";

function SectionHeader({ label }: { label: string }) {
  return (
    <div className="flex items-center gap-3 mb-5">
      <div className="w-0.5 h-5 rounded-full shrink-0" style={{ background: "linear-gradient(180deg,#f4ff00,rgba(244,255,0,0.15))" }} />
      <span className="font-black text-[10px] uppercase tracking-[0.12em]" style={{ fontFamily: "var(--font-bc)", color: "rgba(244,255,0,0.5)" }}>//</span>
      <span className="font-black text-sm uppercase tracking-[0.08em] text-white" style={{ fontFamily: "var(--font-bc)" }}>{label}</span>
      <div style={{ flex: 1, height: 1, background: "linear-gradient(90deg,rgba(244,255,0,0.25),transparent)" }} />
    </div>
  );
}

const CARD = {
  background: "linear-gradient(160deg,#0d0d10,#080809)",
  border: "1px solid rgba(255,255,255,0.05)",
  borderRadius: 16,
} as const;

const inputStyle = {
  background: "rgba(6,6,8,0.9)",
  border: "1px solid rgba(255,255,255,0.07)",
  fontFamily: "var(--font-barlow)",
};

export default function AccountPage() {
  const { user, loading, signOut } = useAuth();
  const router = useRouter();

  const [displayName, setDisplayName] = useState("");
  const [phone, setPhone] = useState("");
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileMsg, setProfileMsg] = useState("");
  const [profileError, setProfileError] = useState("");

  const [newPass, setNewPass] = useState("");
  const [confirmPass, setConfirmPass] = useState("");
  const [passSaving, setPassSaving] = useState(false);
  const [passMsg, setPassMsg] = useState("");
  const [passError, setPassError] = useState("");

  useEffect(() => {
    if (user) {
      setDisplayName(user.displayName ?? "");
      setPhone(user.phone ?? "");
    }
  }, [user]);

  async function handleProfileSave(e: React.FormEvent) {
    e.preventDefault();
    if (!user) return;
    setProfileSaving(true);
    setProfileMsg("");
    setProfileError("");

    const { error } = await supabase
      .from("profiles")
      .upsert({
        id: user.id,
        display_name: displayName.trim() || null,
        phone: phone.trim() || null,
        updated_at: new Date().toISOString(),
      });

    setProfileSaving(false);
    if (error) {
      setProfileError(error.message);
    } else {
      setProfileMsg("PROFILE UPDATED SUCCESSFULLY");
    }
  }

  async function handlePasswordChange(e: React.FormEvent) {
    e.preventDefault();
    setPassError("");
    setPassMsg("");
    if (newPass.length < 6) { setPassError("Password must be at least 6 characters."); return; }
    if (newPass !== confirmPass) { setPassError("Passwords do not match."); return; }

    setPassSaving(true);
    const { error } = await supabase.auth.updateUser({ password: newPass });
    setPassSaving(false);

    if (error) {
      setPassError(error.message);
    } else {
      setPassMsg("PASSKEY UPDATED SUCCESSFULLY");
      setNewPass("");
      setConfirmPass("");
    }
  }

  async function handleSignOut() {
    await signOut();
    router.replace("/");
  }

  if (loading) {
    return (
      <div style={{ minHeight: "100vh", backgroundColor: "#070709" }}>
        <Navbar />
        <div className="flex items-center justify-center py-40">
          <div className="text-center space-y-4">
            <div className="relative w-14 h-14 mx-auto">
              <div className="absolute inset-0 rounded-full border border-dashed border-cyan-500/30 animate-spin" />
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="w-2 h-2 rounded-full bg-yellow-400 animate-pulse" style={{ filter: "blur(1px)" }} />
              </div>
            </div>
            <p className="text-xs font-black uppercase tracking-widest text-yellow-400" style={{ fontFamily: "var(--font-bc)" }}>
              LOADING...
            </p>
          </div>
        </div>
        <Footer />
      </div>
    );
  }

  if (!user) {
    return (
      <div style={{ minHeight: "100vh", backgroundColor: "#070709" }}>
        <Navbar />
        <div className="flex flex-col items-center justify-center py-40 gap-5">
          <div className="text-4xl opacity-30">🔒</div>
          <p className="font-black uppercase tracking-widest text-gray-600" style={{ fontFamily: "var(--font-bc)" }}>
            ACCESS DENIED — NOT AUTHENTICATED
          </p>
          <Link href="/"
            className="px-8 py-3 rounded-xl font-black uppercase tracking-widest text-sm"
            style={{ fontFamily: "var(--font-bc)", background: "#f4ff00", color: "#000", boxShadow: "0 0 18px rgba(244,255,0,0.25)" }}>
            BACK TO STORE
          </Link>
        </div>
        <Footer />
      </div>
    );
  }

  return (
    <div style={{ minHeight: "100vh", backgroundColor: "#070709" }}>
      <Navbar />

      <main className="max-w-3xl mx-auto px-4 py-12 space-y-8">

        {/* Header */}
        <div className="flex items-center gap-3">
          <div className="relative w-0.5 h-6 rounded-full shrink-0">
            <div className="absolute inset-0 rounded-full" style={{ background: "linear-gradient(180deg,#f4ff00,rgba(244,255,0,0.15))" }} />
          </div>
          <span className="font-black" style={{ fontFamily: "var(--font-bc)", color: "rgba(244,255,0,0.45)", fontSize: "0.8rem", letterSpacing: "0.1em" }}>//</span>
          <h1 className="font-black uppercase tracking-[0.08em] text-white" style={{ fontFamily: "var(--font-bc)", fontSize: "1.5rem" }}>
            USER CONSOLE
          </h1>
          <div style={{ flex: 1, height: 1, background: "linear-gradient(90deg,rgba(244,255,0,0.4),rgba(0,200,255,0.15),transparent)" }} />
        </div>

        {/* Profile info card */}
        <div style={{ ...CARD, border: "1px solid rgba(244,255,0,0.1)" }} className="overflow-hidden">
          <div className="h-[2px]" style={{ background: "linear-gradient(90deg,transparent,#f4ff00 30%,#00c8ff 70%,transparent)" }} />
          <div className="p-6">
            <SectionHeader label="RUNNER IDENTITY" />
            <div className="grid sm:grid-cols-2 gap-4 mb-2">
              <div className="p-4 rounded-xl" style={{ background: "rgba(0,0,0,0.3)", border: "1px solid rgba(255,255,255,0.04)" }}>
                <p className="text-[10px] font-black uppercase tracking-widest mb-1" style={{ color: "rgba(244,255,0,0.5)", fontFamily: "var(--font-bc)" }}>CODENAME</p>
                <p className="text-white font-bold text-sm">{user.displayName || "—"}</p>
              </div>
              <div className="p-4 rounded-xl" style={{ background: "rgba(0,0,0,0.3)", border: "1px solid rgba(255,255,255,0.04)" }}>
                <p className="text-[10px] font-black uppercase tracking-widest mb-1" style={{ color: "rgba(244,255,0,0.5)", fontFamily: "var(--font-bc)" }}>EMAIL</p>
                <p className="text-white font-bold text-sm truncate">{user.email}</p>
              </div>
              <div className="p-4 rounded-xl" style={{ background: "rgba(0,0,0,0.3)", border: "1px solid rgba(255,255,255,0.04)" }}>
                <p className="text-[10px] font-black uppercase tracking-widest mb-1" style={{ color: "rgba(244,255,0,0.5)", fontFamily: "var(--font-bc)" }}>PHONE</p>
                <p className="text-white font-bold text-sm">{user.phone || "—"}</p>
              </div>
              <div className="p-4 rounded-xl" style={{ background: "rgba(0,0,0,0.3)", border: "1px solid rgba(255,255,255,0.04)" }}>
                <p className="text-[10px] font-black uppercase tracking-widest mb-1" style={{ color: "rgba(244,255,0,0.5)", fontFamily: "var(--font-bc)" }}>STATUS</p>
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-green-400 animate-pulse" style={{ boxShadow: "0 0 6px #4ade80" }} />
                  <span className="text-green-400 font-black text-sm" style={{ fontFamily: "var(--font-bc)" }}>ACTIVE</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Edit Profile */}
        <div style={CARD} className="overflow-hidden">
          <div className="h-[2px]" style={{ background: "linear-gradient(90deg,transparent,#00c8ff 40%,#f4ff00 70%,transparent)" }} />
          <div className="p-6">
            <SectionHeader label="EDIT PROFILE" />
            <form onSubmit={handleProfileSave} className="space-y-4">
              <div className="space-y-1.5">
                <label className="block text-[10px] font-black uppercase tracking-[0.12em]"
                  style={{ color: "rgba(244,255,0,0.55)", fontFamily: "var(--font-bc)" }}>RUNNER CODENAME</label>
                <input
                  type="text"
                  value={displayName}
                  onChange={e => setDisplayName(e.target.value)}
                  placeholder="Your display name"
                  className="w-full px-4 py-2.5 text-sm text-white placeholder:text-gray-700 rounded-xl outline-none transition-all"
                  style={inputStyle}
                  onFocus={e => { e.currentTarget.style.border = "1px solid rgba(244,255,0,0.4)"; e.currentTarget.style.boxShadow = "0 0 0 2px rgba(244,255,0,0.08)"; }}
                  onBlur={e => { e.currentTarget.style.border = "1px solid rgba(255,255,255,0.07)"; e.currentTarget.style.boxShadow = "none"; }}
                />
              </div>
              <div className="space-y-1.5">
                <label className="block text-[10px] font-black uppercase tracking-[0.12em]"
                  style={{ color: "rgba(244,255,0,0.55)", fontFamily: "var(--font-bc)" }}>PHONE NUMBER</label>
                <input
                  type="tel"
                  value={phone}
                  onChange={e => setPhone(e.target.value)}
                  placeholder="+94 7X XXX XXXX"
                  className="w-full px-4 py-2.5 text-sm text-white placeholder:text-gray-700 rounded-xl outline-none transition-all"
                  style={inputStyle}
                  onFocus={e => { e.currentTarget.style.border = "1px solid rgba(244,255,0,0.4)"; e.currentTarget.style.boxShadow = "0 0 0 2px rgba(244,255,0,0.08)"; }}
                  onBlur={e => { e.currentTarget.style.border = "1px solid rgba(255,255,255,0.07)"; e.currentTarget.style.boxShadow = "none"; }}
                />
              </div>
              {profileMsg && (
                <p className="text-xs font-black px-3 py-2 rounded-lg" style={{ color: "#4ade80", background: "rgba(74,222,128,0.08)", border: "1px solid rgba(74,222,128,0.2)", fontFamily: "var(--font-bc)" }}>
                  ✓ {profileMsg}
                </p>
              )}
              {profileError && (
                <p className="text-xs font-black px-3 py-2 rounded-lg" style={{ color: "#f87171", background: "rgba(248,113,113,0.08)", border: "1px solid rgba(248,113,113,0.2)", fontFamily: "var(--font-bc)" }}>
                  ⚠ {profileError}
                </p>
              )}
              <button type="submit" disabled={profileSaving}
                className="px-8 py-3 rounded-xl font-black uppercase tracking-widest text-sm transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                style={{ fontFamily: "var(--font-bc)", background: "#f4ff00", color: "#000", boxShadow: "0 0 18px rgba(244,255,0,0.25)" }}>
                {profileSaving ? "SAVING..." : "SAVE PROFILE"}
              </button>
            </form>
          </div>
        </div>

        {/* Change Password */}
        <div style={CARD} className="overflow-hidden">
          <div className="h-[2px]" style={{ background: "linear-gradient(90deg,transparent,#f4ff00 35%,#00c8ff 65%,transparent)" }} />
          <div className="p-6">
            <SectionHeader label="CHANGE PASSKEY" />
            <form onSubmit={handlePasswordChange} className="space-y-4">
              <div className="space-y-1.5">
                <label className="block text-[10px] font-black uppercase tracking-[0.12em]"
                  style={{ color: "rgba(244,255,0,0.55)", fontFamily: "var(--font-bc)" }}>
                  NEW PASSKEY <span style={{ color: "#f4ff00" }}>*</span>
                </label>
                <input
                  type="password"
                  value={newPass}
                  onChange={e => setNewPass(e.target.value)}
                  placeholder="Min. 6 characters"
                  className="w-full px-4 py-2.5 text-sm text-white placeholder:text-gray-700 rounded-xl outline-none transition-all"
                  style={inputStyle}
                  onFocus={e => { e.currentTarget.style.border = "1px solid rgba(244,255,0,0.4)"; e.currentTarget.style.boxShadow = "0 0 0 2px rgba(244,255,0,0.08)"; }}
                  onBlur={e => { e.currentTarget.style.border = "1px solid rgba(255,255,255,0.07)"; e.currentTarget.style.boxShadow = "none"; }}
                />
              </div>
              <div className="space-y-1.5">
                <label className="block text-[10px] font-black uppercase tracking-[0.12em]"
                  style={{ color: "rgba(244,255,0,0.55)", fontFamily: "var(--font-bc)" }}>
                  CONFIRM PASSKEY <span style={{ color: "#f4ff00" }}>*</span>
                </label>
                <input
                  type="password"
                  value={confirmPass}
                  onChange={e => setConfirmPass(e.target.value)}
                  placeholder="Repeat passkey"
                  className="w-full px-4 py-2.5 text-sm text-white placeholder:text-gray-700 rounded-xl outline-none transition-all"
                  style={inputStyle}
                  onFocus={e => { e.currentTarget.style.border = "1px solid rgba(244,255,0,0.4)"; e.currentTarget.style.boxShadow = "0 0 0 2px rgba(244,255,0,0.08)"; }}
                  onBlur={e => { e.currentTarget.style.border = "1px solid rgba(255,255,255,0.07)"; e.currentTarget.style.boxShadow = "none"; }}
                />
              </div>
              {passMsg && (
                <p className="text-xs font-black px-3 py-2 rounded-lg" style={{ color: "#4ade80", background: "rgba(74,222,128,0.08)", border: "1px solid rgba(74,222,128,0.2)", fontFamily: "var(--font-bc)" }}>
                  ✓ {passMsg}
                </p>
              )}
              {passError && (
                <p className="text-xs font-black px-3 py-2 rounded-lg" style={{ color: "#f87171", background: "rgba(248,113,113,0.08)", border: "1px solid rgba(248,113,113,0.2)", fontFamily: "var(--font-bc)" }}>
                  ⚠ {passError}
                </p>
              )}
              <button type="submit" disabled={passSaving}
                className="px-8 py-3 rounded-xl font-black uppercase tracking-widest text-sm transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                style={{ fontFamily: "var(--font-bc)", background: "#f4ff00", color: "#000", boxShadow: "0 0 18px rgba(244,255,0,0.25)" }}>
                {passSaving ? "UPDATING..." : "UPDATE PASSKEY"}
              </button>
            </form>
          </div>
        </div>

        {/* Danger Zone */}
        <div style={{ ...CARD, border: "1px solid rgba(239,68,68,0.15)" }} className="overflow-hidden">
          <div className="h-[2px]" style={{ background: "linear-gradient(90deg,transparent,#ef4444,transparent)" }} />
          <div className="p-6">
            <SectionHeader label="DANGER ZONE" />
            <p className="text-xs text-gray-500 mb-5 leading-relaxed" style={{ fontFamily: "var(--font-barlow)" }}>
              Signing out will terminate your current session. You can sign in again at any time.
            </p>
            <button onClick={handleSignOut}
              className="px-8 py-3 rounded-xl font-black uppercase tracking-widest text-sm transition-all"
              style={{
                fontFamily: "var(--font-bc)",
                background: "rgba(239,68,68,0.1)",
                color: "#f87171",
                border: "1px solid rgba(239,68,68,0.3)",
              }}
              onMouseEnter={e => {
                (e.currentTarget as HTMLElement).style.background = "rgba(239,68,68,0.2)";
                (e.currentTarget as HTMLElement).style.borderColor = "rgba(239,68,68,0.5)";
              }}
              onMouseLeave={e => {
                (e.currentTarget as HTMLElement).style.background = "rgba(239,68,68,0.1)";
                (e.currentTarget as HTMLElement).style.borderColor = "rgba(239,68,68,0.3)";
              }}>
              🚨 SHUTDOWN LINK
            </button>
          </div>
        </div>

      </main>

      <Footer />
    </div>
  );
}
