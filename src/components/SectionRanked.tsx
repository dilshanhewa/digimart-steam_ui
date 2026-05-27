"use client";

import Link from "next/link";
import GamingImage from "./GamingImage";
import { GameItem } from "@/types/game";
import { formatLKR, formatKokoInstallment, formatKokoTotal } from "@/utils/currency";
import { getSteamHeaderUrl } from "@/utils/images";

const RANK_CFG: Record<number, { bg: string; glow: string; text: string }> = {
  1: { bg:'linear-gradient(135deg,#f59e0b,#d97706)', glow:'0 0 12px rgba(245,158,11,0.7)', text:'#000' },
  2: { bg:'linear-gradient(135deg,#94a3b8,#64748b)', glow:'0 0 10px rgba(148,163,184,0.5)', text:'#000' },
  3: { bg:'linear-gradient(135deg,#c2410c,#9a3412)', glow:'0 0 10px rgba(194,65,12,0.6)',  text:'#fff' },
};

function RankedItem({ item, rank, rate }: { item: GameItem; rank: number; rate: number }) {
  const fmt = (c: number) => formatLKR(c, rate);
  const discounted = item.price && item.price.initial !== item.price.final;
  const pct = discounted ? Math.round((1 - item.price!.final / item.price!.initial) * 100) : 0;
  const rc  = RANK_CFG[rank];

  return (
    <Link href={`/game/${item.id}`}
      className="flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-200 group"
      style={{border:'1px solid transparent'}}
      onMouseEnter={e => {
        const el = e.currentTarget as HTMLElement;
        el.style.background = 'rgba(223,37,49,0.04)';
        el.style.borderColor = 'rgba(223,37,49,0.15)';
      }}
      onMouseLeave={e => {
        const el = e.currentTarget as HTMLElement;
        el.style.background = 'transparent';
        el.style.borderColor = 'transparent';
      }}>

      {/* Rank badge */}
      <div className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0 text-xs font-black"
        style={rc
          ? { background: rc.bg, boxShadow: rc.glow, color: rc.text, fontFamily:'var(--font-bc)' }
          : { background:'rgba(223,37,49,0.08)', color:'rgba(223,37,49,0.5)', border:'1px solid rgba(223,37,49,0.15)', fontFamily:'var(--font-bc)' }}>
        {String(rank).padStart(2,'0')}
      </div>

      {/* Thumbnail */}
      <div className="relative w-16 h-7 rounded-lg overflow-hidden shrink-0" style={{background:'var(--surface-2)'}}>
        <GamingImage
          src={item.image || getSteamHeaderUrl(item.id)}
          alt={item.name} fill sizes="64px"
          className="object-cover group-hover:scale-110 transition-transform duration-300"
          steamId={item.id}
        />
      </div>

      {/* Name */}
      <div className="flex-1 flex items-center gap-2 min-w-0">
        <p className="font-extrabold line-clamp-1 transition-colors truncate"
          style={{
            fontFamily:'var(--font-barlow)',
            fontSize: 'clamp(14px, 1vw + 5px, 18px)',
            color: 'var(--text)',
          }}
          onMouseEnter={e=>(e.currentTarget as HTMLElement).style.color='var(--red)'}
          onMouseLeave={e=>(e.currentTarget as HTMLElement).style.color='var(--text)'}>
          {item.name}
        </p>
        <span className="text-[7.5px] px-1 py-0.5 rounded uppercase font-black transition-all shrink-0"
          style={{
            fontFamily: "var(--font-bc)",
            letterSpacing: "0.05em",
            background: item.source === "API" ? "rgba(223,37,49,0.1)" : "rgba(16,185,129,0.12)",
            border: item.source === "API" ? "1px solid rgba(223,37,49,0.3)" : "1px solid rgba(16,185,129,0.35)",
            color: item.source === "API" ? "var(--red)" : "#10B981",
            textShadow: item.source === "API" ? "0 0 4px rgba(223,37,49,0.4)" : "0 0 4px rgba(16,185,129,0.45)",
            boxShadow: item.source === "API" ? "0 0 8px rgba(223,37,49,0.12)" : "0 0 8px rgba(16,185,129,0.15)"
          }}>
          {item.source || "DB"}
        </span>
      </div>

      {/* Price */}
      <div className="flex flex-col items-end gap-1 shrink-0 text-right">
        <div className="flex items-center gap-1">
          {discounted && (
            <span className="font-black text-white px-1.5 py-0.5 rounded"
              style={{
                background:'var(--red)',
                fontFamily:'var(--font-bc)',
                fontSize: 'clamp(9px, 0.6vw + 5px, 12px)',
              }}>
              -{pct}%
            </span>
          )}
          {item.price ? (
            item.price.final > 0 ? (
              <span className="font-black" style={{
                fontFamily:'var(--font-bc)',
                color:'var(--red)',
                filter:'drop-shadow(0 0 5px rgba(223,37,49,0.45))',
                fontSize: 'clamp(16px, 1vw + 8px, 22px)',
              }}>
                {formatKokoInstallment((item.price.final / 100) * rate)}
              </span>
            ) : (
              <span className="font-black" style={{
                color:'var(--muted)',
                fontFamily:'var(--font-bc)',
                fontSize: 'clamp(15px, 1vw + 6px, 20px)',
              }}>FREE</span>
            )
          ) : (
            <span className="font-black" style={{
              color:'var(--muted)',
              fontFamily:'var(--font-bc)',
              fontSize: 'clamp(15px, 1vw + 6px, 20px)',
            }}>FREE</span>
          )}
        </div>
        {item.price && item.price.final > 0 && (
          <div className="flex items-center gap-1 font-extrabold uppercase tracking-wider"
            style={{
              fontFamily: 'var(--font-bc)',
              fontSize: 'clamp(10px, 0.6vw + 5px, 13px)',
            }}>
            <span style={{color:'var(--muted)'}}>PAY ONLY</span>
            <span style={{color:'var(--text)'}}>{formatKokoInstallment((item.price.final / 100) * rate)}</span>
            <span style={{color:'var(--red)'}}>TODAY</span>
          </div>
        )}
      </div>

      <span className="text-sm transition-colors" style={{color:'rgba(223,37,49,0.4)'}}
        onMouseEnter={e=>(e.currentTarget as HTMLElement).style.color='var(--red)'}
        onMouseLeave={e=>(e.currentTarget as HTMLElement).style.color='rgba(223,37,49,0.4)'}>→</span>
    </Link>
  );
}

