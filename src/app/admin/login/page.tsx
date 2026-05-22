"use client";

import { useState } from "react";
import { supabase } from "@/utils/supabase";

// Hardcoded so the dev button always works regardless of env vars
const ADMIN_EMAIL    = process.env.NEXT_PUBLIC_ADMIN_EMAIL ?? "admin@gamevaultlk.com";
const ADMIN_PASSWORD = "1234";
const IS_DEV         = process.env.NODE_ENV === "development";

async function signIn(email: string, password: string): Promise<string | null> {
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) return error.message;
  if (data.user?.email !== ADMIN_EMAIL) {
    await supabase.auth.signOut();
    return `Access denied — only ${ADMIN_EMAIL} can access admin.`;
  }
  // Hard reload so AuthContext reinitialises with the new session
  window.location.href = "/admin";
  return null;
}

export default function AdminLoginPage() {
  const [email,    setEmail]    = useState("");
  const [password, setPassword] = useState("");
  const [error,    setError]    = useState<string | null>(null);
  const [loading,  setLoading]  = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const err = await signIn(email, password);
    if (err) { setError(err); setLoading(false); }
  };

  const devLogin = async () => {
    setLoading(true);
    setError(null);
    const err = await signIn(ADMIN_EMAIL, ADMIN_PASSWORD);
    if (err) { setError(err); setLoading(false); }
  };

  return (
    <div style={{
      minHeight: "100vh", background: "#0f172a",
      display: "flex", alignItems: "center", justifyContent: "center",
      fontFamily: "system-ui, -apple-system, sans-serif",
    }}>
      <div style={{
        width: "100%", maxWidth: 380,
        background: "rgba(255,255,255,0.03)",
        border: "1px solid rgba(255,255,255,0.08)",
        borderRadius: 14, padding: "36px 32px",
      }}>
        {/* Logo */}
        <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 28 }}>
          <div style={{
            width: 32, height: 32, background: "#2563eb", borderRadius: 8,
            display: "flex", alignItems: "center", justifyContent: "center",
            fontSize: 15, color: "#fff", fontWeight: 700,
          }}>G</div>
          <div>
            <div style={{ color: "#f1f5f9", fontSize: 14, fontWeight: 700 }}>GameVault Admin</div>
            <div style={{ color: "#475569", fontSize: 11, marginTop: 1 }}>Sign in to continue</div>
          </div>
        </div>

        {/* Dev one-click */}
        {IS_DEV && (
          <button
            onClick={devLogin}
            disabled={loading}
            style={{
              width: "100%", padding: "11px", borderRadius: 8, marginBottom: 20,
              border: "1px dashed rgba(251,191,36,0.5)",
              background: "rgba(251,191,36,0.07)", color: "#fbbf24",
              fontSize: 13, fontWeight: 700, cursor: loading ? "not-allowed" : "pointer",
              opacity: loading ? 0.6 : 1,
            }}
          >
            {loading ? "Signing in…" : "⚡ Dev Login"}
          </button>
        )}

        <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <Field label="Email">
            <input type="email" required value={email} onChange={e => setEmail(e.target.value)}
              placeholder="admin@example.com" style={INPUT} />
          </Field>
          <Field label="Password">
            <input type="password" required value={password} onChange={e => setPassword(e.target.value)}
              placeholder="••••••••" style={INPUT} />
          </Field>

          {error && (
            <div style={{ padding: "10px 14px", borderRadius: 8, fontSize: 13,
              background: "rgba(239,68,68,0.08)", border: "1px solid rgba(239,68,68,0.2)", color: "#f87171" }}>
              {error}
            </div>
          )}

          <button type="submit" disabled={loading} style={{
            padding: "11px", borderRadius: 8, border: "none",
            background: loading ? "rgba(37,99,235,0.5)" : "#2563eb",
            color: "#fff", fontSize: 14, fontWeight: 600,
            cursor: loading ? "not-allowed" : "pointer",
            display: "flex", alignItems: "center", justifyContent: "center", gap: 8,
          }}>
            {loading
              ? <><Spin />Signing in…</>
              : "Sign In"}
          </button>
        </form>
      </div>
    </div>
  );
}

const INPUT: React.CSSProperties = {
  width: "100%", padding: "10px 14px", borderRadius: 8,
  border: "1px solid rgba(255,255,255,0.08)",
  background: "rgba(255,255,255,0.04)", color: "#f1f5f9",
  fontSize: 14, outline: "none", boxSizing: "border-box",
};

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label style={{ display: "block", fontSize: 11, color: "#64748b", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.07em", marginBottom: 6 }}>
        {label}
      </label>
      {children}
    </div>
  );
}

function Spin() {
  return (
    <span style={{ width: 14, height: 14, border: "2px solid rgba(255,255,255,0.3)", borderTop: "2px solid #fff", borderRadius: "50%", display: "inline-block", animation: "spin 0.7s linear infinite" }} />
  );
}
