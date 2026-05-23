"use client";

import React, { useState, useEffect } from "react";

interface Screenshot {
  id: number;
  path_thumbnail: string;
  path_full: string;
}

interface Props {
  html: string;
  screenshots?: Screenshot[];
  shortDescription?: string;
}

/* ── Section header local helper ────────────────────────────────────────── */
function SH({ title }: { title: string }) {
  return (
    <div className="flex items-center gap-3 mb-5">
      <div className="relative w-0.5 h-5 rounded-full shrink-0">
        <div className="absolute inset-0 rounded-full" style={{ background: "linear-gradient(180deg, #f4ff00, rgba(244, 255, 0, 0.2))" }} />
        <div className="absolute inset-0 rounded-full blur-sm" style={{ background: "#f4ff00", opacity: 0.5 }} />
      </div>
      <div className="flex items-center gap-1.5">
        <span className="font-black text-[10px]" style={{ fontFamily: "var(--font-bc)", color: "rgba(244,255,0,0.5)", letterSpacing: "0.1em" }}>//</span>
        <h2 className="font-black uppercase tracking-[0.08em] text-white text-[14px]" style={{ fontFamily: "var(--font-bc)" }}>{title}</h2>
      </div>
      <div style={{ flex: 1, height: 1, background: "linear-gradient(90deg, rgba(244,255,0,0.4), rgba(0,200,255,0.15), transparent)" }} />
    </div>
  );
}

