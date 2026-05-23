"use server";
/* eslint-disable @typescript-eslint/no-explicit-any */


import { supabaseAdmin } from "@/utils/supabase";

interface Product {
  id: number;
  name: string;
  image_url: string;
  final_price_usd: number;
  initial_price_usd: number;
  discount_percent: number;
  metascore: number | null;
  genres: string[];
  is_active: boolean;
}

interface Customer {
  phone: string;
  name: string;
  email: string;
  orderCount: number;
  totalSpent: number;
  lastOrder: string;
  statuses: string[];
}

function getDateStr(d: Date) {
  return d.toISOString().split("T")[0];
}

/**
 * Fetch main dashboard stats securely on the server bypassing RLS
 */
export async function getDashboardStats() {
  try {
    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();
    const chartStart = new Date(now);
    chartStart.setDate(now.getDate() - 6);

    const [
      { count: totalProducts },
      { count: activeProducts },
      { count: totalOrders },
      { data: allOrders },
      { data: revenueData },
      { data: monthData },
    ] = await Promise.all([
      supabaseAdmin.from("products").select("*", { count: "exact", head: true }),
      supabaseAdmin.from("products").select("*", { count: "exact", head: true }).eq("is_active", true),
      supabaseAdmin.from("orders").select("*", { count: "exact", head: true }),
      supabaseAdmin.from("orders").select("id,status,grand_total,customer_name,customer_phone,items,created_at")
        .order("created_at", { ascending: false }).limit(8),
      supabaseAdmin.from("orders").select("grand_total,status,created_at")
        .gte("created_at", chartStart.toISOString()),
      supabaseAdmin.from("orders").select("grand_total")
        .eq("status", "delivered").gte("created_at", monthStart),
    ]);

    const orders = allOrders ?? [];
    const chart7 = revenueData ?? [];

    // Revenue calculations (count only delivered orders as revenue)
    const { data: deliveredAll } = await supabaseAdmin
      .from("orders").select("grand_total").eq("status", "delivered");
    const totalRevenue = (deliveredAll ?? []).reduce((s: number, o: any) => s + (o.grand_total ?? 0), 0);
    const monthRevenue = (monthData ?? []).reduce((s: number, o: any) => s + (o.grand_total ?? 0), 0);
    const deliveredCount = (deliveredAll ?? []).length;

    // Last 7 days chart setup
    const last7 = Array.from({ length: 7 }, (_, i) => {
      const d = new Date(now);
      d.setDate(now.getDate() - (6 - i));
      return getDateStr(d);
    });
    const dayMap = new Map(last7.map(d => [d, { date: d, revenue: 0, orders: 0 }]));
    chart7.forEach((o: any) => {
      const day = o.created_at?.split("T")[0];
      if (day && dayMap.has(day)) {
        dayMap.get(day)!.orders++;
        if (o.status === "delivered") {
          dayMap.get(day)!.revenue += o.grand_total ?? 0;
        }
      }
    });

    return {
      success: true,
      stats: {
        totalProducts: totalProducts ?? 0,
        activeProducts: activeProducts ?? 0,
        totalOrders: totalOrders ?? 0,
        pendingOrders: orders.filter((x: any) => x.status === "pending").length,
        processingOrders: orders.filter((x: any) => x.status === "processing").length,
        deliveredOrders: orders.filter((x: any) => x.status === "delivered").length,
        totalRevenue,
        monthRevenue,
        avgOrderValue: deliveredCount ? totalRevenue / deliveredCount : 0,
      },
      recentOrders: orders,
      chartData: last7.map(d => dayMap.get(d)!),
    };
  } catch (err: any) {
    console.error("[getDashboardStats] Server Error:", err);
    return {
      success: false,
      error: err?.message || String(err),
    };
  }
}

/**
 * Fetch products securely on the server bypassing RLS
 */
