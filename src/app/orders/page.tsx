"use client";

import { useState, useEffect } from "react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/utils/supabase";
import Link from "next/link";

interface OrderItem {
  id: number;
  name: string;
  priceFormatted: string;
}

interface Order {
  id: string;
  items: OrderItem[];
  grand_total: number;
  installment: number;
  status: "pending" | "completed" | "cancelled";
  customer_name: string | null;
  customer_phone: string | null;
  customer_email: string | null;
  created_at: string;
}

function StatusBadge({ status }: { status: Order["status"] }) {
  const styles: Record<Order["status"], { color: string; bg: string; border: string; label: string }> = {
    pending: { color: "#f4ff00", bg: "rgba(244,255,0,0.08)", border: "rgba(244,255,0,0.25)", label: "PENDING" },
    completed: { color: "#4ade80", bg: "rgba(74,222,128,0.08)", border: "rgba(74,222,128,0.25)", label: "COMPLETED" },
    cancelled: { color: "#f87171", bg: "rgba(248,113,113,0.08)", border: "rgba(248,113,113,0.25)", label: "CANCELLED" },
  };
  const s = styles[status] ?? styles.pending;
  return (
    <span className="text-[10px] font-black uppercase tracking-widest px-2.5 py-1 rounded-lg"
      style={{ color: s.color, background: s.bg, border: `1px solid ${s.border}`, fontFamily: "var(--font-bc)" }}>
      {s.label}
    </span>
  );
}

function fmt(n: number) {
  return `Rs. ${Math.round(n).toLocaleString("en-LK")}`;
}

