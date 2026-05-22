"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/utils/supabase";

const ADMIN_EMAIL    = process.env.NEXT_PUBLIC_ADMIN_EMAIL ?? "admin@gamevaultlk.com";
const ADMIN_PASSWORD = "1234";
const IS_DEV         = process.env.NODE_ENV === "development";

export default function AdminLoginPage() {
  const router = useRouter();
  const [email,    setEmail]    = useState("");
  const [password, setPassword] = useState("");
  const [error,    setError]    = useState<string | null>(null);
  const [loading,  setLoading]  = useState(false);

  const doLogin = async (em: string, pw: string) => {
    setError(null);
    setLoading(true);

    const { data, error: err } = await supabase.auth.signInWithPassword({ email: em, password: pw });

    if (err || !data.user) {
      setError(err?.message ?? "Login failed.");
      setLoading(false);
      return;
    }

    if (data.user.email !== ADMIN_EMAIL) {
      await supabase.auth.signOut();
      setError("Access denied.");
      setLoading(false);
      return;
    }

    router.push("/admin");
  };

  return (
    <div style={{ minHeight: "100vh", background: "#0f172a", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "system-ui, sans-serif" }}>
      <div style={{ width: "100%", maxWidth: 380, background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 14, padding: "36px 32px" }}>

        <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 28 }}>
          <div style={{ width: 32, height: 32, background: "#2563eb", borderRadius: 8, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 15, color: "#fff", fontWeight: 700 }}>G</div>
          <div>
            <div style={{ color: "#f1f5f9", fontSize: 14, fontWeight: 700 }}>GameVault Admin</div>
            <div style={{ color: "#475569", fontSize: 11 }}>Sign in to continue</div>
          </div>
        </div>

        {IS_DEV && (
          <button onClick={() => doLogin(ADMIN_EMAIL, ADMIN_PASSWORD)} disabled={loading}
            style={{ width: "100%", padding: 11, borderRadius: 8, marginBottom: 20, border: "1px dashed rgba(251,191,36,0.5)", background: "rgba(251,191,36,0.07)", color: "#fbbf24", fontSize: 13, fontWeight: 700, cursor: "pointer", opacity: loading ? 0.6 : 1 }}>
            {loading ? "Signing in…" : "⚡ Dev Login"}
          </button>
        )}

        <form onSubmit={e => { e.preventDefault(); doLogin(email, password); }} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <label style={{ display: "flex", flexDirection: "column", gap: 6, fontSize: 11, color: "#64748b", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.07em" }}>
            Email
            <input type="email" required value={email} onChange={e => setEmail(e.target.value)} placeholder="admin@example.com"
              style={{ padding: "10px 14px", borderRadius: 8, border: "1px solid rgba(255,255,255,0.08)", background: "rgba(255,255,255,0.04)", color: "#f1f5f9", fontSize: 14, outline: "none" }} />
          </label>

          <label style={{ display: "flex", flexDirection: "column", gap: 6, fontSize: 11, color: "#64748b", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.07em" }}>
            Password
            <input type="password" required value={password} onChange={e => setPassword(e.target.value)} placeholder="••••••••"
              style={{ padding: "10px 14px", borderRadius: 8, border: "1px solid rgba(255,255,255,0.08)", background: "rgba(255,255,255,0.04)", color: "#f1f5f9", fontSize: 14, outline: "none" }} />
          </label>

          {error && <div style={{ padding: "10px 14px", borderRadius: 8, fontSize: 13, background: "rgba(239,68,68,0.08)", border: "1px solid rgba(239,68,68,0.2)", color: "#f87171" }}>{error}</div>}

          <button type="submit" disabled={loading}
            style={{ padding: 11, borderRadius: 8, border: "none", background: "#2563eb", color: "#fff", fontSize: 14, fontWeight: 600, cursor: "pointer", opacity: loading ? 0.6 : 1 }}>
            {loading ? "Signing in…" : "Sign In"}
          </button>
        </form>
      </div>
    </div>
  );
}
