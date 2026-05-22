"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CartItem } from "./Navbar";

interface BuyNowButtonProps {
  id: number;
  name: string;
  image: string;
  priceFormatted: string;
}

export default function BuyNowButton({ id, name, image, priceFormatted }: BuyNowButtonProps) {
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const handleBuyNow = () => {
    if (loading) return;
    setLoading(true);

    try {
      const cart: CartItem[] = JSON.parse(localStorage.getItem("gv_cart") ?? "[]");
      const exists = cart.some((item) => item.id === id);
      if (!exists) {
        cart.push({ id, name, image, priceFormatted });
        localStorage.setItem("gv_cart", JSON.stringify(cart));
        window.dispatchEvent(new Event("gv-cart-updated"));
      }
    } catch {}

    setTimeout(() => router.push("/checkout"), 600);
  };

  return (
    <button
      onClick={handleBuyNow}
      disabled={loading}
      className="w-full py-3.5 text-sm rounded-xl font-black uppercase tracking-widest transition-all duration-300 flex items-center justify-center gap-2 relative overflow-hidden group"
      style={{
        fontFamily: "var(--font-bc)",
        background: loading
          ? "linear-gradient(135deg,rgba(0,200,255,0.15),rgba(0,200,255,0.08))"
          : "linear-gradient(135deg,rgba(0,200,255,0.18),rgba(0,150,200,0.1))",
        border: "1px solid rgba(0,200,255,0.5)",
        color: "#00c8ff",
        boxShadow: loading ? "none" : "0 0 20px rgba(0,200,255,0.15)",
      }}
    >
      <span className="absolute inset-0 bg-gradient-to-r from-transparent via-[rgba(0,200,255,0.08)] to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-700 pointer-events-none" />
      {loading ? (
        <>
          <span className="w-4 h-4 rounded-full border-2 border-[#00c8ff] border-t-transparent animate-spin" />
          <span>INITIALIZING...</span>
        </>
      ) : (
        <>
          <span style={{ fontSize: "0.85em" }}>⚡</span>
          <span>BUY NOW</span>
        </>
      )}
    </button>
  );
}