export default function OrdersPage() {
  const { user, loading } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [fetching, setFetching] = useState(true);
  const [fetchError, setFetchError] = useState("");

  useEffect(() => {
    if (!user) {
      setFetching(false);
      return;
    }
    const run = async () => {
      setFetching(true);
      setFetchError("");
      const { data, error } = await supabase
        .from("orders")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });

      setFetching(false);
      if (error) {
        setFetchError(error.message);
      } else {
        setOrders((data ?? []) as Order[]);
      }
    };
    run();
  }, [user]);

  const CARD = {
    background: "linear-gradient(160deg,#0d0d10,#080809)",
    border: "1px solid rgba(255,255,255,0.05)",
    borderRadius: 16,
  } as const;

  const isLoading = loading || fetching;

  return (
    <div style={{ minHeight: "100vh", backgroundColor: "#070709" }}>
      <Navbar />

      <main className="max-w-3xl mx-auto px-4 py-12">

        {/* Header */}
        <div className="flex items-center gap-3 mb-10">
          <div className="relative w-0.5 h-6 rounded-full shrink-0">
            <div className="absolute inset-0 rounded-full" style={{ background: "linear-gradient(180deg,#f4ff00,rgba(244,255,0,0.15))" }} />
          </div>
          <span className="font-black" style={{ fontFamily: "var(--font-bc)", color: "rgba(244,255,0,0.45)", fontSize: "0.8rem", letterSpacing: "0.1em" }}>//</span>
          <h1 className="font-black uppercase tracking-[0.08em] text-white" style={{ fontFamily: "var(--font-bc)", fontSize: "1.5rem" }}>
            PAYMENT LOGS
          </h1>
          <div style={{ flex: 1, height: 1, background: "linear-gradient(90deg,rgba(244,255,0,0.4),rgba(0,200,255,0.15),transparent)" }} />
        </div>

        {/* Not logged in */}
        {!loading && !user && (
          <div className="flex flex-col items-center justify-center py-24 gap-5">
            <div className="text-4xl opacity-30">🔒</div>
            <p className="font-black uppercase tracking-widest text-gray-600" style={{ fontFamily: "var(--font-bc)" }}>
              SIGN IN TO VIEW ORDERS
            </p>
            <Link href="/"
              className="px-8 py-3 rounded-xl font-black uppercase tracking-widest text-sm"
              style={{ fontFamily: "var(--font-bc)", background: "#f4ff00", color: "#000", boxShadow: "0 0 18px rgba(244,255,0,0.25)" }}>
              BACK TO STORE
            </Link>
          </div>
        )}

        {/* Loading */}
        {isLoading && (
          <div className="flex flex-col items-center justify-center py-24 gap-4">
            <div className="relative w-14 h-14">
              <div className="absolute inset-0 rounded-full border border-dashed border-cyan-500/30 animate-spin" />
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="w-2 h-2 rounded-full bg-yellow-400 animate-pulse" style={{ filter: "blur(1px)" }} />
              </div>
            </div>
            <p className="text-xs font-black uppercase tracking-widest text-yellow-400" style={{ fontFamily: "var(--font-bc)" }}>
              FETCHING LOGS...
            </p>
          </div>
        )}

        {/* Error */}
        {!isLoading && fetchError && (
          <div className="p-4 rounded-xl text-xs font-bold text-center"
            style={{ color: "#f87171", background: "rgba(248,113,113,0.08)", border: "1px solid rgba(248,113,113,0.2)", fontFamily: "var(--font-bc)" }}>
            ⚠ {fetchError}
          </div>
        )}

        {/* Empty */}
        {!isLoading && !fetchError && user && orders.length === 0 && (
          <div className="flex flex-col items-center justify-center py-24 gap-5">
            <div className="text-4xl opacity-20">📋</div>
            <p className="font-black uppercase tracking-widest text-gray-600" style={{ fontFamily: "var(--font-bc)" }}>
              NO ORDERS FOUND
            </p>
            <p className="text-xs text-gray-700 text-center max-w-xs">
              You have not placed any orders yet. Browse the store to find your next game.
            </p>
            <Link href="/"
              className="px-8 py-3 rounded-xl font-black uppercase tracking-widest text-sm"
              style={{ fontFamily: "var(--font-bc)", background: "#f4ff00", color: "#000", boxShadow: "0 0 18px rgba(244,255,0,0.25)" }}>
              BROWSE STORE
            </Link>
          </div>
        )}

        {/* Orders list */}
        {!isLoading && !fetchError && orders.length > 0 && (
          <div className="space-y-4">
            {orders.map(order => (
              <div key={order.id} style={{ ...CARD, border: "1px solid rgba(244,255,0,0.08)" }} className="overflow-hidden">
                <div className="h-[2px]" style={{ background: "linear-gradient(90deg,transparent,#f4ff00 30%,#00c8ff 70%,transparent)" }} />
                <div className="p-5">

                  {/* Order header */}
                  <div className="flex items-start justify-between gap-3 mb-4">
                    <div>
                      <p className="text-[10px] font-black uppercase tracking-widest mb-1" style={{ color: "rgba(244,255,0,0.5)", fontFamily: "var(--font-bc)" }}>
                        ORDER ID
                      </p>
                      <p className="text-xs font-bold text-gray-400" style={{ fontFamily: "var(--font-barlow)" }}>
                        #{order.id.slice(0, 8).toUpperCase()}
                      </p>
                    </div>
                    <StatusBadge status={order.status} />
                  </div>

                  {/* Items */}
                  <div className="mb-4 space-y-1.5">
                    <p className="text-[10px] font-black uppercase tracking-widest mb-2" style={{ color: "rgba(0,200,255,0.6)", fontFamily: "var(--font-bc)" }}>
                      ITEMS ({order.items.length})
                    </p>
                    {order.items.map((item, idx) => (
                      <div key={idx} className="flex items-center justify-between text-xs">
                        <span className="text-gray-300 font-medium truncate max-w-[70%]">{item.name}</span>
                        <span className="text-yellow-400 font-black shrink-0 ml-2" style={{ fontFamily: "var(--font-bc)" }}>{item.priceFormatted}</span>
                      </div>
                    ))}
                  </div>

                  {/* Footer */}
                  <div className="flex items-center justify-between pt-3" style={{ borderTop: "1px solid rgba(255,255,255,0.04)" }}>
                    <div>
                      <p className="text-[10px] text-gray-600 font-bold" style={{ fontFamily: "var(--font-bc)" }}>
                        {new Date(order.created_at).toLocaleDateString("en-LK", { year: "numeric", month: "short", day: "numeric" })}
                      </p>
                      <p className="text-[10px] text-gray-700 font-bold mt-0.5" style={{ fontFamily: "var(--font-bc)" }}>
                        {fmt(order.installment)}/mo × 3
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-[10px] font-black uppercase tracking-widest mb-0.5" style={{ color: "rgba(244,255,0,0.4)", fontFamily: "var(--font-bc)" }}>GRAND TOTAL</p>
                      <p className="font-black text-lg" style={{ fontFamily: "var(--font-bc)", color: "#f4ff00" }}>{fmt(order.grand_total)}</p>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

      </main>

      <Footer />
    </div>
  );
}
