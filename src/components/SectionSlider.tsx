"use client";

import { useRef } from "react";
import Link from "next/link";
import GamingImage from "./GamingImage";
import { GameItem } from "@/types/game";
import { formatLKR, formatKokoInstallment, formatKokoTotal } from "@/utils/currency";
import { getSteamHeaderUrl } from "@/utils/images";

function SliderCard({ id, name, image, price, rate, source }: GameItem & { rate: number }) {
  const fmt = (c: number) => formatLKR(c, rate);
  const discounted = price && price.initial !== price.final;
  const pct = discounted ? Math.round((1 - price!.final / price!.initial) * 100) : 0;

  return (
    <Link
      href={`/game/${id}`}
      className="card-epic group flex-none w-[75vw] sm:w-[260px] md:w-[calc((100%-2*12px)/3)] lg:w-[calc((100%-3*12px)/4)] block relative"
      onMouseEnter={e => {
        const el = e.currentTarget as HTMLElement;
        el.style.borderColor = 'rgba(244,255,0,0.6)';
        el.style.transform = 'translateY(-5px) scale(1.02)';
        el.style.boxShadow = '0 0 0 1px rgba(244,255,0,0.2), 0 0 20px rgba(244,255,0,0.12), 0 16px 30px rgba(0,0,0,0.8)';
        const tl = el.querySelector<HTMLElement>('.cp-card-tl');
        const br = el.querySelector<HTMLElement>('.cp-card-br');
        if (tl) tl.style.opacity = '1';
        if (br) br.style.opacity = '1';
      }}
      onMouseLeave={e => {
        const el = e.currentTarget as HTMLElement;
        el.style.borderColor = 'rgba(255,255,255,0.06)';
        el.style.transform = '';
        el.style.boxShadow = '';
        const tl = el.querySelector<HTMLElement>('.cp-card-tl');
        const br = el.querySelector<HTMLElement>('.cp-card-br');
        if (tl) tl.style.opacity = '0.4';
        if (br) br.style.opacity = '0.4';
      }}
    >
      {/* Corner brackets */}
      <div className="cp-card-tl" style={{position:'absolute',top:6,left:6,width:10,height:10,pointerEvents:'none',zIndex:20,opacity:0.4,transition:'opacity 0.25s'}}>
        <div style={{position:'absolute',top:0,left:0,width:'100%',height:1.5,background:'#f4ff00'}} />
        <div style={{position:'absolute',top:0,left:0,width:1.5,height:'100%',background:'#f4ff00'}} />
      </div>
      <div className="cp-card-br" style={{position:'absolute',bottom:6,right:6,width:10,height:10,pointerEvents:'none',zIndex:20,opacity:0.4,transition:'opacity 0.25s'}}>
        <div style={{position:'absolute',bottom:0,right:0,width:'100%',height:1.5,background:'#f4ff00'}} />
        <div style={{position:'absolute',bottom:0,right:0,width:1.5,height:'100%',background:'#f4ff00'}} />
      </div>

      <div className="relative w-full aspect-[460/215] overflow-hidden">
        <GamingImage
          src={image || getSteamHeaderUrl(id)}
          alt={name}
          fill
          sizes="(max-width: 640px) 75vw, (max-width: 1024px) 33vw, 25vw"
          className="object-cover group-hover:scale-110 transition-transform duration-500"
          steamId={id}
        />
        <div className="absolute inset-0"
          style={{background:'linear-gradient(to top, #0e0e10 0%, rgba(14,14,16,0.1) 60%, transparent 100%)'}} />
        {discounted && (
          <div className="absolute top-2 right-2 z-10">
            <span className="text-black text-xs font-black px-1.5 py-0.5 rounded uppercase block"
              style={{background:'#f4ff00', fontFamily:'var(--font-bc)'}}>
              -{pct}%
            </span>
          </div>
        )}
      </div>

      {/* Body */}
      <div className="p-4 relative z-10 space-y-2">
        {/* Telemetry Source Tag */}
        <div style={{ position: "absolute", top: 8, right: 12 }}>
          <span className="text-[8px] px-1 py-0.5 rounded uppercase font-black transition-all"
            style={{
              fontFamily: "var(--font-bc)",
              letterSpacing: "0.05em",
              background: source === "API" ? "rgba(249,115,22,0.12)" : "rgba(16,185,129,0.12)",
              border: source === "API" ? "1px solid rgba(249,115,22,0.35)" : "1px solid rgba(16,185,129,0.35)",
              color: source === "API" ? "#F97316" : "#10B981",
              textShadow: source === "API" ? "0 0 4px rgba(249,115,22,0.45)" : "0 0 4px rgba(16,185,129,0.45)",
              boxShadow: source === "API" ? "0 0 8px rgba(249,115,22,0.15)" : "0 0 8px rgba(16,185,129,0.15)"
            }}>
            {source || "DB"}
          </span>
        </div>

        <p className="text-white font-extrabold line-clamp-1 mb-1.5 tracking-wide pr-10"
          style={{
            fontFamily: 'var(--font-barlow)',
            fontSize: 'clamp(13px, 0.8vw + 10px, 18px)',
          }}>{name}</p>
        {price ? (
          <div className="w-full" style={{ width: '100%' }}>
            {price.final > 0 ? (
              <div className="space-y-2 w-full" style={{ width: '100%' }}>
                {/* Main installment price today */}
                <div className="flex items-baseline gap-2 flex-wrap w-full" style={{ width: '100%' }}>
                  {discounted && (
                    <span className="line-through font-bold animate-fade-in" style={{
                      color: 'rgba(255,255,255,0.45)',
                      fontFamily: 'var(--font-bc)',
                      fontSize: 'clamp(11px, 0.6vw + 8px, 15px)',
                    }}>
                      {formatKokoInstallment((price.initial / 100) * rate)}
                    </span>
                  )}
                  <span className="font-black text-[#f4ff00]" style={{
                    fontFamily: 'var(--font-bc)',
                    filter: 'drop-shadow(0 0 8px rgba(244,255,0,0.55))',
                    fontSize: 'clamp(16px, 1.2vw + 12px, 26px)',
                  }}>
                    {formatKokoInstallment((price.final / 100) * rate)}
                  </span>
                  <span className="font-black uppercase tracking-wider text-[#c084fc] px-1.5 py-0.5 rounded bg-purple-500/15 border border-purple-500/30 shadow-[0_0_8px_rgba(168,85,247,0.2)]"
                    style={{
                      fontFamily: 'var(--font-bc)',
                      fontSize: 'clamp(9px, 0.4vw + 6px, 12px)',
                    }}>
                    TODAY
                  </span>
                </div>
                {/* Secondary breakdown & branding */}
                <div className="flex flex-wrap items-center gap-1 text-gray-100 w-full font-extrabold animate-fade-in"
                  style={{
                    width: '100%',
                    fontSize: 'clamp(10px, 0.5vw + 7px, 13px)',
                  }}>
                  <span>3 installments with</span>
                  <img src="/koko.png" alt="Koko" className="object-contain shrink-0 opacity-100" style={{ height: 'clamp(12px, 0.5vw + 8px, 16px)' }} />
                </div>
                {/* Full contract total */}
                <div className="text-gray-400 font-bold uppercase tracking-wider"
                  style={{
                    fontFamily: 'var(--font-barlow)',
                    fontSize: 'clamp(10px, 0.5vw + 7px, 13px)',
                  }}>
                  Total: {formatKokoTotal((price.final / 100) * rate)}
                </div>
              </div>
            ) : (
              <span className="font-black text-[#f4ff00]" style={{
                fontFamily: 'var(--font-bc)',
                filter: 'drop-shadow(0 0 8px rgba(244,255,0,0.5))',
                fontSize: 'clamp(15px, 1.2vw + 8px, 20px)',
              }}>
                {fmt(price.final)}
              </span>
            )}
          </div>
        ) : (
          <span className="font-black uppercase tracking-wider text-[#00c8ff]" style={{
            fontFamily: 'var(--font-bc)',
            fontSize: 'clamp(12px, 0.8vw + 6px, 15px)',
          }}>
            FREE
          </span>
        )}
      </div>
    </Link>
  );
}

