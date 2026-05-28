"use client";

import { useState, useEffect } from "react";

export interface ProductFormData {
  id: number | null;
  name: string;
  image_url: string;
  initial_price_usd: number;
  final_price_usd: number;
  discount_percent: number;
  metascore: number | null;
  genres: string[];
  platforms: string[];
  is_active: boolean;
}

const CARD: React.CSSProperties = {
  background: "rgba(255,255,255,0.03)",
  border: "1px solid rgba(255,255,255,0.07)",
  borderRadius: 10,
  padding: "20px 22px",
};

const LABEL: React.CSSProperties = {
  fontSize: 10, color: "#525252", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 6, display: "block",
};

const INPUT: React.CSSProperties = {
  width: "100%", padding: "9px 12px", borderRadius: 7,
  border: "1px solid rgba(255,255,255,0.08)", background: "rgba(0,0,0,0.2)",
  color: "#FFFFFF", fontSize: 13, outline: "none", boxSizing: "border-box",
};

export const EMPTY_PRODUCT: ProductFormData = {
  id: null,
  name: "",
  image_url: "",
  initial_price_usd: 0,
  final_price_usd: 0,
  discount_percent: 0,
  metascore: null,
  genres: [],
  platforms: [],
  is_active: true,
};

interface Props {
  initial?: ProductFormData;
  mode: "new" | "edit";
  submitting: boolean;
  onSubmit: (data: ProductFormData) => void;
  onDelete?: () => void;
}

