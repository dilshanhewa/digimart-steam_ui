"use client";

import { useEffect, useState, useRef } from "react";
import Link from "next/link";
import GamingImage from "./GamingImage";
import { formatKokoInstallment, formatKokoTotal } from "@/utils/currency";

export interface FeaturedItem {
  id: number;
  name: string;
  discounted: boolean;
  discount_percent: number;
  original_price: number;
  final_price: number;
  currency: string;
  large_capsule_image: string;
}

interface Props {
  specials: FeaturedItem[];
  rate: number;
}

export default function SpecialOffersHero({ specials, rate }: Props) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [hovered, setHovered]         = useState(false);
  const [progress, setProgress]       = useState(0);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const activeGame = specials[activeIndex];

  const SLIDE_DURATION = 8000;
  const TICK_RATE = 50;

  useEffect(() => {
    if (!specials.length) return;
    if (hovered) { if (timerRef.current) clearInterval(timerRef.current); return; }

    const totalSteps = SLIDE_DURATION / TICK_RATE;
    let stepCount = (progress / 100) * totalSteps;

    timerRef.current = setInterval(() => {
      stepCount += 1;
      const nextProgress = (stepCount / totalSteps) * 100;
      setProgress(nextProgress);
      if (stepCount >= totalSteps) {
        setProgress(0);
        setActiveIndex(prev => (prev + 1) % specials.length);
      }
    }, TICK_RATE);

    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [activeIndex, hovered, progress, specials.length]);

  if (!specials || specials.length === 0) return null;

  return (
    <section
      className="relative overflow-hidden group/hero"
      style={{ minHeight: 560, backgroundColor: "#0F0F23" }}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      {/* Background: blurred game art */}
      <div className="absolute inset-0 select-none pointer-events-none" style={{ zIndex: 0 }}>
        <div className="absolute inset-0 transition-all duration-1000 ease-out scale-105">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={activeGame.large_capsule_image}
            alt=""
            aria-hidden
            className="w-full h-full object-cover filter blur-[2px] saturate-[1.4]"
            style={{ opacity: 0.7 }}
          />
        </div>
      </div>

      {/* Directional overlay — heavier on the left for text readability */}
      <div className="absolute inset-0" style={{
        background: "linear-gradient(105deg, rgba(15,15,35,0.88) 0%, rgba(15,15,35,0.55) 50%, rgba(15,15,35,0.15) 100%)",
        zIndex: 1,
      }} />

      {/* Indigo grid lines */}
      <div className="absolute inset-0 pointer-events-none" style={{
        backgroundImage: "linear-gradient(rgba(79,70,229,0.04) 1px,transparent 1px),linear-gradient(90deg,rgba(79,70,229,0.04) 1px,transparent 1px)",
        backgroundSize: "60px 60px",
        zIndex: 2,
      }} />

      {/* Ambient orbs */}
      <div className="absolute pointer-events-none transition-all duration-1000" style={{
        top: "-15%", left: "25%",
        width: 650, height: 450,
        background: "radial-gradient(circle, rgba(79,70,229,0.12) 0%, transparent 70%)",
        filter: "blur(60px)",
        animation: "float 8s ease-in-out infinite",
        zIndex: 3,
      }} />
      <div className="absolute pointer-events-none transition-all duration-1000" style={{
        bottom: "-10%", right: "10%",
        width: 500, height: 350,
        background: "radial-gradient(circle, rgba(249,115,22,0.07) 0%, transparent 70%)",
        filter: "blur(50px)",
        animation: "float 6s ease-in-out infinite reverse",
        zIndex: 3,
      }} />

      {/* ── Main content ────────────────────────────────────────────────── */}
      <div className="relative z-10 max-w-7xl mx-auto px-6 md:px-10 py-12 md:py-16 grid lg:grid-cols-[1fr_360px] gap-10 items-center">

        {/* LEFT: Active game details */}
        <div className="flex flex-col justify-center min-w-0">

          {/* Live deal tag */}
          <div className="flex items-center">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full mb-6" style={{
              background: "rgba(79,70,229,0.12)",
              border: "1px solid rgba(79,70,229,0.35)",
              backdropFilter: "blur(10px)",
            }}>
              <span className="w-2 h-2 rounded-full" style={{
                background: "#F97316",
                boxShadow: "0 0 10px #F97316, 0 0 20px rgba(249,115,22,0.6)",
                animation: "glow-pulse 2s ease-in-out infinite",
              }} />
              <span className="text-[10px] font-black uppercase tracking-[0.18em]" style={{
                color: "rgba(249,115,22,0.95)",
                fontFamily: "var(--font-bc)",
              }}>
                // TOP SPECIAL DEALS
              </span>
            </div>
          </div>

          {/* Game title — H1 spec: Righteous, uppercase, large */}
          <h1 className="font-black leading-[0.95] tracking-tight mb-5 transition-all duration-500 ease-out uppercase" style={{
            fontFamily: "var(--font-bc)",
            fontSize: "clamp(2.6rem, 5.5vw, 4.2rem)",
            background: "linear-gradient(120deg, #ffffff 0%, #818CF8 45%, #F97316 100%)",
            WebkitBackgroundClip: "text",
            WebkitTextFillColor: "transparent",
            backgroundClip: "text",
          }}>
            {activeGame.name}
          </h1>

          {/* Pricing */}
          <div className="flex flex-wrap items-center gap-4 mb-8">
            <span className="text-white text-base font-black px-4 py-2 rounded-xl block tracking-wide" style={{
              background: "#F97316",
              border: "3px solid #C2410C",
              boxShadow: "0 4px 0 #9A3412, 0 0 20px rgba(249,115,22,0.3)",
              fontFamily: "var(--font-bc)",
              transform: "rotate(-1deg)",
            }}>
              -{activeGame.discount_percent}% OFF
            </span>

            <div className="flex flex-col gap-3.5 w-full">
              <div className="flex items-baseline gap-3 flex-wrap">
                {activeGame.discount_percent > 0 && (
                  <span className="line-through font-bold" style={{
                    fontFamily: "var(--font-bc)",
                    color: "rgba(255,255,255,0.45)",
                    fontSize: "clamp(22px, 1.5vw + 8px, 28px)",
                  }}>
                    {formatKokoInstallment((activeGame.original_price / 100) * rate)}
                  </span>
                )}
                <span className="font-black transition-all duration-300" style={{
                  fontFamily: "var(--font-bc)",
                  color: "#F97316",
                  filter: "drop-shadow(0 0 15px rgba(249,115,22,0.6))",
                  fontSize: "clamp(44px, 5vw + 12px, 72px)",
                }}>
                  {formatKokoInstallment((activeGame.final_price / 100) * rate)}
                </span>
                <span className="font-black uppercase tracking-widest text-[#c084fc]" style={{
                  fontFamily: "var(--font-bc)",
                  fontSize: "clamp(14px, 0.8vw + 6px, 18px)",
                }}>
                  TODAY
                </span>
              </div>

              {activeGame.final_price > 0 && (
                <div className="flex items-center gap-4 px-5 py-4 rounded-2xl border w-fit" style={{
                  background: "linear-gradient(135deg, rgba(79,70,229,0.18) 0%, rgba(129,140,248,0.06) 100%)",
                  borderColor: "rgba(79,70,229,0.4)",
                  boxShadow: "0 12px 40px rgba(0,0,0,0.5)",
                }}>
                  <img src="/koko.png" alt="Koko Pay" className="object-contain" style={{ height: "clamp(24px, 1vw + 12px, 32px)" }} />
                  <div className="space-y-1">
                    <p className="font-black text-gray-100 uppercase tracking-wide" style={{ fontSize: "clamp(16px, 1vw + 8px, 18px)" }}>
                      3 Interest-Free Installments
                    </p>
                    <p className="font-black uppercase tracking-wider text-gray-200" style={{ fontFamily: "var(--font-barlow)", fontSize: "clamp(14px, 0.9vw + 6px, 16px)" }}>
                      Total: <span className="font-black" style={{ color: "#F97316" }}>{formatKokoTotal((activeGame.final_price / 100) * rate)}</span>
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* CTAs — Battle Pass style */}
          <div className="flex flex-wrap gap-3.5 mb-10">
            <Link href={`/game/${activeGame.id}`} className="btn-epic px-9 py-4 text-sm rounded-xl">
              GET IT NOW →
            </Link>
            <Link href={`/game/${activeGame.id}`} className="btn-cp-outline flex items-center gap-2 px-7 py-4 text-sm rounded-xl">
              VIEW DETAILS
            </Link>
          </div>

          {/* Stats bar */}
          <div className="flex items-center gap-0">
            {([
              { val: "LIMITED", label: "AVAILABILITY", color: "#F97316" },
              { val: "INSTANT", label: "DELIVERY",     color: "#818CF8" },
              { val: "🇱🇰 LK",  label: "STORE PRICING", color: "#f59e0b" },
            ] as const).map((s, i) => (
              <div key={s.label} className="flex items-center">
                {i > 0 && <div className="w-px h-8 mx-5" style={{ background: "rgba(79,70,229,0.2)" }} />}
                <div>
                  <p className="font-black text-sm" style={{ fontFamily: "var(--font-bc)", color: s.color }}>{s.val}</p>
                  <p className="text-[10px] font-bold uppercase tracking-widest text-gray-600" style={{ fontFamily: "var(--font-bc)" }}>{s.label}</p>
                </div>
              </div>
            ))}
          </div>

        </div>

        {/* RIGHT: HUD carousel sidebar */}
        <div className="hidden lg:flex flex-col gap-3">
          <div className="flex items-center justify-between mb-1 px-1">
            <span className="text-[10px] font-black tracking-widest text-gray-500 uppercase" style={{ fontFamily: "var(--font-bc)" }}>
              /// DEAL ROTATOR
            </span>
            <span className="text-[10px] text-gray-600 font-bold">
              {String(activeIndex + 1).padStart(2, "0")} / {String(specials.length).padStart(2, "0")}
            </span>
          </div>

          <div className="flex flex-col gap-2.5">
            {specials.map((g, idx) => {
              const active = idx === activeIndex;
              return (
                <button
                  key={g.id}
                  onClick={() => { setActiveIndex(idx); setProgress(0); }}
                  className="w-full text-left rounded-xl transition-all duration-300 relative overflow-hidden group/item cursor-pointer"
                  style={{
                    background: active
                      ? "linear-gradient(90deg, rgba(79,70,229,0.15) 0%, rgba(30,27,75,0.5) 100%)"
                      : "rgba(30,27,75,0.35)",
                    border: active ? "1px solid rgba(249,115,22,0.45)" : "1px solid rgba(79,70,229,0.15)",
                    padding: "12px 14px",
                    minHeight: 44,
                  }}
                >
                  <div className="flex items-center gap-3 relative z-10">
                    <div className="relative w-16 h-8 rounded-lg overflow-hidden shrink-0" style={{ background: "#0F0F23" }}>
                      <GamingImage
                        src={g.large_capsule_image}
                        alt={g.name}
                        fill
                        sizes="64px"
                        className="object-cover transition-transform group-hover/item:scale-105"
                        steamId={g.id}
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-extrabold truncate transition-colors mb-1.5" style={{
                        fontFamily: "var(--font-barlow)",
                        fontSize: "clamp(16px, 1.1vw + 6px, 18px)",
                        color: active ? "#fff" : "rgba(255,255,255,0.85)",
                      }}>
                        {g.name}
                      </p>
                      <div className="flex items-center gap-2.5">
                        <span className="text-white font-black px-2 py-0.5 rounded-full bg-[#F97316] leading-none text-[11px]"
                          style={{ fontFamily: "var(--font-bc)", border: "1px solid #C2410C" }}>
                          -{g.discount_percent}%
                        </span>
                        <span className="font-black" style={{ color: "#F97316", fontFamily: "var(--font-bc)", fontSize: "clamp(15px, 0.8vw + 8px, 17px)" }}>
                          {formatKokoInstallment((g.final_price / 100) * rate)}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Progress bar */}
                  {active && (
                    <div className="absolute bottom-0 left-0 h-[2px] transition-all duration-75" style={{
                      width: `${progress}%`,
                      background: "#F97316",
                      boxShadow: "0 0 8px rgba(249,115,22,0.8)",
                    }} />
                  )}
                </button>
              );
            })}
          </div>
        </div>

      </div>

      {/* Mobile dot indicators */}
      <div className="lg:hidden flex justify-center items-center gap-1.5 pb-8 z-10 relative">
        {specials.map((_, idx) => (
          <button
            key={idx}
            onClick={() => { setActiveIndex(idx); setProgress(0); }}
            className="group flex items-center justify-center p-3 cursor-pointer"
            aria-label={`Go to slide ${idx + 1}`}
            style={{ minHeight: 44, minWidth: 44 }}
          >
            <span className="w-10 h-2 rounded-full transition-all duration-300" style={{
              background: idx === activeIndex ? "#F97316" : "rgba(255,255,255,0.2)",
              boxShadow: idx === activeIndex ? "0 0 10px rgba(249,115,22,0.8)" : "none",
              transform: idx === activeIndex ? "scaleY(1.2)" : "scaleY(1)",
            }} />
          </button>
        ))}
      </div>

      {/* Sawtooth bottom edge */}
      <div className="absolute bottom-0 left-0 right-0 h-6 z-20" style={{
        background: "#0F0F23",
        clipPath: "polygon(0% 100%, 1.25% 0%, 2.5% 100%, 3.75% 0%, 5% 100%, 6.25% 0%, 7.5% 100%, 8.75% 0%, 10% 100%, 11.25% 0%, 12.5% 100%, 13.75% 0%, 15% 100%, 16.25% 0%, 17.5% 100%, 18.75% 0%, 20% 100%, 22.5% 0%, 25% 100%, 27.5% 0%, 30% 100%, 32.5% 0%, 35% 100%, 37.5% 0%, 40% 100%, 42.5% 0%, 45% 100%, 47.5% 0%, 50% 100%, 52.5% 0%, 55% 100%, 57.5% 0%, 60% 100%, 62.5% 0%, 65% 100%, 67.5% 0%, 70% 100%, 72.5% 0%, 75% 100%, 77.5% 0%, 80% 100%, 82.5% 0%, 85% 100%, 87.5% 0%, 90% 100%, 91.25% 0%, 92.5% 100%, 93.75% 0%, 95% 100%, 96.25% 0%, 97.5% 100%, 98.75% 0%, 100% 100%)",
      }} />
      <div className="absolute bottom-0 left-0 right-0 h-20 pointer-events-none z-10"
        style={{ background: "linear-gradient(to bottom, transparent, #0F0F23)" }} />
    </section>
  );
}
