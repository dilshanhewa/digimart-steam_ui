# Graph Report - gaming_store  (2026-05-22)

## Corpus Check
- 79 files · ~49,756 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 567 nodes · 813 edges · 34 communities (28 shown, 6 thin omitted)
- Extraction: 98% EXTRACTED · 2% INFERRED · 0% AMBIGUOUS · INFERRED: 15 edges (avg confidence: 0.8)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `7f8a87a6`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- [[_COMMUNITY_Community 0|Community 0]]
- [[_COMMUNITY_Community 1|Community 1]]
- [[_COMMUNITY_Community 2|Community 2]]
- [[_COMMUNITY_Community 3|Community 3]]
- [[_COMMUNITY_Community 4|Community 4]]
- [[_COMMUNITY_Community 5|Community 5]]
- [[_COMMUNITY_Community 6|Community 6]]
- [[_COMMUNITY_Community 7|Community 7]]
- [[_COMMUNITY_Community 8|Community 8]]
- [[_COMMUNITY_Community 9|Community 9]]
- [[_COMMUNITY_Community 10|Community 10]]
- [[_COMMUNITY_Community 11|Community 11]]
- [[_COMMUNITY_Community 12|Community 12]]
- [[_COMMUNITY_Community 13|Community 13]]
- [[_COMMUNITY_Community 14|Community 14]]
- [[_COMMUNITY_Community 15|Community 15]]
- [[_COMMUNITY_Community 16|Community 16]]
- [[_COMMUNITY_Community 17|Community 17]]
- [[_COMMUNITY_Community 18|Community 18]]
- [[_COMMUNITY_Community 19|Community 19]]
- [[_COMMUNITY_Community 20|Community 20]]
- [[_COMMUNITY_Community 21|Community 21]]
- [[_COMMUNITY_Community 22|Community 22]]
- [[_COMMUNITY_Community 24|Community 24]]
- [[_COMMUNITY_Community 28|Community 28]]
- [[_COMMUNITY_Community 29|Community 29]]
- [[_COMMUNITY_Community 30|Community 30]]
- [[_COMMUNITY_Community 31|Community 31]]
- [[_COMMUNITY_Community 32|Community 32]]
- [[_COMMUNITY_Community 33|Community 33]]

## God Nodes (most connected - your core abstractions)
1. `getSteamHeaderUrl()` - 20 edges
2. `fetch()` - 19 edges
3. `supabase` - 18 edges
4. `compilerOptions` - 16 edges
5. `formatKokoInstallment()` - 15 edges
6. `formatKokoTotal()` - 15 edges
7. `getExchangeRate()` - 14 edges
8. `UI/UX Pro Max - Design Intelligence` - 13 edges
9. `useAuth()` - 12 edges
10. `GamePage()` - 12 edges

## Surprising Connections (you probably didn't know these)
- `getData()` --calls--> `fetch()`  [INFERRED]
  src/app/page.tsx → cloudflare/email-worker/src/index.ts
- `getGameData()` --calls--> `fetch()`  [INFERRED]
  src/app/game/[id]/page.tsx → cloudflare/email-worker/src/index.ts
- `POST()` --calls--> `fetch()`  [INFERRED]
  src/app/api/admin/sync/route.ts → cloudflare/email-worker/src/index.ts
- `GET()` --calls--> `fetch()`  [INFERRED]
  src/app/api/game/[id]/route.ts → cloudflare/email-worker/src/index.ts
- `GET()` --calls--> `fetch()`  [INFERRED]
  src/app/api/search/route.ts → cloudflare/email-worker/src/index.ts

## Communities (34 total, 6 thin omitted)

### Community 0 - "Community 0"
Cohesion: 0.07
Nodes (42): getData(), HomePage(), normSearch(), SearchItem, GameCard(), Props, Props, Props (+34 more)

### Community 1 - "Community 1"
Cohesion: 0.06
Nodes (27): AccountPage(), CARD, inputStyle, AdminLayout(), NAV, barlow, bc, metadata (+19 more)

