# GameVault LK — Project Knowledge Base

> Authoritative reference for architecture, data flows, APIs, components, and conventions.
> Written for AI assistants and new contributors. Keep this file updated when making major changes.

---

## Project Identity

**Name:** GameVault LK (`digimart-steam` on Vercel/GitHub)  
**Type:** Next.js 16 Steam game storefront for Sri Lanka  
**Theme:** Cyberpunk 2077-inspired — yellow `#f4ff00` / cyan `#00c8ff` neon on dark `#070709` background  
**Stack:** Next.js 16.2.6 · React 19 · TypeScript 5 · Tailwind CSS 4 · Supabase · Cloudflare Workers  
**Fonts:** Barlow Condensed (`--font-bc`) for headings/labels, Barlow (`--font-barlow`) for body  
**Deployed:** Vercel (team: `dilshan-gunasekaras-projects`, project: `digimart-steam`)  
**Repo:** `DilshanTG/digimart-steam` on GitHub

---

## Core Concepts

### Sri Lanka Pricing
All prices are displayed in **LKR (Sri Lankan Rupees)**. USD prices come from Steam and are converted using a live exchange rate fetched from `open.er-api.com` (1-hour cached, fallback 305).

### Koko Pay Integration
Every product shows **3 interest-free monthly installments** via Koko Pay.  
Formula: `installment = ((baseLkr + max(1000, baseLkr × 0.10)) × 1.14) / 3`  
This includes a 10% profit margin and 14% VAT.

### Dual Caching Architecture
1. **In-Memory** — 1-hour TTL, per-server-instance, zero latency
2. **Supabase PostgreSQL** — 12-hour TTL, cross-deployment persistent, `products` table
3. **Steam API** — live fallback when both caches miss

### Image Resilience
Images use a 9-URL CDN fallback chain across Akamai and Cloudflare Steam CDNs. Frequently accessed images are also uploaded to Supabase Storage (`game-headers` bucket) and the public URL stored in `products.image_url`.

---

## File Structure

```
gaming_store/
├── src/
│   ├── app/
│   │   ├── layout.tsx              Global layout + AuthProvider + fonts
│   │   ├── page.tsx                Home page (hero + genre sections)
│   │   ├── shop/page.tsx           Full game catalog with filters
│   │   ├── search/page.tsx         Search results page
│   │   ├── game/[id]/page.tsx      Single game detail page
│   │   ├── checkout/page.tsx       Checkout with Koko summary → WhatsApp order
│   │   ├── account/page.tsx        User profile editor + change password
│   │   ├── orders/page.tsx         Order history (reads orders table)
│   │   ├── auth/
│   │   │   ├── callback/page.tsx   Supabase email confirmation code exchange
│   │   │   ├── forgot-password/    Send reset email
│   │   │   └── reset-password/     Handle PASSWORD_RECOVERY event
│   │   └── api/
│   │       ├── featured/route.ts   Steam featured + top sellers
│   │       ├── genre/[genre]/      Genre-filtered game list
│   │       ├── search/route.ts     Full-text + filtered search
│   │       ├── game/[id]/route.ts  Single game details
│   │       ├── exchange-rate/      Live USD→LKR rate
│   │       └── checkout/validate/  Live price validation before order
│   ├── components/
│   │   ├── Navbar.tsx              Sticky nav — search, cart, auth
│   │   ├── AuthModal.tsx           Login/register modal
│   │   ├── AuthContext.tsx         useAuth() hook + AuthProvider
│   │   ├── GamingImage.tsx         Resilient image with 9-URL fallback chain
│   │   ├── HeroImage.tsx           Simple hero banner image (library_hero → header fallback)
│   │   ├── GameCard.tsx            Game card with pricing, discount, Koko badge
│   │   ├── GameLogo.tsx            Game logo overlay on hero
│   │   ├── AddToCartButton.tsx     Toggle add/remove from cart
│   │   ├── BuyNowButton.tsx        Add to cart + navigate to checkout
│   │   ├── SpecialOffersHero.tsx   Auto-rotating hero slider (8s interval)
│   │   ├── SectionSlider.tsx       Horizontal scroll game card row
│   │   ├── SectionRanked.tsx       Top-N ranked list with rank badges
│   │   ├── SectionSpotlight.tsx    1 large + 4 small featured game layout
│   │   ├── LazyGenreSection.tsx    IntersectionObserver lazy loader for genre rows
│   │   ├── VideoPlayer.tsx         Game trailer embed
│   │   ├── DescriptionLightbox.tsx Expandable game description modal
│   │   ├── Footer.tsx              Terminal-style footer with live clock + ping
│   │   └── ShopSkeleton.tsx        Loading state for shop/search pages
│   ├── utils/
│   │   ├── currency.ts             LKR formatting + Koko installment math
│   │   ├── priceEngine.ts          3-layer price verification + Supabase upsert
│   │   ├── imageEngine.ts          getSteamImageFallbackChain() — 9-URL CDN list
│   │   ├── images.ts               getSteamHeaderUrl/HeroUrl/LogoUrl() helpers
│   │   ├── supabase.ts             Anon + admin Supabase clients
│   │   ├── storageEngine.ts        Upload Steam images → Supabase Storage bucket
│   │   ├── seedCatalog.ts          Seed script: populate products table from Steam
│   │   └── migrateImages.ts        Migrate product image_url → Supabase Storage CDN
│   └── types/
│       └── game.ts                 GameItem interface
├── cloudflare/
│   └── email-worker/               Cloudflare Worker for Supabase auth emails
│       └── src/index.ts            Handles OTP, reset, magic link email dispatch
├── supabase/
│   ├── config.toml                 Auth hooks, redirect URLs, email confirmation
│   └── migrations/                 SQL migration files
├── next.config.ts                  Image remote patterns, cache TTL
├── .graphifyignore                 Files excluded from Graphify graph
└── CLAUDE.md / AGENTS.md           AI assistant instructions
```

