"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";

function SuccessContent() {
  const searchParams = useSearchParams();
  const orderId = searchParams.get("orderId") || searchParams.get("order_id") || "N/A";
  const trnId = searchParams.get("trnId") || searchParams.get("transaction_id") || "N/A";
  const status = (searchParams.get("status") || "SUCCESS").toUpperCase();

  const isFailed = status === "FAILURE" || status === "FAILED" || status === "CANCELLED" || status === "CANCELED";

  const CARD = {
    background: "linear-gradient(160deg,#0d0d10,#080809)",
    border: isFailed ? "1px solid rgba(239,68,68,0.25)" : "1px solid rgba(223,37,49,0.18)",
    boxShadow: isFailed ? "0 0 35px rgba(239,68,68,0.03)" : "0 0 35px rgba(223,37,49,0.03)",
    borderRadius: 24,
  } as const;

  return (
    <main className="max-w-xl mx-auto px-4 py-24 flex flex-col items-center justify-center">
      <div className="relative w-full p-8 text-center space-y-6 overflow-hidden" style={CARD}>
        {/* Top scanline accent */}
        <div 
          className="absolute top-0 left-0 right-0 h-[2px]" 
          style={{
            background: isFailed 
              ? "linear-gradient(90deg,transparent,#ef4444,transparent)" 
              : "linear-gradient(90deg,transparent,#df2531,transparent)",
          }} 
        />

        {/* Status Indicator Icon */}
        <div className="relative mx-auto w-20 h-20 flex items-center justify-center rounded-full"
          style={{
            background: isFailed ? "rgba(239,68,68,0.08)" : "rgba(223,37,49,0.06)",
            border: isFailed ? "1px solid rgba(239,68,68,0.3)" : "1px solid rgba(223,37,49,0.25)",
            boxShadow: isFailed ? "0 0 20px rgba(239,68,68,0.1)" : "0 0 20px rgba(223,37,49,0.1)",
          }}
        >
          {isFailed ? (
            <span className="text-3xl text-red-500 font-black">!</span>
          ) : (
            <span className="text-3xl text-[#df2531] font-black">✓</span>
          )}
        </div>

        {/* Heading */}
        <div className="space-y-1.5">
          <p className="text-[10px] tracking-[0.2em] font-bold text-gray-500 uppercase" style={{ fontFamily: "var(--font-bc)" }}>
            TRANSACTION GATEWAY RESOLVED
          </p>
          <h1 className="text-2xl font-black uppercase tracking-wider" 
            style={{ 
              fontFamily: "var(--font-bc)", 
              color: isFailed ? "#f87171" : "#df2531",
              textShadow: isFailed ? "0 0 8px rgba(239,68,68,0.2)" : "0 0 8px rgba(223,37,49,0.2)"
            }}
          >
            {isFailed ? "PAYMENT FAILED" : "ORDER SECURED"}
          </h1>
        </div>

        {/* Telemetry Block */}
        <div className="p-4 rounded-xl border border-white/5 bg-white/2 text-left space-y-2.5 text-xs font-semibold" style={{ fontFamily: "var(--font-barlow)" }}>
          <div className="flex justify-between items-center pb-2 border-b border-white/5">
            <span className="text-gray-400">Order ID:</span>
            <span className="text-white font-mono font-bold">#{orderId}</span>
          </div>
          <div className="flex justify-between items-center pb-2 border-b border-white/5">
            <span className="text-gray-400">Transaction ID:</span>
            <span className="text-white font-mono truncate max-w-[180px] font-bold" title={trnId}>{trnId}</span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-gray-400">Status:</span>
            <span className="font-bold px-2 py-0.5 rounded text-[10px] uppercase font-black tracking-wider" 
              style={{
                background: isFailed ? "rgba(239,68,68,0.12)" : "rgba(223,37,49,0.12)",
                border: isFailed ? "1px solid rgba(239,68,68,0.35)" : "1px solid rgba(223,37,49,0.35)",
                color: isFailed ? "#f87171" : "#df2531",
              }}
            >
              {status}
            </span>
          </div>
        </div>

        {/* Dynamic description message */}
        <p className="text-xs text-gray-400 leading-relaxed font-semibold">
          {isFailed 
            ? "Your Koko transaction was cancelled or declined. If money was deducted, our customer care team will verify it. You can try checking out again or contact support."
            : "Your payment has been logged securely! We will deliver your activation keys or premade account credentials shortly. A confirmation text has been dispatched to your phone."
          }
        </p>

        {/* Action button */}
        <div className="pt-2 flex flex-col gap-3">
          <Link
            href="/"
            className="w-full py-3.5 rounded-xl font-black uppercase tracking-widest text-xs flex items-center justify-center transition-all cursor-pointer"
            style={{
              fontFamily: "var(--font-bc)",
              background: isFailed 
                ? "linear-gradient(135deg,rgba(239,68,68,0.15),rgba(239,68,68,0.05))" 
                : "linear-gradient(135deg,#df2531,#d97706)",
              color: isFailed ? "#f87171" : "#000",
              border: isFailed ? "1px solid rgba(239,68,68,0.35)" : "none",
              boxShadow: isFailed ? "none" : "0 0 25px rgba(223,37,49,0.15)",
            }}
          >
            {isFailed ? "TRY CHANNELS AGAIN" : "PREPARE FOR BATTLE // RETURN HOME"}
          </Link>
          {isFailed && (
            <Link
              href="https://wa.me/94XXXXXXXXX" // Replace with WhatsApp number if needed
              target="_blank"
              className="w-full py-3 rounded-xl font-black uppercase tracking-widest text-[10px] flex items-center justify-center gap-1.5 transition-all cursor-pointer bg-white/5 border border-white/10 text-white hover:bg-white/10"
              style={{ fontFamily: "var(--font-bc)" }}
            >
              CONTACT MERCHANT SUPPORT via WHATSAPP
            </Link>
          )}
        </div>
      </div>
    </main>
  );
}

export default function SuccessPage() {
  return (
    <div style={{ minHeight: "100vh", backgroundColor: "#070709" }}>
      <Navbar />
      
      {/* Suspense boundary required for useSearchParams inside Next.js App Router */}
      <Suspense fallback={
        <div className="flex-1 flex flex-col items-center justify-center min-h-[60vh] text-white/40" style={{ fontFamily: "var(--font-bc)" }}>
          <div className="w-8 h-8 rounded-full border-2 border-orange-500/30 border-t-orange-500 animate-spin mb-4" />
          ESTABLISHING CONNECTION...
        </div>
      }>
        <SuccessContent />
      </Suspense>

      <Footer />
    </div>
  );
}
