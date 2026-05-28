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
      className="card-epic group block relative"
      onMouseEnter={e => {
        const el = e.currentTarget as HTMLElement;
        el.style.borderColor = 'rgba(232,25,44,0.6)';
        el.style.transform = 'translateY(-3px) scale(1.01)';
        el.style.boxShadow = '0 0 0 1px rgba(232,25,44,0.2), 0 0 20px rgba(232,25,44,0.12), 0 12px 24px rgba(0,0,0,0.8)';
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
        <div style={{position:'absolute',top:0,left:0,width:'100%',height:1.5,background:'#E8192C'}} />
        <div style={{position:'absolute',top:0,left:0,width:1.5,height:'100%',background:'#E8192C'}} />
      </div>
      <div className="cp-card-br" style={{position:'absolute',bottom:6,right:6,width:10,height:10,pointerEvents:'none',zIndex:20,opacity:0.4,transition:'opacity 0.25s'}}>
        <div style={{position:'absolute',bottom:0,right:0,width:'100%',height:1.5,background:'#E8192C'}} />
        <div style={{position:'absolute',bottom:0,right:0,width:1.5,height:'100%',background:'#E8192C'}} />
      </div>

      <div className="relative w-full aspect-[460/215] overflow-hidden">
        <GamingImage
          src={image || getSteamHeaderUrl(id)}
          alt={name}
          fill
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
          className="object-cover group-hover:scale-110 transition-transform duration-500"
          steamId={id}
        />
        <div className="absolute inset-0"
          style={{background:'linear-gradient(to top, #111111 0%, rgba(17,17,17,0.1) 60%, transparent 100%)'}} />
        {discounted && (
          <div className="absolute top-2 right-0 z-10">
            <div className="text-white font-black uppercase pl-2.5 pr-2 py-0.5"
              style={{
                background: '#E8192C',
                fontFamily: 'var(--font-bc)',
                fontSize: 11,
                letterSpacing: '0.06em',
                clipPath: 'polygon(12% 0%, 100% 0%, 100% 100%, 0% 100%)',
                boxShadow: '0 2px 10px rgba(232,25,44,0.5)',
              }}>
              -{pct}%
            </div>
          </div>
        )}
      </div>

      {/* Body */}
      <div className="p-4 relative z-10 space-y-2">
        <div style={{ position: "absolute", top: 8, right: 12 }}>
          <span className="text-[8px] px-1 py-0.5 rounded uppercase font-black transition-all"
            style={{
              fontFamily: "var(--font-bc)",
              letterSpacing: "0.05em",
              background: source === "API" ? "rgba(232,25,44,0.12)" : "rgba(168,168,168,0.12)",
              border: source === "API" ? "1px solid rgba(232,25,44,0.35)" : "1px solid rgba(168,168,168,0.35)",
              color: source === "API" ? "#E8192C" : "#A8A8A8",
              textShadow: source === "API" ? "0 0 4px rgba(232,25,44,0.45)" : "0 0 4px rgba(168,168,168,0.45)",
              boxShadow: source === "API" ? "0 0 8px rgba(232,25,44,0.15)" : "0 0 8px rgba(168,168,168,0.15)"
            }}>
            {source || "DB"}
          </span>
        </div>

        <p className="text-white font-extrabold line-clamp-1 mb-1.5 tracking-wide pr-10"
          style={{ fontFamily: 'var(--font-barlow)', fontSize: 'clamp(13px, 0.8vw + 10px, 18px)' }}>
          {name}
        </p>

        {price ? (
          <div className="w-full">
            {price.final > 0 ? (
              <div className="space-y-2 w-full">
                <div className="flex items-baseline gap-2 flex-wrap w-full">
                  {discounted && (
                    <span className="line-through font-bold" style={{ color: 'rgba(255,255,255,0.45)', fontFamily: 'var(--font-bc)', fontSize: 'clamp(11px, 0.6vw + 8px, 15px)' }}>
                      {formatKokoInstallment((price.initial / 100) * rate)}
                    </span>
                  )}
                  <span className="font-black text-[#E8192C]" style={{ fontFamily: 'var(--font-bc)', filter: 'drop-shadow(0 0 8px rgba(232,25,44,0.55))', fontSize: 'clamp(16px, 1.2vw + 12px, 26px)' }}>
                    {formatKokoInstallment((price.final / 100) * rate)}
                  </span>
                  <span className="font-black uppercase tracking-wider text-[#FF5561] px-1.5 py-0.5 rounded bg-[#E8192C]/10 border border-[#E8192C]/30 shadow-[0_0_8px_rgba(232,25,44,0.2)]"
                    style={{ fontFamily: 'var(--font-bc)', fontSize: 'clamp(9px, 0.4vw + 6px, 12px)' }}>
                    TODAY
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-1 text-gray-100 w-full font-extrabold" style={{ fontSize: 'clamp(10px, 0.5vw + 7px, 13px)' }}>
                  <span>3 installments with</span>
                  <img src="/koko.png" alt="Koko" className="object-contain shrink-0" style={{ height: 'clamp(12px, 0.5vw + 8px, 16px)' }} />
                </div>
                <div className="text-gray-400 font-bold uppercase tracking-wider" style={{ fontFamily: 'var(--font-barlow)', fontSize: 'clamp(10px, 0.5vw + 7px, 13px)' }}>
                  Total: {formatKokoTotal((price.final / 100) * rate)}
                </div>
              </div>
            ) : (
              <span className="font-black text-[#E8192C]" style={{ fontFamily: 'var(--font-bc)', filter: 'drop-shadow(0 0 8px rgba(232,25,44,0.5))', fontSize: 'clamp(15px, 1.2vw + 8px, 20px)' }}>
                {fmt(price.final)}
              </span>
            )}
          </div>
        ) : (
          <span className="font-black uppercase tracking-wider text-[#FF5561]" style={{ fontFamily: 'var(--font-bc)', fontSize: 'clamp(12px, 0.8vw + 6px, 15px)' }}>
            FREE
          </span>
        )}
      </div>
    </Link>
  );
}

