"use client";

import { useState, useEffect, useRef } from "react";
import ImageComponent from "next/image";
import { getSteamImageFallbackChain } from "@/utils/imageEngine";

interface Props {
  src: string;
  alt: string;
  fill?: boolean;
  sizes?: string;
  className?: string;
  priority?: boolean;
  style?: React.CSSProperties;
  steamId?: number | string; // Optional Steam game ID to enable the progressive fallback chain
}

/* ── Loading spinner ──────────────────────────────────────────────────────── */
function Spinner() {
  return (
    <div
      className="absolute inset-0 z-10 flex items-center justify-center overflow-hidden"
      style={{ background: "linear-gradient(160deg,#0c0c1a 0%,#080810 100%)" }}
    >
      {/* Sweep shimmer */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            "linear-gradient(105deg,transparent 20%,rgba(223,37,49,0.06) 50%,transparent 80%)",
          animation: "gv-shimmer 1.8s ease-in-out infinite",
        }}
      />

      {/* Corner TL */}
      <div className="absolute top-2 left-2 w-5 h-5 pointer-events-none">
        <div style={{ position: "absolute", top: 0, left: 0, width: "100%", height: 1.5, background: "linear-gradient(90deg,#df2531,transparent)" }} />
        <div style={{ position: "absolute", top: 0, left: 0, width: 1.5, height: "100%", background: "linear-gradient(180deg,#df2531,transparent)" }} />
      </div>
      {/* Corner BR */}
      <div className="absolute bottom-2 right-2 w-5 h-5 pointer-events-none">
        <div style={{ position: "absolute", bottom: 0, right: 0, width: "100%", height: 1.5, background: "linear-gradient(270deg,#00c8ff,transparent)" }} />
        <div style={{ position: "absolute", bottom: 0, right: 0, width: 1.5, height: "100%", background: "linear-gradient(0deg,#00c8ff,transparent)" }} />
      </div>

      {/* Spinner ring */}
      <div style={{ position: "relative", width: 40, height: 40 }}>
        {/* Outer glow */}
        <div style={{
          position: "absolute", inset: -4,
          borderRadius: "50%",
          background: "radial-gradient(circle,rgba(223,37,49,0.12),transparent)",
          filter: "blur(4px)",
          animation: "gv-pulse-dot 1.4s ease-in-out infinite",
        }} />
        {/* Track */}
        <div style={{
          position: "absolute", inset: 0,
          borderRadius: "50%",
          border: "2px solid rgba(223,37,49,0.08)",
        }} />
        {/* Spinning arc — yellow top, cyan right */}
        <div style={{
          position: "absolute", inset: 0,
          borderRadius: "50%",
          border: "2px solid transparent",
          borderTopColor: "#df2531",
          borderRightColor: "#00c8ff",
          animation: "gv-spin 0.8s cubic-bezier(0.4,0,0.6,1) infinite",
        }} />
        {/* Inner smaller arc (counter-spin) */}
        <div style={{
          position: "absolute", inset: 6,
          borderRadius: "50%",
          border: "1.5px solid transparent",
          borderBottomColor: "rgba(223,37,49,0.5)",
          borderLeftColor: "rgba(0,200,255,0.4)",
          animation: "gv-spin 1.2s cubic-bezier(0.4,0,0.6,1) infinite reverse",
        }} />
        {/* Center dot */}
        <div style={{
          position: "absolute", inset: 0,
          display: "flex", alignItems: "center", justifyContent: "center",
        }}>
          <div style={{
            width: 5, height: 5, borderRadius: "50%",
            background: "#df2531",
            boxShadow: "0 0 6px #df2531, 0 0 14px rgba(223,37,49,0.6)",
            animation: "gv-pulse-dot 1.4s ease-in-out infinite",
          }} />
        </div>
      </div>
    </div>
  );
}

/* ── Error fallback ───────────────────────────────────────────────────────── */
function ErrorFallback() {
  return (
    <div
      className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-1.5 overflow-hidden"
      style={{ background: "linear-gradient(160deg,#0c0c1a 0%,#080810 100%)" }}
    >
      {/* Corner TL */}
      <div className="absolute top-2 left-2 w-4 h-4">
        <div style={{ position: "absolute", top: 0, left: 0, width: "100%", height: 1, background: "rgba(239,68,68,0.4)" }} />
        <div style={{ position: "absolute", top: 0, left: 0, width: 1, height: "100%", background: "rgba(239,68,68,0.4)" }} />
      </div>
      {/* Corner BR */}
      <div className="absolute bottom-2 right-2 w-4 h-4">
        <div style={{ position: "absolute", bottom: 0, right: 0, width: "100%", height: 1, background: "rgba(239,68,68,0.4)" }} />
        <div style={{ position: "absolute", bottom: 0, right: 0, width: 1, height: "100%", background: "rgba(239,68,68,0.4)" }} />
      </div>
      <span style={{ fontSize: 22, opacity: 0.25 }}>🎮</span>
      <p style={{
        fontSize: 8, fontFamily: "var(--font-bc)", fontWeight: 700,
        letterSpacing: "0.18em", color: "rgba(239,68,68,0.35)",
        textTransform: "uppercase",
      }}>
        NO IMAGE
      </p>
    </div>
  );
}

/* ── Main component ───────────────────────────────────────────────────────── */
export default function GamingImage({ src, alt, fill, sizes, className, priority, style, steamId }: Props) {
  const [loaded, setLoaded] = useState(false);
  const [error, setError]   = useState(false);
  const [chainIndex, setChainIndex] = useState(0);

  // Build chain synchronously on first render — never start with an empty array.
  // An empty initial value means the first render uses src directly, then the
  // useEffect fires, resets loaded=false, but next/image doesn't remount (same
  // key) so onLoad never fires again → spinner stuck forever.
  const [fallbackChain, setFallbackChain] = useState<string[]>(() =>
    getSteamImageFallbackChain(steamId || "", src)
  );

  // Track the identity of the image so we only reset when it actually changes.
  const prevKey = useRef(`${steamId ?? ""}::${src}`);

  useEffect(() => {
    const key = `${steamId ?? ""}::${src}`;
    if (prevKey.current === key) return;
    prevKey.current = key;
    setFallbackChain(getSteamImageFallbackChain(steamId || "", src));
    setChainIndex(0);
    setError(false);
    setLoaded(false);
  }, [src, steamId]);

  const handleError = () => {
    const nextIndex = chainIndex + 1;
    if (nextIndex < fallbackChain.length) {
      setChainIndex(nextIndex);
    } else {
      setError(true);
    }
  };

  const currentSrc = fallbackChain[chainIndex] ?? src;

  return (
    <>
      {!loaded && !error && <Spinner />}
      {error && <ErrorFallback />}
      {!error && currentSrc && (
        <ImageComponent
          key={`${currentSrc}-${chainIndex}`}
          src={currentSrc}
          alt={alt}
          fill={fill}
          sizes={sizes}
          priority={priority}
          className={`${className ?? ""} transition-opacity duration-500`}
          style={{ ...style, opacity: loaded ? 1 : 0 }}
          onLoad={() => setLoaded(true)}
          onError={handleError}
        />
      )}
    </>
  );
}
