import { Suspense } from "react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import SearchClient from "@/components/SearchClient";
import ShopSkeleton from "@/components/ShopSkeleton";
import { getExchangeRate } from "@/utils/exchangeRate";

export default async function ShopPage() {
  const rate = await getExchangeRate();

  return (
    <div className="min-h-screen bg-[#111111] flex flex-col justify-between">
      <div>
        <Navbar />
        <Suspense fallback={<ShopSkeleton />}>
          <SearchClient rate={rate} />
        </Suspense>
      </div>
      <Footer />
    </div>
  );
}