export default function DescriptionLightbox({ html, screenshots = [], shortDescription }: Props) {
  const [activeImage, setActiveImage] = useState<string | null>(null);
  const [activeScreenshotIndex, setActiveScreenshotIndex] = useState<number | null>(null);

  // Close lightbox on escape or cycle via left/right arrows
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setActiveImage(null);
        setActiveScreenshotIndex(null);
      } else if (activeScreenshotIndex !== null && screenshots.length > 0) {
        if (e.key === "ArrowRight") {
          setActiveScreenshotIndex((prev) =>
            prev !== null ? (prev + 1) % screenshots.length : 0
          );
        } else if (e.key === "ArrowLeft") {
          setActiveScreenshotIndex((prev) =>
            prev !== null ? (prev - 1 + screenshots.length) % screenshots.length : 0
          );
        }
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [activeScreenshotIndex, screenshots]);

  const handleContainerClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement;
    // Intercept image click inside raw description
    if (target.tagName === "IMG") {
      const src = target.getAttribute("src");
      if (src) {
        e.preventDefault();
        setActiveImage(src);
        setActiveScreenshotIndex(null);
      }
    }
  };

  const handleScreenshotClick = (e: React.MouseEvent, index: number) => {
    e.preventDefault();
    setActiveScreenshotIndex(index);
    setActiveImage(null);
  };

  const hasScreenshots = screenshots && screenshots.length > 0;
  const currentSrc = activeScreenshotIndex !== null ? screenshots[activeScreenshotIndex].path_full : activeImage;

  return (
    <>
      {/* Self-contained animations style element */}
      <style>{`
        @keyframes gvFadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        @keyframes gvScaleIn {
          from { transform: scale(0.95); opacity: 0; }
          to { transform: scale(1); opacity: 1; }
        }
        .animate-fade-in {
          animation: gvFadeIn 0.2s cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }
        .animate-scale-in {
          animation: gvScaleIn 0.28s cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }
      `}</style>

      {/* Screenshots Section */}
      {hasScreenshots && (
        <section className="mb-10">
          <SH title="SCREENSHOTS" />
          <div className="grid grid-cols-3 gap-2">
            {screenshots.map((s, i) => (
              <button
                key={s.id}
                onClick={(e) => handleScreenshotClick(e, i)}
                className={`gd-screenshot block relative overflow-hidden rounded-xl group text-left ${i === 0 ? "col-span-2" : ""}`}
                style={{ border: "1px solid rgba(255,255,255,0.04)" }}
              >
                <img
                  src={s.path_thumbnail}
                  alt={`Screenshot ${i + 1}`}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
                <div
                  className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity"
                  style={{ background: "linear-gradient(135deg, rgba(244,255,0,0.08), transparent)" }}
                />
                <div
                  className="absolute top-2 right-2 w-6 h-6 rounded-lg flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                  style={{ background: "rgba(244,255,0,0.75)", backdropFilter: "blur(4px)" }}
                >
                  <span className="text-black text-xs font-black">⤢</span>
                </div>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Description Section */}
      <section>
        <SH title="ABOUT THIS GAME" />
        {shortDescription && (
          <p
            className="text-gray-400 leading-relaxed mb-5 text-sm px-4 py-3 rounded-xl"
            style={{ background: "rgba(244,255,0,0.03)", border: "1px solid rgba(244,255,0,0.08)" }}
          >
            {shortDescription}
          </p>
        )}
        <div
          className="text-gray-400 text-sm leading-relaxed max-w-full overflow-x-hidden
            [&_img]:max-w-full [&_img]:h-auto [&_img]:rounded-xl [&_img]:my-3 [&_img]:border [&_img]:border-white/5
            [&_img]:cursor-zoom-in [&_img]:transition-all [&_img]:duration-300
            [&_img]:hover:scale-[1.01] [&_img]:hover:border-[#a78bfa]/40 [&_img]:hover:shadow-[0_0_20px_rgba(167,139,250,0.15)]
            [&_h2]:text-white [&_h2]:font-black [&_h2]:mt-6 [&_h2]:mb-2 [&_h2]:text-base
            [&_h3]:text-white [&_h3]:font-bold [&_h3]:mt-4
            [&_strong]:text-white [&_ul]:list-disc [&_ul]:pl-5 [&_li]:mb-1
            [&_table]:w-full [&_table]:max-w-full [&_table]:block [&_table]:overflow-x-auto [&_table]:my-4"
          onClick={handleContainerClick}
          dangerouslySetInnerHTML={{ __html: html }}
        />
      </section>

      {/* Unified Cyber Glassmorphic Lightbox Modal */}
      {currentSrc && (
        <div
          className="fixed inset-0 z-[9999] flex items-center justify-center p-4 animate-fade-in"
          style={{
            background: "rgba(3, 3, 5, 0.92)",
            backdropFilter: "blur(12px)",
          }}
          onClick={() => {
            setActiveImage(null);
            setActiveScreenshotIndex(null);
          }}
        >
          {/* Close area backdrop */}
          <div className="absolute inset-0 cursor-zoom-out" />

          {/* Immersive Cyberpunk Controls for Screenshots */}
          {activeScreenshotIndex !== null && screenshots.length > 0 && (
            <>
              {/* Prev Button Overlay */}
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setActiveScreenshotIndex((prev) =>
                    prev !== null ? (prev - 1 + screenshots.length) % screenshots.length : 0
                  );
                }}
                className="absolute left-6 top-1/2 -translate-y-1/2 z-20 w-14 h-14 rounded-2xl flex flex-col items-center justify-center border border-white/10 hover:border-[#f4ff00]/60 text-white/60 hover:text-[#f4ff00] bg-black/55 backdrop-blur-md shadow-[0_0_30px_rgba(244,255,0,0.06)] hover:shadow-[0_0_40px_rgba(244,255,0,0.18)] transition-all font-mono group"
              >
                <span className="text-xl font-bold group-hover:-translate-x-0.5 transition-transform">◀</span>
                <span className="text-[7px] font-black tracking-widest mt-1 opacity-65 group-hover:opacity-100 uppercase">PREV</span>
              </button>

              {/* Next Button Overlay */}
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setActiveScreenshotIndex((prev) =>
                    prev !== null ? (prev + 1) % screenshots.length : 0
                  );
                }}
                className="absolute right-6 top-1/2 -translate-y-1/2 z-20 w-14 h-14 rounded-2xl flex flex-col items-center justify-center border border-white/10 hover:border-[#00c8ff]/60 text-white/60 hover:text-[#00c8ff] bg-black/55 backdrop-blur-md shadow-[0_0_30px_rgba(0,200,255,0.06)] hover:shadow-[0_0_40px_rgba(0,200,255,0.18)] transition-all font-mono group"
              >
                <span className="text-xl font-bold group-hover:translate-x-0.5 transition-transform">▶</span>
                <span className="text-[7px] font-black tracking-widest mt-1 opacity-65 group-hover:opacity-100 uppercase">NEXT</span>
              </button>
            </>
          )}

          {/* Technical glow brackets (decorative corners) */}
          <div className="absolute top-6 left-6 w-8 h-8 pointer-events-none opacity-30 hidden sm:block">
            <div className="absolute top-0 left-0 w-full h-[1.5px] bg-[#f4ff00]" />
            <div className="absolute top-0 left-0 w-[1.5px] h-full bg-[#f4ff00]" />
          </div>
          <div className="absolute bottom-6 right-6 w-8 h-8 pointer-events-none opacity-30 hidden sm:block">
            <div className="absolute bottom-0 right-0 w-full h-[1.5px] bg-[#00c8ff]" />
            <div className="absolute bottom-0 right-0 w-[1.5px] h-full bg-[#00c8ff]" />
          </div>

          {/* Main Lightbox Frame */}
          <div
            className="relative max-w-[92vw] max-h-[88vh] rounded-2xl overflow-hidden border border-white/[0.08] shadow-[0_24px_60px_rgba(0,0,0,0.85)] z-10 animate-scale-in"
            style={{
              background: "linear-gradient(180deg, #0e0e1a 0%, #07070c 100%)",
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Top Diagnostic HUD Bar */}
            <div className="flex items-center justify-between px-5 py-3 bg-white/[0.02] border-b border-white/[0.04] gap-4">
              <span className="text-[10px] font-black text-gray-400 uppercase tracking-[0.2em] font-mono shrink-0">
                // SYSTEM RETRIEVED ASSET //
              </span>
              {activeScreenshotIndex !== null && (
                <span className="text-[10px] font-black text-[#f4ff00] font-mono tracking-widest uppercase">
                  SLIDE: {String(activeScreenshotIndex + 1).padStart(2, "0")} / {String(screenshots.length).padStart(2, "0")}
                </span>
              )}
              <button
                onClick={() => {
                  setActiveImage(null);
                  setActiveScreenshotIndex(null);
                }}
                className="text-[10px] font-black uppercase tracking-widest text-[#ef4444]/75 hover:text-[#ef4444] transition-colors flex items-center gap-1.5 font-mono shrink-0"
              >
                [ CLOSE_MODULE ] ✕
              </button>
            </div>

            {/* Main Image View */}
            <div className="p-3 bg-black/55 flex items-center justify-center relative min-w-[300px]">
              <img
                key={currentSrc} // Forces component re-mount/re-render to trigger animations on slide switch!
                src={currentSrc}
                alt="Enlarged game media asset"
                className="max-w-[86vw] max-h-[75vh] object-contain rounded-lg border border-white/[0.03] animate-fade-in"
              />
            </div>

            {/* Bottom Technical diagnostics */}
            <div className="px-5 py-2.5 bg-white/[0.01] border-t border-white/[0.04] flex items-center justify-between text-[9px] font-bold text-gray-500 uppercase tracking-widest font-mono">
              <span>status: active_display</span>
              <span>sector: {activeScreenshotIndex !== null ? "screenshot_grid" : "gameplay_description"}</span>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
