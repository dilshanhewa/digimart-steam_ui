"use client";

import Link from "next/link";
import GamingImage from "./GamingImage";
import { formatLKR, formatKokoInstallment, formatKokoTotal } from "@/utils/currency";
import { getSteamHeaderUrl } from "@/utils/images";

interface Props {
  id: number;
  name: string;
  image: string;
  price?: { initial: number; final: number; currency: string };
  metascore?: string;
  rate: number;
  source?: "DB" | "API";
}

export default function GameCard({ id, name, image, price, metascore, rate, source }: Props) {
  const fmt = (c: number) => formatLKR(c, rate);
  const discounted = price && price.initial !== price.final;
  const pct = discounted ? Math.round((1 - price!.final / price!.initial) * 100) : 0;
  const sysId = String(id).slice(-3).padStart(3, "0");

  return (
    <Link
      href={`/game/${id}`}
      className={`card-epic group block relative cursor-pointer${discounted ? " card-premium" : ""}`}
    >
      {/* Corner brackets — orange, CSS-driven hover opacity */}
      <div className="cp-card-tl" style={{ position: "absolute", top: 6, left: 6, width: 10, height: 10, pointerEvents: "none", zIndex: 20 }}>
        <div style={{ position: "absolute", top: 0, left: 0, width: "100%", height: 1.5, background: "#E8192C" }} />
        <div style={{ position: "absolute", top: 0, left: 0, width: 1.5, height: "100%", background: "#E8192C" }} />
      </div>
      <div className="cp-card-br" style={{ position: "absolute", bottom: 6, right: 6, width: 10, height: 10, pointerEvents: "none", zIndex: 20 }}>
        <div style={{ position: "absolute", bottom: 0, right: 0, width: "100%", height: 1.5, background: "#E8192C" }} />
        <div style={{ position: "absolute", bottom: 0, right: 0, width: 1.5, height: "100%", background: "#E8192C" }} />
      </div>

      {/* Image */}
      <div className="relative aspect-[460/215] overflow-hidden">
        <GamingImage
          src={image || getSteamHeaderUrl(id)}
          alt={name}
          fill
          sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 16vw"
          className="object-cover group-hover:scale-110 transition-transform duration-500"
          steamId={id}
        />
        {/* Bottom gradient fades into card surface */}
        <div className="absolute inset-0"
          style={{ background: "linear-gradient(to top, #111111 0%, rgba(17,17,17,0.3) 50%, transparent 100%)" }} />

        {/* Discount badge — angled tag, flush right */}
        {discounted && (
          <div className="absolute top-3 right-0 z-10">
            <div
              className="flex items-center text-white font-black uppercase pl-3 pr-2.5 py-1"
              style={{
                background: "#E8192C",
                fontFamily: "var(--font-bc)",
                fontSize: 12,
                letterSpacing: "0.06em",
                clipPath: "polygon(10% 0%, 100% 0%, 100% 100%, 0% 100%)",
                boxShadow: "0 2px 12px rgba(232,25,44,0.55)",
              }}
            >
              -{pct}%
            </div>
          </div>
        )}

        {/* Metacritic score */}
        {metascore && parseInt(metascore) >= 75 && (
          <span
            className="absolute top-2 left-2 z-10 text-xs font-black px-1.5 py-0.5 rounded"
            style={{
              background: parseInt(metascore) >= 85
                ? "linear-gradient(135deg,#3A3A3A,#2A2A2A)"
                : "linear-gradient(135deg,#E8192C,#C4112A)",
              color: "#fff",
              fontFamily: "var(--font-bc)",
              boxShadow: parseInt(metascore) >= 85
                ? "0 0 8px rgba(168,168,168,0.3)"
                : "0 0 8px rgba(232,25,44,0.4)",
            }}
          >
            {metascore}
          </span>
        )}
      </div>

      {/* Card body */}
      <div className="p-4 relative z-10 space-y-2">
        {/* SYS ID label & DB/API telemetry badge */}
        <div className="flex items-center gap-1.5" style={{ position: "absolute", top: 8, right: 12, fontSize: 10, fontFamily: "var(--font-bc)", letterSpacing: "0.1em" }}>
          <span style={{ color: "rgba(168,168,168,0.35)" }}>SYS::{sysId}</span>
          <span className="text-[9px] px-1 py-0.5 rounded uppercase font-black tracking-normal transition-all"
            style={{
              background: source === "API" ? "rgba(232,25,44,0.12)" : "rgba(168,168,168,0.12)",
              border: source === "API" ? "1px solid rgba(232,25,44,0.35)" : "1px solid rgba(168,168,168,0.35)",
              color: source === "API" ? "#E8192C" : "#A8A8A8",
              textShadow: source === "API" ? "0 0 4px rgba(232,25,44,0.45)" : "0 0 4px rgba(168,168,168,0.45)",
              boxShadow: source === "API" ? "0 0 8px rgba(232,25,44,0.15)" : "0 0 8px rgba(168,168,168,0.15)"
            }}>
            {source || "DB"}
          </span>
        </div>

        <p
          className="text-white font-extrabold line-clamp-2 leading-snug tracking-wide pr-10"
          style={{ fontFamily: "var(--font-bc)", fontSize: "clamp(13px, 0.8vw + 10px, 18px)" }}
        >
          {name}
        </p>

        {price ? (
          <div className="w-full">
            {price.final > 0 ? (
              <div className="space-y-2 w-full">
                {/* Installment price row */}
                <div className="flex items-baseline gap-2 flex-wrap w-full">
                  {discounted && (
                    <span className="line-through font-bold" style={{
                      color: "rgba(255,255,255,0.45)",
                      fontFamily: "var(--font-bc)",
                      fontSize: "clamp(11px, 0.6vw + 8px, 15px)",
                    }}>
                      {formatKokoInstallment((price.initial / 100) * rate)}
                    </span>
                  )}
                  <span className="font-black" style={{
                    color: "#E8192C",
                    fontFamily: "var(--font-bc)",
                    filter: "drop-shadow(0 0 8px rgba(232,25,44,0.55))",
                    fontSize: "clamp(16px, 1.2vw + 12px, 26px)",
                  }}>
                    {formatKokoInstallment((price.final / 100) * rate)}
                  </span>
                  <span
                    className="font-black uppercase tracking-wider text-gray-300 px-1.5 py-0.5 rounded bg-white/5 border border-white/10"
                    style={{ fontFamily: "var(--font-bc)", fontSize: "clamp(9px, 0.4vw + 6px, 12px)" }}
                  >
                    TODAY
                  </span>
                </div>

                {/* Koko BNPL branding */}
                <div className="flex flex-wrap items-center gap-1 text-gray-100 w-full font-extrabold"
                  style={{ fontSize: "clamp(10px, 0.5vw + 7px, 13px)" }}>
                  <span>3 installments with</span>
                  <img src="/koko.png" alt="Koko" className="object-contain shrink-0" style={{ height: "clamp(12px, 0.5vw + 8px, 16px)" }} />
                </div>

                {/* Contract total */}
                <div className="text-gray-400 font-bold uppercase tracking-wider"
                  style={{ fontFamily: "var(--font-barlow)", fontSize: "clamp(10px, 0.5vw + 7px, 13px)" }}>
                  Total: {formatKokoTotal((price.final / 100) * rate)}
                </div>
              </div>
            ) : (
              <span className="font-black" style={{
                color: "#E8192C",
                fontFamily: "var(--font-bc)",
                filter: "drop-shadow(0 0 8px rgba(232,25,44,0.5))",
                fontSize: "clamp(15px, 1.2vw + 8px, 20px)",
              }}>
                {fmt(price.final)}
              </span>
            )}
          </div>
        ) : (
          <span className="font-black uppercase tracking-wider" style={{
            color: "#A8A8A8",
            fontFamily: "var(--font-bc)",
            fontSize: "clamp(12px, 0.8vw + 6px, 15px)",
          }}>
            FREE TO PLAY
          </span>
        )}
      </div>
    </Link>
  );
}
