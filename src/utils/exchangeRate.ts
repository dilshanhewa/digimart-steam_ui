"use cache";

import { cacheLife } from "next/cache";

export async function getExchangeRate(): Promise<number> {
  cacheLife("hours");

  try {
    const res = await fetch("https://open.er-api.com/v6/latest/USD");
    if (!res.ok) throw new Error(`HTTP status: ${res.status}`);
    const data = await res.json();
    const lkrRate = data.rates?.LKR;
    if (lkrRate) {
      return lkrRate + 5;
    }
  } catch (err) {
    console.error("Failed to fetch exchange rate, using fallback:", err);
  }

  // Fallback to a sensible rate if the external API is down
  return 305;
}
