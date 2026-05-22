"use client";
import { useState } from "react";
import { supabase } from "@/utils/supabase";

const ADMIN_EMAIL = process.env.NEXT_PUBLIC_ADMIN_EMAIL ?? "admin@gamevaultlk.com";
const IS_DEV = process.env.NODE_ENV === "development";

export default function AdminLogin() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function login(em: string, pw: string) {
    setBusy(true);
    setError("");
    const { data, error: e } = await supabase.auth.signInWithPassword({ email: em, password: pw });
    if (e || data.user?.email !== ADMIN_EMAIL) {
      setError(e?.message ?? "Access denied.");
      setBusy(false);
      return;
    }
    window.location.replace("/admin");
  }

  return (
    <div style={{ minHeight: "100vh", background: "#0f172a", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "system-ui,sans-serif" }}>
      <div style={{ width: 360, background: "#1e293b", border: "1px solid #334155", borderRadius: 12, padding: 32 }}>
        <div style={{ fontWeight: 700, fontSize: 16, color: "#f1f5f9", marginBottom: 24 }}>GameVault Admin</div>

        {IS_DEV && (
          <button disabled={busy} onClick={() => login(ADMIN_EMAIL, "1234")}
            style={{ width: "100%", padding: 10, marginBottom: 16, borderRadius: 8, border: "1px dashed #f59e0b", background: "transparent", color: "#f59e0b", fontWeight: 700, fontSize: 13, cursor: "pointer" }}>
            ⚡ Dev Login (one click)
          </button>
        )}

        <form onSubmit={e => { e.preventDefault(); login(email, password); }} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <input required type="email" placeholder="Email" value={email} onChange={e => setEmail(e.target.value)}
            style={{ padding: "10px 12px", borderRadius: 8, border: "1px solid #334155", background: "#0f172a", color: "#f1f5f9", fontSize: 14, outline: "none" }} />
          <input required type="password" placeholder="Password" value={password} onChange={e => setPassword(e.target.value)}
            style={{ padding: "10px 12px", borderRadius: 8, border: "1px solid #334155", background: "#0f172a", color: "#f1f5f9", fontSize: 14, outline: "none" }} />
          {error && <div style={{ color: "#f87171", fontSize: 13 }}>{error}</div>}
          <button type="submit" disabled={busy}
            style={{ padding: 10, borderRadius: 8, border: "none", background: "#2563eb", color: "#fff", fontWeight: 600, fontSize: 14, cursor: "pointer", opacity: busy ? 0.6 : 1 }}>
            {busy ? "Signing in…" : "Sign In"}
          </button>
        </form>
      </div>
    </div>
  );
}
