"use client";

import React from "react";

export default function LanguageBadge({ lang }: { lang: string }) {
  return (
    <span
      className="text-[10px] px-2.5 py-0.5 rounded font-black uppercase tracking-wider transition-all duration-300 select-none"
      style={{
        fontFamily: "var(--font-bc)",
        background: "rgba(255,255,255,0.03)",
        border: "1px solid rgba(255,255,255,0.08)",
        color: "rgba(255,255,255,0.75)",
      }}
      onMouseEnter={(e) => {
        const el = e.currentTarget as HTMLElement;
        el.style.borderColor = "rgba(232,25,44,0.45)";
        el.style.color = "#E8192C";
        el.style.boxShadow = "0 0 8px rgba(232,25,44,0.2)";
        el.style.background = "rgba(232,25,44,0.04)";
      }}
      onMouseLeave={(e) => {
        const el = e.currentTarget as HTMLElement;
        el.style.borderColor = "rgba(255,255,255,0.08)";
        el.style.color = "rgba(255,255,255,0.75)";
        el.style.boxShadow = "none";
        el.style.background = "rgba(255,255,255,0.03)";
      }}
    >
      {lang}
    </span>
  );
}
