import { Suspense } from "react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import SearchClient from "@/components/SearchClient";
import { getExchangeRate } from "@/utils/exchangeRate";

export default async function SearchPage() {
  const rate = await getExchangeRate();

  return (
    <div className="min-h-screen bg-[#111111] flex flex-col justify-between">
      <div>
        <Navbar />
        <Suspense fallback={
          <div className="max-w-7xl mx-auto px-4 py-12 text-center text-gray-500">
            Loading search...
          </div>
        }>
          <SearchClient rate={rate} />
        </Suspense>
      </div>
      <Footer />
    </div>
  );
}
