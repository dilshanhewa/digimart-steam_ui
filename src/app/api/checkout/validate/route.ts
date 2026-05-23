import { NextResponse } from "next/server";
import { fetchLiveSteamPrice } from "@/utils/priceEngine";
import { getExchangeRate } from "@/utils/exchangeRate";
import { supabaseAdmin } from "@/utils/supabase";

interface ValidationItem {
  id: number;
  name: string;
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const items: ValidationItem[] = body.items || [];

    if (items.length === 0) {
      return NextResponse.json({ error: "Cart is empty" }, { status: 400 });
    }

    const exchangeRate = await getExchangeRate();
    const validatedItems = [];

    // Step 1: Query local Supabase products cache (Layer 2) for these App IDs
    const now = Date.now();
    const itemIds = items.map((item) => item.id);
    const dbCutoff = new Date(now - 12 * 3600 * 1000); // 12-hour database cache TTL

    let dbRows: any[] | null = null;
    try {
      const { data, error } = await supabaseAdmin
        .from("products")
        .select("*")
        .in("id", itemIds);
      if (!error) {
        dbRows = data;
      }
    } catch (dbQueryErr) {
      console.error("[Checkout Validate] Failed to query local DB cache:", dbQueryErr);
    }

    // Step 2: Loop and validate each item
    for (const item of items) {
      let liveFinalUsd = 0;
      let name = item.name;
      let isFree = false;
      let resolved = false;

      const cachedRow = dbRows?.find((r) => r.id === item.id);

      if (cachedRow) {
        const cachedAt = new Date(cachedRow.cached_at);
        const isFresh = cachedAt > dbCutoff;

        if (isFresh) {
          liveFinalUsd = cachedRow.final_price_usd / 100; // Cents to Dollars
          name = cachedRow.name;
          isFree = cachedRow.is_free;
          resolved = true;
          console.log(`[Checkout Validate] Database Cache Hit (Fresh) for App ID ${item.id}: ${name}`);
        }
      }

      // Step 3: Cache Miss or Stale Cache -> Fetch Live from Steam Store API (Layer 3)
      if (!resolved) {
        console.log(`[Checkout Validate] Database Cache Miss/Stale for App ID ${item.id}. Querying live Steam API...`);
        const liveData = await fetchLiveSteamPrice(item.id);

        if (!liveData.success) {
          // Resiliency Fallback: if Steam is down or rate-limiting (429), fall back to stale DB cache if available
          if (cachedRow) {
            console.warn(`[Checkout Validate] Steam API error for App ID ${item.id}. Resiliency fallback to stale cache.`);
            liveFinalUsd = cachedRow.final_price_usd / 100;
            name = cachedRow.name;
            isFree = cachedRow.is_free;
          } else {
            return NextResponse.json({
              error: `Failed to retrieve live Steam price details for: ${item.name || `App ID ${item.id}`}`
            }, { status: 500 });
          }
        } else {
          liveFinalUsd = (liveData.final || 0) / 100; // Cents to Dollars
          name = liveData.name || item.name;
          isFree = liveData.isFree || false;

          // Asynchronously upsert fresh details to DB cache so the shop page updates in real-time
          (async () => {
            try {
              const { error } = await supabaseAdmin.from("products").upsert({
                id: item.id,
                name,
                initial_price_usd: liveData.initial || 0,
                final_price_usd: liveData.final || 0,
                discount_percent: liveData.initial ? Math.round(((liveData.initial - liveData.final!) / liveData.initial) * 100) : 0,
                is_free: isFree,
                cached_at: new Date().toISOString(),
              });
              if (error) {
                console.warn(`[Auto-Reconciliation Failed] appid ${item.id}:`, error.message);
              }
            } catch (dbErr: any) {
              console.warn(`[Auto-Reconciliation Error] appid ${item.id}:`, dbErr?.message || dbErr);
            }
          })();
        }
      }

      if (isFree) {
        return NextResponse.json({
          error: `Game "${name}" has become free or unavailable and cannot be purchased.`
        }, { status: 400 });
      }

      const baseLkr = liveFinalUsd * exchangeRate;
      
      // Calculate exact Sri Lankan storefront formulas matching checkout page
      const profit = Math.max(1000, baseLkr * 0.10);
      const subtotalLkr = baseLkr + profit;
      const totalLkr = Math.round(subtotalLkr * 1.14);
      const installmentLkr = totalLkr / 3;

      const fmt = (n: number) => `Rs. ${Math.round(n).toLocaleString("en-LK")}`;

      const validated = {
        id: item.id,
        name: name,
        priceUsd: liveFinalUsd,
        priceLkr: totalLkr,
        priceFormatted: fmt(installmentLkr), // The client uses formatted monthly installments
        totalFormatted: fmt(totalLkr),
      };

      validatedItems.push(validated);
    }

    return NextResponse.json({
      success: true,
      exchangeRate,
      items: validatedItems,
    });

  } catch (err: any) {
    console.error("[Checkout Validate API Error]:", err);
    return NextResponse.json({ error: "Internal validation gate failure" }, { status: 500 });
  }
}
