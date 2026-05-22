"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/utils/supabase";
import { useAuth } from "@/contexts/AuthContext";

const ADMIN_EMAIL    = process.env.NEXT_PUBLIC_ADMIN_EMAIL ?? "admin@gamevaultlk.com";
const ADMIN_PASSWORD = "1234";
const IS_DEV         = process.env.NODE_ENV === "development";

export default function AdminLoginPage() {
  const router               = useRouter();
  const { user, loading: authLoading } = useAuth();
  const [email,    setEmail]    = useState("");
  const [password, setPassword] = useState("");
  const [error,    setError]    = useState<string | null>(null);
  const [loading,  setLoading]  = useState(false);

  // As soon as AuthContext resolves with the admin user, go to dashboard
  useEffect(() => {
    if (!authLoading && user?.email === ADMIN_EMAIL) {
      router.replace("/admin");
    }
  }, [user, authLoading, router]);

  const doLogin = async (em: string, pw: string) => {
    setError(null);
    setLoading(true);
    const { error: authError } = await supabase.auth.signInWithPassword({ email: em, password: pw });
    if (authError) {
      setError(authError.message);
      setLoading(false);
    }
    // On success: AuthContext fires SIGNED_IN → sets user → useEffect above redirects.
    // Don't call setLoading(false) on success — spinner stays until redirect fires.
  };

  if (authLoading) return null; // avoid flash before auth resolves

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

        {IS_DEV && (
          <button
            onClick={() => doLogin(ADMIN_EMAIL, ADMIN_PASSWORD)}
            disabled={loading}
            style={{
              width: "100%", padding: "11px", borderRadius: 8, marginBottom: 20,
              border: "1px dashed rgba(251,191,36,0.5)",
              background: "rgba(251,191,36,0.07)", color: "#fbbf24",
              fontSize: 13, fontWeight: 700,
              cursor: loading ? "not-allowed" : "pointer",
              opacity: loading ? 0.6 : 1,
            }}
          >
            {loading ? "Signing in…" : "⚡ Dev Login"}
          </button>
        )}

        <form onSubmit={e => { e.preventDefault(); doLogin(email, password); }}
          style={{ display: "flex", flexDirection: "column", gap: 14 }}>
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
            {loading ? <><Spin /> Signing in…</> : "Sign In"}
          </button>
        </form>
      </div>

      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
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
      <label style={{ display: "block", fontSize: 11, color: "#64748b", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.07em", marginBottom: 6 }}>{label}</label>
      {children}
    </div>
  );
}

function Spin() {
  return <span style={{ width: 14, height: 14, border: "2px solid rgba(255,255,255,0.3)", borderTop: "2px solid #fff", borderRadius: "50%", display: "inline-block", animation: "spin 0.7s linear infinite" }} />;
}
