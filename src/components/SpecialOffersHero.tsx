"use client";

import { useState, useRef } from "react";
import Link from "next/link";
import GamingImage from "./GamingImage";
import { formatKokoInstallment } from "@/utils/currency";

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

function ChevronLeft() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M15 18l-6-6 6-6" />
    </svg>
  );
}

function ChevronRight() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M9 18l6-6-6-6" />
    </svg>
  );
}

const VISIBLE = 3; // cards visible at once

export default function SpecialOffersHero({ specials, rate }: Props) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [sliderStart, setSliderStart] = useState(0);
  const trackRef = useRef<HTMLDivElement>(null);

  if (!specials || specials.length === 0) return null;

  const featured = specials[activeIndex];

  // All specials except the active one for the slider
  const sliderItems = specials.filter((_, i) => i !== activeIndex);
  const maxStart = Math.max(0, sliderItems.length - VISIBLE);

  function slidePrev() {
    setSliderStart(s => Math.max(0, s - 1));
  }
  function slideNext() {
    setSliderStart(s => Math.min(maxStart, s + 1));
  }

  const visibleSlides = sliderItems.slice(sliderStart, sliderStart + VISIBLE);

  return (
    <section className="max-w-7xl mx-auto px-4 pt-10 pb-8 relative z-10">
      <div className="grid grid-cols-1 lg:grid-cols-[5fr_7fr] gap-8 lg:gap-10 items-start">

        {/* ── LEFT: Hero Copy ─────────────────────────────────────────── */}
        <div className="flex flex-col justify-center py-4 lg:py-8">

          {/* Live badge */}
          <div className="inline-flex items-center gap-2 self-start mb-7">
            <span
              className="flex items-center gap-2 px-3 py-1.5 rounded-full text-[11px] font-bold uppercase tracking-[0.14em] text-white"
              style={{ background: "#E8192C" }}
            >
              <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
              LIVE NOW — STEAM SALE PRICES UPDATED
            </span>
          </div>

          {/* Headline */}
          <h1
            className="font-black uppercase leading-[0.92] tracking-tight mb-6"
            style={{ fontFamily: "var(--font-bc)", fontSize: "clamp(3rem, 6vw, 5.5rem)" }}
          >
            <span className="text-white block">BUY PC GAMES</span>
            <span className="text-white block">IN</span>
            <span style={{ color: "#E8192C" }} className="block">SRI LANKAN</span>
            <span className="text-white block">RUPEES</span>
          </h1>

          {/* Subtitle */}
          <p className="text-[#A8A8A8] text-sm sm:text-base leading-relaxed mb-8 max-w-md">
            Steam prices converted to LKR in real-time. Pay in 3 interest-free
            installments with Koko —{" "}
            <strong className="text-white font-bold">no credit card required.</strong>
          </p>

          {/* CTAs */}
          <div className="flex flex-wrap gap-3">
            <Link
              href="/shop"
              className="inline-flex items-center gap-2 px-7 py-3.5 font-black uppercase tracking-widest text-sm text-white rounded-xl transition-all hover:scale-105 active:scale-95"
              style={{ background: "#E8192C", boxShadow: "0 4px 20px rgba(232,25,44,0.35)" }}
            >
              Browse Store
            </Link>
            <Link
              href="#how-it-works"
              className="inline-flex items-center gap-2 px-7 py-3.5 font-black uppercase tracking-widest text-sm rounded-xl border transition-all hover:scale-105 active:scale-95"
              style={{ background: "rgba(255,255,255,0.06)", borderColor: "rgba(255,255,255,0.15)", color: "#FFFFFF" }}
            >
              How It Works
            </Link>
          </div>
        </div>

        {/* ── RIGHT: Featured Games ────────────────────────────────────── */}
        <div className="flex flex-col gap-3">

          {/* Large featured card */}
          <Link
            href={`/game/${featured.id}`}
            className="relative rounded-2xl overflow-hidden block group"
            style={{ aspectRatio: "16/9" }}
          >
            <GamingImage
              src={featured.large_capsule_image}
              alt={featured.name}
              fill
              sizes="(max-width: 1024px) 100vw, 58vw"
              className="object-cover transition-transform duration-700 group-hover:scale-105"
              steamId={featured.id}
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />

            <div className="absolute bottom-0 left-0 right-0 p-4 sm:p-5">
              <div className="flex items-end justify-between gap-3">
                <div className="min-w-0">
                  {featured.discount_percent > 0 && (
                    <span
                      className="inline-block px-2 py-0.5 text-[10px] font-black uppercase tracking-widest rounded mb-1.5 text-white"
                      style={{ background: "#E8192C" }}
                    >
                      -{featured.discount_percent}%
                    </span>
                  )}
                  <p className="font-black text-white text-base sm:text-lg leading-tight truncate" style={{ fontFamily: "var(--font-bc)" }}>
                    {featured.name}
                  </p>
                </div>
                <div className="shrink-0 text-right">
                  <p className="font-black text-lg sm:text-xl leading-none" style={{ color: "#FF5561", fontFamily: "var(--font-bc)" }}>
                    {formatKokoInstallment((featured.final_price / 100) * rate)}
                  </p>
                </div>
              </div>
            </div>

            <div
              className="absolute inset-0 rounded-2xl border-2 pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity"
              style={{ borderColor: "#E8192C" }}
            />
          </Link>

          {/* ── Slider row ──────────────────────────────────────────────── */}
          <div className="relative">

            {/* Prev button */}
            <button
              onClick={slidePrev}
              disabled={sliderStart === 0}
              aria-label="Previous games"
              className="absolute left-0 top-1/2 -translate-y-1/2 -translate-x-3 z-20 w-7 h-7 rounded-full flex items-center justify-center transition-all cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed"
              style={{
                background: sliderStart === 0 ? "#1A1A1A" : "#E8192C",
                border: "1px solid rgba(232,25,44,0.4)",
                color: "#FFFFFF",
                boxShadow: sliderStart === 0 ? "none" : "0 0 12px rgba(232,25,44,0.4)",
              }}
            >
              <ChevronLeft />
            </button>

            {/* Track */}
            <div ref={trackRef} className="grid grid-cols-3 gap-3 overflow-hidden">
              {visibleSlides.map((g) => {
                const realIndex = specials.indexOf(g);
                return (
                  <button
                    key={g.id}
                    onClick={() => setActiveIndex(realIndex)}
                    className="relative rounded-xl overflow-hidden group text-left cursor-pointer"
                    style={{ aspectRatio: "16/10" }}
                  >
                    <GamingImage
                      src={g.large_capsule_image}
                      alt={g.name}
                      fill
                      sizes="(max-width: 1024px) 33vw, 18vw"
                      className="object-cover transition-transform duration-500 group-hover:scale-110"
                      steamId={g.id}
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent" />

                    <div className="absolute bottom-0 left-0 right-0 p-2">
                      <p className="text-white font-black text-[11px] leading-tight line-clamp-2" style={{ fontFamily: "var(--font-bc)" }}>
                        {g.name}
                      </p>
                      <p className="font-black text-[11px] mt-0.5" style={{ color: "#FF5561", fontFamily: "var(--font-bc)" }}>
                        {formatKokoInstallment((g.final_price / 100) * rate)}
                      </p>
                    </div>

                    {/* Hover border */}
                    <div
                      className="absolute inset-0 rounded-xl border pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity"
                      style={{ borderColor: "rgba(232,25,44,0.6)" }}
                    />
                  </button>
                );
              })}
            </div>

            {/* Next button */}
            <button
              onClick={slideNext}
              disabled={sliderStart >= maxStart}
              aria-label="Next games"
              className="absolute right-0 top-1/2 -translate-y-1/2 translate-x-3 z-20 w-7 h-7 rounded-full flex items-center justify-center transition-all cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed"
              style={{
                background: sliderStart >= maxStart ? "#1A1A1A" : "#E8192C",
                border: "1px solid rgba(232,25,44,0.4)",
                color: "#FFFFFF",
                boxShadow: sliderStart >= maxStart ? "none" : "0 0 12px rgba(232,25,44,0.4)",
              }}
            >
              <ChevronRight />
            </button>

            {/* Dot indicators */}
            {sliderItems.length > VISIBLE && (
              <div className="flex items-center justify-center gap-1.5 mt-2.5">
                {Array.from({ length: maxStart + 1 }).map((_, i) => (
                  <button
                    key={i}
                    onClick={() => setSliderStart(i)}
                    className="rounded-full transition-all cursor-pointer"
                    style={{
                      width: sliderStart === i ? 16 : 6,
                      height: 6,
                      background: sliderStart === i ? "#E8192C" : "#3A3A3A",
                    }}
                    aria-label={`Go to slide ${i + 1}`}
                  />
                ))}
              </div>
            )}
          </div>

        </div>
      </div>
    </section>
  );
}
