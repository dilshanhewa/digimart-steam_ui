"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/utils/supabase";
import Link from "next/link";

export default function AuthCallbackPage() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const run = async () => {
      try {
        const code = new URL(window.location.href).searchParams.get("code");
        if (!code) {
          setError("No authentication code found in the URL.");
          return;
        }
        const { error: exchangeError } = await supabase.auth.exchangeCodeForSession(code);
        if (exchangeError) {
          setError(exchangeError.message);
          return;
        }
        router.replace("/account");
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : "An unexpected error occurred.");
      }
    };
    run();
  }, [router]);

  if (error) {
    return (
      <div style={{ minHeight: "100vh", backgroundColor: "#070709", display: "flex", alignItems: "center", justifyContent: "center", padding: "1rem" }}>
        <div style={{
          background: "linear-gradient(160deg,#0d0d10,#080809)",
          border: "1px solid rgba(239,68,68,0.3)",
          borderRadius: 20,
          padding: "2rem",
          maxWidth: 420,
          width: "100%",
          position: "relative",
          overflow: "hidden",
          textAlign: "center",
        }}>
          <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: 2, background: "linear-gradient(90deg,transparent,#ef4444,transparent)" }} />
          <span style={{ color: "rgba(223,37,49,0.2)", fontFamily: "var(--font-bc)", position: "absolute", top: 12, left: 12, fontSize: 10 }}>◤</span>
          <span style={{ color: "rgba(223,37,49,0.2)", fontFamily: "var(--font-bc)", position: "absolute", top: 12, right: 12, fontSize: 10 }}>◥</span>
          <div style={{ marginBottom: "1rem", fontSize: "2rem" }}>⚠️</div>
          <p style={{ fontFamily: "var(--font-bc)", fontWeight: 900, color: "#ef4444", fontSize: "0.85rem", letterSpacing: "0.1em", textTransform: "uppercase", marginBottom: "0.75rem" }}>
            AUTHENTICATION FAILURE
          </p>
          <p style={{ color: "rgba(255,255,255,0.4)", fontSize: "0.75rem", marginBottom: "1.5rem", fontFamily: "var(--font-barlow)" }}>
            {error}
          </p>
          <Link href="/"
            style={{
              display: "inline-block",
              background: "#df2531",
              color: "#000",
              fontFamily: "var(--font-bc)",
              fontWeight: 900,
              fontSize: "0.75rem",
              letterSpacing: "0.1em",
              textTransform: "uppercase",
              padding: "0.75rem 2rem",
              borderRadius: 12,
              textDecoration: "none",
            }}>
            BACK TO HOME
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div style={{ minHeight: "100vh", backgroundColor: "#070709", display: "flex", alignItems: "center", justifyContent: "center" }}>
      <div style={{
        background: "linear-gradient(160deg,#0d0d10,#080809)",
        border: "1px solid rgba(223,37,49,0.15)",
        borderRadius: 20,
        padding: "2.5rem",
        maxWidth: 380,
        width: "100%",
        position: "relative",
        overflow: "hidden",
        textAlign: "center",
      }}>
        <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: 2, background: "linear-gradient(90deg,transparent,#df2531 35%,#00c8ff 65%,transparent)" }} />
        <span style={{ color: "rgba(223,37,49,0.2)", fontFamily: "var(--font-bc)", position: "absolute", top: 12, left: 12, fontSize: 10 }}>◤</span>
        <span style={{ color: "rgba(223,37,49,0.2)", fontFamily: "var(--font-bc)", position: "absolute", top: 12, right: 12, fontSize: 10 }}>◥</span>
        <span style={{ color: "rgba(223,37,49,0.2)", fontFamily: "var(--font-bc)", position: "absolute", bottom: 12, left: 12, fontSize: 10 }}>◣</span>
        <span style={{ color: "rgba(223,37,49,0.2)", fontFamily: "var(--font-bc)", position: "absolute", bottom: 12, right: 12, fontSize: 10 }}>◢</span>

        {/* Spinner */}
        <div style={{ position: "relative", width: 56, height: 56, margin: "0 auto 1.5rem" }}>
          <div style={{
            position: "absolute", inset: 0, borderRadius: "50%",
            border: "1px dashed rgba(0,200,255,0.4)",
            animation: "spin 2s linear infinite",
          }} />
          <div style={{
            position: "absolute", inset: 6, borderRadius: "50%",
            border: "1px solid rgba(223,37,49,0.2)",
          }} />
          <div style={{
            position: "absolute", inset: "50%", transform: "translate(-50%,-50%)",
            width: 8, height: 8, borderRadius: "50%",
            background: "#df2531",
            filter: "blur(2px)",
            animation: "pulse 1s ease-in-out infinite",
          }} />
        </div>

        <p style={{
          fontFamily: "var(--font-bc)",
          fontWeight: 900,
          color: "#df2531",
          fontSize: "1rem",
          letterSpacing: "0.18em",
          textTransform: "uppercase",
          marginBottom: "0.5rem",
        }}>
          AUTHENTICATING...
        </p>
        <p style={{ color: "rgba(255,255,255,0.3)", fontSize: "0.7rem", fontFamily: "var(--font-bc)", letterSpacing: "0.1em" }}>
          VALIDATING SECURE SESSION TOKEN
        </p>

        <div style={{
          marginTop: "1.5rem",
          display: "flex",
          gap: 4,
          justifyContent: "center",
        }}>
          {[0, 1, 2].map(i => (
            <span key={i} style={{
              display: "inline-block",
              width: 4, height: 4,
              borderRadius: "50%",
              background: "#df2531",
              animation: `bounce 1s ease-in-out ${i * 0.15}s infinite`,
            }} />
          ))}
        </div>

        <style>{`
          @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
          @keyframes pulse { 0%,100% { opacity: 0.6; } 50% { opacity: 1; } }
          @keyframes bounce { 0%,100% { transform: translateY(0); } 50% { transform: translateY(-6px); } }
        `}</style>
      </div>
    </div>
  );
}
