import React from "react";

/* ── High-Fidelity Cyberpunk Card Skeleton ──────────────────────────────── */
export function GameCardSkeleton({ index }: { index: number }) {
  // Stagger delays based on grid position for a fluid wave effect
  const delayStyle = {
    animationDelay: `${index * 80}ms`,
  };

  return (
    <div
      className="relative rounded-xl overflow-hidden border border-white/[0.04] bg-gradient-to-b from-[#0e0e1a] to-[#07070c]"
      style={{
        boxShadow: "0 4px 20px rgba(0,0,0,0.5)",
        ...delayStyle
      }}
    >
      {/* Corner bracket TL */}
      <div className="absolute top-2 left-2 w-3.5 h-3.5 pointer-events-none opacity-20">
        <div className="absolute top-0 left-0 w-full h-[1px] bg-[#f4ff00]" />
        <div className="absolute top-0 left-0 w-[1px] h-full bg-[#f4ff00]" />
      </div>
      
      {/* Corner bracket BR */}
      <div className="absolute bottom-2 right-2 w-3.5 h-3.5 pointer-events-none opacity-20">
        <div className="absolute bottom-0 right-0 w-full h-[1px] bg-[#00c8ff]" />
        <div className="absolute bottom-0 right-0 w-[1px] h-full bg-[#00c8ff]" />
      </div>

      {/* Main Image Box Skeleton with Diagonal Scanline Sweep */}
      <div className="relative aspect-[460/215] overflow-hidden bg-white/[0.02] border-b border-white/[0.03]">
        {/* Sweep Shimmer Shimmer */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background: "linear-gradient(90deg, transparent, rgba(244, 255, 0, 0.04) 35%, rgba(0, 200, 255, 0.04) 50%, transparent 65%)",
            animation: "gv-shimmer 2s infinite ease-in-out",
            ...delayStyle
          }}
        />
        {/* Scanning Line overlay */}
        <div
          className="absolute inset-x-0 h-[1.5px] bg-[#f4ff00]/15 opacity-40 blur-[0.5px]"
          style={{
            animation: "scan 4s infinite linear",
            ...delayStyle
          }}
        />
      </div>

      {/* Title & Price Details area */}
      <div className="p-4 space-y-3 relative z-10">
        {/* Title bar (pulsing) */}
        <div className="space-y-1.5">
          <div
            className="h-4 rounded bg-white/[0.05] animate-pulse"
            style={{ width: "85%", ...delayStyle }}
          />
          <div
            className="h-3 rounded bg-white/[0.03] animate-pulse"
            style={{ width: "45%", ...delayStyle }}
          />
        </div>

        {/* Pricing structure & Koko gateway info */}
        <div className="pt-2 border-t border-white/[0.03] space-y-2">
          {/* Main installment price & TODAY badge placeholder */}
          <div className="flex items-baseline gap-2">
            <div
              className="h-3.5 rounded bg-white/[0.04] animate-pulse"
              style={{ width: "25%", ...delayStyle }}
            />
            <div
              className="h-7 rounded bg-[#f4ff00]/5 animate-pulse border border-[#f4ff00]/10"
              style={{ width: "35%", ...delayStyle }}
            />
            <div
              className="h-4 rounded bg-[#c084fc]/5 animate-pulse border border-[#c084fc]/10"
              style={{ width: "20%", ...delayStyle }}
            />
          </div>

          {/* Slashed installments text placeholder */}
          <div
            className="h-3 rounded bg-white/[0.02] animate-pulse"
            style={{ width: "60%", ...delayStyle }}
          />

          {/* Contract total cost placeholder */}
          <div
            className="h-3 rounded bg-white/[0.03] animate-pulse"
            style={{ width: "50%", ...delayStyle }}
          />
        </div>
      </div>
    </div>
  );
}