export async function getProductsList(pg: number, pageSize: number, query: string, activeFilter: string) {
  try {
    let q = supabaseAdmin
      .from("products")
      .select("id,name,image_url,final_price_usd,initial_price_usd,discount_percent,metascore,genres,is_active", { count: "exact" })
      .order("name", { ascending: true })
      .range(pg * pageSize, (pg + 1) * pageSize - 1);

    if (query) q = q.ilike("name", `%${query}%`);
    if (activeFilter === "active") q = q.eq("is_active", true);
    if (activeFilter === "inactive") q = q.eq("is_active", false);

    const { data, count, error } = await q;
    if (error) throw error;

    return {
      success: true,
      products: (data as Product[]) ?? [],
      total: count ?? 0,
    };
  } catch (err: any) {
    console.error("[getProductsList] Server Error:", err);
    return {
      success: false,
      error: err?.message || String(err),
    };
  }
}

/**
 * Update product active state securely bypassing RLS
 */
export async function toggleProductActive(id: number, is_active: boolean) {
  try {
    const { error } = await supabaseAdmin
      .from("products")
      .update({ is_active })
      .eq("id", id);
    if (error) throw error;
    return { success: true };
  } catch (err: any) {
    console.error("[toggleProductActive] Server Error:", err);
    return { success: false, error: err?.message || String(err) };
  }
}

/**
 * Fetch transactions list securely on the server bypassing RLS
 */
export async function getOrdersList(pg: number, pageSize: number, status: string, q: string) {
  try {
    let query = supabaseAdmin
      .from("orders")
      .select("*", { count: "exact" })
      .order("created_at", { ascending: false })
      .range(pg * pageSize, (pg + 1) * pageSize - 1);

    if (status) query = query.eq("status", status);
    if (q.trim()) {
      query = query.or(`customer_name.ilike.%${q.trim()}%,customer_phone.ilike.%${q.trim()}%`);
    }

    const { data, count, error } = await query;
    if (error) throw error;

    return {
      success: true,
      orders: data ?? [],
      total: count ?? 0,
    };
  } catch (err: any) {
    console.error("[getOrdersList] Server Error:", err);
    return {
      success: false,
      error: err?.message || String(err),
    };
  }
}

/**
 * Fetch customers registry securely on the server bypassing RLS
 */
