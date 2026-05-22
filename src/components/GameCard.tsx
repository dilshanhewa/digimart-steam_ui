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
}

export default function GameCard({ id, name, image, price, metascore, rate }: Props) {
  const fmt = (c: number) => formatLKR(c, rate);
  const discounted = price && price.initial !== price.final;
  const pct = discounted ? Math.round((1 - price!.final / price!.initial) * 100) : 0;
  const sysId = String(id).slice(-3).padStart(3, '0');

  return (
    <Link
      href={`/game/${id}`}
      className="card-epic group block relative"
      onMouseEnter={e => {
        const el = e.currentTarget as HTMLElement;
        el.style.borderColor = 'rgba(244,255,0,0.6)';
        el.style.transform = 'translateY(-5px) scale(1.015)';
        el.style.boxShadow = '0 0 0 1px rgba(244,255,0,0.2), 0 0 20px rgba(244,255,0,0.12), 0 0 50px rgba(244,255,0,0.04), 0 16px 40px rgba(0,0,0,0.8)';
        // Show corner brackets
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
        {/* Bottom gradient */}
        <div className="absolute inset-0"
          style={{background: 'linear-gradient(to top, #0e0e10 0%, rgba(14,14,16,0.2) 50%, transparent 100%)'}} />

        {/* Discount badge */}
        {discounted && (
          <div className="absolute top-2 right-2 z-10">
            <span className="block text-black text-xs font-black px-2 py-0.5 rounded uppercase tracking-wide"
              style={{
                background: '#f4ff00',
                fontFamily: 'var(--font-bc)',
              }}>
              -{pct}%
            </span>
          </div>
        )}

        {/* Metacritic */}
        {metascore && parseInt(metascore) >= 75 && (
          <span className="absolute top-2 left-2 z-10 text-xs font-black px-1.5 py-0.5 rounded"
            style={{
              background: parseInt(metascore) >= 85 ? 'linear-gradient(135deg,#16a34a,#15803d)' : 'linear-gradient(135deg,#d97706,#b45309)',
              color: '#fff',
              fontFamily: 'var(--font-bc)',
              boxShadow: parseInt(metascore) >= 85 ? '0 0 8px rgba(22,163,74,0.5)' : '0 0 8px rgba(217,119,6,0.5)',
            }}>
            {metascore}
          </span>
        )}
      </div>

      {/* Body */}
      <div className="p-4 relative z-10 space-y-2">
        {/* SYS label top-right */}
        <div style={{position:'absolute',top:8,right:12,fontSize:10,color:'rgba(244,255,0,0.25)',fontFamily:'var(--font-bc)',letterSpacing:'0.1em'}}>
          SYS :: {sysId}
        </div>

        <p className="text-white font-extrabold line-clamp-2 leading-snug tracking-wide pr-10"
          style={{
            fontFamily: 'var(--font-barlow)',
            fontSize: 'clamp(17px, 1.3vw + 10px, 22px)',
          }}>
          {name}
        </p>

        {price ? (
          <div className="w-full" style={{ width: '100%' }}>
            {price.final > 0 ? (
              <div className="space-y-2.5 w-full" style={{ width: '100%' }}>
                {/* Main installment price today */}
                <div className="flex items-baseline gap-2 flex-wrap w-full" style={{ width: '100%' }}>
                  {discounted && (
                    <span className="line-through font-bold animate-fade-in" style={{
                      color: 'rgba(255,255,255,0.45)',
                      fontFamily: 'var(--font-bc)',
                      fontSize: 'clamp(15px, 0.9vw + 8px, 18px)',
                    }}>
                      {formatKokoInstallment((price.initial / 100) * rate)}
                    </span>
                  )}
                  <span className="font-black text-[#f4ff00]" style={{
                    fontFamily: 'var(--font-bc)',
                    filter: 'drop-shadow(0 0 8px rgba(244,255,0,0.55))',
                    fontSize: 'clamp(24px, 1.8vw + 12px, 32px)',
                  }}>
                    {formatKokoInstallment((price.final / 100) * rate)}
                  </span>
                  <span className="font-black uppercase tracking-wider text-[#c084fc] px-1.5 py-0.5 rounded bg-purple-500/15 border border-purple-500/30 shadow-[0_0_8px_rgba(168,85,247,0.2)]"
                    style={{
                      fontFamily: 'var(--font-bc)',
                      fontSize: 'clamp(12px, 0.6vw + 6px, 14px)',
                    }}>
                    TODAY
                  </span>
                </div>
                {/* Secondary breakdown & branding */}
                <div className="flex items-center gap-1.5 text-gray-100 w-full font-extrabold animate-fade-in"
                  style={{
                    width: '100%',
                    fontSize: 'clamp(15px, 0.9vw + 8px, 18px)',
                  }}>
                  <span>3 installments with</span>
                  <img src="/koko.png" alt="Koko" className="object-contain shrink-0 opacity-100" style={{ height: 'clamp(18px, 0.8vw + 10px, 22px)' }} />
                </div>
                {/* Full contract total */}
                <div className="text-gray-200 font-extrabold uppercase tracking-wider"
                  style={{
                    fontFamily: 'var(--font-barlow)',
                    fontSize: 'clamp(14px, 0.9vw + 7px, 16px)',
                  }}>
                  Total: {formatKokoTotal((price.final / 100) * rate)}
                </div>
              </div>
            ) : (
              <span className="font-black text-[#f4ff00]" style={{
                fontFamily: 'var(--font-bc)',
                filter: 'drop-shadow(0 0 8px rgba(244,255,0,0.5))',
                fontSize: 'clamp(20px, 1.6vw + 10px, 26px)',
              }}>
                {fmt(price.final)}
              </span>
            )}
          </div>
        ) : (
          <span className="font-black uppercase tracking-wider text-[#00c8ff]" style={{
            fontFamily: 'var(--font-bc)',
            fontSize: 'clamp(14px, 1vw + 6px, 17px)',
          }}>
            FREE TO PLAY
          </span>
        )}
      </div>
    </Link>
  );
}