---

## API Routes

### `GET /api/featured`
Returns Steam featured categories and top sellers.

**Sources:**
- `https://store.steampowered.com/api/featuredcategories?cc=LK` — 5-min cache
- `https://store.steampowered.com/api/storesearch/?term=&count=20&cc=LK&filters=topsellers` — 5-min cache

**Returns:** `{ featured: SteamFeaturedCategories, topSellers: { items: SteamGame[] } }`

**Used by:** `page.tsx` (home page hero + top sellers section)

---

### `GET /api/genre/[genre]`
Games filtered by genre, with Supabase-first two-stage lookup.

**Params:**
- `genre`: URL slug — `action`, `rpg`, `horror`, `indie`, `strategy`, `simulation`, `adventure`, `puzzle`, `sports`, `racing`, `multiplayer`, `openworld`, `shooter`
- `count`: number of games (default 16)

**Stage 1 — Supabase cache:**
```sql
SELECT * FROM products
WHERE genres @> '["Action"]'
  AND is_free = false AND final_price_usd > 0
ORDER BY metascore DESC NULLS LAST
LIMIT 16
```
If ≥4 results → return immediately.

**Stage 2 — Steam fallback:** Query `store.steampowered.com/api/storesearch` → verify via priceEngine → return.

**Returns:** `{ items: GameItem[] }`

---

### `GET /api/search`
Full-featured game search with two execution modes.

**Query params:**
| Param | Type | Description |
|---|---|---|
| `q` | string | Text search |
| `sort` | string | `relevance`, `price_asc`, `price_desc`, `name`, `discount`, `score` |
| `sale` | `"1"` | Only discounted games |
| `platforms` | string | Comma-separated: `win,mac,linux` |
| `maxprice` | string | Max USD price |
| `minscore` | string | Min Metacritic score |
| `genre` | string | Genre slug (mapped to DB genre) |
| `page` | number | 0-indexed, 24 games per page |

**Mode A — Text search** (`q` present):
1. Query Supabase `products` with `ILIKE '%query%'` + filters
2. If <6 results: expand via Steam store search → verify via priceEngine → merge + deduplicate
3. Sort in-memory by selected criteria

**Mode B — Directory browse** (no `q`):
1. Pure Supabase query with server-side sort + pagination
2. Returns exact `total` count for pagination UI

**Returns:** `{ items: SteamGame[], total: number, page: number, pageSize: 24 }`

---

### `GET /api/game/[id]`
Full game detail page data. Runs 6 Steam/Valve API calls in parallel via `Promise.allSettled`.

