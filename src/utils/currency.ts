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

