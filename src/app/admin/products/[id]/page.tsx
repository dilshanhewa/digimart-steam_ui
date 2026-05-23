"use client";


import { useEffect, useState, Suspense } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import AdminShell from "@/components/AdminShell";
import ProductForm, { ProductFormData } from "@/components/admin/ProductForm";
import { getProductDetail, updateProduct, deleteProduct } from "../../actions";

function normalizePlatforms(raw: unknown): string[] {
  if (Array.isArray(raw)) return raw.map(String);
  if (raw && typeof raw === "object") {
    return Object.entries(raw as Record<string, unknown>)
      .filter(([, v]) => v === true)
      .map(([k]) => k);
  }
  return [];
}

function EditProductPageContent() {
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
      setLoading(true);
      setError(null);
      const res = await getProductDetail(productId);

      if (!res.success || !res.data) {
        setNotFound(true);
        setLoading(false);
        if (res.error) {
          setError(res.error);
        }
        return;
      }

      const data = res.data;
      setInitial({
        id: data.id,
        name: data.name ?? "",
        image_url: data.image_url ?? "",
        initial_price_usd: data.initial_price_usd ?? 0,
        final_price_usd: data.final_price_usd ?? 0,
        discount_percent: data.discount_percent ?? 0,
        metascore: data.metascore,
        genres: Array.isArray(data.genres) ? data.genres : [],
        platforms: normalizePlatforms(data.platforms),
        is_active: data.is_active ?? true,
      });
      setLoading(false);
    })();
  }, [productId]);

  const handleSubmit = async (formData: ProductFormData) => {
    setSubmitting(true);
    setError(null);

    const res = await updateProduct(productId, formData);
    setSubmitting(false);

    if (!res.success) {
      setError(res.error ?? "Failed to update product details");
      return;
    }

    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const handleDelete = async () => {
    if (!confirm("Permanently delete this product? This cannot be undone. To hide it instead, untick 'Active'.")) return;
    setSubmitting(true);
    setError(null);
    const res = await deleteProduct(productId);
    setSubmitting(false);
    if (!res.success) {
      setError(res.error ?? "Failed to delete product");
      return;
    }
    router.push("/admin/products");
  };

  return (
    <AdminShell>
      <div className="p-8 max-w-5xl w-full mx-auto space-y-8 font-mono">
        
        {/* Header Block */}
        <div className="flex items-center justify-between border-b border-[#00ffff]/10 pb-6">
          <div className="flex items-center gap-4">
            <Link 
              href="/admin/products" 
              className="text-[#00ffff]/80 hover:text-white transition-colors duration-150 text-xl"
            >
              [← BACK]
            </Link>
            <div>
              <h1 className="hud-title text-2xl font-black text-white tracking-widest">
                {loading ? "RESOLVING PARAMS..." : notFound ? "RESOURCE NOT FOUND" : "EDIT CONSOLE"}
              </h1>
              <p className="text-[11px] text-[#64748b] mt-1 tracking-wider">
                CARTRIDGE ID: <span className="text-[#ff5e00]">#{productId}</span>
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            {saved && (
              <span className="text-xs font-black text-[#10b981] tracking-widest px-3 py-1 bg-[#10b981]/10 border border-[#10b981]/25 rounded">
                [✓ STATE.SAVED]
              </span>
            )}
          </div>
        </div>

        {/* Error Feedback drawer */}
        {error && (
          <div className="p-4 rounded-lg bg-red-950/20 border border-red-500/25 text-red-400 text-xs flex gap-2 items-center">
            <span className="hud-dot orange shrink-0" />
            <span>CRITICAL FAULT DETECTED: <span className="font-bold underline">{error}</span></span>
          </div>
        )}

        {/* Loading overlay indicator */}
        {loading && (
          <div className="cyber-card p-12 text-center flex flex-col items-center justify-center space-y-4">
            <div className="circle-loader-hud" />
            <div className="text-xs text-[#00ffff] font-black tracking-widest">
              QUERYING CACHE REGISTRY STACK...
            </div>
          </div>
        )}

        {/* Not Found Screen */}
        {!loading && notFound && (
          <div className="cyber-card orange p-12 text-center space-y-6">
            <div className="text-lg text-white font-bold uppercase tracking-widest">
              [SYS.FAULT] CARTRIDGE RECORD NOT RETRIEVED
            </div>
            <p className="text-xs text-[#64748b] max-w-md mx-auto leading-relaxed">
              The requested digital cartridge ID #{productId} does not exist in our system. It may have been permanently purged from the Supabase clusters.
            </p>
            <Link 
              href="/admin/products" 
              className="cyber-btn orange text-xs py-2 inline-flex"
            >
              Return to Catalog Register
            </Link>
          </div>
        )}

        {/* Product Edit Form Area */}
        {!loading && initial && (
          <div className="cyber-card p-6 md:p-8 border border-[#00ffff]/10 shadow-[0_0_20px_rgba(0,0,0,0.4)]">
            <ProductForm
              mode="edit"
              initial={initial}
              submitting={submitting}
              onSubmit={handleSubmit}
              onDelete={handleDelete}
            />
          </div>
        )}

      </div>
    </AdminShell>
  );
}

export default function EditProductPage() {
  return (
    <Suspense fallback={
      <div className="p-8 max-w-5xl w-full mx-auto space-y-8 font-mono text-[#00ffff] text-center">
        BOOTING PRODUCT CONSOLE...
      </div>
    }>
      <EditProductPageContent />
    </Suspense>
  );
}

