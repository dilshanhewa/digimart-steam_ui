"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { supabase } from "@/utils/supabase";
import AdminShell from "@/components/AdminShell";
import ProductForm, { EMPTY_PRODUCT, ProductFormData } from "@/components/admin/ProductForm";

export default function NewProductPage() {
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (data: ProductFormData) => {
    setSubmitting(true);
    setError(null);

    const { error: insertError } = await supabase.from("products").insert({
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

    setSubmitting(false);

    if (insertError) {
      setError(insertError.message);
      return;
    }

    router.push(`/admin/products/${data.id}`);
  };

  return (
    <AdminShell>
      <div style={{ padding: "28px 32px", maxWidth: 1100 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 14, marginBottom: 24 }}>
          <Link href="/admin/products" style={{ color: "#475569", textDecoration: "none", fontSize: 18 }}>←</Link>
          <div>
            <h1 style={{ fontSize: 20, fontWeight: 700, color: "#f1f5f9", margin: 0 }}>New Product</h1>
            <p style={{ fontSize: 12, color: "#475569", margin: "4px 0 0" }}>Add a product manually to the catalog.</p>
          </div>
        </div>

        {error && (
          <div style={{ marginBottom: 16, padding: "10px 14px", borderRadius: 7, background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.3)", color: "#ef4444", fontSize: 12 }}>
            {error}
          </div>
        )}

        <ProductForm
          mode="new"
          initial={EMPTY_PRODUCT}
          submitting={submitting}
          onSubmit={handleSubmit}
        />
      </div>
    </AdminShell>
  );
}
