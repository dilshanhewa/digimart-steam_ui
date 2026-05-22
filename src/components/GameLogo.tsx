"use client";
import { useState } from "react";

export default function GameLogo({ src, alt }: { src: string; alt: string }) {
  const [visible, setVisible] = useState(true);
  if (!visible) return null;
  return (
    <img
      src={src}
      alt={alt}
      className="h-16 md:h-20 object-contain"
      style={{ filter: "drop-shadow(0 4px 24px rgba(0,0,0,0.9)) drop-shadow(0 0 20px rgba(124,58,237,0.3))" }}
      onError={() => setVisible(false)}
    />
  );
}