### Community 2 - "Community 2"
Cohesion: 0.22
Nodes (9): API Routes, code:sql (SELECT * FROM products), code:json ({), `GET /api/exchange-rate`, `GET /api/featured`, `GET /api/game/[id]`, `GET /api/genre/[genre]`, `GET /api/search` (+1 more)

### Community 3 - "Community 3"
Cohesion: 0.05
Nodes (43): 1. Accessibility (CRITICAL), 2. Touch & Interaction (CRITICAL), 3. Performance (HIGH), 4. Layout & Responsive (HIGH), 5. Typography & Color (MEDIUM), 6. Animation (MEDIUM), 7. Style Selection (MEDIUM), 8. Charts & Data (LOW) (+35 more)

### Community 4 - "Community 4"
Cohesion: 0.06
Nodes (25): Props, Screenshot, Props, Props, Achievement, AchievementStat, CARD, Category (+17 more)

### Community 5 - "Community 5"
Cohesion: 0.09
Nodes (25): DesignSystemGenerator, _detect_page_type(), format_ascii_box(), format_markdown(), format_master_md(), format_page_override_md(), generate_design_system(), _generate_intelligent_overrides() (+17 more)

### Community 6 - "Community 6"
Cohesion: 0.05
Nodes (43): 1. Create Order (Initiate Payment), 2. View Order (Check Payment Status), API Endpoints, Authentication, Callback URLs Reference, Cancel URL (`_cancelUrl`), code:block1 (Customer clicks "Pay with Koko"), code:block10 (_mId + _pluginName + _pluginVersion + _orderId + api_key) (+35 more)

### Community 7 - "Community 7"
Cohesion: 0.09
Nodes (13): GameItem, GENRES, SCORE_OPTS, SearchResult, SORT_OPTS, GameCardSkeleton(), GET(), SearchPage() (+5 more)

### Community 8 - "Community 8"
Cohesion: 0.17
Nodes (16): GET(), GET(), GET(), buildMime(), Env, fetch(), SUBJECTS, verifySignature() (+8 more)

### Community 9 - "Community 9"
Cohesion: 0.09
Nodes (22): dependencies, next, react, react-dom, @supabase/supabase-js, devDependencies, eslint, eslint-config-next (+14 more)

### Community 10 - "Community 10"
Cohesion: 0.10
Nodes (19): compilerOptions, allowJs, esModuleInterop, incremental, isolatedModules, jsx, lib, module (+11 more)

### Community 11 - "Community 11"
Cohesion: 0.15
Nodes (15): BM25, detect_domain(), _load_csv(), Lowercase, split, remove punctuation, filter short words, Build BM25 index from documents, Score all documents against query, Load CSV and return list of dicts, Core search function using BM25 (+7 more)

### Community 12 - "Community 12"
Cohesion: 0.06
Nodes (18): CARD, Stats, STATUS_COLORS, AuthModalProps, LOGS_LOGIN, LOGS_REGISTER, LOGS_SEQUENCE, CARD (+10 more)

### Community 13 - "Community 13"
Cohesion: 0.15
Nodes (13): code:typescript (getExchangeRate(): Promise<number>), code:block5 (margin = max(1000, baseLkr × 0.10)), code:block6 (Layer 1: In-memory cache (Map<id, {data, ts}>)  →  TTL 1 hou), code:typescript (returns: { success: boolean, initial?: number, final?: numbe), code:typescript (getSteamHeaderUrl(id): string    // Akamai header.jpg), code:typescript (supabase        // Anon client — reads only (NEXT_PUBLIC_SUP), `src/utils/currency.ts`, `src/utils/imageEngine.ts` (+5 more)

### Community 14 - "Community 14"
Cohesion: 0.17
Nodes (12): code:bash (python3 skills/ui-ux-pro-max/scripts/search.py "<keyword>" -), code:bash (python3 skills/ui-ux-pro-max/scripts/search.py "<product_typ), code:bash (python3 skills/ui-ux-pro-max/scripts/search.py "beauty spa w), code:bash (python3 skills/ui-ux-pro-max/scripts/search.py "<query>" --d), code:bash (python3 skills/ui-ux-pro-max/scripts/search.py "<query>" --d), code:bash (python3 skills/ui-ux-pro-max/scripts/search.py "<keyword>" -), How to Use This Skill, Step 1: Analyze User Requirements (+4 more)

### Community 15 - "Community 15"
Cohesion: 0.20
Nodes (9): devDependencies, @cloudflare/workers-types, wrangler, name, private, scripts, deploy, dev (+1 more)

### Community 16 - "Community 16"
Cohesion: 0.20
Nodes (9): compilerOptions, lib, module, moduleResolution, noEmit, strict, target, types (+1 more)

### Community 17 - "Community 17"
Cohesion: 0.40
Nodes (4): code:bash (npm run dev), Deploy on Vercel, Getting Started, Learn More

### Community 28 - "Community 28"
Cohesion: 0.17
Nodes (3): STATUS_COLORS, STATUSES, CARD

### Community 29 - "Community 29"
Cohesion: 0.22
Nodes (8): Cloudflare Email Worker, code:block1 (gaming_store/), code:bash (# Required — Supabase), Environment Variables, File Structure, GameVault LK — Project Knowledge Base, Known Quirks, Project Identity

### Community 30 - "Community 30"
Cohesion: 0.25
Nodes (8): `AddToCartButton.tsx`, `AuthContext.tsx` + `AuthModal.tsx`, code:tsx (<GamingImage), Components, `GamingImage.tsx`, `LazyGenreSection.tsx`, `Navbar.tsx`, `SpecialOffersHero.tsx`

### Community 31 - "Community 31"
Cohesion: 0.29
Nodes (7): Cart Storage, Image URL Priority, `is_free` Guard, Key Patterns & Conventions, Prices Always in USD Cents, Revalidation Strategy, Server vs Client Components

### Community 32 - "Community 32"
Cohesion: 0.29
Nodes (7): code:sql (id                  INT PRIMARY KEY         -- Steam App ID), code:sql (id              UUID REFERENCES auth.users(id)), code:sql (id              UUID DEFAULT gen_random_uuid()), Database Schema, `orders` table, `products` table, `profiles` table

### Community 33 - "Community 33"
Cohesion: 0.40
Nodes (5): Core Concepts, Dual Caching Architecture, Image Resilience, Koko Pay Integration, Sri Lanka Pricing

## Knowledge Gaps
- **235 isolated node(s):** `config`, `name`, `version`, `private`, `dev` (+230 more)
  These have ≤1 connection - possible missing edges or undocumented components.
- **6 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `supabase` connect `Community 12` to `Community 0`, `Community 1`, `Community 28`, `Community 4`?**
  _High betweenness centrality (0.034) - this node is a cross-community bridge._
- **Why does `fetch()` connect `Community 8` to `Community 0`, `Community 4`, `Community 7`?**
  _High betweenness centrality (0.027) - this node is a cross-community bridge._
- **Why does `getExchangeRate()` connect `Community 7` to `Community 0`, `Community 8`, `Community 4`?**
  _High betweenness centrality (0.016) - this node is a cross-community bridge._
- **Are the 12 inferred relationships involving `fetch()` (e.g. with `getData()` and `getGameData()`) actually correct?**
  _`fetch()` has 12 INFERRED edges - model-reasoned connections that need verification._
- **What connects `config`, `name`, `version` to the rest of the system?**
  _261 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Community 0` be split into smaller, more focused modules?**
  _Cohesion score 0.07111501316944688 - nodes in this community are weakly interconnected._
- **Should `Community 1` be split into smaller, more focused modules?**
  _Cohesion score 0.06037414965986394 - nodes in this community are weakly interconnected._