| Data | Source | Cache |
|---|---|---|
| Full game metadata | `appdetails?appids=:id&cc=LK` | 1 hour |
| Live price | `appdetails?appids=:id&cc=LK&filters=price_overview` | 5 min |
| Current players | `ISteamUserStats/GetNumberOfCurrentPlayers` | 1 min |
| Recent reviews (10) | `appreviews/:id?json=1` | 10 min |
| News (5 items) | `ISteamNews/GetNewsForApp` | 10 min |
| Achievement % | `ISteamUserStats/GetGlobalAchievementPercentages` | 24 hr |

**Regional fallback:** If Steam returns `success: false` for `cc=LK` (regional restriction), automatically retries without `cc` to avoid 404 pages.

**Returns:** `{ game: GameData, playerCount, reviews, news: NewsItem[], achievements: AchievementStat[] }`

---

### `GET /api/exchange-rate`
Current USD → LKR exchange rate.

**Source:** `https://open.er-api.com/v6/latest/USD`  
**Cache:** 1-hour in-memory. Fallback: `305` LKR.  
**Returns:** `{ rate: number }`

---

### `POST /api/checkout/validate`
Validates cart items with live Steam pricing before placing an order.

**Body:** `{ items: Array<{ id: number, name: string }> }`

**Process:**
1. Fetch live exchange rate
2. For each item: call `fetchLiveSteamPrice(id)` (no-cache)
3. Skip free games (400 error)
4. Apply Koko formula: `total = (baseLkr + max(1000, baseLkr × 0.10)) × 1.14`
5. Async: upsert verified prices to Supabase

**Returns:**
```json
{
  "success": true,
  "exchangeRate": 305,
  "items": [{
    "id": 570,
    "name": "Dota 2",
    "priceUsd": 999,
    "priceLkr": 30495,
    "priceFormatted": "Rs. 30,495",
    "totalFormatted": "Rs. 34,764"
  }]
}
```

---

## Utilities

### `src/utils/currency.ts`

```typescript
getExchangeRate(): Promise<number>
// Fetches USD→LKR from open.er-api.com, 1-hour in-memory cache, fallback 305

formatLKR(cents: number, rate: number): string
// Converts USD cents to LKR string: "Rs. 1,500"

getKokoInstallment(lkrPrice: number): number
// Raw installment amount (number)

formatKokoInstallment(lkrPrice: number): string
// Formatted: "Rs. 3,450 / mo"  (1/3 of total with margin + VAT)

formatKokoTotal(lkrPrice: number): string
// Formatted: "Rs. 10,350"  (full 3-month total)
```

**Koko formula:**
```
margin = max(1000, baseLkr × 0.10)
total  = (baseLkr + margin) × 1.14
monthly = total / 3
```

---

### `src/utils/priceEngine.ts`

**`verifyAndEnrichGames(games: GameItem[]): Promise<GameItem[]>`**

Resolves verified pricing for a list of games using 3-layer caching:

```
Layer 1: In-memory cache (Map<id, {data, ts}>)  →  TTL 1 hour
Layer 2: Supabase products table               →  TTL 12 hours (cached_at column)
Layer 3: Steam AppDetails API                  →  Live, batched (5 at a time, 600ms delay)
```

Side effects:
- Upserts verified data to Supabase asynchronously (non-blocking)
- Updates in-memory cache with fresh data
- Filters out `is_free: true` games from results

**`fetchLiveSteamPrice(appId: number)`**
Direct no-cache Steam API call used only for checkout validation.

```typescript
returns: { success: boolean, initial?: number, final?: number, name?: string, isFree?: boolean }
```

---

### `src/utils/imageEngine.ts`

**`getSteamImageFallbackChain(id: number|string, primarySrc?: string): string[]`**

Returns ordered array of image URLs to try:
1. `primarySrc` (if provided — usually Supabase Storage CDN URL)
2. Akamai `header.jpg`
3. Akamai `capsule_616x353.jpg`
4. Cloudflare `header.jpg`
5. Cloudflare `capsule_616x353.jpg`
6. steamstatic.com `header.jpg`
7. steamstatic.com `capsule_616x353.jpg`
8. Akamai `capsule_231x87.jpg`
9. Cloudflare `capsule_231x87.jpg`

