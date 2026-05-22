import { NextResponse } from "next/server";
import { fetchLiveSteamPrice } from "@/utils/priceEngine";
import { getExchangeRate } from "@/utils/currency";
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
    let priceChanged = false;

    // Direct synchronous lookup for each item in the cart (bypassing DB cache)
    for (const item of items) {
      const liveData = await fetchLiveSteamPrice(item.id);

      if (!liveData.success) {
        return NextResponse.json({
          error: `Failed to retrieve live Steam price details for: ${item.name || `App ID ${item.id}`}`
        }, { status: 500 });
      }

      if (liveData.isFree) {
        return NextResponse.json({
          error: `Game "${item.name}" has become free or unavailable and cannot be purchased.`
        }, { status: 400 });
      }

      const liveFinalUsd = (liveData.final || 0) / 100; // Cents to Dollars
      const baseLkr = liveFinalUsd * exchangeRate;
      
      // Calculate exact Sri Lankan storefront formulas matching checkout page
      const profit = Math.max(1000, baseLkr * 0.10);
      const subtotalLkr = baseLkr + profit;
      const totalLkr = Math.round(subtotalLkr * 1.14);
      const installmentLkr = totalLkr / 3;

      const fmt = (n: number) => `Rs. ${Math.round(n).toLocaleString("en-LK")}`;

      const validated = {
        id: item.id,
        name: liveData.name || item.name,
        priceUsd: liveFinalUsd,
        priceLkr: totalLkr,
        priceFormatted: fmt(installmentLkr), // The client uses formatted monthly installments
        totalFormatted: fmt(totalLkr),
      };

      validatedItems.push(validated);

      // Perform asynchronous DB cache auto-reconciliation so users immediately see correct prices on shop page
      (async () => {
        try {
          const { error } = await supabaseAdmin.from("products").upsert({
            id: item.id,
            name: liveData.name || item.name,
            initial_price_usd: liveData.initial || 0,
            final_price_usd: liveData.final || 0,
            discount_percent: liveData.initial ? Math.round(((liveData.initial - liveData.final!) / liveData.initial) * 100) : 0,
            is_free: false,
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
