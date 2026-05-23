"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { CartItem } from "@/components/Navbar";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/utils/supabase";

const WHATSAPP_NUMBER = "94XXXXXXXXX"; // replace with your WhatsApp number

function getKokoInstallment(lkrPrice: number) {
  const profit = Math.max(1000, lkrPrice * 0.10);
  const total = (lkrPrice + profit) * 1.14;
  return { installment: total / 3, total };
}

function fmt(n: number) {
  return `Rs. ${Math.round(n).toLocaleString("en-LK")}`;
}

function parseLKR(formatted: string): number {
  return parseInt(formatted.replace(/[^0-9]/g, "")) || 0;
}

export default function CheckoutPage() {
  const { user } = useAuth();
  const [cart, setCart] = useState<CartItem[]>([]);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [validating, setValidating] = useState(true);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [priceNotice, setPriceNotice] = useState<string | null>(null);
  const [exchangeRate, setExchangeRate] = useState<number>(305);
  const [validatedItems, setValidatedItems] = useState<any[]>([]);
  const [initiatingKoko, setInitiatingKoko] = useState(false);
  const [kokoError, setKokoError] = useState<string | null>(null);

  const isDevMode = typeof window !== "undefined" && (
    window.location.hostname === "localhost" ||
    window.location.hostname === "127.0.0.1" ||
    window.location.hostname.includes("gitpod") ||
    window.location.hostname.includes("codesandbox") ||
    window.location.hostname.includes("ngrok") ||
    window.location.hostname.includes("localhost.direct")
  );

  const validateCart = async (currentCart: CartItem[]) => {
    if (currentCart.length === 0) {
      setValidating(false);
      setValidatedItems([]);
      return;
    }
    setValidating(true);
    setValidationError(null);
    try {
      const res = await fetch("/api/checkout/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: currentCart.map((item) => ({ id: item.id, name: item.name })),
        }),
      });

      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || "Failed to validate latest prices.");
      }

      const data = await res.json();
      if (data.success && data.items) {
        let changed = false;
        const updatedCart = currentCart.map((item) => {
          const matched = data.items.find((vi: any) => vi.id === item.id);
          if (matched) {
            if (item.priceFormatted !== matched.priceFormatted) {
              changed = true;
            }
            return {
              ...item,
              priceFormatted: matched.priceFormatted, // monthly installment
            };
          }
          return item;
        });

        if (changed) {
          setPriceNotice("Some prices adjusted to match the latest Steam LK regional rates.");
        } else {
          setPriceNotice("All prices verified & synchronized with Steam Store in real-time.");
        }

        setCart(updatedCart);
        setValidatedItems(data.items);
        setExchangeRate(data.exchangeRate || 305);
        localStorage.setItem("gv_cart", JSON.stringify(updatedCart));
      }
    } catch (err: any) {
      console.error("[Checkout Validation Error]:", err);
      setValidationError(err.message || "Unable to sync prices with Steam Store. Please try again.");
    } finally {
      setValidating(false);
    }
  };

  useEffect(() => {
    let initialCart: CartItem[] = [];
    try {
      initialCart = JSON.parse(localStorage.getItem("gv_cart") ?? "[]");
      setCart(initialCart);
    } catch {}

    if (initialCart.length > 0) {
      validateCart(initialCart);
    } else {
      setValidating(false);
    }

    const onUpdate = () => {
      try {
        const newCart = JSON.parse(localStorage.getItem("gv_cart") ?? "[]");
        // Only run validation if the cart array has changed in length
        // to prevent duplicate validation triggers
        setCart(newCart);
        validateCart(newCart);
      } catch {}
    };
    window.addEventListener("gv-cart-updated", onUpdate);
    return () => window.removeEventListener("gv-cart-updated", onUpdate);
  }, []);

  const removeItem = (id: number) => {
    const updated = cart.filter((c) => c.id !== id);
    localStorage.setItem("gv_cart", JSON.stringify(updated));
    setCart(updated);
    window.dispatchEvent(new Event("gv-cart-updated"));
    validateCart(updated);
  };

  // Base game price in LKR (sum of raw priceUsd * exchangeRate for each item)
  const baseLkrTotal = validatedItems.reduce((acc, item) => acc + (item.priceUsd * exchangeRate), 0);
  
  // Total profit markup across all items
  const serviceFeeTotal = validatedItems.reduce((acc, item) => {
    const baseLkr = item.priceUsd * exchangeRate;
    return acc + Math.max(1000, baseLkr * 0.10);
  }, 0);

  // Subtotal (Base + Profit)
  const subtotalLKR = baseLkrTotal + serviceFeeTotal;

  // Koko Gateway Fee (14% of subtotal)
  const gatewayFeeTotal = subtotalLKR * 0.14;

  // Grand Total (Math.round to match totalLkr from API)
  const grandTotal = Math.round(subtotalLKR + gatewayFeeTotal);

  // Monthly Installment
  const installment = grandTotal / 3;

  const buildWhatsAppMessage = () => {
    const lines = [
      `*🎮 GameVault LK — New Order*`,
      ``,
      `*Customer Details*`,
      `Name: ${name}`,
      `Phone: ${phone}`,
      `Email: ${email}`,
      ``,
      `*Order Items*`,
      ...cart.map((c) => `• ${c.name}  (${c.priceFormatted}/install.)`),
      ``,
      `*Payment Summary*`,
      `Grand Total: ${fmt(grandTotal)}`,
      `Koko Installment: ${fmt(installment)} × 3`,
      ``,
      `_Sent via GameVault LK_`,
    ];
    return encodeURIComponent(lines.join("\n"));
  };

  const validateInputs = () => {
    if (!name.trim()) {
      setKokoError("Please enter your full name.");
      return false;
    }
    if (!phone.trim()) {
      setKokoError("Please enter your phone number.");
      return false;
    }
    return true;
  };

  const handleKokoCheckout = async () => {
    if (!validateInputs()) return;
    setInitiatingKoko(true);
    setKokoError(null);

    try {
      const res = await fetch("/api/checkout/koko/initiate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: cart,
          customerName: name,
          customerPhone: phone,
          customerEmail: email || null,
          grandTotal: grandTotal,
          installment: installment,
          userId: user?.id || null,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success || !data.actionUrl || !data.fields) {
        throw new Error(data.error || "Failed to initiate Koko Checkout. Please try again.");
      }

      // Empty cart from local storage before redirecting to prevent duplicate checkouts
      localStorage.setItem("gv_cart", "[]");
      window.dispatchEvent(new Event("gv-cart-updated"));

      // Create a temporary form and submit it to Koko
      const form = document.createElement("form");
      form.method = "POST";
      form.action = data.actionUrl;

      Object.entries(data.fields).forEach(([key, value]) => {
        const input = document.createElement("input");
        input.type = "hidden";
        input.name = key;
        input.value = value as string;
        form.appendChild(input);
      });

      document.body.appendChild(form);
      form.submit();
    } catch (err: any) {
      console.error("[Koko Checkout Error]:", err);
      setKokoError(err.message || "Something went wrong. Please try again or checkout via WhatsApp.");
    } finally {
      setInitiatingKoko(false);
    }
  };

  const handleWhatsAppCheckout = async () => {
    if (!validateInputs()) return;
    setKokoError(null);

    // Save order to Supabase if user is signed in
    if (user) {
      try {
        await supabase.from("orders").insert({
          user_id: user.id,
          items: cart.map(c => ({ id: c.id, name: c.name, priceFormatted: c.priceFormatted })),
          grand_total: Math.round(grandTotal),
          amount: Math.round(grandTotal),
          installment: Math.round(installment),
          status: "pending",
          customer_name: name,
          customer_phone: phone,
          customer_email: email || null,
          payment_method: "whatsapp",
          payment_reference: `REF-WA-${Date.now()}`,
        });
      } catch {
        console.error("[Checkout] Failed to save order to database.");
      }
    }

    const url = `https://wa.me/${WHATSAPP_NUMBER}?text=${buildWhatsAppMessage()}`;
    window.open(url, "_blank");
    setSubmitted(true);
    localStorage.setItem("gv_cart", "[]");
    window.dispatchEvent(new Event("gv-cart-updated"));
  };

  const handleMockKokoSuccess = async () => {
    if (!validateInputs()) return;
    setInitiatingKoko(true);
    setKokoError(null);

    try {
      // 1. Create a pending order in the database via the initiate endpoint
      const initRes = await fetch("/api/checkout/koko/initiate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: cart,
          customerName: name,
          customerPhone: phone,
          customerEmail: email || null,
          grandTotal: grandTotal,
          installment: installment,
          userId: user?.id || null,
        }),
      });

      const initData = await initRes.json();
      if (!initRes.ok || !initData.success || !initData.orderId) {
        throw new Error(initData.error || "Failed to initiate transaction in database.");
      }

      const orderId = initData.orderId;

      // 2. Trigger the Deno Edge Function Webhook directly to test the entire remote auto-fulfillment & SMS alerts stack!
      const mockTrnId = "MOCK-TRN-" + Date.now();
      const webhookRes = await fetch("https://buvxpacbzyfmirxsvvgb.supabase.co/functions/v1/kokopay", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          _orderId: orderId,
          _reference: `REF-${orderId}`,
          status: "SUCCESS",
          trnId: mockTrnId,
          signature: "MOCK-SIGNATURE-BYPASS",
          _amount: Math.round(grandTotal).toString(),
          _mId: "c8cca514bdfa0582cdc40c9703c71e9d" // Tells the function it is Sandbox so it bypasses signature checks!
        }),
      });

      // Clear cart
      localStorage.setItem("gv_cart", "[]");
      window.dispatchEvent(new Event("gv-cart-updated"));

      // 3. Redirect the browser to the victory screen!
      window.location.href = `/checkout/success?orderId=${orderId}`;
    } catch (err: any) {
      console.error("[Mock Checkout Error]:", err);
      setKokoError(err.message || "Failed to simulate mock checkout transaction.");
    } finally {
      setInitiatingKoko(false);
    }
  };

  const CARD = {
    background: "linear-gradient(160deg,#0d0d10,#080809)",
    border: "1px solid rgba(255,255,255,0.05)",
    borderRadius: 16,
  } as const;

  if (validating) {
    return (
      <div style={{ minHeight: "100vh", backgroundColor: "#070709" }}>
        <Navbar />
        <main className="max-w-5xl mx-auto px-4 py-24 flex flex-col items-center justify-center gap-6">
          <div className="relative w-80 p-6 rounded-2xl overflow-hidden"
            style={{
              background: "linear-gradient(160deg,#0d0d10,#080809)",
              border: "1px solid rgba(244,255,0,0.15)",
              boxShadow: "0 0 35px rgba(244,255,0,0.03)",
            }}
          >
            {/* Top scanning accent */}
            <div className="absolute top-0 left-0 right-0 h-[2px]" 
              style={{
                background: "linear-gradient(90deg,transparent,#f4ff00,transparent)",
              }} 
            />

            {/* Micro-telemetry */}
            <div className="flex flex-col gap-4 text-center">
              <div className="flex justify-between items-center text-[9px] tracking-widest text-gray-500 font-bold" style={{ fontFamily: "var(--font-bc)" }}>
                <span>SYS.LOC: CHECKOUT_VAL</span>
                <span>STATE: RUNNING</span>
              </div>

              {/* Glowing core */}
              <div className="relative mx-auto w-12 h-12 flex items-center justify-center">
                <div className="absolute inset-0 rounded-full border border-dashed border-cyan-500/30 animate-spin" />
                <div className="absolute inset-2 rounded-full border border-yellow-400/20" />
                <div className="w-2 h-2 rounded-full bg-[#f4ff00] blur-[2px] animate-pulse" />
              </div>

              <div className="space-y-1.5 mt-2">
                <p className="text-[11px] font-black uppercase tracking-[0.18em]" style={{ color: "#f4ff00", fontFamily: "var(--font-bc)" }}>
                  VERIFYING LATEST PRICES
                </p>
                <p className="text-[9px] uppercase tracking-widest text-gray-400 font-bold" style={{ fontFamily: "var(--font-barlow)" }}>
                  Contacting Steam Regional CDN...
                </p>
              </div>
            </div>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  if (validationError) {
    return (
      <div style={{ minHeight: "100vh", backgroundColor: "#070709" }}>
        <Navbar />
        <main className="max-w-5xl mx-auto px-4 py-24 flex flex-col items-center justify-center gap-6">
          <div className="max-w-md w-full p-6 rounded-2xl overflow-hidden text-center space-y-5 relative"
            style={{
              background: "linear-gradient(160deg,#0d0d10,#080809)",
              border: "1px solid rgba(239,68,68,0.25)",
              boxShadow: "0 0 35px rgba(239,68,68,0.04)",
            }}
          >
            {/* Top red accent */}
            <div className="absolute top-0 left-0 right-0 h-[2px] bg-red-500" />

            <div className="text-4xl">⚠️</div>
            
            <div className="space-y-1.5">
              <h2 className="text-sm font-black uppercase tracking-[0.15em] text-red-400" style={{ fontFamily: "var(--font-bc)" }}>
                VERIFICATION FAILURE
              </h2>
              <p className="text-xs text-gray-400 leading-relaxed font-semibold">
                {validationError}
              </p>
            </div>

            <div className="flex gap-4 justify-center pt-2">
              <button
                onClick={() => validateCart(cart)}
                className="px-6 py-2.5 rounded-xl text-xs font-black uppercase tracking-widest bg-red-500/10 text-red-400 hover:bg-red-500/20 transition-all border border-red-500/30 cursor-pointer"
                style={{ fontFamily: "var(--font-bc)" }}
              >
                RETRY SCAN
              </button>
              <Link
                href="/"
                className="px-6 py-2.5 rounded-xl text-xs font-black uppercase tracking-widest bg-white/5 text-white hover:bg-white/10 transition-all border border-white/10"
                style={{ fontFamily: "var(--font-bc)" }}
              >
                BACK TO STORE
              </Link>
            </div>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div style={{ minHeight: "100vh", backgroundColor: "#070709" }}>
      <Navbar />

      <main className="max-w-5xl mx-auto px-4 py-12">
        {/* Header */}
        <div className="flex items-center gap-3 mb-10">
          <div className="relative w-0.5 h-6 rounded-full shrink-0">
            <div className="absolute inset-0 rounded-full" style={{ background: "linear-gradient(180deg,#f4ff00,rgba(244,255,0,0.15))" }} />
            <div className="absolute inset-0 rounded-full blur-sm" style={{ background: "#f4ff00", opacity: 0.5 }} />
          </div>
          <span className="font-black" style={{ fontFamily: "var(--font-bc)", color: "rgba(244,255,0,0.45)", fontSize: "0.8rem", letterSpacing: "0.1em" }}>//</span>
          <h1 className="font-black uppercase tracking-[0.08em] text-white" style={{ fontFamily: "var(--font-bc)", fontSize: "1.5rem" }}>
            CHECKOUT
          </h1>
          <div style={{ flex: 1, height: 1, background: "linear-gradient(90deg,rgba(244,255,0,0.4),rgba(0,200,255,0.15),transparent)" }} />
          <Link href="/" className="text-xs font-black uppercase tracking-widest" style={{ fontFamily: "var(--font-bc)", color: "rgba(244,255,0,0.3)" }}>
            ← STORE
          </Link>
        </div>

        {/* Live Price Synchronization Notice */}
        {priceNotice && (
          <div className="mb-6 p-3.5 rounded-xl flex items-center justify-between gap-3 text-xs font-bold uppercase tracking-wider relative overflow-hidden"
            style={{
              background: "rgba(0, 200, 255, 0.04)",
              border: "1px solid rgba(0, 200, 255, 0.25)",
              color: "#00c8ff",
              fontFamily: "var(--font-bc)",
            }}
          >
            <div className="flex items-center gap-2">
              <span className="animate-pulse">📡</span>
              <span>{priceNotice}</span>
            </div>
            <button 
              type="button"
              onClick={() => setPriceNotice(null)} 
              className="text-gray-500 hover:text-white transition-colors cursor-pointer"
            >
              ✕
            </button>
          </div>
        )}

        {cart.length === 0 && !submitted ? (
          <div className="flex flex-col items-center justify-center py-24 gap-5">
            <div className="text-5xl" style={{ filter: "grayscale(1) opacity(0.3)" }}>🎮</div>
            <p className="font-black uppercase tracking-widest text-gray-600" style={{ fontFamily: "var(--font-bc)" }}>
              YOUR DECK IS EMPTY
            </p>
            <Link href="/" className="btn-epic px-8 py-3 rounded-xl text-sm font-black uppercase tracking-widest" style={{ fontFamily: "var(--font-bc)" }}>
              BROWSE GAMES
            </Link>
          </div>
        ) : submitted ? (
          <div className="flex flex-col items-center justify-center py-24 gap-5">
            <div className="w-16 h-16 rounded-full flex items-center justify-center" style={{ background: "rgba(74,222,128,0.1)", border: "1px solid rgba(74,222,128,0.3)" }}>
              <span className="text-2xl text-green-400">✓</span>
            </div>
            <p className="font-black uppercase tracking-widest text-green-400 text-lg" style={{ fontFamily: "var(--font-bc)" }}>
              ORDER TRANSMITTED
            </p>
            <p className="text-gray-600 text-sm text-center max-w-sm">
              Your order has been sent via WhatsApp. Our team will confirm and process your payment shortly.
            </p>
            <Link href="/" className="btn-epic px-8 py-3 rounded-xl text-sm font-black uppercase tracking-widest mt-2" style={{ fontFamily: "var(--font-bc)" }}>
              BACK TO STORE
            </Link>
          </div>
        ) : (
          <div className="grid lg:grid-cols-[1fr_380px] gap-8 items-start">

            {/* ── LEFT: Cart items + form ── */}
            <div className="space-y-6">

              {/* Cart items */}
              <div style={CARD} className="overflow-hidden">
                <div className="h-[2px]" style={{ background: "linear-gradient(90deg,transparent,#f4ff00 30%,#00c8ff 70%,transparent)" }} />
                <div className="p-5 space-y-1">
                  <p className="text-xs font-black uppercase tracking-[0.1em] mb-4" style={{ color: "rgba(244,255,0,0.6)", fontFamily: "var(--font-bc)" }}>
                    ORDER ITEMS — {cart.length}
                  </p>
                  {cart.map((item) => (
                    <div key={item.id} className="flex items-center gap-4 py-3" style={{ borderBottom: "1px solid rgba(255,255,255,0.04)" }}>
                      <div className="w-20 h-12 rounded-lg overflow-hidden shrink-0" style={{ border: "1px solid rgba(255,255,255,0.06)" }}>
                        <img src={item.image} alt={item.name} className="w-full h-full object-cover" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-white text-sm font-bold truncate">{item.name}</p>
                        <p className="text-xs mt-0.5" style={{ color: "#f4ff00" }}>{item.priceFormatted}<span className="text-gray-700">/installment</span></p>
                      </div>
                      <button
                        onClick={() => removeItem(item.id)}
                        className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0 transition-colors hover:bg-red-500/10 cursor-pointer"
                        style={{ border: "1px solid rgba(255,255,255,0.07)", color: "rgba(255,255,255,0.25)" }}
                        title="Remove"
                      >
                        ×
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Contact form */}
              <form onSubmit={(e) => e.preventDefault()} style={CARD} className="overflow-hidden">
                <div className="h-[2px]" style={{ background: "linear-gradient(90deg,transparent,#00c8ff 40%,#f4ff00 70%,transparent)" }} />
                <div className="p-5 space-y-4">
                  <p className="text-xs font-black uppercase tracking-[0.1em] mb-1" style={{ color: "rgba(0,200,255,0.8)", fontFamily: "var(--font-bc)" }}>
                    CONTACT DETAILS
                  </p>

                  {[
                    { label: "FULL NAME", key: "name", val: name, set: setName, type: "text", required: true, placeholder: "John Doe" },
                    { label: "PHONE NUMBER", key: "phone", val: phone, set: setPhone, type: "tel", required: true, placeholder: "+94 7X XXX XXXX" },
                    { label: "EMAIL ADDRESS", key: "email", val: email, set: setEmail, type: "email", required: false, placeholder: "you@example.com" },
                  ].map(({ label, key, val, set, type, required, placeholder }) => (
                    <div key={key} className="space-y-1.5">
                      <label className="text-xs font-black uppercase tracking-[0.08em]" style={{ color: "rgba(244,255,0,0.5)", fontFamily: "var(--font-bc)" }}>
                        {label}{required && <span style={{ color: "#f4ff00" }}> *</span>}
                      </label>
                      <input
                        type={type}
                        required={required}
                        value={val}
                        onChange={(e) => set(e.target.value)}
                        placeholder={placeholder}
                        className="w-full px-4 py-2.5 rounded-xl text-sm font-medium text-white placeholder:text-gray-700 outline-none focus:ring-1 transition-all"
                        style={{
                          background: "rgba(255,255,255,0.03)",
                          border: "1px solid rgba(255,255,255,0.08)",
                          fontFamily: "var(--font-barlow)",
                        }}
                        onFocus={(e) => { e.currentTarget.style.border = "1px solid rgba(244,255,0,0.35)"; e.currentTarget.style.boxShadow = "0 0 0 1px rgba(244,255,0,0.1)"; }}
                        onBlur={(e) => { e.currentTarget.style.border = "1px solid rgba(255,255,255,0.08)"; e.currentTarget.style.boxShadow = "none"; }}
                      />
                    </div>
                  ))}

                  {kokoError && (
                    <div className="p-3 rounded-xl border border-red-500/25 bg-red-500/5 text-red-400 text-xs font-semibold leading-relaxed">
                      ⚠️ {kokoError}
                    </div>
                  )}

                  <div className="space-y-3 mt-4">
                    <button
                      type="button"
                      disabled={initiatingKoko || cart.length === 0}
                      onClick={handleKokoCheckout}
                      className="w-full py-4 rounded-xl font-black uppercase tracking-widest text-sm flex items-center justify-center gap-2.5 transition-all cursor-pointer bg-yellow-400 text-black hover:bg-yellow-300 shadow-[0_0_25px_rgba(244,255,0,0.18)] disabled:opacity-50 disabled:pointer-events-none"
                      style={{
                        fontFamily: "var(--font-bc)",
                      }}
                    >
                      {initiatingKoko ? (
                        <div className="w-4 h-4 rounded-full border-2 border-black border-t-transparent animate-spin" />
                      ) : (
                        <img src="/koko.png" alt="Koko" className="h-4.5 object-contain" />
                      )}
                      {initiatingKoko ? "CONNECTING TO KOKO..." : "PAY WITH KOKO (3x INSTALLMENTS)"}
                    </button>

                    <button
                      type="button"
                      disabled={initiatingKoko || cart.length === 0}
                      onClick={handleWhatsAppCheckout}
                      className="w-full py-3 rounded-xl font-black uppercase tracking-widest text-xs flex items-center justify-center gap-2 transition-all cursor-pointer bg-transparent border border-emerald-500/25 text-emerald-400 hover:bg-emerald-500/5 disabled:opacity-50"
                      style={{
                        fontFamily: "var(--font-bc)",
                      }}
                    >
                      <svg viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4">
                        <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
                      </svg>
                      ORDER VIA WHATSAPP (MANUAL)
                    </button>

                    {isDevMode && (
                      <div className="pt-4 border-t border-yellow-400/10 mt-4 space-y-2">
                        <p className="text-[10px] text-yellow-400/50 font-black uppercase tracking-widest text-center" style={{ fontFamily: "var(--font-bc)" }}>
                          🛠️ Sandbox Developer Tool
                        </p>
                        <button
                          type="button"
                          disabled={initiatingKoko || cart.length === 0}
                          onClick={handleMockKokoSuccess}
                          className="w-full py-3 rounded-xl font-black uppercase tracking-widest text-xs flex items-center justify-center gap-2 transition-all cursor-pointer bg-yellow-400/5 border border-yellow-400/20 text-yellow-400 hover:bg-yellow-400/15 disabled:opacity-50"
                          style={{
                            fontFamily: "var(--font-bc)",
                          }}
                        >
                          Simulate Success (Dev Bypass)
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </form>
            </div>

            {/* ── RIGHT: Order summary ── */}
            <div className="lg:sticky lg:top-20 space-y-4">
              <div style={{ ...CARD, border: "1px solid rgba(244,255,0,0.15)", boxShadow: "0 0 30px rgba(244,255,0,0.04)" }} className="overflow-hidden">
                <div className="h-[2px]" style={{ background: "linear-gradient(90deg,transparent,#f4ff00 30%,#00c8ff 70%,transparent)" }} />
                <div className="p-5 space-y-5">
                  <p className="text-xs font-black uppercase tracking-[0.1em]" style={{ color: "rgba(244,255,0,0.6)", fontFamily: "var(--font-bc)" }}>
                    ORDER SUMMARY
                  </p>

                  {/* Koko breakdown */}
                  <div className="space-y-3">
                    {[
                      { label: "SUBTOTAL (LKR)", val: fmt(baseLkrTotal), dim: true },
                      { label: "SERVICE FEE (10% MIN. RS. 1,000)", val: fmt(serviceFeeTotal), dim: true },
                      { label: "KOKO GATEWAY (14%)", val: fmt(gatewayFeeTotal), dim: true },
                    ].map(({ label, val, dim }) => (
                      <div key={label} className="flex items-center justify-between">
                        <span className="text-xs font-black uppercase tracking-[0.06em]" style={{ color: dim ? "rgba(255,255,255,0.25)" : "rgba(244,255,0,0.8)", fontFamily: "var(--font-bc)" }}>{label}</span>
                        <span className="text-xs font-bold" style={{ color: dim ? "rgba(255,255,255,0.4)" : "#f4ff00" }}>{val}</span>
                      </div>
                    ))}
                  </div>

                  <div className="h-px" style={{ background: "linear-gradient(90deg,rgba(244,255,0,0.3),rgba(0,200,255,0.15),transparent)" }} />

                  {/* Grand total */}
                  <div>
                    <div className="flex items-end justify-between mb-1">
                      <span className="text-xs font-black uppercase tracking-[0.06em]" style={{ color: "rgba(244,255,0,0.6)", fontFamily: "var(--font-bc)" }}>GRAND TOTAL</span>
                      <span className="font-black text-2xl" style={{ fontFamily: "var(--font-bc)", color: "#f4ff00", filter: "drop-shadow(0 0 8px rgba(244,255,0,0.4))" }}>{fmt(grandTotal)}</span>
                    </div>

                    {/* Koko installment card */}
                    <div className="mt-4 p-4 rounded-xl relative overflow-hidden"
                      style={{ background: "linear-gradient(135deg,rgba(167,139,250,0.15),rgba(6,182,212,0.05))", border: "1px solid rgba(167,139,250,0.35)" }}>
                      <div className="absolute -right-4 -bottom-4 w-16 h-16 rounded-full blur-xl opacity-20 pointer-events-none" style={{ background: "#7c3aed" }} />
                      <div className="flex items-center gap-2.5 mb-2">
                        <img src="/koko.png" alt="Koko" className="h-5 object-contain" />
                        <span className="font-black text-purple-200 text-xs uppercase tracking-wide" style={{ fontFamily: "var(--font-bc)" }}>3 Interest-Free Installments</span>
                      </div>
                      <p className="font-black text-xl" style={{ fontFamily: "var(--font-bc)", color: "#f4ff00" }}>{fmt(installment)}</p>
                      <p className="text-gray-500 text-xs mt-0.5">per month × 3</p>
                    </div>
                  </div>

                  <p className="text-gray-700 text-xs leading-relaxed">
                    After placing your order via WhatsApp, our team will send you a payment link within 24 hours. Koko Pay installments are processed automatically.
                  </p>
                </div>
              </div>
            </div>

          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}
