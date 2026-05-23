"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { supabase } from "@/utils/supabase";
import AdminShell from "@/components/AdminShell";
import ProductForm, { ProductFormData } from "@/components/admin/ProductForm";

export default function EditProductPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [initial, setInitial] = useState<ProductFormData | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  const productId = parseInt(id);

  useEffect(() => {
    (async () => {
      const { data } = await supabase
        .from("products")
        .select("id,name,image_url,initial_price_usd,final_price_usd,discount_percent,metascore,genres,platforms,is_active")
        .eq("id", productId)
        .maybeSingle();

      if (!data) {
        setNotFound(true);
        setLoading(false);
        return;
      }

      setInitial({
        id: data.id,
        name: data.name ?? "",
        image_url: data.image_url ?? "",
        initial_price_usd: data.initial_price_usd ?? 0,
        final_price_usd: data.final_price_usd ?? 0,
        discount_percent: data.discount_percent ?? 0,
        metascore: data.metascore,
        genres: data.genres ?? [],
        platforms: data.platforms ?? [],
        is_active: data.is_active ?? true,
      });
      setLoading(false);
    })();
  }, [productId]);

  const handleSubmit = async (data: ProductFormData) => {
    setSubmitting(true);
    setError(null);

    const { error: updateError } = await supabase
      .from("products")
      .update({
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
      })
      .eq("id", productId);

    setSubmitting(false);

    if (updateError) {
      setError(updateError.message);
      return;
    }

    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const handleDelete = async () => {
    if (!confirm("Permanently delete this product? This cannot be undone. To hide it instead, untick 'Active'.")) return;
    setSubmitting(true);
    const { error: deleteError } = await supabase.from("products").delete().eq("id", productId);
    setSubmitting(false);
    if (deleteError) {
      setError(deleteError.message);
      return;
    }
    router.push("/admin/products");
  };

  return (
    <AdminShell>
      <div style={{ padding: "28px 32px", maxWidth: 1100 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 14, marginBottom: 24 }}>
          <Link href="/admin/products" style={{ color: "#475569", textDecoration: "none", fontSize: 18 }}>←</Link>
          <div style={{ flex: 1 }}>
            <h1 style={{ fontSize: 20, fontWeight: 700, color: "#f1f5f9", margin: 0 }}>
              {loading ? "Loading…" : notFound ? "Not Found" : initial?.name}
            </h1>
            <p style={{ fontSize: 12, color: "#475569", margin: "4px 0 0", fontFamily: "monospace" }}>
              ID: {productId}
            </p>
          </div>
          {saved && <span style={{ fontSize: 11, color: "#22c55e", fontWeight: 600 }}>✓ SAVED</span>}
        </div>

        {error && (
          <div style={{ marginBottom: 16, padding: "10px 14px", borderRadius: 7, background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.3)", color: "#ef4444", fontSize: 12 }}>
            {error}
          </div>
        )}

        {loading && <div style={{ color: "#475569", fontSize: 13 }}>Loading…</div>}

        {!loading && notFound && (
          <div style={{ padding: 32, textAlign: "center", color: "#334155", fontSize: 13, background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.07)", borderRadius: 10 }}>
            Product not found. <Link href="/admin/products" style={{ color: "#F97316" }}>← Back to products</Link>
          </div>
        )}

        {!loading && initial && (
          <ProductForm
            mode="edit"
            initial={initial}
            submitting={submitting}
            onSubmit={handleSubmit}
            onDelete={handleDelete}
          />
        )}
      </div>
    </AdminShell>
  );
}
