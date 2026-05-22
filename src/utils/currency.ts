let cachedRate: number | null = null;
let lastFetched: number = 0;
const CACHE_DURATION = 3600 * 1000; // 1 hour

export async function getExchangeRate(): Promise<number> {
  const now = Date.now();
  if (cachedRate && (now - lastFetched < CACHE_DURATION)) {
    return cachedRate;
  }

  try {
    const res = await fetch("https://open.er-api.com/v6/latest/USD", {
      next: { revalidate: 3600 },
    });
    if (!res.ok) throw new Error(`HTTP status: ${res.status}`);
    const data = await res.json();
    const lkrRate = data.rates?.LKR;
    if (lkrRate) {
      const finalRate = lkrRate + 5;
      cachedRate = finalRate;
      lastFetched = now;
      return finalRate;
    }
  } catch (err) {
    console.error("Failed to fetch exchange rate, using fallback:", err);
  }

  // Fallback to a sensible rate if the external API is down
  return cachedRate || 305;
}

export function formatLKR(cents: number, rate: number): string {
  const lkrAmount = (cents / 100) * rate;
  // Sri Lankan currency format: Rs. 1,500
  return `Rs. ${Math.round(lkrAmount).toLocaleString("en-LK")}`;
}

export function getKokoInstallment(finalLkrPrice: number): number {
  if (finalLkrPrice <= 0) return 0;
  const ourProfit = Math.max(1000, finalLkrPrice * 0.10);
  const subtotal = finalLkrPrice + ourProfit;
  const total = subtotal * 1.14;
  return total / 3;
}

export function formatKokoInstallment(finalLkrPrice: number): string {
  const installment = getKokoInstallment(finalLkrPrice);
  return `Rs. ${Math.round(installment).toLocaleString("en-LK")}`;
}

export function formatKokoTotal(finalLkrPrice: number): string {
  const installment = getKokoInstallment(finalLkrPrice);
  return `Rs. ${Math.round(installment * 3).toLocaleString("en-LK")}`;
}