function ChevronUp() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M18 15l-6-6-6 6" />
    </svg>
  );
}
function ChevronDown() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M6 9l6 6 6-6" />
    </svg>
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

  const scroll = (dir: "up" | "down") => {
    if (!ref.current) return;
    const amount = ref.current.clientHeight * 0.75;
    ref.current.scrollBy({ top: dir === "down" ? amount : -amount, behavior: "smooth" });
  };

  const deduped = items.filter((g, i, arr) => arr.findIndex(x => x.id === g.id) === i);
  if (!deduped.length) return null;

  return (
    <section>
      {/* Header */}
      <div className="flex items-center gap-4 mb-5">
        <h2 className="text-xl md:text-2xl font-black uppercase tracking-[0.06em]" style={{fontFamily:'var(--font-bc)'}}>
          <span style={{color:'rgba(232,25,44,0.5)'}}>// </span>
          <span className="text-white">{title}</span>
        </h2>
        <div style={{flex:1,height:1,background:'linear-gradient(90deg,rgba(232,25,44,0.4),rgba(232,25,44,0.08),transparent)'}} />
        {genre && (
          <Link href={`/search?genre=${genre}`}
            className="text-xs font-black uppercase tracking-widest shrink-0 transition-colors"
            style={{color:'#E8192C', fontFamily:'var(--font-bc)'}}
            onMouseEnter={e=>(e.currentTarget as HTMLElement).style.opacity='0.7'}
            onMouseLeave={e=>(e.currentTarget as HTMLElement).style.opacity='1'}>
            VIEW ALL →
          </Link>
        )}
      </div>

      {/* Vertical scroll container */}
      <div className="relative group/slider" style={{
        background: '#111111',
        border: '1px solid rgba(232,25,44,0.08)',
        borderLeft: '2px solid rgba(232,25,44,0.4)',
        borderRadius: 16,
        boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.02)',
      }}>

        {/* Scroll Up */}
        <button
          onClick={() => scroll("up")}
          aria-label="Scroll up"
          className="absolute top-2 left-1/2 -translate-x-1/2 z-20 w-8 h-8 rounded-xl flex items-center justify-center transition-all duration-200 opacity-0 group-hover/slider:opacity-100 cursor-pointer"
          style={{ background: 'rgba(10,10,10,0.9)', border: '1px solid rgba(232,25,44,0.25)', color: '#E8192C', backdropFilter: 'blur(10px)' }}
          onMouseEnter={e => { const el = e.currentTarget; el.style.background = '#E8192C'; el.style.color = '#fff'; el.style.boxShadow = '0 0 12px rgba(232,25,44,0.4)'; }}
          onMouseLeave={e => { const el = e.currentTarget; el.style.background = 'rgba(10,10,10,0.9)'; el.style.color = '#E8192C'; el.style.boxShadow = 'none'; }}
        >
          <ChevronUp />
        </button>

        {/* Fade top */}
        <div className="absolute top-0 left-0 right-0 h-8 z-10 pointer-events-none rounded-t-2xl"
          style={{ background: 'linear-gradient(to bottom, #111111, transparent)' }} />

        {/* Grid track — vertical scroll */}
        <div
          ref={ref}
          className="overflow-y-auto scrollbar-hide scroll-smooth"
          style={{ maxHeight: 640, padding: '12px 12px' }}
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
            {deduped.map(g => <SliderCard key={g.id} {...g} rate={rate} />)}
          </div>
        </div>

        {/* Fade bottom */}
        <div className="absolute bottom-0 left-0 right-0 h-12 z-10 pointer-events-none rounded-b-2xl"
          style={{ background: 'linear-gradient(to top, #111111, transparent)' }} />

        {/* Scroll Down */}
        <button
          onClick={() => scroll("down")}
          aria-label="Scroll down"
          className="absolute bottom-2 left-1/2 -translate-x-1/2 z-20 w-8 h-8 rounded-xl flex items-center justify-center transition-all duration-200 opacity-0 group-hover/slider:opacity-100 cursor-pointer"
          style={{ background: 'rgba(10,10,10,0.9)', border: '1px solid rgba(232,25,44,0.25)', color: '#E8192C', backdropFilter: 'blur(10px)' }}
          onMouseEnter={e => { const el = e.currentTarget; el.style.background = '#E8192C'; el.style.color = '#fff'; el.style.boxShadow = '0 0 12px rgba(232,25,44,0.4)'; }}
          onMouseLeave={e => { const el = e.currentTarget; el.style.background = 'rgba(10,10,10,0.9)'; el.style.color = '#E8192C'; el.style.boxShadow = 'none'; }}
        >
          <ChevronDown />
        </button>
      </div>
    </section>
  );
}
