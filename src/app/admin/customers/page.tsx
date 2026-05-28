"use client";
/* eslint-disable @typescript-eslint/no-explicit-any, react-hooks/exhaustive-deps */


import { useEffect, useState, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import AdminShell from "@/components/AdminShell";
import { getCustomersList } from "../actions";

interface Customer {
  phone: string;
  name: string;
  email: string;
  orderCount: number;
  totalSpent: number;
  lastOrder: string;
  statuses: string[];
}

export default function CustomersPage() {
  const router = useRouter();
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [filtered, setFiltered] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState<"spent" | "orders" | "recent">("spent");
  const searchTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => {
    (async () => {
      const res = await getCustomersList();
      if (res.success && res.customers) {
        setCustomers(res.customers);
        setFiltered(sortList(res.customers, "spent"));
      } else {
        console.error("Failed to load customer registry telemetry:", res.error);
      }
      setLoading(false);
    })();
  }, []);

  function sortList(list: Customer[], by: typeof sortBy) {
    return [...list].sort((a, b) => {
      if (by === "spent") return b.totalSpent - a.totalSpent;
      if (by === "orders") return b.orderCount - a.orderCount;
      return new Date(b.lastOrder).getTime() - new Date(a.lastOrder).getTime();
    });
  }

  function handleSearch(val: string) {
    setSearch(val);
    clearTimeout(searchTimer.current);
    searchTimer.current = setTimeout(() => {
      const q = val.trim().toLowerCase();
      const base = q
        ? customers.filter(c =>
            c.name.toLowerCase().includes(q) ||
            c.phone.includes(q) ||
            c.email.toLowerCase().includes(q))
        : customers;
      setFiltered(sortList(base, sortBy));
    }, 200);
  }

  function handleSort(by: typeof sortBy) {
    setSortBy(by);
    setFiltered(prev => sortList(prev, by));
  }

  const totalRevenue = customers.reduce((s, c) => s + c.totalSpent, 0);
  const repeatCustomers = customers.filter(c => c.orderCount > 1).length;

  return (
    <AdminShell>
      <div className="p-8 max-w-7xl w-full mx-auto space-y-8 font-mono">

        {/* ── Header ────────────────────────────────────────────────────────── */}
        <div className="border-b border-[#E8192C]/10 pb-6">
          <h1 className="hud-title text-2xl font-black text-white tracking-widest">
            CUSTOMER REGISTRY
          </h1>
          <p className="text-[11px] text-[#525252] mt-1 tracking-wider">
            TOTAL registered profiles: <span className="text-[#E8192C]">{customers.length.toLocaleString()}</span> unique users
          </p>
        </div>

        {/* ── Quick Stats Grid ────────────────────────────────────────────────── */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {[
            { label: "Unique profiles", value: customers.length.toLocaleString(), color: "orange", desc: "Digital profiles listed" },
            { label: "Repeat Buyers", value: repeatCustomers.toLocaleString(), color: "green", desc: "Users with >1 transactions" },
            { label: "Gross revenue", value: `Rs. ${totalRevenue.toLocaleString()}`, color: "cyan", desc: "Lifetime aggregated spend" },
            { 
              label: "Average user spend", 
              value: `Rs. ${customers.length ? Math.round(totalRevenue / customers.length).toLocaleString() : 0}`, 
              color: "purple", 
              desc: "Averaged ledger value per profile" 
            },
          ].map(({ label, value, color, desc }) => (
            <div key={label} className={`cyber-card ${color} p-5`}>
              <div className="text-[9px] text-[#525252] tracking-wider uppercase font-bold">{label}</div>
              <div className="text-xl font-black mt-2 mb-1 font-hud-title text-white tracking-wider">
                {value}
              </div>
              <div className="text-[10px] text-[#525252] font-semibold">{desc}</div>
            </div>
          ))}
        </div>

        {/* ── Filters Row ────────────────────────────────────────────────────── */}
        <div className="flex flex-col lg:flex-row gap-4 items-stretch lg:items-center">
          {/* Search box */}
          <div className="relative flex-1">
            <svg 
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#525252]"
              width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"
            >
              <circle cx="11" cy="11" r="8"/><path d="M21 21l-4.35-4.35"/>
            </svg>
            <input
              type="text"
              placeholder="Search user packets by name, phone or email..."
              value={search}
              onChange={e => handleSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 bg-black/45 border border-[#E8192C]/10 rounded-lg text-sm text-[#FFFFFF] placeholder-[#3A3A3A] outline-none focus:border-[#E8192C]/25"
            />
          </div>

          {/* Sort Buttons */}
          <div className="flex items-center gap-3 text-xs shrink-0 overflow-x-auto pb-1 lg:pb-0">
            <span className="text-[#525252] font-bold uppercase tracking-wider">Sort pipeline:</span>
            {[
              { id: "spent", label: "Top Spenders" },
              { id: "orders", label: "Most Orders" },
              { id: "recent", label: "Most Recent" }
            ].map(s => {
              const active = sortBy === s.id;
              return (
                <button 
                  key={s.id} 
                  onClick={() => handleSort(s.id as any)}
                  className={`px-3 py-1.5 rounded-lg text-[10px] font-black uppercase border transition-all duration-150 shrink-0 ${
                    active
                      ? "bg-[#E8192C]/10 border-[#E8192C]/30 text-[#E8192C]"
                      : "bg-transparent border-white/[0.04] text-[#525252] hover:text-white"
                  }`}
                >
                  {s.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* ── Table Grid ────────────────────────────────────────────────────── */}
        <div className="cyber-card p-0 overflow-hidden border border-[#E8192C]/10 shadow-[0_0_20px_rgba(0,0,0,0.4)]">
          <div className="overflow-x-auto hud-scrollbar hud-scrollbar-orange">
            <table className="cyber-table">
              <thead>
                <tr>
                  <th>CUSTOMER ID</th>
                  <th>PHONE CONNECTION</th>
                  <th>EMAIL HOST</th>
                  <th>TRANSACTIONS</th>
                  <th>LIFETIME SPEND</th>
                  <th>LAST ACTIVITY</th>
                  <th>OPERATIONS</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  Array.from({ length: 8 }).map((_, i) => (
                    <tr key={i}>
                      <td colSpan={7} className="p-6">
                        <div className="h-6 bg-white/[0.02] rounded animate-pulse w-full" />
                      </td>
                    </tr>
                  ))
                ) : (
                  filtered.map(c => {
                    const deliveredCount = c.statuses.filter(s => s === "delivered").length;
                    const hasRepeat = c.orderCount > 1;
                    return (
                      <tr 
                        key={c.phone} 
                        onClick={() => router.push(`/admin/customers/${encodeURIComponent(c.phone)}`)}
                        className="cursor-pointer hover:bg-white/[0.015]"
                      >
                        <td>
                          <div className="flex items-center gap-3">
                            <div 
                              className={`w-8 h-8 rounded-lg border flex items-center justify-center text-xs font-black shrink-0 ${
                                hasRepeat 
                                  ? "bg-[#E8192C]/10 border-[#E8192C]/35 text-[#E8192C] shadow-[0_0_8px_rgba(232,25,44,0.15)]" 
                                  : "bg-black border-[#E8192C]/15 text-[#525252]"
                              }`}
                            >
                              {c.name[0].toUpperCase()}
                            </div>
                            <div>
                              <div className="text-xs font-bold text-white tracking-wide">{c.name}</div>
                              {hasRepeat && (
                                <div className="text-[8px] text-[#E8192C] font-black tracking-widest uppercase mt-0.5">
                                  [REPEAT BUYER]
                                </div>
                              )}
                            </div>
                          </div>
                        </td>
                        <td>
                          <a 
                            href={`https://wa.me/${c.phone.replace(/\D/g, "")}`} 
                            target="_blank" 
                            rel="noopener noreferrer"
                            onClick={e => e.stopPropagation()}
                            className="text-xs font-bold text-emerald-400 hover:underline font-mono"
                          >
                            {c.phone}
                          </a>
                        </td>
                        <td className="text-xs text-[#525252] font-mono">
                          {c.email || "—"}
                        </td>
                        <td>
                          <div className="text-xs font-bold text-white font-mono">{c.orderCount} cycles</div>
                          {deliveredCount > 0 && (
                            <div className="text-[10px] text-emerald-400 font-mono font-bold uppercase mt-0.5">
                              {deliveredCount} completed
                            </div>
                          )}
                        </td>
                        <td className="text-xs font-bold text-[#E8192C] font-mono">
                          Rs. {c.totalSpent.toLocaleString()}
                        </td>
                        <td className="text-[11px] text-[#525252] font-mono">
                          {new Date(c.lastOrder).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}
                        </td>
                        <td>
                          <Link
                            href={`/admin/customers/${encodeURIComponent(c.phone)}`}
                            className="cyber-btn text-[10px] py-1 px-3"
                          >
                            OPEN →
                          </Link>
                        </td>
                      </tr>
                    );
                  })
                )}
                {!loading && filtered.length === 0 && (
                  <tr>
                    <td colSpan={7} className="p-12 text-center text-[#525252] text-xs font-bold tracking-widest uppercase">
                      {search ? `No customer profiles matching search query "${search}"` : "No registered profile database entries."}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {!loading && filtered.length > 0 && (
          <div className="text-right text-[11px] text-[#525252] font-bold uppercase">
            REGISTRY LISTING: showing {filtered.length} of {customers.length} ledger packets
          </div>
        )}

      </div>
    </AdminShell>
  );
}