---

### `src/utils/images.ts`

```typescript
getSteamHeaderUrl(id): string    // Akamai header.jpg
getSteamHeroUrl(id): string      // Akamai library_hero.jpg (tall banner)
getSteamLogoUrl(id): string      // Akamai logo.png
```

---

### `src/utils/supabase.ts`

```typescript
supabase        // Anon client — reads only (NEXT_PUBLIC_SUPABASE_ANON_KEY)
supabaseAdmin   // Service role client — writes (SUPABASE_SERVICE_ROLE_KEY)
```

---

### `src/utils/storageEngine.ts`

**`uploadSteamHeaderToStorage(id: number, steamUrl: string): Promise<string | null>`**

Downloads Steam image → uploads to Supabase Storage bucket `game-headers` → returns public CDN URL.  
Auto-creates the bucket if missing (public, 5MB limit, jpeg/png/webp).

---

## Components

### `GamingImage.tsx`
Resilient `next/image` wrapper that cycles through the 9-URL fallback chain on error.

**Key behaviour:**
- Chain is initialized **synchronously** via lazy `useState(() => getSteamImageFallbackChain(...))` — never starts empty, preventing the stuck-spinner bug.
- A `useRef` tracks the previous `src::steamId` key so the chain only resets when the image actually changes, not on parent re-renders.
- Shows `<Spinner>` while loading, `<ErrorFallback>` when all URLs exhausted.

```tsx
<GamingImage
  src={row.image_url}
  alt={game.name}
  steamId={game.id}
  fill
  sizes="(max-width: 768px) 100vw, 400px"
  priority
/>
```

---

### `SpecialOffersHero.tsx`
Rotating hero banner. Slides every 8 seconds (pauses on hover). Background is blurred game art (`blur-[2px]`) with a dark gradient overlay.

**Props:** `{ specials: FeaturedItem[], rate: number }`

**State:** `activeIndex`, `hovered`, `progress` (0–100 for progress bar per slide)

**Layout:** Left — game name + price + CTAs + stats bar. Right (lg+) — interactive thumbnail sidebar with per-slide progress indicator.

---

### `AuthContext.tsx` + `AuthModal.tsx`

**`useAuth()` returns:** `{ user: AuthUser | null, loading: boolean, signOut: () => void }`

**`AuthUser`:** `{ id, email, displayName?, phone? }` — merged from `auth.users` + `profiles` table.

**Auth flows:**
- Login: `supabase.auth.signInWithPassword`
- Register: `supabase.auth.signUp` → email confirmation required
- Password reset: `forgot-password` → `supabase.auth.resetPasswordForEmail` → email → `reset-password` page handles `PASSWORD_RECOVERY` event

---

### `Navbar.tsx`
Client component. Manages:
- Search with 250ms debounce → `/search?q=...`
- Recent searches (localStorage key: `gv_recent_searches`, max 5)
- Cart state (localStorage key: `gv_cart`) — listens for `gv-cart-updated` custom event
- Auth user display → triggers `<AuthModal>`

---

### `LazyGenreSection.tsx`
Uses `IntersectionObserver` with `rootMargin: "0px 0px 300px 0px"` to load genre data only when the section is 300px from viewport. Renders one of: `SectionSlider`, `SectionRanked`, `SectionSpotlight` based on `type` prop.

---

### `AddToCartButton.tsx`
Manages cart item toggle. On add: plays base64-encoded audio clip + dispatches `gv-cart-updated` event. Reads/writes to localStorage `gv_cart` array.

---

## Database Schema

### `products` table
```sql
id                  INT PRIMARY KEY         -- Steam App ID
name                VARCHAR(255)
image_url           TEXT                    -- Supabase Storage URL (preferred) or Akamai CDN
initial_price_usd   INT                     -- Original price in USD cents
final_price_usd     INT                     -- Current price (discounted) in USD cents
discount_percent    INT
is_free             BOOLEAN
platforms           JSONB                   -- {"windows": true, "mac": false, "linux": false}
metascore           INT
genres              TEXT[]                  -- ["Action", "RPG"] — GIN indexed
cached_at           TIMESTAMP               -- Last time this row was verified from Steam
created_at          TIMESTAMP
updated_at          TIMESTAMP
```

