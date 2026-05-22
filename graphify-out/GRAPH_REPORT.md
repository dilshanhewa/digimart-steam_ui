# Graph Report - gaming_store  (2026-05-22)

## Corpus Check
- 69 files · ~44,959 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 511 nodes · 724 edges · 28 communities (22 shown, 6 thin omitted)
- Extraction: 98% EXTRACTED · 2% INFERRED · 0% AMBIGUOUS · INFERRED: 13 edges (avg confidence: 0.8)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `48ee32c0`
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

## God Nodes (most connected - your core abstractions)
1. `getSteamHeaderUrl()` - 18 edges
2. `fetch()` - 17 edges
3. `compilerOptions` - 16 edges
4. `formatKokoInstallment()` - 15 edges
5. `formatKokoTotal()` - 15 edges
6. `getExchangeRate()` - 14 edges
7. `supabase` - 13 edges
8. `UI/UX Pro Max - Design Intelligence` - 13 edges
9. `GamePage()` - 12 edges
10. `GameVault LK — Project Knowledge Base` - 12 edges

## Surprising Connections (you probably didn't know these)
- `getData()` --calls--> `fetch()`  [INFERRED]
  src/app/page.tsx → cloudflare/email-worker/src/index.ts
- `getGameData()` --calls--> `fetch()`  [INFERRED]
  src/app/game/[id]/page.tsx → cloudflare/email-worker/src/index.ts
- `GET()` --calls--> `fetch()`  [INFERRED]
  src/app/api/game/[id]/route.ts → cloudflare/email-worker/src/index.ts
- `GET()` --calls--> `fetch()`  [INFERRED]
  src/app/api/search/route.ts → cloudflare/email-worker/src/index.ts
- `GET()` --calls--> `fetch()`  [INFERRED]
  src/app/api/genre/[genre]/route.ts → cloudflare/email-worker/src/index.ts

## Communities (28 total, 6 thin omitted)

### Community 0 - "Community 0"
Cohesion: 0.08
Nodes (37): getData(), HomePage(), normSearch(), SearchItem, GameCard(), Props, Props, Props (+29 more)

### Community 1 - "Community 1"
Cohesion: 0.05
Nodes (29): AccountPage(), CARD, inputStyle, barlow, bc, metadata, CheckoutPage(), fmt() (+21 more)

### Community 2 - "Community 2"
Cohesion: 0.04
Nodes (44): `AddToCartButton.tsx`, API Routes, `AuthContext.tsx` + `AuthModal.tsx`, Cart Storage, Cloudflare Email Worker, code:block1 (gaming_store/), code:tsx (<GamingImage), code:sql (id                  INT PRIMARY KEY         -- Steam App ID) (+36 more)

### Community 3 - "Community 3"
Cohesion: 0.05
Nodes (43): 1. Accessibility (CRITICAL), 2. Touch & Interaction (CRITICAL), 3. Performance (HIGH), 4. Layout & Responsive (HIGH), 5. Typography & Color (MEDIUM), 6. Animation (MEDIUM), 7. Style Selection (MEDIUM), 8. Charts & Data (LOW) (+35 more)

### Community 4 - "Community 4"
Cohesion: 0.06
Nodes (24): Props, Screenshot, Props, Props, Achievement, AchievementStat, CARD, Category (+16 more)

### Community 5 - "Community 5"
Cohesion: 0.09
Nodes (25): DesignSystemGenerator, _detect_page_type(), format_ascii_box(), format_markdown(), format_master_md(), format_page_override_md(), generate_design_system(), _generate_intelligent_overrides() (+17 more)

### Community 6 - "Community 6"
Cohesion: 0.07
Nodes (29): Authentication, Callback URLs Reference, Cancel URL (`_cancelUrl`), code:block1 (Customer clicks "Pay with Koko"), code:block10 (_mId + _pluginName + _pluginVersion + _orderId + api_key), code:block11 (c8cca514bdfa0582cdc40c9703c71e9dcustomapi112383fA5n1xUaj8OKn), code:block12 (orderId + trnId + status), code:block13 (400702f7ec3q588eq435zfc8c396d3ecd3306aSUCCESS) (+21 more)

### Community 7 - "Community 7"
Cohesion: 0.09
Nodes (13): GameItem, GENRES, SCORE_OPTS, SearchResult, SORT_OPTS, GameCardSkeleton(), GET(), SearchPage() (+5 more)

### Community 8 - "Community 8"
Cohesion: 0.13
Nodes (19): GET(), GET(), buildMime(), Env, fetch(), SUBJECTS, verifySignature(), emailChangeTemplate() (+11 more)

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
Cohesion: 0.14
Nodes (14): 1. Create Order (Initiate Payment), 2. View Order (Check Payment Status), API Endpoints, code:block2 (POST https://prodapi.paykoko.com/api/merchants/orderCreate), code:json ({), code:bash (curl --location --request POST 'https://prodapi.paykoko.com/), code:block5 (POST https://prodapi.paykoko.com/api/merchants/orderView), code:bash (curl --location 'https://prodapi.paykoko.com/api/merchants/o) (+6 more)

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

## Knowledge Gaps
- **223 isolated node(s):** `config`, `name`, `version`, `private`, `dev` (+218 more)
  These have ≤1 connection - possible missing edges or undocumented components.
- **6 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `fetch()` connect `Community 8` to `Community 0`, `Community 4`, `Community 7`?**
  _High betweenness centrality (0.025) - this node is a cross-community bridge._
- **Why does `getExchangeRate()` connect `Community 7` to `Community 0`, `Community 8`, `Community 4`?**
  _High betweenness centrality (0.017) - this node is a cross-community bridge._
- **Why does `supabase` connect `Community 1` to `Community 0`, `Community 4`?**
  _High betweenness centrality (0.012) - this node is a cross-community bridge._
- **Are the 10 inferred relationships involving `fetch()` (e.g. with `getData()` and `getGameData()`) actually correct?**
  _`fetch()` has 10 INFERRED edges - model-reasoned connections that need verification._
- **What connects `config`, `name`, `version` to the rest of the system?**
  _249 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Community 0` be split into smaller, more focused modules?**
  _Cohesion score 0.07978142076502732 - nodes in this community are weakly interconnected._
- **Should `Community 1` be split into smaller, more focused modules?**
  _Cohesion score 0.05367231638418079 - nodes in this community are weakly interconnected._