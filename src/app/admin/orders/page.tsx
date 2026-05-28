"use client";
/* eslint-disable @typescript-eslint/no-explicit-any, react-hooks/set-state-in-effect, react-hooks/exhaustive-deps */


import { useEffect, useState, useCallback, useRef } from "react";
import Link from "next/link";
import AdminShell from "@/components/AdminShell";
import { getOrdersList } from "../actions";

const STATUS_COLORS: Record<string, string> = {
  pending: "var(--neon-orange)",
  processing: "var(--neon-cyan)",
  delivered: "var(--neon-green)",
  cancelled: "var(--neon-red)",
  refunded: "var(--neon-purple)",
};

const PAGE_SIZE = 50;

export default function OrdersPage() {
  const [orders, setOrders] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(0);
  const [statusFilter, setStatusFilter] = useState("");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const searchTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const load = useCallback(async (pg: number, status: string, q: string) => {
    setLoading(true);
    const res = await getOrdersList(pg, PAGE_SIZE, status, q);
    if (res.success && res.orders) {
      setOrders(res.orders);
      setTotal(res.total);
    } else {
      console.error("[admin/orders] load error:", res.error);
      setOrders([]);
      setTotal(0);
    }
    setLoading(false);
  }, []);

  useEffect(() => { load(page, statusFilter, search); }, [page, statusFilter, load]);

  function handleSearch(val: string) {
    setSearch(val);
    clearTimeout(searchTimer.current);
    searchTimer.current = setTimeout(() => { setPage(0); load(0, statusFilter, val); }, 300);
  }

  const totalPages = Math.ceil(total / PAGE_SIZE);

  return (
    <AdminShell>
      <div className="p-8 max-w-7xl w-full mx-auto space-y-8 font-mono">

        {/* ── Header ────────────────────────────────────────────────────────── */}
        <div className="border-b border-[#E8192C]/10 pb-6">
          <h1 className="hud-title text-2xl font-black text-white tracking-widest">
            TRANSACTION LOGS
          </h1>
          <p className="text-[11px] text-[#525252] mt-1 tracking-wider">
            SYSTEM registry counts: <span className="text-[#E8192C]">{total.toLocaleString()}</span> entries loaded
          </p>
        </div>

        {/* ── Filters Row ────────────────────────────────────────────────────── */}
        <div className="flex flex-col lg:flex-row gap-4 items-stretch lg:items-center">
          {/* Futuristic Search Box */}
          <div className="relative flex-1">
            <svg 
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#525252]"
              width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"
            >
              <circle cx="11" cy="11" r="8"/><path d="M21 21l-4.35-4.35"/>
            </svg>
            <input
              type="text"
              placeholder="Decrypt logs by customer name or phone..."
              value={search}
              onChange={e => handleSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 bg-black/45 border border-[#E8192C]/10 rounded-lg text-sm text-[#FFFFFF] placeholder-[#3A3A3A] outline-none focus:border-[#E8192C]/25"
            />
          </div>

          {/* Status Buttons */}
          <div className="flex gap-2 shrink-0 overflow-x-auto pb-1 lg:pb-0">
            {[{ v: "", l: "All" }, { v: "pending", l: "Pending" }, { v: "processing", l: "Processing" }, { v: "delivered", l: "Delivered" }, { v: "cancelled", l: "Cancelled" }, { v: "refunded", l: "Refunded" }].map(({ v, l }) => {
              const active = statusFilter === v;
              const color = STATUS_COLORS[v] ?? "var(--neon-orange)";
              return (
                <button 
                  key={v} 
                  onClick={() => { setStatusFilter(v); setPage(0); load(0, v, search); }}
                  className="px-4 py-2 rounded-lg text-xs font-black uppercase border transition-all duration-150 shrink-0"
                  style={{
                    backgroundColor: active ? `${color}15` : "transparent",
                    borderColor: active ? `${color}45` : "rgba(255,255,255,0.04)",
                    color: active ? color : "#525252",
                    boxShadow: active ? `0 0 8px ${color}15` : "none",
                  }}
                >
                  {l}
                </button>
              );
            })}
          </div>
        </div>

        {/* ── Cyber Table ────────────────────────────────────────────────────── */}
        <div className="cyber-card p-0 overflow-hidden border border-[#E8192C]/10 shadow-[0_0_20px_rgba(0,0,0,0.4)]">
          <div className="overflow-x-auto hud-scrollbar hud-scrollbar-orange">
            <table className="cyber-table">
              <thead>
                <tr>
                  <th>CUSTOMER PACKET</th>
                  <th>ITEMS IN TRANSIT</th>
                  <th>GRAND TOTAL</th>
                  <th>PIPELINE STATUS</th>
                  <th>TELEMETRY DATE</th>
                  <th>LOG OPERATIONS</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  Array.from({ length: 8 }).map((_, i) => (
                    <tr key={i}>
                      <td colSpan={6} className="p-6">
                        <div className="h-6 bg-white/[0.02] rounded animate-pulse w-full" />
                      </td>
                    </tr>
                  ))
                ) : (
                  orders.map(o => (
                    <tr key={o.id} className="hover:bg-white/[0.015]">
                      <td>
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-lg bg-black border border-[#E8192C]/15 flex items-center justify-center text-xs font-black text-[#E8192C] shadow-[inset_0_0_8px_rgba(232,25,44,0.1)]">
                            {(o.customer_name ?? "?")[0].toUpperCase()}
                          </div>
                          <div>
                            <div className="text-xs font-bold text-white tracking-wide">{o.customer_name}</div>
                            <div className="text-[10px] text-[#525252] font-mono mt-0.5">{o.customer_phone}</div>
                          </div>
                        </div>
                      </td>

                      <td className="text-xs font-mono text-[#A8A8A8]">
                        <div className="truncate max-w-[200px]" title={(o.items ?? []).map((i: any) => i.name).join(", ")}>
                          {(o.items ?? []).map((i: any) => i.name).join(", ")}
                        </div>
                        <div className="text-[10px] text-[#525252] mt-0.5 font-bold uppercase">
                          {(o.items ?? []).length} digital cartridge{(o.items ?? []).length !== 1 ? "s" : ""}
                        </div>
                      </td>

                      <td className="text-xs font-bold text-white font-mono">
                        Rs. {(o.grand_total ?? 0).toLocaleString()}
                      </td>

                      <td>
                        <StatusBadge status={o.status} />
                      </td>

                      <td className="text-[11px] text-[#525252] font-mono">
                        {new Date(o.created_at).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}
                      </td>

                      <td>
                        <Link 
                          href={`/admin/orders/${o.id}`} 
                          className="cyber-btn text-[10px] py-1 px-3"
                        >
                          DECRYPT →
                        </Link>
                      </td>
                    </tr>
                  ))
                )}
                {!loading && orders.length === 0 && (
                  <tr>
                    <td colSpan={6} className="p-12 text-center text-[#525252] text-xs font-bold tracking-widest uppercase">
                      {search ? `No log packets matching query "${search}"` : "No transactional packets logged."}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* ── Pagination Controls ────────────────────────────────────────────── */}
        {totalPages > 1 && (
          <div className="flex gap-3 justify-end items-center border-t border-[#E8192C]/5 pt-4">
            <button
              onClick={() => setPage(p => Math.max(0, p - 1))}
              disabled={page === 0}
              className={`cyber-btn text-xs py-1.5 ${page === 0 ? "disabled" : ""}`}
            >
              ← PREV
            </button>
            <span className="text-xs text-[#525252] font-mono">
              CYCLE: {page + 1} / {totalPages} · LOAD: {total} logs
            </span>
            <button
              onClick={() => setPage(p => Math.min(totalPages - 1, p + 1))}
              disabled={page >= totalPages - 1}
              className={`cyber-btn text-xs py-1.5 ${page >= totalPages - 1 ? "disabled" : ""}`}
            >
              NEXT →
            </button>
          </div>
        )}

      </div>
    </AdminShell>
  );
}

function StatusBadge({ status }: { status: string }) {
  const color = STATUS_COLORS[status] ?? "#525252";
  return (
    <span
      className="text-[9px] font-bold font-mono px-2.5 py-0.5 rounded-full inline-block tracking-widest border uppercase"
      style={{
        backgroundColor: `${color}10`,
        color,
        borderColor: `${color}35`,
        boxShadow: `0 0 4px ${color}10`,
      }}
    >
      {status}
    </span>
  );
}