interface Props {
  title: string;
  emoji: string;
  accentClass: string;
  borderClass?: string;
  items: GameItem[];
  genre?: string;
  rate: number;
}

export default function SectionSlider({ title, items, genre, rate }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const scroll = (d: "left" | "right") => {
    if (ref.current) {
      const scrollAmount = ref.current.clientWidth;
      ref.current.scrollBy({ left: d === "right" ? scrollAmount : -scrollAmount, behavior: "smooth" });
    }
  };

  if (!items.length) return null;

  return (
    <section>
      {/* Header */}
      <div className="flex items-center gap-4 mb-5">
        <div className="relative w-0.5 h-6 rounded-full shrink-0">
          <div className="absolute inset-0 rounded-full" style={{background:'linear-gradient(180deg,#f4ff00,rgba(244,255,0,0.2))'}} />
          <div className="absolute inset-0 rounded-full blur-sm" style={{background:'#f4ff00',opacity:0.5}} />
        </div>
        <h2 className="text-xl md:text-2xl font-black uppercase tracking-[0.06em]" style={{fontFamily:'var(--font-bc)'}}>
          <span style={{color:'rgba(244,255,0,0.5)'}}>// </span>
          <span className="text-white">{title}</span>
        </h2>
        <div style={{flex:1,height:1,background:'linear-gradient(90deg,rgba(244,255,0,0.4),rgba(0,200,255,0.15),transparent)'}} />
        {genre && (
          <Link href={`/search?genre=${genre}`}
            className="text-xs font-black uppercase tracking-widest shrink-0 transition-colors"
            style={{color:'#f4ff00', fontFamily:'var(--font-bc)'}}
            onMouseEnter={e=>(e.currentTarget as HTMLElement).style.opacity='0.7'}
            onMouseLeave={e=>(e.currentTarget as HTMLElement).style.opacity='1'}>
            VIEW ALL →
          </Link>
        )}
      </div>

      {/* Track */}
      <div className="relative rounded-2xl p-4 group/slider" style={{
        background: 'linear-gradient(160deg, #0c0c0e, #080809)',
        border: '1px solid rgba(244,255,0,0.08)',
        borderLeft: '2px solid rgba(244,255,0,0.4)',
        boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.02)',
      }}>
        {/* Arrows */}
        {(['left','right'] as const).map(dir => (
          <button key={dir} onClick={() => scroll(dir)}
            className={`absolute ${dir==='left'?'left-2':'right-2'} top-1/2 -translate-y-1/2 z-20 w-9 h-9 rounded-xl flex items-center justify-center text-lg font-black transition-all duration-300 opacity-0 group-hover/slider:opacity-100 hover:scale-110`}
            style={{
              background: 'rgba(7,7,9,0.9)',
              border: '1px solid rgba(244,255,0,0.25)',
              color: '#f4ff00',
              backdropFilter: 'blur(10px)',
            }}
            aria-label={`Scroll ${dir}`}
            onMouseEnter={e => {
              const el = e.currentTarget;
              el.style.borderColor = 'rgba(244,255,0,0.7)';
              el.style.boxShadow = '0 0 15px rgba(244,255,0,0.4), 0 0 30px rgba(244,255,0,0.15)';
              el.style.background = '#f4ff00';
              el.style.color = '#000';
            }}
            onMouseLeave={e => {
              const el = e.currentTarget;
              el.style.borderColor = 'rgba(244,255,0,0.25)';
              el.style.boxShadow = 'none';
              el.style.background = 'rgba(7,7,9,0.9)';
              el.style.color = '#f4ff00';
            }}>
            {dir==='left' ? '‹' : '›'}
          </button>
        ))}
        {/* Cards row */}
        <div ref={ref} className="flex gap-3 overflow-x-auto scrollbar-hide scroll-smooth pb-1">
          {items.filter((g, i, arr) => arr.findIndex(x => x.id === g.id) === i).map(g => <SliderCard key={g.id} {...g} rate={rate} />)}
        </div>
      </div>
    </section>
  );
}
