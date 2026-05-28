"use client";


import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import AdminShell from "@/components/AdminShell";
import ProductForm, { EMPTY_PRODUCT, ProductFormData } from "@/components/admin/ProductForm";
import { createProduct } from "../../actions";

export default function NewProductPage() {
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (formData: ProductFormData) => {
    setSubmitting(true);
    setError(null);

    const res = await createProduct(formData);
    setSubmitting(false);

    if (!res.success) {
      setError(res.error ?? "Failed to register new product");
      return;
    }

    router.push(`/admin/products/${formData.id}`);
  };

  return (
    <AdminShell>
      <div className="p-8 max-w-5xl w-full mx-auto space-y-8 font-mono">
        
        {/* Header Block */}
        <div className="flex items-center justify-between border-b border-[#E8192C]/10 pb-6">
          <div className="flex items-center gap-4">
            <Link 
              href="/admin/products" 
              className="text-[#E8192C]/80 hover:text-white transition-colors duration-150 text-xl"
            >
              [← BACK]
            </Link>
            <div>
              <h1 className="hud-title text-2xl font-black text-white tracking-widest">
                ADD NEW CARTRIDGE
              </h1>
              <p className="text-[11px] text-[#525252] mt-1 tracking-wider">
                Log a digital cartridge item manually into the database registry
              </p>
            </div>
          </div>
        </div>

        {/* Error Feedback drawer */}
        {error && (
          <div className="p-4 rounded-lg bg-red-950/20 border border-red-500/25 text-[#FF5561] text-xs flex gap-2 items-center">
            <span className="hud-dot orange shrink-0" />
            <span>CRITICAL FAULT DETECTED: <span className="font-bold underline">{error}</span></span>
          </div>
        )}

        {/* Product Creation Form Area */}
        <div className="cyber-card p-6 md:p-8 border border-[#E8192C]/10 shadow-[0_0_20px_rgba(0,0,0,0.4)]">
          <ProductForm
            mode="new"
            initial={EMPTY_PRODUCT}
            submitting={submitting}
            onSubmit={handleSubmit}
          />
        </div>

      </div>
    </AdminShell>
  );
}

