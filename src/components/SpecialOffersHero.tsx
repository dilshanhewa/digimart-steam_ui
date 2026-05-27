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
      className="max-w-7xl mx-auto px-4 pt-10 pb-6 relative z-10"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl md:text-3xl font-black uppercase text-white tracking-widest flex items-center gap-3" style={{ fontFamily: 'var(--font-bc)' }}>
          <span className="text-orange-500">🔥</span> FEATURED DEALS
        </h2>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        
        {/* Main Hero Card */}
        <div className="lg:col-span-8 relative rounded-[24px] overflow-hidden min-h-[460px] border shadow-2xl flex flex-col justify-end p-6 md:p-10 group"
          style={{ background: "var(--surface-1)", borderColor: "var(--border)" }}>
          <div className="absolute inset-0 z-0">
            <GamingImage src={activeGame.large_capsule_image} alt={activeGame.name} fill sizes="100vw" className="object-cover transition-transform duration-1000 group-hover:scale-105" steamId={activeGame.id} />
            <div className="absolute inset-0 bg-gradient-to-t from-[#000000] via-[#000000]/80 to-transparent" />
            <div className="absolute inset-0 bg-gradient-to-r from-[#000000] via-[#000000]/40 to-transparent" />
          </div>

          <div className="relative z-10 w-full">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 font-black text-[10px] uppercase tracking-widest rounded-md mb-4"
              style={{ background: "var(--red-dim)", border: "1px solid var(--border-red)", color: "var(--red)" }}>
              <span className="w-1.5 h-1.5 rounded-full" style={{ background: "var(--red)", animation: "cp-blink 1.2s ease-in-out infinite" }} />
              Limited Time Offer
            </div>
            
            <h3 className="text-2xl sm:text-4xl md:text-5xl lg:text-6xl font-black text-white uppercase mb-6 tracking-wide drop-shadow-lg leading-none" style={{fontFamily: 'var(--font-bc)'}}>
              {activeGame.name}
            </h3>

            <div className="flex flex-col gap-4 mb-8">
              <div className="flex items-center gap-4">
                <span className="text-white text-lg font-black px-3 py-1.5 rounded-lg tracking-wide" style={{fontFamily: 'var(--font-bc)', background: "var(--red)", boxShadow: "0 0 15px rgba(223,37,49,0.4)"}}>
                  -{activeGame.discount_percent}%
                </span>
                
                <div className="flex flex-col">
                  {activeGame.discount_percent > 0 && (
                    <span className="line-through text-gray-400 font-bold text-sm" style={{fontFamily: 'var(--font-bc)'}}>
                      {formatKokoInstallment((activeGame.original_price / 100) * rate)}
                    </span>
                  )}
                  <span className="font-black text-3xl leading-none" style={{fontFamily: 'var(--font-bc)', color: "var(--red)", filter: "drop-shadow(0 0 8px rgba(223,37,49,0.5))"}}>
                    {formatKokoInstallment((activeGame.final_price / 100) * rate)}
                  </span>
                </div>
              </div>

              {activeGame.final_price > 0 && (
                <div className="flex items-center gap-3 px-4 py-3 rounded-xl border border-white/10 bg-white/5 backdrop-blur-md w-fit">
                  <img src="/koko.png" alt="Koko Pay" className="h-6 object-contain" />
                  <div className="flex flex-col">
                    <span className="text-[10px] font-bold text-gray-300 uppercase tracking-widest">3 Interest-Free Payments</span>
                    <span className="text-xs font-black text-white uppercase tracking-wider" style={{fontFamily: 'var(--font-bc)'}}>
                      Total: <span style={{ color: "var(--red)" }}>{formatKokoTotal((activeGame.final_price / 100) * rate)}</span>
                    </span>
                  </div>
                </div>
              )}
            </div>

            <div className="flex flex-wrap gap-4">
              <Link
                href={`/game/${activeGame.id}`}
                className="font-black uppercase tracking-widest px-8 py-3.5 rounded-xl active:scale-95 text-sm text-white"
                style={{ background: "var(--red)", boxShadow: "0 0 20px rgba(223,37,49,0.3)", transition: "all 150ms ease" }}
                onMouseEnter={e => {
                  (e.currentTarget as HTMLElement).style.background = "var(--red-dark)";
                  (e.currentTarget as HTMLElement).style.transform = "translateY(-1px)";
                }}
                onMouseLeave={e => {
                  (e.currentTarget as HTMLElement).style.background = "var(--red)";
                  (e.currentTarget as HTMLElement).style.transform = "";
                }}
              >
                Get it Now
              </Link>
              <Link
                href={`/game/${activeGame.id}`}
                className="font-black uppercase tracking-widest px-8 py-3.5 rounded-xl active:scale-95 text-sm backdrop-blur-sm"
                style={{ background: "var(--surface-3)", border: "1px solid var(--border)", color: "var(--text)", transition: "all 150ms ease" }}
                onMouseEnter={e => (e.currentTarget as HTMLElement).style.borderColor = "rgba(255,255,255,0.18)"}
                onMouseLeave={e => (e.currentTarget as HTMLElement).style.borderColor = "var(--border)"}
              >
                View Details
              </Link>
            </div>
          </div>
        </div>

        {/* Rotator Sidebar */}
        <div className="lg:col-span-4 flex flex-col gap-3 relative">
          {specials.map((g, idx) => {
            const active = idx === activeIndex;
            return (
              <button
                key={g.id}
                onClick={() => { setActiveIndex(idx); setProgress(0); }}
                className={`flex-1 flex flex-col justify-center w-full text-left rounded-2xl transition-all duration-300 relative overflow-hidden group/item cursor-pointer border ${active ? 'border-[rgba(223,37,49,0.4)] bg-[#141414]' : 'border-[rgba(255,255,255,0.07)] bg-[#0e0e0e] hover:bg-[#141414]'}`}
                style={{ padding: "12px 16px" }}
              >
                <div className="flex items-center gap-4 relative z-10">
                  <div className="relative w-24 h-14 rounded-lg overflow-hidden shrink-0 bg-black">
                    <GamingImage src={g.large_capsule_image} alt={g.name} fill sizes="96px" className="object-cover transition-transform group-hover/item:scale-105" steamId={g.id} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className={`font-black truncate mb-1 text-sm ${active ? 'text-white' : 'text-gray-400'}`} style={{fontFamily: 'var(--font-bc)'}}>
                      {g.name}
                    </p>
                    <div className="flex items-center gap-2">
                      <span className="text-white font-black px-1.5 py-0.5 rounded text-[10px]" style={{ fontFamily: "var(--font-bc)", background: "var(--red)" }}>
                        -{g.discount_percent}%
                      </span>
                      <span className="font-black text-sm" style={{ fontFamily: "var(--font-bc)", color: "var(--red)" }}>
                        {formatKokoInstallment((g.final_price / 100) * rate)}
                      </span>
                    </div>
                  </div>
                </div>
                
                {/* Progress bar overlay */}
                {active && (
                  <div className="absolute bottom-0 left-0 h-1 transition-all duration-75" style={{ width: `${progress}%`, background: "var(--red)", boxShadow: "0 0 10px rgba(223,37,49,0.7)" }} />
                )}
              </button>
            );
          })}
        </div>

      </div>
    </section>
  );
}