/* ── Full Page Skeleton Layout ─────────────────────────────────────────── */
export default function ShopSkeleton() {
  return (
    <div style={{ minHeight: "calc(100vh - 60px)", backgroundColor: "#030305" }}>
      
      {/* ── Search header skeleton ── */}
      <div style={{ background: "linear-gradient(180deg,rgba(124,58,237,0.04),transparent)", borderBottom: "1px solid rgba(124,58,237,0.06)" }}>
        <div className="max-w-7xl mx-auto px-5 py-5">
          <div className="flex gap-3">
            {/* Input box */}
            <div className="flex-1 h-[54px] rounded-xl bg-gradient-to-r from-[#0e0e1c] to-[#08080f] border border-white/[0.04] flex items-center px-4">
              <span className="text-gray-700 mr-3 animate-pulse">🔍</span>
              <div className="h-4 rounded bg-white/[0.03] animate-pulse" style={{ width: "20%" }} />
            </div>
            {/* Mobile filter button */}
            <div className="lg:hidden w-[100px] h-[54px] rounded-xl bg-white/[0.03] border border-white/[0.04] animate-pulse" />
          </div>
        </div>
      </div>

      {/* ── Body Layout: sidebar + results ── */}
      <div className="max-w-7xl mx-auto px-5 py-6 flex gap-6">
        
        {/* ════ SIDEBAR SKELETON (Hidden on mobile, static on desktop) ════ */}
        <aside className="hidden lg:block shrink-0 w-[268px] space-y-6">
          <div className="rounded-2xl border border-white/[0.04] bg-gradient-to-b from-[#0a0a18] to-[#080810] p-4 space-y-6">
            
            {/* Sort Filterbox Skeleton */}
            <div className="space-y-3">
              <div className="h-4 rounded bg-white/[0.06] animate-pulse" style={{ width: "40%" }} />
              <div className="space-y-2">
                {Array.from({ length: 4 }).map((_, i) => (
                  <div key={i} className="flex items-center gap-2">
                    <div className="w-3.5 h-3.5 rounded-full bg-white/[0.03] animate-pulse" />
                    <div className="h-3 rounded bg-white/[0.04] animate-pulse" style={{ width: `${40 + i * 10}%` }} />
                  </div>
                ))}
              </div>
            </div>

            {/* Price Filterbox Skeleton */}
            <div className="space-y-3 pt-4 border-t border-white/[0.04]">
              <div className="h-4 rounded bg-white/[0.06] animate-pulse" style={{ width: "30%" }} />
              <div className="grid grid-cols-3 gap-1.5">
                {Array.from({ length: 5 }).map((_, i) => (
                  <div key={i} className="h-8 rounded-xl bg-white/[0.03] animate-pulse border border-white/[0.04]" />
                ))}
              </div>
            </div>

            {/* Platform Filterbox Skeleton */}
            <div className="space-y-3 pt-4 border-t border-white/[0.04]">
              <div className="h-4 rounded bg-white/[0.06] animate-pulse" style={{ width: "50%" }} />
              <div className="space-y-2">
                {Array.from({ length: 3 }).map((_, i) => (
                  <div key={i} className="flex items-center gap-2">
                    <div className="w-3.5 h-3.5 rounded bg-white/[0.03] animate-pulse" />
                    <div className="h-3 rounded bg-white/[0.04] animate-pulse" style={{ width: "35%" }} />
                  </div>
                ))}
              </div>
            </div>
            
          </div>
        </aside>

        {/* ════ RESULTS COLUMN SKELETON ════ */}
        <main className="flex-1 min-w-0">
          {/* Results total / stats */}
          <div className="h-4 rounded bg-white/[0.04] animate-pulse mb-6" style={{ width: "20%" }} />

          {/* Game Cards Grid (Staggered Cyberpunk Cards) */}
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {Array.from({ length: 12 }).map((_, i) => (
              <GameCardSkeleton key={i} index={i} />
            ))}
          </div>
        </main>

      </div>
    </div>
  );
}
