/**
 * Modern Steam Media Assets URL Formatter
 * 
 * Steam migrated its asset distribution CDN from the legacy Cloudflare cached endpoint
 * (cdn.cloudflare.steamstatic.com/steam/apps/) to the new Akamai-backed/Cloudflare-backed
 * store_item_assets endpoints (shared.akamai.steamstatic.com/store_item_assets/steam/apps/).
 * 
 * Many newer titles, indie titles, or titles with recently updated graphic capsules
 * return 404 on the legacy CDN, while they are perfectly available on the modern assets CDN.
 * 
 * This helper ensures we construct highly reliable, high-resolution header image paths.
 */

export function getSteamHeaderUrl(id: number | string): string {
  if (!id) return "";
  return `https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/${id}/header.jpg`;
}

export function getSteamHeroUrl(id: number | string): string {
  if (!id) return "";
  return `https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/${id}/library_hero.jpg`;
}

export function getSteamLogoUrl(id: number | string): string {
  if (!id) return "";
  return `https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/${id}/logo.png`;
}