export default function ProductForm({ initial, mode, submitting, onSubmit, onDelete }: Props) {
  const [data, setData] = useState<ProductFormData>(initial ?? EMPTY_PRODUCT);
  const [genreInput, setGenreInput] = useState("");
  const [platformInput, setPlatformInput] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => { if (initial) setData(initial); }, [initial]);

  // Auto-calculate discount when prices change
  const updatePrice = (key: "initial_price_usd" | "final_price_usd", value: number) => {
    setData(d => {
      const next = { ...d, [key]: value };
      if (next.initial_price_usd > 0 && next.final_price_usd >= 0 && next.final_price_usd <= next.initial_price_usd) {
        next.discount_percent = Math.round(((next.initial_price_usd - next.final_price_usd) / next.initial_price_usd) * 100);
      } else {
        next.discount_percent = 0;
      }
      return next;
    });
  };

  const addGenre = () => {
    const g = genreInput.trim();
    if (!g || data.genres.includes(g)) return;
    setData(d => ({ ...d, genres: [...d.genres, g] }));
    setGenreInput("");
  };

  const addPlatform = () => {
    const p = platformInput.trim().toLowerCase();
    if (!p || data.platforms.includes(p)) return;
    setData(d => ({ ...d, platforms: [...d.platforms, p] }));
    setPlatformInput("");
  };

  const handleSubmit = () => {
    setError(null);
    if (!data.name.trim()) return setError("Name is required.");
    if (!data.image_url.trim()) return setError("Image URL is required.");
    if (mode === "new" && (!data.id || data.id <= 0)) return setError("Product ID (Steam App ID) is required.");
    if (data.final_price_usd < 0 || data.initial_price_usd < 0) return setError("Prices cannot be negative.");
    onSubmit(data);
  };

  return (
    <div style={{ display: "grid", gridTemplateColumns: "1fr 320px", gap: 18 }}>

      {/* Left column - main fields */}
      <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>

        <div style={CARD}>
          <div style={{ display: "grid", gridTemplateColumns: "120px 1fr", gap: 12, marginBottom: 14 }}>
            <div>
              <label style={LABEL}>Product ID</label>
              <input
                type="number"
                value={data.id ?? ""}
                onChange={e => setData(d => ({ ...d, id: e.target.value ? parseInt(e.target.value) : null }))}
                disabled={mode === "edit"}
                placeholder="Steam App ID"
                style={{ ...INPUT, opacity: mode === "edit" ? 0.5 : 1 }}
              />
              {mode === "new" && <div style={{ fontSize: 10, color: "#525252", marginTop: 4 }}>Use Steam App ID for Steam games, or any unique number for custom.</div>}
            </div>
            <div>
              <label style={LABEL}>Name</label>
              <input
                type="text"
                value={data.name}
                onChange={e => setData(d => ({ ...d, name: e.target.value }))}
                placeholder="e.g. Cyberpunk 2077"
                style={INPUT}
              />
            </div>
          </div>

          <label style={LABEL}>Image URL</label>
          <input
            type="text"
            value={data.image_url}
            onChange={e => setData(d => ({ ...d, image_url: e.target.value }))}
            placeholder="https://cdn.cloudflare.steamstatic.com/steam/apps/123/header.jpg"
            style={INPUT}
          />
          {data.image_url && (
            <div style={{ marginTop: 10 }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={data.image_url} alt="" style={{ width: 200, height: 92, objectFit: "cover", borderRadius: 6, border: "1px solid rgba(255,255,255,0.08)" }} />
            </div>
          )}
        </div>

        <div style={CARD}>
          <div style={{ ...LABEL, marginBottom: 12, fontSize: 11 }}>Pricing (in USD cents)</div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 12 }}>
            <div>
              <label style={LABEL}>Initial price</label>
              <input
                type="number"
                value={data.initial_price_usd}
                onChange={e => updatePrice("initial_price_usd", parseInt(e.target.value) || 0)}
                style={INPUT}
              />
              <div style={{ fontSize: 11, color: "#525252", marginTop: 4 }}>${(data.initial_price_usd / 100).toFixed(2)}</div>
            </div>
            <div>
              <label style={LABEL}>Final price</label>
              <input
                type="number"
                value={data.final_price_usd}
                onChange={e => updatePrice("final_price_usd", parseInt(e.target.value) || 0)}
                style={INPUT}
              />
              <div style={{ fontSize: 11, color: "#525252", marginTop: 4 }}>${(data.final_price_usd / 100).toFixed(2)}</div>
            </div>
            <div>
              <label style={LABEL}>Discount %</label>
              <input
                type="number"
                value={data.discount_percent}
                readOnly
                style={{ ...INPUT, opacity: 0.6 }}
              />
              <div style={{ fontSize: 11, color: "#525252", marginTop: 4 }}>Auto-calculated</div>
            </div>
          </div>
        </div>

        <div style={CARD}>
          <label style={LABEL}>Genres</label>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 10 }}>
            {data.genres.length === 0 && <span style={{ fontSize: 11, color: "#3A3A3A" }}>No genres</span>}
            {data.genres.map(g => (
              <button key={g} type="button" onClick={() => setData(d => ({ ...d, genres: d.genres.filter(x => x !== g) }))} style={{
                padding: "4px 10px", borderRadius: 5, fontSize: 11, fontWeight: 500,
                background: "rgba(168,168,168,0.12)", color: "#A8A8A8",
                border: "1px solid rgba(168,168,168,0.3)", cursor: "pointer",
              }}>
                {g} ×
              </button>
            ))}
          </div>
          <div style={{ display: "flex", gap: 6 }}>
            <input
              type="text"
              placeholder="e.g. RPG, Action…"
              value={genreInput}
              onChange={e => setGenreInput(e.target.value)}
              onKeyDown={e => { if (e.key === "Enter") { e.preventDefault(); addGenre(); } }}
              style={{ ...INPUT, flex: 1 }}
            />
            <button type="button" onClick={addGenre} style={{
              padding: "8px 14px", borderRadius: 6, fontSize: 12, fontWeight: 600,
              background: "rgba(255,255,255,0.04)", color: "#A8A8A8",
              border: "1px solid rgba(255,255,255,0.08)", cursor: "pointer",
            }}>Add</button>
          </div>
        </div>

        <div style={CARD}>
          <label style={LABEL}>Platforms</label>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 10 }}>
            {data.platforms.length === 0 && <span style={{ fontSize: 11, color: "#3A3A3A" }}>No platforms</span>}
            {data.platforms.map(p => (
              <button key={p} type="button" onClick={() => setData(d => ({ ...d, platforms: d.platforms.filter(x => x !== p) }))} style={{
                padding: "4px 10px", borderRadius: 5, fontSize: 11, fontWeight: 500,
                background: "rgba(34,197,94,0.12)", color: "#A8A8A8",
                border: "1px solid rgba(34,197,94,0.3)", cursor: "pointer",
              }}>
                {p} ×
              </button>
            ))}
          </div>
          <div style={{ display: "flex", gap: 6 }}>
            <input
              type="text"
              placeholder="e.g. windows, mac, linux"
              value={platformInput}
              onChange={e => setPlatformInput(e.target.value)}
              onKeyDown={e => { if (e.key === "Enter") { e.preventDefault(); addPlatform(); } }}
              style={{ ...INPUT, flex: 1 }}
            />
            <button type="button" onClick={addPlatform} style={{
              padding: "8px 14px", borderRadius: 6, fontSize: 12, fontWeight: 600,
              background: "rgba(255,255,255,0.04)", color: "#A8A8A8",
              border: "1px solid rgba(255,255,255,0.08)", cursor: "pointer",
            }}>Add</button>
          </div>
        </div>
      </div>

      {/* Right column - meta + actions */}
      <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>

        <div style={CARD}>
          <label style={LABEL}>Metascore</label>
          <input
            type="number"
            min="0" max="100"
            value={data.metascore ?? ""}
            onChange={e => setData(d => ({ ...d, metascore: e.target.value ? parseInt(e.target.value) : null }))}
            placeholder="0–100"
            style={INPUT}
          />
        </div>

        <div style={CARD}>
          <label style={{ display: "flex", alignItems: "center", gap: 10, cursor: "pointer" }}>
            <input
              type="checkbox"
              checked={data.is_active}
              onChange={e => setData(d => ({ ...d, is_active: e.target.checked }))}
              style={{ accentColor: "#E8192C" }}
            />
            <span style={{ fontSize: 13, color: data.is_active ? "#A8A8A8" : "#A8A8A8", fontWeight: data.is_active ? 600 : 400 }}>
              {data.is_active ? "Active" : "Hidden"}
            </span>
          </label>
          <div style={{ marginTop: 6, fontSize: 11, color: "#525252" }}>
            Hidden products don&apos;t appear in the store.
          </div>
        </div>

        {error && (
          <div style={{ padding: "10px 14px", borderRadius: 7, background: "rgba(232,25,44,0.1)", border: "1px solid rgba(232,25,44,0.3)", color: "#E8192C", fontSize: 12 }}>
            {error}
          </div>
        )}

        <button
          onClick={handleSubmit}
          disabled={submitting}
          style={{
            width: "100%", padding: "11px 16px", borderRadius: 7,
            background: "#E8192C", color: "#fff", fontWeight: 600, fontSize: 13,
            border: "none", cursor: submitting ? "default" : "pointer",
            opacity: submitting ? 0.6 : 1,
          }}
        >
          {submitting ? "Saving…" : mode === "new" ? "Create product" : "Save changes"}
        </button>

        {mode === "edit" && onDelete && (
          <button
            onClick={onDelete}
            disabled={submitting}
            style={{
              width: "100%", padding: "10px 16px", borderRadius: 7,
              background: "transparent", color: "#E8192C", fontWeight: 600, fontSize: 12,
              border: "1px solid rgba(232,25,44,0.3)", cursor: "pointer",
            }}
          >
            Delete product
          </button>
        )}
      </div>
    </div>
  );
}
