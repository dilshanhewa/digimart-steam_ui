"use client";

import { useState, useEffect } from "react";
import { CartItem } from "./Navbar";

interface AddToCartButtonProps {
  id: number;
  name: string;
  image: string;
  priceFormatted: string;
}

export default function AddToCartButton({ id, name, image, priceFormatted }: AddToCartButtonProps) {
  const [isInCart, setIsInCart] = useState(false);
  const [isAdding, setIsAdding] = useState(false);

  // Check if item is already in cart on mount & storage change
  useEffect(() => {
    const checkCartStatus = () => {
      try {
        const cart: CartItem[] = JSON.parse(localStorage.getItem("gv_cart") ?? "[]");
        setIsInCart(cart.some((item) => item.id === id));
      } catch {
        setIsInCart(false);
      }
    };

    checkCartStatus();
    window.addEventListener("gv-cart-updated", checkCartStatus);
    window.addEventListener("storage", checkCartStatus);

    return () => {
      window.removeEventListener("gv-cart-updated", checkCartStatus);
      window.removeEventListener("storage", checkCartStatus);
    };
  }, [id]);

  const handleCartAction = () => {
    if (isAdding) return;

    try {
      const cart: CartItem[] = JSON.parse(localStorage.getItem("gv_cart") ?? "[]");
      const exists = cart.some((item) => item.id === id);

      if (exists) {
        // Toggle action: if already in cart, remove it
        const updated = cart.filter((item) => item.id !== id);
        localStorage.setItem("gv_cart", JSON.stringify(updated));
        window.dispatchEvent(new Event("gv-cart-updated"));
      } else {
        // Add to cart
        setIsAdding(true);
        setTimeout(() => {
          const newItem: CartItem = {
            id,
            name,
            image,
            priceFormatted,
          };
          cart.push(newItem);
          localStorage.setItem("gv_cart", JSON.stringify(cart));
          setIsInCart(true);
          setIsAdding(false);
          window.dispatchEvent(new Event("gv-cart-updated"));

          // Play a small retro cyberpunk sound effect if supported
          try {
            const audio = new Audio("data:audio/wav;base64,UklGRigAAABXQVZFZm10IBAAAAABAAEAESsAACJWAAACABAAZGF0YQQAAAAAAA== ");
            audio.play().catch(() => {});
          } catch {}
        }, 800);
      }
    } catch (err) {
      console.error("Cart access error:", err);
    }
  };

  return (
    <button
      onClick={handleCartAction}
      disabled={isAdding}
      className={`w-full py-3.5 text-sm rounded-xl font-black uppercase tracking-widest transition-all duration-300 flex items-center justify-center gap-2 group relative overflow-hidden ${
        isInCart
          ? "border border-green-500/40 text-green-400 shadow-[0_0_15px_rgba(74,222,128,0.1)] hover:bg-[#E8192C]/10 hover:text-[#FF5561] hover:border-red-500/40"
          : "btn-epic"
      }`}
      style={{ fontFamily: "var(--font-bc)" }}
    >
      {/* Background cyber scanlines/glitch animation effects */}
      <span className="absolute inset-0 w-full h-full bg-gradient-to-r from-transparent via-white/10 to-transparent -translate-x-full group-hover:animate-shine pointer-events-none" />

      {isAdding ? (
        <>
          <span className="w-4 h-4 rounded-full border-2 border-white/80 border-t-transparent animate-spin" />
          <span>INDEXING MODULE...</span>
        </>
      ) : isInCart ? (
        <>
          <span className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse group-hover:bg-[#E8192C]" />
          <span className="group-hover:hidden">INDEXED IN DECK</span>
          <span className="hidden group-hover:inline">PURGE FROM DECK</span>
        </>
      ) : (
        <>
          <span>ADD TO CART</span>
        </>
      )}
    </button>
  );
}
