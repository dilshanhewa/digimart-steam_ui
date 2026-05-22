/**
 * Ultra Resilient Steam Image Engine
 * 
 * Generates a prioritized fallback chain of alternative premium asset CDNs
 * and graphic formats (e.g., High-Definition headers, high-resolution wide capsules)
 * for any given Steam game ID.
 * 
 * If a primary image URL fails to load (404, CDN outage, slow replication),
 * the image engine client component will progressively cycle through these URLs.
 */

export interface ImageEngineChain {
  urls: string[];
  maxIndex: number;
}

export function getSteamImageFallbackChain(
  id: number | string,
  primarySrc?: string
): string[] {
  if (!id) return primarySrc ? [primarySrc] : [];

  const steamId = String(id);
  const chain: string[] = [];

  // 1. If a primary source was passed, prioritize it
  if (primarySrc) {
    chain.push(primarySrc);
  }

  // 2. Modern Akamai HD Capsule (Modern Steam CDN - Standard)
  const akamaiHeader = `https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/${steamId}/header.jpg`;
  if (!chain.includes(akamaiHeader)) chain.push(akamaiHeader);

  // 3. Modern Akamai High-Res Wide Capsule (616x353)
  // This is an extremely high-resolution format that almost ALWAYS exists on Steam's modern assets CDN,
  // making it an incredible fallback for cards and sliders.
  const akamaiWide = `https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/${steamId}/capsule_616x353.jpg`;
  chain.push(akamaiWide);

  // 4. Legacy Cloudflare HD Capsule (Cloudflare CDN)
  const cloudflareHeader = `https://cdn.cloudflare.steamstatic.com/steam/apps/${steamId}/header.jpg`;
  if (!chain.includes(cloudflareHeader)) chain.push(cloudflareHeader);

  // 5. Legacy Cloudflare High-Res Wide Capsule (616x353)
  const cloudflareWide = `https://cdn.cloudflare.steamstatic.com/steam/apps/${steamId}/capsule_616x353.jpg`;
  chain.push(cloudflareWide);

  // 6. Native steamstatic.com Header (Direct Steam Store CDN)
  const nativeHeader = `https://cdn.steamstatic.com/steam/apps/${steamId}/header.jpg`;
  if (!chain.includes(nativeHeader)) chain.push(nativeHeader);

  // 7. Native steamstatic.com Wide Capsule (616x353)
  const nativeWide = `https://cdn.steamstatic.com/steam/apps/${steamId}/capsule_616x353.jpg`;
  chain.push(nativeWide);

  // 8. Modern Akamai Small Capsule (231x87)
  const akamaiSmall = `https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/${steamId}/capsule_231x87.jpg`;
  chain.push(akamaiSmall);

  // 9. Legacy Cloudflare Small Capsule (231x87)
  const cloudflareSmall = `https://cdn.cloudflare.steamstatic.com/steam/apps/${steamId}/capsule_231x87.jpg`;
  chain.push(cloudflareSmall);

  return chain;
}
