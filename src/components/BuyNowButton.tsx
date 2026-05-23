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
      if (!cart.some(item => item.id === id)) {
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
      className="btn-epic w-full py-3.5 text-sm rounded-xl justify-center relative overflow-hidden group"
      style={{ fontFamily: "var(--font-bc)" }}
    >
      <span className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-700 pointer-events-none" />
      {loading ? (
        <>
          <span className="w-4 h-4 rounded-full border-2 border-white/80 border-t-transparent animate-spin" />
          <span>INITIALIZING...</span>
        </>
      ) : (
        <span>BUY NOW →</span>
      )}
    </button>
  );
}
