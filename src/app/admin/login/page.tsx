"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/utils/supabase";

const ADMIN_EMAIL = process.env.NEXT_PUBLIC_ADMIN_EMAIL;
const DEV = process.env.NODE_ENV === "development";

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState(DEV ? (ADMIN_EMAIL ?? "") : "");
  const [password, setPassword] = useState(DEV ? "1234" : "");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    const { data, error: authError } = await supabase.auth.signInWithPassword({ email, password });

    if (authError) {
      setError("Invalid email or password.");
      setLoading(false);
      return;
    }

    if (data.user?.email !== ADMIN_EMAIL) {
      await supabase.auth.signOut();
      setError("Access denied. This account is not authorised for admin access.");
      setLoading(false);
      return;
    }

    router.replace("/admin");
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
            fontSize: 15, color: "#fff", fontWeight: 700, flexShrink: 0,
          }}>G</div>
          <div>
            <div style={{ color: "#f1f5f9", fontSize: 14, fontWeight: 700 }}>GameVault Admin</div>
            <div style={{ color: "#475569", fontSize: 11, marginTop: 1 }}>Sign in to continue</div>
          </div>
        </div>

        <form onSubmit={handleLogin} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <div>
            <label style={{ display: "block", fontSize: 11, color: "#64748b", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.07em", marginBottom: 6 }}>
              Email
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={e => setEmail(e.target.value)}
              placeholder="admin@example.com"
              style={{
                width: "100%", padding: "10px 14px", borderRadius: 8,
                border: "1px solid rgba(255,255,255,0.08)",
                background: "rgba(255,255,255,0.04)", color: "#f1f5f9",
                fontSize: 14, outline: "none", boxSizing: "border-box",
              }}
            />
          </div>

          <div>
            <label style={{ display: "block", fontSize: 11, color: "#64748b", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.07em", marginBottom: 6 }}>
              Password
            </label>
            <input
              type="password"
              required
              value={password}
              onChange={e => setPassword(e.target.value)}
              placeholder="••••••••"
              style={{
                width: "100%", padding: "10px 14px", borderRadius: 8,
                border: "1px solid rgba(255,255,255,0.08)",
                background: "rgba(255,255,255,0.04)", color: "#f1f5f9",
                fontSize: 14, outline: "none", boxSizing: "border-box",
              }}
            />
          </div>

          {error && (
            <div style={{
              padding: "10px 14px", borderRadius: 8, fontSize: 13,
              background: "rgba(239,68,68,0.08)", border: "1px solid rgba(239,68,68,0.2)",
              color: "#f87171",
            }}>{error}</div>
          )}

          {DEV && (
            <button
              type="button"
              onClick={async () => {
                setError(null);
                setLoading(true);
                const { data, error: authError } = await supabase.auth.signInWithPassword({
                  email: ADMIN_EMAIL ?? "",
                  password: "1234",
                });
                if (authError || data.user?.email !== ADMIN_EMAIL) {
                  setError(authError?.message ?? "Login failed.");
                  setLoading(false);
                  return;
                }
                router.replace("/admin");
              }}
              style={{
                padding: "11px", borderRadius: 8, border: "1px dashed rgba(251,191,36,0.4)",
                background: "rgba(251,191,36,0.06)", color: "#fbbf24",
                fontSize: 13, fontWeight: 600, cursor: "pointer",
              }}
            >⚡ Dev — One Click Login</button>
          )}

          <button
            id="admin-submit"
            type="submit"
            disabled={loading}
            style={{
              marginTop: 4, padding: "11px", borderRadius: 8, border: "none",
              background: loading ? "rgba(37,99,235,0.5)" : "#2563eb",
              color: "#fff", fontSize: 14, fontWeight: 600,
              cursor: loading ? "not-allowed" : "pointer",
              display: "flex", alignItems: "center", justifyContent: "center", gap: 8,
            }}
          >
            {loading ? (
              <>
                <span style={{ width: 14, height: 14, border: "2px solid rgba(255,255,255,0.3)", borderTop: "2px solid #fff", borderRadius: "50%", display: "inline-block", animation: "spin 0.7s linear infinite" }} />
                Signing in...
              </>
            ) : "Sign In"}
          </button>
        </form>
      </div>

      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}
