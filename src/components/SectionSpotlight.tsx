"use client";

import Link from "next/link";
import GamingImage from "./GamingImage";
import { GameItem } from "@/types/game";
import { formatLKR, formatKokoInstallment, formatKokoTotal } from "@/utils/currency";
import { getSteamHeaderUrl } from "@/utils/images";

function BigCard({ item, rate }: { item: GameItem; rate: number }) {
  const fmt = (c: number) => formatLKR(c, rate);
  const discounted = item.price && item.price.initial !== item.price.final;
  const pct = discounted ? Math.round((1 - item.price!.final / item.price!.initial) * 100) : 0;

  return (
    <Link href={`/game/${item.id}`}
      className="group relative block rounded-2xl overflow-hidden h-full transition-all duration-300"
      style={{ border:'1px solid rgba(255,255,255,0.06)', minHeight:230 }}
      onMouseEnter={e => {
        const el = e.currentTarget as HTMLElement;
        el.style.borderColor='rgba(232,25,44,0.5)';
        el.style.boxShadow='0 0 0 1px rgba(232,25,44,0.2), 0 0 40px rgba(232,25,44,0.12), 0 0 80px rgba(232,25,44,0.04), 0 24px 48px rgba(0,0,0,0.8)';
        const tl = el.querySelector<HTMLElement>('.cp-big-tl');
        const br = el.querySelector<HTMLElement>('.cp-big-br');
        if (tl) tl.style.opacity = '1';
        if (br) br.style.opacity = '1';
      }}
      onMouseLeave={e => {
        const el = e.currentTarget as HTMLElement;
        el.style.borderColor='rgba(255,255,255,0.06)';
        el.style.boxShadow='none';
        const tl = el.querySelector<HTMLElement>('.cp-big-tl');
        const br = el.querySelector<HTMLElement>('.cp-big-br');
        if (tl) tl.style.opacity = '0.4';
        if (br) br.style.opacity = '0.4';
      }}>

      {/* Corner brackets */}
      <div className="cp-big-tl" style={{position:'absolute',top:8,left:8,width:14,height:14,pointerEvents:'none',zIndex:30,opacity:0.4,transition:'opacity 0.25s'}}>
        <div style={{position:'absolute',top:0,left:0,width:'100%',height:2,background:'#E8192C'}} />
        <div style={{position:'absolute',top:0,left:0,width:2,height:'100%',background:'#E8192C'}} />
      </div>
      <div className="cp-big-br" style={{position:'absolute',bottom:8,right:8,width:14,height:14,pointerEvents:'none',zIndex:30,opacity:0.4,transition:'opacity 0.25s'}}>
        <div style={{position:'absolute',bottom:0,right:0,width:'100%',height:2,background:'#E8192C'}} />
        <div style={{position:'absolute',bottom:0,right:0,width:2,height:'100%',background:'#E8192C'}} />
      </div>

      {/* BG image */}
      <div className="absolute inset-0">
        <GamingImage src={item.image || getSteamHeaderUrl(item.id)}
          alt={item.name} fill sizes="55vw"
          className="object-cover group-hover:scale-105 transition-transform duration-700"
          steamId={item.id} />
        <div className="absolute inset-0" style={{background:'linear-gradient(to top, #0A0A0A 0%, rgba(10,10,10,0.75) 40%, rgba(10,10,10,0.2) 100%)'}} />
        {/* Yellow glow bottom left on hover */}
        <div className="absolute bottom-0 left-0 w-64 h-40 rounded-full blur-[60px] opacity-0 group-hover:opacity-100 transition-opacity duration-500"
          style={{background:'radial-gradient(circle,rgba(232,25,44,0.25),transparent)'}} />
      </div>

      {/* Top bar (rarity) */}
      <div className="absolute top-0 left-0 right-0 h-[2px] z-10"
        style={{background:'linear-gradient(90deg,transparent,#E8192C 30%,#FF5561 70%,transparent)'}} />
      {/* Gloss */}
      <div className="absolute top-0 left-0 right-0 h-[40%] pointer-events-none z-10"
        style={{background:'linear-gradient(180deg,rgba(255,255,255,0.03) 0%,transparent 100%)'}} />

      {/* Badges */}
      <div className="absolute top-4 left-4 z-20 flex items-center gap-2">
        <span className="text-white text-xs font-black uppercase tracking-wider px-2.5 py-1 rounded-lg block"
          style={{background:'#E8192C', fontFamily:'var(--font-bc)'}}>
          ★ FEATURED
        </span>
        <span className="text-[10px] px-2 py-1 rounded-lg uppercase font-black transition-all block"
          style={{
            fontFamily: "var(--font-bc)",
            letterSpacing: "0.05em",
            background: item.source === "API" ? "rgba(232,25,44,0.12)" : "rgba(168,168,168,0.12)",
            border: item.source === "API" ? "1px solid rgba(232,25,44,0.4)" : "1px solid rgba(168,168,168,0.4)",
            color: item.source === "API" ? "#E8192C" : "#A8A8A8",
            textShadow: item.source === "API" ? "0 0 5px rgba(232,25,44,0.5)" : "0 0 5px rgba(168,168,168,0.5)",
            boxShadow: item.source === "API" ? "0 0 10px rgba(232,25,44,0.2)" : "0 0 10px rgba(168,168,168,0.2)"
          }}>
          {item.source || "DB"}
        </span>
      </div>
      {discounted && (
        <div className="absolute top-4 right-0 z-20">
          <div className="text-white font-black uppercase pl-3.5 pr-3 py-1.5"
            style={{
              background: '#E8192C',
              fontFamily: 'var(--font-bc)',
              fontSize: 14,
              letterSpacing: '0.06em',
              clipPath: 'polygon(10% 0%, 100% 0%, 100% 100%, 0% 100%)',
              boxShadow: '0 2px 14px rgba(232,25,44,0.6)',
            }}>
            -{pct}%
          </div>
        </div>
      )}

      {/* Bottom content */}
      <div className="absolute bottom-0 left-0 right-0 p-6 z-20 space-y-2">
        <p className="text-white font-black mb-3 line-clamp-2 leading-tight"
          style={{
            fontFamily:'var(--font-bc)',
            letterSpacing:'0.04em',
            textShadow:'0 2px 20px rgba(0,0,0,0.85)',
            fontSize: 'clamp(24px, 2.5vw + 10px, 34px)',
          }}>
          {item.name}
        </p>
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <div className="flex items-center gap-4 flex-wrap">
            {item.price ? (
              item.price.final > 0 ? (
                <div className="space-y-3.5">
                  <div className="flex items-baseline gap-2.5 flex-wrap">
                    {discounted && (
                      <span className="line-through font-bold animate-fade-in" style={{
                        color: 'rgba(255,255,255,0.45)',
                        fontFamily: 'var(--font-bc)',
                        fontSize: 'clamp(18px, 1.2vw + 10px, 22px)',
                      }}>
                        {formatKokoInstallment((item.price.initial / 100) * rate)}
                      </span>
                    )}
                    <span className="font-black text-[#E8192C]" style={{
                      fontFamily:'var(--font-bc)',
                      filter:'drop-shadow(0 0 10px rgba(232,25,44,0.55))',
                      fontSize: 'clamp(32px, 2.5vw + 12px, 44px)',
                    }}>
                      {formatKokoInstallment((item.price.final / 100) * rate)}
                    </span>
                    <span className="font-black uppercase tracking-wider text-[#FF5561] px-2 py-0.5 rounded bg-[#E8192C]/10 border border-[#E8192C]/30 shadow-[0_0_8px_rgba(232,25,44,0.2)]"
                      style={{
                        fontFamily: 'var(--font-bc)',
                        fontSize: 'clamp(13px, 0.8vw + 6px, 15px)',
                      }}>
                      TODAY
                    </span>
                  </div>
                  <div className="flex flex-col gap-2.5">
                    <div className="flex items-center gap-2 text-gray-100 font-extrabold animate-fade-in"
                      style={{
                        fontSize: 'clamp(17px, 1vw + 8px, 20px)',
                      }}>
                      <span>3 interest-free installments with</span>
                      <img src="/koko.png" alt="Koko" className="object-contain shrink-0 opacity-100" style={{ height: 'clamp(22px, 0.8vw + 10px, 26px)' }} />
                    </div>
                    <div className="text-gray-100 font-extrabold uppercase tracking-wider"
                      style={{
                        fontFamily: 'var(--font-barlow)',
                        fontSize: 'clamp(15px, 0.9vw + 8px, 18px)',
                      }}>
                      Total: {formatKokoTotal((item.price.final / 100) * rate)}
                    </div>
                  </div>
                </div>
              ) : (
                <span className="font-black text-[#FF5561]" style={{
                  fontFamily: 'var(--font-bc)',
                  fontSize: 'clamp(24px, 2vw + 10px, 32px)',
                }}>FREE</span>
              )
            ) : null}
          </div>
          <span className="font-black uppercase tracking-wider px-5 py-3 rounded-xl transition-all shrink-0"
            style={{
              background:'transparent',
              border:'1px solid rgba(232,25,44,0.5)',
              color:'#E8192C',
              fontFamily:'var(--font-bc)',
              backdropFilter:'blur(10px)',
              fontSize: 'clamp(14px, 1vw + 6px, 17px)',
            }}>
            BUY NOW →
          </span>
        </div>
      </div>
    </Link>
  );
}