**Key indexes:**
- `GIN` on `genres` — fast `@>` containment queries
- `GIN` on `platforms` — fast platform filter
- `idx_products_final_price` — price sorting
- `idx_products_cached_at` — staleness detection

### `profiles` table
```sql
id              UUID REFERENCES auth.users(id)
display_name    TEXT
phone           TEXT
updated_at      TIMESTAMPTZ
```

### `orders` table
```sql
id              UUID DEFAULT gen_random_uuid()
user_id         UUID REFERENCES auth.users(id)
items           JSONB
grand_total     INTEGER                     -- LKR in whole units
installment     INTEGER                     -- Monthly installment LKR
status          TEXT                        -- "pending"
customer_name   TEXT
customer_phone  TEXT
customer_email  TEXT
created_at      TIMESTAMPTZ
```

All tables have **Row-Level Security** enabled. Users can only read/write their own rows.

---

## Cloudflare Email Worker

**Location:** `cloudflare/email-worker/`  
**Purpose:** Supabase auth hook — receives auth events and sends styled HTML emails.

**Handles:**
- `signup` — email confirmation OTP
- `recovery` — password reset link
- `email_change` — email change confirmation
- `magiclink` — magic link login

**Security:** HMAC-SHA256 signature verification on every incoming request.  
**Binding:** Uses Cloudflare `send_email` binding (not SMTP).  
**Linked in:** `supabase/config.toml` as `auth.hook.send_email`.

**Note:** This worker lives in `cloudflare/` directory which is **excluded from Next.js TypeScript checking** via `tsconfig.json` `exclude` array — it uses `cloudflare:email` types that don't exist in Node.js.

---

## Environment Variables

```bash
# Required — Supabase
NEXT_PUBLIC_SUPABASE_URL
NEXT_PUBLIC_SUPABASE_ANON_KEY
SUPABASE_SERVICE_ROLE_KEY

# Optional — populated automatically by Vercel/Supabase integration
# No Steam API key needed — using public endpoints only
```

---

## Key Patterns & Conventions

### Cart Storage
Cart is stored as a JSON array in `localStorage["gv_cart"]`.  
Shape: `Array<{ id: number, name: string, image: string, priceFormatted: string }>`  
Changes broadcast via `window.dispatchEvent(new Event("gv-cart-updated"))`.

### Prices Always in USD Cents
Steam API returns prices in cents. Store raw cents in DB (`final_price_usd = 999` = $9.99). Convert to LKR at render time using `formatLKR(cents, rate)`.

### `is_free` Guard
**Every** Supabase query that serves the storefront adds `.eq("is_free", false).gt("final_price_usd", 0)` to hide free games. Applied in: search, genre, checkout validate.

### Image URL Priority
`Supabase Storage CDN URL` > `Akamai header.jpg` > `Akamai capsule_616x353.jpg` > ... (9 total)  
`row.image_url` in the DB holds the Supabase Storage URL if the image has been uploaded there; otherwise it holds the best available Steam CDN URL.

### Server vs Client Components
- All API routes and data-fetching pages are **Server Components** (no `"use client"`)
- Interactive UI (cart, auth, image fallback, search suggestions) are **Client Components** (`"use client"`)
- `LazyGenreSection` is client-side (needs IntersectionObserver)

### Revalidation Strategy
| Data | Revalidate |
|---|---|
| Home page | 5 minutes |
| Shop / Search | 1 hour |
| Game detail | 1 hour |
| Live prices | 5 minutes |
| Player count | 1 minute |
| Exchange rate | 1 hour |
| Achievements | 24 hours |

---

## Known Quirks

- `supported_languages` from Steam API contains HTML like `English<strong>*</strong>` — strip HTML then also strip `*` chars before displaying.
- `SpecialOffersHero` uses a plain `<img>` for the blurred background (not `GamingImage`) — if the URL fails it just goes blank (acceptable since it's decorative).
- The `cloudflare/` directory must stay excluded from `tsconfig.json` `exclude` — it imports `cloudflare:email` which is Cloudflare-only.
- `next/image` domain allowlist is in `next.config.ts` — add new hostnames there if using new CDNs.
- Vercel deployment uses Turbopack (set in `meta.bundler`).