export async function getCustomersList() {
  try {
    const { data, error } = await supabaseAdmin
      .from("orders")
      .select("customer_name,customer_phone,customer_email,grand_total,status,created_at")
      .order("created_at", { ascending: false })
      .limit(2000);

    if (error) throw error;

    const map = new Map<string, Customer>();
    (data ?? []).forEach((o: any) => {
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

    return {
      success: true,
      customers: Array.from(map.values()),
    };
  } catch (err: any) {
    console.error("[getCustomersList] Server Error:", err);
    return {
      success: false,
      error: err?.message || String(err),
    };
  }
}

/**
 * Fetch analytics reports securely on the server bypassing RLS
 */
export async function getAnalyticsData() {
  try {
    const now = new Date();
    const start = new Date(now);
    start.setDate(now.getDate() - 29);

    const { data: orders, error } = await supabaseAdmin
      .from("orders")
      .select("grand_total,status,created_at,items")
      .gte("created_at", start.toISOString())
      .order("created_at", { ascending: true });

    if (error) throw error;

    const days = Array.from({ length: 30 }, (_, i) => {
      const d = new Date(now);
      d.setDate(now.getDate() - (29 - i));
      return d.toISOString().split("T")[0];
    });

    const dayMap = new Map(days.map(d => [d, { date: d, revenue: 0, orders: 0 }]));
    orders.forEach((o: any) => {
      const day = o.created_at?.split("T")[0];
      if (!day || !dayMap.has(day)) return;
      const entry = dayMap.get(day)!;
      entry.orders++;
      if (o.status === "delivered") entry.revenue += o.grand_total ?? 0;
    });

    const statusMap = new Map<string, number>();
    orders.forEach((o: any) => {
      statusMap.set(o.status, (statusMap.get(o.status) ?? 0) + 1);
    });

    const statusBreak = ["pending", "processing", "delivered", "cancelled", "refunded"]
      .map(s => ({ status: s, count: statusMap.get(s) ?? 0 }))
      .filter(s => s.count > 0);

    const gameMap = new Map<number, { name: string; count: number; id: number }>();
    orders.forEach((o: any) => {
      (o.items ?? []).forEach((item: any) => {
        const k = item.id;
        if (gameMap.has(k)) gameMap.get(k)!.count++;
        else gameMap.set(k, { id: item.id, name: item.name, count: 1 });
      });
    });

    const topGames = Array.from(gameMap.values())
      .sort((a, b) => b.count - a.count)
      .slice(0, 8);

    const delivered = orders.filter((o: any) => o.status === "delivered");
    const totalRevenue = delivered.reduce((s: number, o: any) => s + (o.grand_total ?? 0), 0);
    const bestDay = days.map(d => dayMap.get(d)!).reduce((best, d) => d.revenue > best.revenue ? d : best, { date: "", revenue: 0 });

    return {
      success: true,
      chart30: days.map(d => dayMap.get(d)!),
      statusBreak,
      topGames,
      summary: {
        totalRevenue,
        totalOrders: orders.length,
        avgOrder: delivered.length ? totalRevenue / delivered.length : 0,
        bestDay,
      },
    };
  } catch (err: any) {
    console.error("[getAnalyticsData] Server Error:", err);
    return {
      success: false,
      error: err?.message || String(err),
    };
  }
}

/**
 * Fetch product catalog statistics securely bypassing RLS
 */
export async function getProductStats() {
  try {
    const todayIso = new Date(new Date().setHours(0, 0, 0, 0)).toISOString();
    const sevenDaysAgoIso = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
    const dayAgoIso = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();

    const [tot, act, inact, sale, free, syncedToday, stale, lastSync, addedToday] = await Promise.all([
      supabaseAdmin.from("products").select("*", { count: "exact", head: true }),
      supabaseAdmin.from("products").select("*", { count: "exact", head: true }).eq("is_active", true),
      supabaseAdmin.from("products").select("*", { count: "exact", head: true }).eq("is_active", false),
      supabaseAdmin.from("products").select("*", { count: "exact", head: true }).gt("discount_percent", 0),
      supabaseAdmin.from("products").select("*", { count: "exact", head: true }).eq("final_price_usd", 0),
      supabaseAdmin.from("products").select("*", { count: "exact", head: true }).gte("cached_at", dayAgoIso),
      supabaseAdmin.from("products").select("*", { count: "exact", head: true }).lt("cached_at", sevenDaysAgoIso),
      supabaseAdmin.from("products").select("cached_at").order("cached_at", { ascending: false }).limit(1).maybeSingle(),
      supabaseAdmin.from("products").select("*", { count: "exact", head: true }).gte("created_at", todayIso),
    ]);

    return {
      success: true,
      stats: {
        total: tot.count ?? 0,
        active: act.count ?? 0,
        inactive: inact.count ?? 0,
        onSale: sale.count ?? 0,
        free: free.count ?? 0,
        addedToday: addedToday.error ? null : (addedToday.count ?? 0),
        syncedToday: syncedToday.count ?? 0,
        stale: stale.count ?? 0,
        lastSyncAt: lastSync.data?.cached_at ?? null,
      }
    };
  } catch (err: any) {
    console.error("[getProductStats] Server Error:", err);
    return { success: false, error: err?.message || String(err) };
  }
}

/**
 * Fetch synchronization runs logs securely bypassing RLS
 */
export async function getSyncRuns() {
  try {
    const { data, error } = await supabaseAdmin
      .from("sync_runs")
      .select("id,started_at,finished_at,status,synced_count,total_count,error_message")
      .order("started_at", { ascending: false })
      .limit(10);
    if (error) throw error;
    return { success: true, syncRuns: data ?? [] };
  } catch (err: any) {
    console.error("[getSyncRuns] Server Error:", err);
    return { success: false, error: err?.message || String(err) };
  }
}

/**
 * Fetch a single product securely on the server bypassing RLS
 */
export async function getProductDetail(id: number) {
  try {
    const { data, error } = await supabaseAdmin
      .from("products")
      .select("id,name,image_url,initial_price_usd,final_price_usd,discount_percent,metascore,genres,platforms,is_active")
      .eq("id", id)
      .maybeSingle();
    if (error) throw error;
    return { success: true, data };
  } catch (err: any) {
    console.error("[getProductDetail] Server Error:", err);
    return { success: false, error: err?.message || String(err) };
  }
}

/**
 * Update product details securely on the server bypassing RLS
 */
export async function updateProduct(id: number, data: any) {
  try {
    const { error } = await supabaseAdmin
      .from("products")
      .update({
        name: data.name,
        image_url: data.image_url,
        initial_price_usd: data.initial_price_usd,
        final_price_usd: data.final_price_usd,
        discount_percent: data.discount_percent,
        metascore: data.metascore,
        genres: data.genres,
        platforms: data.platforms,
        is_active: data.is_active,
        is_free: data.final_price_usd === 0,
      })
      .eq("id", id);
    if (error) throw error;
    return { success: true };
  } catch (err: any) {
    console.error("[updateProduct] Server Error:", err);
    return { success: false, error: err?.message || String(err) };
  }
}

/**
 * Delete product securely on the server bypassing RLS
 */
export async function deleteProduct(id: number) {
  try {
    const { error } = await supabaseAdmin
      .from("products")
      .delete()
      .eq("id", id);
    if (error) throw error;
    return { success: true };
  } catch (err: any) {
    console.error("[deleteProduct] Server Error:", err);
    return { success: false, error: err?.message || String(err) };
  }
}

/**
 * Create a new product manually secure on the server bypassing RLS
 */
export async function createProduct(data: any) {
  try {
    const { error } = await supabaseAdmin
      .from("products")
      .insert({
        id: data.id,
        name: data.name,
        image_url: data.image_url,
        initial_price_usd: data.initial_price_usd,
        final_price_usd: data.final_price_usd,
        discount_percent: data.discount_percent,
        metascore: data.metascore,
        genres: data.genres,
        platforms: data.platforms,
        is_active: data.is_active,
        is_free: data.final_price_usd === 0,
        cached_at: new Date().toISOString(),
      });
    if (error) throw error;
    return { success: true };
  } catch (err: any) {
    console.error("[createProduct] Server Error:", err);
    return { success: false, error: err?.message || String(err) };
  }
}

/**
 * Fetch order detail securely on the server bypassing RLS
 */
export async function getOrderDetail(id: string) {
  try {
    const { data, error } = await supabaseAdmin
      .from("orders")
      .select("*")
      .eq("id", id)
      .maybeSingle();
    if (error) throw error;
    return { success: true, data };
  } catch (err: any) {
    console.error("[getOrderDetail] Server Error:", err);
    return { success: false, error: err?.message || String(err) };
  }
}

/**
 * Update order fields securely on the server bypassing RLS
 */
export async function updateOrder(id: string, patch: any) {
  try {
    const { error } = await supabaseAdmin
      .from("orders")
      .update(patch)
      .eq("id", id);
    if (error) throw error;
    return { success: true };
  } catch (err: any) {
    console.error("[updateOrder] Server Error:", err);
    return { success: false, error: err?.message || String(err) };
  }
}

/**
 * Fetch customer history and metadata securely on the server bypassing RLS
 */
export async function getCustomerDetail(phone: string) {
  try {
    const [ordersRes, metaRes] = await Promise.all([
      supabaseAdmin
        .from("orders")
        .select("id,customer_name,customer_email,grand_total,status,items,created_at")
        .eq("customer_phone", phone)
        .order("created_at", { ascending: false }),
      supabaseAdmin
        .from("customer_meta")
        .select("*")
        .eq("phone", phone)
        .maybeSingle(),
    ]);

    if (ordersRes.error) throw ordersRes.error;
    if (metaRes.error) throw metaRes.error;

    return {
      success: true,
      orders: ordersRes.data ?? [],
      meta: metaRes.data ?? null,
    };
  } catch (err: any) {
    console.error("[getCustomerDetail] Server Error:", err);
    return { success: false, error: err?.message || String(err) };
  }
}

/**
 * Save customer metadata securely on the server bypassing RLS
 */
export async function saveCustomerMeta(phone: string, meta: any) {
  try {
    const { error } = await supabaseAdmin
      .from("customer_meta")
      .upsert({
        phone,
        notes: meta.notes,
        is_blocked: meta.is_blocked,
        tags: meta.tags,
        updated_at: new Date().toISOString(),
      });
    if (error) throw error;
    return { success: true };
  } catch (err: any) {
    console.error("[saveCustomerMeta] Server Error:", err);
    return { success: false, error: err?.message || String(err) };
  }
}