interface Props { title: string; emoji: string; accentClass: string; items: GameItem[]; genre?: string; borderClass?: string; rate: number; }

export default function SectionRanked({ title, items, genre, rate }: Props) {
  if (!items.length) return null;
  const half  = Math.ceil(items.length / 2);
  const left  = items.slice(0, half);
  const right = items.slice(half);

  return (
    <section>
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
          <Link href={`/search?sort=topsellers`}
            className="text-xs font-black uppercase tracking-widest shrink-0 transition-opacity"
            style={{color:'var(--red)', fontFamily:'var(--font-bc)'}}
            onMouseEnter={e=>(e.currentTarget as HTMLElement).style.opacity='0.7'}
            onMouseLeave={e=>(e.currentTarget as HTMLElement).style.opacity='1'}>
            VIEW ALL →
          </Link>
        )}
      </div>

      <div className="rounded-2xl p-4" style={{
        background:'linear-gradient(160deg, #0c0c0e 0%, #080808 100%)',
        border:'1px solid var(--border)',
        borderLeft:'2px solid rgba(223,37,49,0.35)',
        boxShadow:'inset 0 1px 0 rgba(255,255,255,0.02)',
      }}>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-4 md:gap-x-6 gap-y-1">
          <div>{left.map((item,i)  => <RankedItem key={item.id} item={item} rank={i+1} rate={rate} />)}</div>
          <div>{right.map((item,i) => <RankedItem key={item.id} item={item} rank={half + i + 1} rate={rate} />)}</div>
        </div>
      </div>
    </section>
  );
}
