"use client";
import { useState } from "react";

interface Props { heroUrl: string; headerImage: string; alt: string }

export default function HeroImage({ heroUrl, headerImage, alt }: Props) {
  const [src, setSrc] = useState(heroUrl);
  return (
    <img
      src={src}
      alt={alt}
      className="w-full h-full object-cover"
      onError={() => setSrc(headerImage)}
    />
  );
}
