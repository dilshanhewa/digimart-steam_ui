import { NextResponse } from "next/server";
import { getExchangeRate } from "@/utils/exchangeRate";

export async function GET() {
  try {
    const rate = await getExchangeRate();
    return NextResponse.json({ rate });
  } catch (err) {
    console.error("Exchange rate route error:", err);
    return NextResponse.json({ rate: 305 }, { status: 500 });
  }
}
