"use client";

import { useEffect, useRef, useState } from "react";
import { GameItem } from "@/types/game";
import SectionSlider from "./SectionSlider";
import SectionRanked from "./SectionRanked";
import SectionSpotlight from "./SectionSpotlight";

type SectionType = "slider" | "ranked" | "spotlight";

interface Props {
  genre: string;
  title: string;
  emoji: string;
  type: SectionType;
  accentClass: string;
  borderClass?: string;
  limit?: number;
  rate: number;
}

function Skeleton({ type }: { type: SectionType }) {
  if (type === "ranked") {
    return (
      <div
        className="bg-[#0d0d0f] border border-[#1a1a1e] rounded-2xl p-4 animate-pulse"
        style={{ borderLeft: "2px solid rgba(223,37,49,0.1)" }}
      >
        <div className="grid md:grid-cols-2 gap-3">
          {Array.from({ length: 10 }).map((_, i) => (
            <div key={i} className="flex items-center gap-3 p-2.5">
              <div className="w-7 h-7 bg-[#1a1a1e] rounded-lg" />
              <div className="w-16 h-7 bg-[#1a1a1e] rounded-lg" />
              <div className="flex-1 h-3 bg-[#1a1a1e] rounded" />
              <div className="w-12 h-3 bg-[#1a1a1e] rounded" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (type === "spotlight") {
    return (
      <div className="grid md:grid-cols-[55%_45%] gap-3 animate-pulse">
        <div className="bg-[#0d0d0f] border border-[#1a1a1e] rounded-2xl min-h-[220px]" />
        <div className="grid grid-cols-2 gap-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="bg-[#0d0d0f] border border-[#1a1a1e] rounded-xl aspect-[460/215]" />
          ))}
        </div>
      </div>
    );
  }

  // slider
  return (
    <div
      className="bg-[#0d0d0f] border border-[#1a1a1e] rounded-2xl p-4 animate-pulse"
      style={{ borderLeft: "2px solid rgba(223,37,49,0.15)" }}
    >
      <div className="flex gap-3 overflow-hidden">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="flex-none w-[calc((100%-12px)/2)] md:w-[calc((100%-2*12px)/3)] lg:w-[calc((100%-3*12px)/4)] aspect-[460/300] bg-[#111113] border border-[#1a1a1e] rounded-2xl"
            style={{background:'linear-gradient(135deg,rgba(223,37,49,0.03),transparent)'}} />
        ))}
      </div>
    </div>
  );
}

export default function LazyGenreSection({
  genre,
  title,
  emoji,
  type,
  accentClass,
  borderClass = "border-[#1a1a1e]",
  limit = 14,
  rate,
}: Props) {
  const ref                   = useRef<HTMLDivElement>(null);
  const [items, setItems]     = useState<GameItem[] | null>(null);
  const [visible, setVisible] = useState(false);

  // Trigger when element enters viewport (300px before)
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          obs.disconnect();
        }
      },
      { rootMargin: "300px" }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  // Fetch when visible
  useEffect(() => {
    if (!visible) return;
    fetch(`/api/genre/${genre}?count=${limit}`)
      .then((r) => r.json())
      .then((d) => setItems(d.items ?? []));
  }, [visible, genre, limit]);

  const sectionProps = {
    title,
    emoji,
    accentClass,
    borderClass,
    genre,
    items: items ?? [],
    rate,
  };

  return (
    <div ref={ref}>
      {/* Header always visible while loading */}
      {!items && (
        <div className="mb-5">
          <div className="flex items-center gap-3">
            <div className="relative w-0.5 h-6 rounded-full shrink-0">
              <div className="absolute inset-0 rounded-full" style={{background:'linear-gradient(180deg,#df2531,rgba(223,37,49,0.2))'}} />
            </div>
            <h2 className="font-black text-xl md:text-2xl uppercase tracking-[0.06em]" style={{fontFamily:'var(--font-bc)'}}>
              <span style={{color:'rgba(223,37,49,0.5)'}}>// </span>
              <span className="text-white">{title}</span>
            </h2>
          </div>
        </div>
      )}

      {items === null ? (
        <Skeleton type={type} />
      ) : type === "slider" ? (
        <SectionSlider {...sectionProps} />
      ) : type === "ranked" ? (
        <SectionRanked {...sectionProps} />
      ) : (
        <SectionSpotlight {...sectionProps} />
      )}
    </div>
  );
}
