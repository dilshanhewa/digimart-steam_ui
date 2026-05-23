import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  experimental: {
    instantNavigationDevToolsToggle: true,
  },
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "cdn.cloudflare.steamstatic.com" },
      { protocol: "https", hostname: "shared.akamai.steamstatic.com" },
      { protocol: "https", hostname: "store.akamai.steamstatic.com" },
      { protocol: "https", hostname: "steamcdn-a.akamaihd.net" },
      { protocol: "https", hostname: "cdn.steamstatic.com" },
      { protocol: "https", hostname: "shared.steamstatic.com" },
      { protocol: "https", hostname: "media.steampowered.com" },
      { protocol: "https", hostname: "*.steamstatic.com" },
      { protocol: "https", hostname: "*.steampowered.com" },
      { protocol: "https", hostname: "buvxpacbzyfmirxsvvgb.supabase.co" },
      { protocol: "https", hostname: "*.supabase.co" },
    ],
    minimumCacheTTL: 86400, // cache optimized images for 24h
    formats: ["image/webp", "image/avif"],
  },
};

export default nextConfig;