function SmallCard({ item, rate }: { item: GameItem; rate: number }) {
  const fmt = (c: number) => formatLKR(c, rate);
  const discounted = item.price && item.price.initial !== item.price.final;
  const pct = discounted ? Math.round((1 - item.price!.final / item.price!.initial) * 100) : 0;

  return (
    <Link href={`/game/${item.id}`}
      className="card-epic group relative block"
      onMouseEnter={e => {
        const el = e.currentTarget as HTMLElement;
        el.style.borderColor='rgba(232,25,44,0.5)';
        el.style.transform='translateY(-4px)';
        el.style.boxShadow='0 0 20px rgba(232,25,44,0.12), 0 16px 32px rgba(0,0,0,0.7)';
        const tl = el.querySelector<HTMLElement>('.cp-sm-tl');
        const br = el.querySelector<HTMLElement>('.cp-sm-br');
        if (tl) tl.style.opacity = '1';
        if (br) br.style.opacity = '1';
      }}
      onMouseLeave={e => {
        const el = e.currentTarget as HTMLElement;
        el.style.borderColor='rgba(255,255,255,0.06)';
        el.style.transform='';
        el.style.boxShadow='';
        const tl = el.querySelector<HTMLElement>('.cp-sm-tl');
        const br = el.querySelector<HTMLElement>('.cp-sm-br');
        if (tl) tl.style.opacity = '0.4';
        if (br) br.style.opacity = '0.4';
      }}>
      {/* Corner brackets */}
      <div className="cp-sm-tl" style={{position:'absolute',top:6,left:6,width:10,height:10,pointerEvents:'none',zIndex:20,opacity:0.4,transition:'opacity 0.25s'}}>
        <div style={{position:'absolute',top:0,left:0,width:'100%',height:1.5,background:'#E8192C'}} />
        <div style={{position:'absolute',top:0,left:0,width:1.5,height:'100%',background:'#E8192C'}} />
      </div>
      <div className="cp-sm-br" style={{position:'absolute',bottom:6,right:6,width:10,height:10,pointerEvents:'none',zIndex:20,opacity:0.4,transition:'opacity 0.25s'}}>
        <div style={{position:'absolute',bottom:0,right:0,width:'100%',height:1.5,background:'#E8192C'}} />
        <div style={{position:'absolute',bottom:0,right:0,width:1.5,height:'100%',background:'#E8192C'}} />
      </div>

      <div className="relative aspect-[460/215] overflow-hidden">
        <GamingImage src={item.image || getSteamHeaderUrl(item.id)}
          alt={item.name} fill sizes="22vw"
          className="object-cover group-hover:scale-110 transition-transform duration-500"
          steamId={item.id} />
        <div className="absolute inset-0"
          style={{background:'linear-gradient(to top, #111111 0%, rgba(17,17,17,0.1) 60%, transparent 100%)'}} />
        {discounted && (
          <div className="absolute top-1.5 right-0 z-10">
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
        {/* Telemetry Source Tag */}
        <div style={{ position: "absolute", top: 8, right: 12 }}>
          <span className="text-[8px] px-1 py-0.5 rounded uppercase font-black transition-all"
            style={{
              fontFamily: "var(--font-bc)",
              letterSpacing: "0.05em",
              background: item.source === "API" ? "rgba(232,25,44,0.12)" : "rgba(168,168,168,0.12)",
              border: item.source === "API" ? "1px solid rgba(232,25,44,0.35)" : "1px solid rgba(168,168,168,0.35)",
              color: item.source === "API" ? "#E8192C" : "#A8A8A8",
              textShadow: item.source === "API" ? "0 0 4px rgba(232,25,44,0.45)" : "0 0 4px rgba(168,168,168,0.45)",
              boxShadow: item.source === "API" ? "0 0 8px rgba(232,25,44,0.15)" : "0 0 8px rgba(168,168,168,0.15)"
            }}>
            {item.source || "DB"}
          </span>
        </div>

        <p className="text-white font-extrabold line-clamp-1 mb-1.5 pr-10"
          style={{
            fontFamily:'var(--font-barlow)',
            fontSize: 'clamp(13px, 0.8vw + 10px, 18px)',
          }}>{item.name}</p>
        {item.price ? (
          <div className="w-full" style={{ width: '100%' }}>
            {item.price.final > 0 ? (
              <div className="space-y-2 w-full" style={{ width: '100%' }}>
                {/* Main installment price today */}
                <div className="flex items-baseline gap-2 flex-wrap w-full" style={{ width: '100%' }}>
                  {discounted && (
                    <span className="line-through font-bold animate-fade-in" style={{
                      color: 'rgba(255,255,255,0.45)',
                      fontFamily: 'var(--font-bc)',
                      fontSize: 'clamp(11px, 0.6vw + 8px, 15px)',
                    }}>
                      {formatKokoInstallment((item.price.initial / 100) * rate)}
                    </span>
                  )}
                  <span className="font-black text-[#E8192C]" style={{
                    fontFamily: 'var(--font-bc)',
                    filter: 'drop-shadow(0 0 8px rgba(232,25,44,0.55))',
                    fontSize: 'clamp(16px, 1.2vw + 12px, 26px)',
                  }}>
                    {formatKokoInstallment((item.price.final / 100) * rate)}
                  </span>
                  <span className="font-black uppercase tracking-wider text-[#FF5561] px-1.5 py-0.5 rounded bg-[#E8192C]/10 border border-[#E8192C]/30 shadow-[0_0_8px_rgba(232,25,44,0.2)]"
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
                  Total: {formatKokoTotal((item.price.final / 100) * rate)}
                </div>
              </div>
            ) : (
              <span className="font-black text-[#E8192C]" style={{
                fontFamily: 'var(--font-bc)',
                filter: 'drop-shadow(0 0 8px rgba(232,25,44,0.5))',
                fontSize: 'clamp(15px, 1.2vw + 8px, 20px)',
              }}>
                {fmt(item.price.final)}
              </span>
            )}
          </div>
        ) : (
          <span className="font-black uppercase tracking-wider text-[#FF5561]" style={{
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

interface Props { title: string; emoji: string; accentClass: string; items: GameItem[]; genre?: string; borderClass?: string; rate: number; }

export default function SectionSpotlight({ title, items, genre, rate }: Props) {
  if (items.length < 3) return null;
  const [featured, ...rest] = items;
  const small = rest.slice(0, 4);

  return (
    <section>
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

      <div className="grid md:grid-cols-[55%_45%] gap-3">
        <BigCard item={featured} rate={rate} />
        <div className="grid grid-cols-2 gap-3">
          {small.map(item => <SmallCard key={item.id} item={item} rate={rate} />)}
        </div>
      </div>
    </section>
  );
}
