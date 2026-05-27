"use client";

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
        el.style.borderColor = 'rgba(223,37,49,0.5)';
        el.style.transform = 'translateY(-4px)';
        el.style.boxShadow = '0 16px 40px rgba(0,0,0,0.6)';
        const tl = el.querySelector<HTMLElement>('.cp-card-tl');
        const br = el.querySelector<HTMLElement>('.cp-card-br');
        if (tl) tl.style.opacity = '1';
        if (br) br.style.opacity = '1';
      }}
      onMouseLeave={e => {
        const el = e.currentTarget as HTMLElement;
        el.style.borderColor = '';
        el.style.transform = '';
        el.style.boxShadow = '';
        const tl = el.querySelector<HTMLElement>('.cp-card-tl');
        const br = el.querySelector<HTMLElement>('.cp-card-br');
        if (tl) tl.style.opacity = '0.35';
        if (br) br.style.opacity = '0.35';
      }}
    >
      {/* Corner brackets */}
      <div className="cp-card-tl" style={{position:'absolute',top:6,left:6,width:10,height:10,pointerEvents:'none',zIndex:20,opacity:0.35,transition:'opacity 0.25s'}}>
        <div style={{position:'absolute',top:0,left:0,width:'100%',height:1.5,background:'var(--red)'}} />
        <div style={{position:'absolute',top:0,left:0,width:1.5,height:'100%',background:'var(--red)'}} />
      </div>
      <div className="cp-card-br" style={{position:'absolute',bottom:6,right:6,width:10,height:10,pointerEvents:'none',zIndex:20,opacity:0.35,transition:'opacity 0.25s'}}>
        <div style={{position:'absolute',bottom:0,right:0,width:'100%',height:1.5,background:'var(--red)'}} />
        <div style={{position:'absolute',bottom:0,right:0,width:1.5,height:'100%',background:'var(--red)'}} />
      </div>

      <div className="relative w-full aspect-[460/215] overflow-hidden">
        <GamingImage
          src={image || getSteamHeaderUrl(id)}
          alt={name}
          fill
          sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 20vw"
          className="object-cover group-hover:scale-110 transition-transform duration-500"
          steamId={id}
        />
        <div className="absolute inset-0"
          style={{background:'linear-gradient(to top, #0e0e0e 0%, rgba(14,14,14,0.1) 60%, transparent 100%)'}} />
        {discounted && (
          <div className="absolute top-2 right-2 z-10">
            <span className="text-white text-xs font-black px-1.5 py-0.5 rounded uppercase block"
              style={{background:'var(--red)', fontFamily:'var(--font-bc)'}}>
              -{pct}%
            </span>
          </div>
        )}
      </div>

      {/* Body */}
      <div className="p-4 relative z-10 space-y-2">
        {/* Source badge */}
        <div style={{ position: "absolute", top: 8, right: 12 }}>
          <span className="text-[8px] px-1 py-0.5 rounded uppercase font-black transition-all"
            style={{
              fontFamily: "var(--font-bc)",
              letterSpacing: "0.05em",
              background: source === "API" ? "rgba(223,37,49,0.1)" : "rgba(16,185,129,0.12)",
              border: source === "API" ? "1px solid rgba(223,37,49,0.3)" : "1px solid rgba(16,185,129,0.35)",
              color: source === "API" ? "var(--red)" : "#10B981",
              textShadow: source === "API" ? "0 0 4px rgba(223,37,49,0.4)" : "0 0 4px rgba(16,185,129,0.45)",
              boxShadow: source === "API" ? "0 0 8px rgba(223,37,49,0.12)" : "0 0 8px rgba(16,185,129,0.15)"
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
          <div className="w-full">
            {price.final > 0 ? (
              <div className="space-y-2 w-full">
                <div className="flex items-baseline gap-2 flex-wrap w-full">
                  {discounted && (
                    <span className="line-through font-bold" style={{
                      color: 'rgba(255,255,255,0.45)',
                      fontFamily: 'var(--font-bc)',
                      fontSize: 'clamp(11px, 0.6vw + 8px, 15px)',
                    }}>
                      {formatKokoInstallment((price.initial / 100) * rate)}
                    </span>
                  )}
                  <span className="font-black" style={{
                    color: 'var(--red)',
                    fontFamily: 'var(--font-bc)',
                    filter: 'drop-shadow(0 0 8px rgba(223,37,49,0.5))',
                    fontSize: 'clamp(16px, 1.2vw + 12px, 26px)',
                  }}>
                    {formatKokoInstallment((price.final / 100) * rate)}
                  </span>
                  <span className="font-black uppercase tracking-wider px-1.5 py-0.5 rounded"
                    style={{
                      fontFamily: 'var(--font-bc)',
                      fontSize: 'clamp(9px, 0.4vw + 6px, 12px)',
                      background: 'var(--surface-3)',
                      border: '1px solid var(--border)',
                      color: 'var(--muted)',
                    }}>
                    TODAY
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-1 text-gray-100 w-full font-extrabold"
                  style={{ fontSize: 'clamp(10px, 0.5vw + 7px, 13px)' }}>
                  <span>3 installments with</span>
                  <img src="/koko.png" alt="Koko" className="object-contain shrink-0" style={{ height: 'clamp(12px, 0.5vw + 8px, 16px)' }} />
                </div>
                <div className="font-bold uppercase tracking-wider"
                  style={{
                    fontFamily: 'var(--font-barlow)',
                    fontSize: 'clamp(10px, 0.5vw + 7px, 13px)',
                    color: 'var(--muted)',
                  }}>
                  Total: {formatKokoTotal((price.final / 100) * rate)}
                </div>
              </div>
            ) : (
              <span className="font-black" style={{
                color: 'var(--red)',
                fontFamily: 'var(--font-bc)',
                filter: 'drop-shadow(0 0 8px rgba(223,37,49,0.5))',
                fontSize: 'clamp(15px, 1.2vw + 8px, 20px)',
              }}>
                {fmt(price.final)}
              </span>
            )}
          </div>
        ) : (
          <span className="font-black uppercase tracking-wider" style={{
            color: 'var(--muted)',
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
  if (!items.length) return null;

  return (
    <section>
      {/* Header */}
      <div className="flex items-center gap-4 mb-5">
        <div className="relative w-0.5 h-6 rounded-full shrink-0">
          <div className="absolute inset-0 rounded-full" style={{background:'linear-gradient(180deg, var(--red), rgba(223,37,49,0.2))'}} />
          <div className="absolute inset-0 rounded-full blur-sm" style={{background:'var(--red)', opacity:0.5}} />
        </div>
        <h2 className="text-xl md:text-2xl font-black uppercase tracking-[0.06em]" style={{fontFamily:'var(--font-bc)'}}>
          <span style={{color:'rgba(223,37,49,0.5)'}}>// </span>
          <span style={{color:'var(--text)'}}>{title}</span>
        </h2>
        <div style={{flex:1, height:1, background:'linear-gradient(90deg, rgba(223,37,49,0.4), rgba(223,37,49,0.1), transparent)'}} />
        {genre && (
          <Link href={`/search?genre=${genre}`}
            className="text-xs font-black uppercase tracking-widest shrink-0 transition-opacity"
            style={{color:'var(--red)', fontFamily:'var(--font-bc)'}}
            onMouseEnter={e=>(e.currentTarget as HTMLElement).style.opacity='0.7'}
            onMouseLeave={e=>(e.currentTarget as HTMLElement).style.opacity='1'}>
            VIEW ALL →
          </Link>
        )}
      </div>

      {/* Grid */}
      <div className="rounded-2xl p-4" style={{
        background: 'linear-gradient(160deg, #0c0c0e, #080808)',
        border: '1px solid var(--border)',
        borderLeft: '2px solid rgba(223,37,49,0.35)',
        boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.02)',
      }}>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 gap-4">
          {items.filter((g, i, arr) => arr.findIndex(x => x.id === g.id) === i).map(g => (
            <SliderCard key={g.id} {...g} rate={rate} />
          ))}
        </div>
      </div>
    </section>
  );
}
