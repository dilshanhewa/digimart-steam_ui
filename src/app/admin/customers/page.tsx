"use client";

import { useEffect, useState, useRef } from "react";
import Link from "next/link";
import { supabase } from "@/utils/supabase";
import AdminShell from "@/components/AdminShell";

interface Customer {
  phone: string;
  name: string;
  email: string;
  orderCount: number;
  totalSpent: number;
  lastOrder: string;
  statuses: string[];
}

const CARD: React.CSSProperties = {
  background: "rgba(255,255,255,0.03)",
  border: "1px solid rgba(255,255,255,0.07)",
  borderRadius: 10,
};

export default function CustomersPage() {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [filtered, setFiltered]   = useState<Customer[]>([]);
  const [loading, setLoading]     = useState(true);
  const [search, setSearch]       = useState("");
  const [sortBy, setSortBy]       = useState<"spent" | "orders" | "recent">("spent");
  const searchTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => {
    (async () => {
      const { data } = await supabase
        .from("orders")
        .select("customer_name,customer_phone,customer_email,grand_total,status,created_at")
        .order("created_at", { ascending: false })
        .limit(2000);

      if (!data) { setLoading(false); return; }

      // Aggregate by phone number
      const map = new Map<string, Customer>();
      data.forEach((o: any) => {
        const key = (o.customer_phone ?? "").trim();
        if (!key) return;
        if (map.has(key)) {
          const c = map.get(key)!;
          c.orderCount++;
          c.totalSpent += o.grand_total ?? 0;
          if (o.created_at > c.lastOrder) c.lastOrder = o.created_at;
          c.statuses.push(o.status);
        } else {
          map.set(key, {
            phone: key,
            name: o.customer_name ?? "Unknown",
            email: o.customer_email ?? "",
            orderCount: 1,
            totalSpent: o.grand_total ?? 0,
            lastOrder: o.created_at,
            statuses: [o.status],
          });
        }
      });

      const list = Array.from(map.values());
      setCustomers(list);
      setFiltered(sortList(list, "spent"));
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
      <div style={{ padding: "28px 32px", maxWidth: 1200 }}>

        {/* Header */}
        <div style={{ marginBottom: 22 }}>
          <h1 style={{ fontSize: 20, fontWeight: 700, color: "#f1f5f9", margin: 0 }}>Customers</h1>
          <p style={{ fontSize: 12, color: "#475569", margin: "4px 0 0" }}>
            {customers.length} unique customers from orders
          </p>
        </div>

        {/* Quick stats */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 14, marginBottom: 22 }}>
          {[
            { label: "Unique Customers", value: customers.length, color: "#F97316" },
            { label: "Repeat Buyers",    value: repeatCustomers,  color: "#22c55e" },
            { label: "Total Revenue",    value: `Rs. ${(totalRevenue).toLocaleString()}`, color: "#818CF8", big: false },
            { label: "Avg per Customer", value: `Rs. ${customers.length ? Math.round(totalRevenue / customers.length).toLocaleString() : 0}`, color: "#94a3b8", big: false },
          ].map(({ label, value, color }) => (
            <div key={label} style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.07)", borderRadius: 10, padding: "16px 18px" }}>
              <div style={{ fontSize: 10, color: "#475569", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 8 }}>{label}</div>
              <div style={{ fontSize: 20, fontWeight: 700, color }}>{value}</div>
            </div>
          ))}
        </div>

        {/* Search + sort row */}
        <div style={{ display: "flex", gap: 8, marginBottom: 16, alignItems: "center", flexWrap: "wrap" }}>
          <div style={{ position: "relative", flex: "1 1 200px" }}>
            <svg style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)", color: "#475569" }}
              width="13" height="13" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
              <circle cx="11" cy="11" r="8"/><path d="M21 21l-4.35-4.35"/>
            </svg>
            <input
              type="text"
              placeholder="Search by name, phone, or email…"
              value={search}
              onChange={e => handleSearch(e.target.value)}
              style={{ width: "100%", paddingLeft: 30, paddingRight: 12, paddingTop: 8, paddingBottom: 8, borderRadius: 7, border: "1px solid rgba(255,255,255,0.08)", background: "rgba(255,255,255,0.04)", color: "#e2e8f0", fontSize: 13, outline: "none", boxSizing: "border-box" }}
            />
          </div>
          <div style={{ display: "flex", gap: 6, fontSize: 12 }}>
            <span style={{ color: "#475569", paddingTop: 8 }}>Sort:</span>
            {(["spent", "orders", "recent"] as const).map(s => (
              <button key={s} onClick={() => handleSort(s)} style={{
                padding: "7px 12px", borderRadius: 7, cursor: "pointer", fontSize: 12, fontWeight: 600, border: "1px solid",
                background: sortBy === s ? "rgba(249,115,22,0.12)" : "transparent",
                borderColor: sortBy === s ? "rgba(249,115,22,0.3)" : "rgba(255,255,255,0.08)",
                color: sortBy === s ? "#F97316" : "#64748b",
                textTransform: "capitalize",
              }}>{s === "spent" ? "Top Spenders" : s === "orders" ? "Most Orders" : "Most Recent"}</button>
            ))}
          </div>
        </div>

        {/* Table */}
        <div style={{ ...CARD, overflow: "hidden" }}>
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead>
              <tr style={{ borderBottom: "1px solid rgba(255,255,255,0.06)" }}>
                {["Customer", "Phone", "Email", "Orders", "Total Spent", "Last Order", ""].map(h => (
                  <th key={h} style={{ padding: "10px 16px", textAlign: "left", fontSize: 10, color: "#475569", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.06em" }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading
                ? Array.from({ length: 8 }).map((_, i) => (
                  <tr key={i}><td colSpan={7} style={{ padding: "14px 16px" }}>
                    <div style={{ height: 14, borderRadius: 4, background: "rgba(255,255,255,0.04)", width: `${50 + (i % 4) * 12}%` }} />
                  </td></tr>
                ))
                : filtered.map(c => {
                  const deliveredCount = c.statuses.filter(s => s === "delivered").length;
                  const hasRepeat = c.orderCount > 1;
                  return (
                    <tr key={c.phone} style={{ borderBottom: "1px solid rgba(255,255,255,0.03)", cursor: "pointer" }}
                      onClick={() => { window.location.href = `/admin/customers/${encodeURIComponent(c.phone)}`; }}
                      onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = "rgba(255,255,255,0.01)"}
                      onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = "transparent"}>

                      <td style={{ padding: "12px 16px" }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                          <div style={{
                            width: 32, height: 32, borderRadius: "50%",
                            background: hasRepeat ? "rgba(249,115,22,0.15)" : "#1e293b",
                            border: `1px solid ${hasRepeat ? "rgba(249,115,22,0.3)" : "#334155"}`,
                            display: "flex", alignItems: "center", justifyContent: "center",
                            fontSize: 12, fontWeight: 700, color: hasRepeat ? "#F97316" : "#475569", flexShrink: 0,
                          }}>
                            {c.name[0].toUpperCase()}
                          </div>
                          <div>
                            <div style={{ fontSize: 13, color: "#e2e8f0", fontWeight: 500 }}>{c.name}</div>
                            {hasRepeat && <div style={{ fontSize: 10, color: "#F97316", fontWeight: 600 }}>REPEAT BUYER</div>}
                          </div>
                        </div>
                      </td>
                      <td style={{ padding: "12px 16px" }}>
                        <a href={`https://wa.me/${c.phone.replace(/\D/g, "")}`} target="_blank" rel="noopener noreferrer"
                          style={{ fontSize: 12, color: "#4ade80", textDecoration: "none" }}>{c.phone}</a>
                      </td>
                      <td style={{ padding: "12px 16px", fontSize: 12, color: "#475569" }}>
                        {c.email || "—"}
                      </td>
                      <td style={{ padding: "12px 16px" }}>
                        <div style={{ fontSize: 13, fontWeight: 600, color: "#e2e8f0" }}>{c.orderCount}</div>
                        {deliveredCount > 0 && <div style={{ fontSize: 10, color: "#22c55e" }}>{deliveredCount} delivered</div>}
                      </td>
                      <td style={{ padding: "12px 16px", fontSize: 13, fontWeight: 600, color: "#F97316", whiteSpace: "nowrap" }}>
                        Rs. {c.totalSpent.toLocaleString()}
                      </td>
                      <td style={{ padding: "12px 16px", fontSize: 12, color: "#475569", whiteSpace: "nowrap" }}>
                        {new Date(c.lastOrder).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}
                      </td>
                      <td style={{ padding: "12px 16px" }}>
                        <Link
                          href={`/admin/customers/${encodeURIComponent(c.phone)}`}
                          onClick={e => e.stopPropagation()}
                          style={{ fontSize: 12, color: "#64748b", textDecoration: "none", padding: "5px 10px", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 6, whiteSpace: "nowrap" }}
                        >
                          View →
                        </Link>
                      </td>
                    </tr>
                  );
                })
              }
              {!loading && filtered.length === 0 && (
                <tr>
                  <td colSpan={7} style={{ padding: "36px", textAlign: "center", color: "#334155", fontSize: 13 }}>
                    {search ? `No customers matching "${search}"` : "No customers yet."}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {!loading && filtered.length > 0 && (
          <div style={{ marginTop: 12, fontSize: 12, color: "#334155", textAlign: "right" }}>
            Showing {filtered.length} of {customers.length} customers
          </div>
        )}
      </div>
    </AdminShell>
  );
}
