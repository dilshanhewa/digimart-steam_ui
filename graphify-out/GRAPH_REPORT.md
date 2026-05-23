# Graph Report - .  (2026-05-23)

## Corpus Check
- 83 files · ~54,027 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 658 nodes · 1013 edges · 44 communities (33 shown, 11 thin omitted)
- Extraction: 94% EXTRACTED · 6% INFERRED · 0% AMBIGUOUS · INFERRED: 59 edges (avg confidence: 0.82)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- [[_COMMUNITY_Game Browse & Display|Game Browse & Display]]
- [[_COMMUNITY_UIUX Design System Skill|UI/UX Design System Skill]]
- [[_COMMUNITY_Project Knowledge Docs|Project Knowledge Docs]]
- [[_COMMUNITY_API Layer & Search|API Layer & Search]]
- [[_COMMUNITY_Admin Dashboard UI|Admin Dashboard UI]]
- [[_COMMUNITY_Koko Payment Docs|Koko Payment Docs]]
- [[_COMMUNITY_Admin Pages|Admin Pages]]
- [[_COMMUNITY_Product Display Components|Product Display Components]]
- [[_COMMUNITY_Design System Generator|Design System Generator]]
- [[_COMMUNITY_Core Architecture Docs|Core Architecture Docs]]
- [[_COMMUNITY_Project Config & Deps|Project Config & Deps]]
- [[_COMMUNITY_Cloudflare Email Worker|Cloudflare Email Worker]]
- [[_COMMUNITY_TypeScript Config|TypeScript Config]]
- [[_COMMUNITY_BM25 Search Engine|BM25 Search Engine]]
- [[_COMMUNITY_User Auth Pages|User Auth Pages]]
- [[_COMMUNITY_App Layout & Metadata|App Layout & Metadata]]
- [[_COMMUNITY_Search Filter UI|Search Filter UI]]
- [[_COMMUNITY_Navbar Components|Navbar Components]]
- [[_COMMUNITY_Knowledge Code Snippets|Knowledge Code Snippets]]
- [[_COMMUNITY_Checkout Flow|Checkout Flow]]
- [[_COMMUNITY_Email Worker Package|Email Worker Package]]
- [[_COMMUNITY_Email Worker TS Config|Email Worker TS Config]]
- [[_COMMUNITY_Exchange Rate & Shop|Exchange Rate & Shop]]
- [[_COMMUNITY_Auth Modal|Auth Modal]]
- [[_COMMUNITY_Orders Page|Orders Page]]
- [[_COMMUNITY_README Docs|README Docs]]
- [[_COMMUNITY_Root Package Config|Root Package Config]]
- [[_COMMUNITY_UI Skill CLI Entry|UI Skill CLI Entry]]
- [[_COMMUNITY_Claude Settings|Claude Settings]]
- [[_COMMUNITY_Search Script Output|Search Script Output]]
- [[_COMMUNITY_Agents Docs|Agents Docs]]
- [[_COMMUNITY_PostCSS Config|PostCSS Config]]
- [[_COMMUNITY_Game API Knowledge|Game API Knowledge]]
- [[_COMMUNITY_Supabase Utils Knowledge|Supabase Utils Knowledge]]
- [[_COMMUNITY_DB Profiles Schema|DB Profiles Schema]]
- [[_COMMUNITY_DB Orders Schema|DB Orders Schema]]
- [[_COMMUNITY_Email Worker Env|Email Worker Env]]
- [[_COMMUNITY_Game API Route|Game API Route]]
- [[_COMMUNITY_Featured API Route|Featured API Route]]

## God Nodes (most connected - your core abstractions)
1. `supabase` - 26 edges
2. `getSteamHeaderUrl()` - 23 edges
3. `fetch()` - 18 edges
4. `verifyAndEnrichGames()` - 17 edges
5. `compilerOptions` - 16 edges
6. `getExchangeRate()` - 16 edges
7. `verifyAdminRequest()` - 15 edges
8. `GameItem` - 13 edges
9. `useAuth()` - 13 edges
10. `formatKokoInstallment()` - 13 edges

## Surprising Connections (you probably didn't know these)
- `verifySignature() — HMAC-SHA256` --semantically_similar_to--> `Component: AuthContext.tsx + AuthModal.tsx`  [INFERRED] [semantically similar]
  cloudflare/email-worker/src/index.ts → KNOWLEDGE.md
- `BNPL (Buy Now Pay Later) Payment Model` --semantically_similar_to--> `Koko Pay Installment Formula`  [INFERRED] [semantically similar]
  kokopay/koko-payment-api-docs.md → KNOWLEDGE.md
- `UI/UX Pro Max Skill` --rationale_for--> `Cyberpunk/GameVault Design Pattern`  [INFERRED]
  .claude/skills/ui-ux-pro-max/SKILL.md → src/components/GameCard.tsx
- `Steam/Supabase Remote Image Patterns` --rationale_for--> `Image Resilience 9-URL CDN Fallback Chain`  [INFERRED]
  next.config.ts → KNOWLEDGE.md
- `GameVault LK Project` --references--> `Email Worker Package (Cloudflare)`  [EXTRACTED]
  KNOWLEDGE.md → cloudflare/email-worker/package.json

## Hyperedges (group relationships)
- **Koko Payment Flow: Order Create + DataString + Response Verification** — kokopay_docs_ordercreate, kokopay_docs_datastringsigning, kokopay_docs_responseurl [EXTRACTED 1.00]
- **Email Worker: Handler dispatches template then builds MIME and sends** — index_index_fetchhandler, templates_templates_signuptemplate, index_index_buildmime [EXTRACTED 1.00]
- **3-Layer Caching: In-Memory + Supabase + Steam API** — knowledge_dualcache, knowledge_dbproducts, knowledge_utilpriceengine [EXTRACTED 1.00]
- **All Admin Pages use AdminShell + direct Supabase queries** — admin_page_admindashboard, admin_customers_page, admin_products_page, admin_orders_page, admin_orders_id_page, admin_analytics_page, concept_admin_shell [EXTRACTED 1.00]
- **Checkout: validate prices, save to orders table, send via WhatsApp** — checkout_page, checkout_validatecart, migrations_orders_table, concept_whatsapp_order_flow, concept_koko_pricing [EXTRACTED 1.00]
- **Auth Flow: AuthProvider wraps app, fetches profile, exposes useAuth** — contexts_authcontext_authprovider, contexts_authcontext_fetchprofile, contexts_authcontext_useauth, migrations_profiles_table, app_layout_rootlayout [EXTRACTED 1.00]
- **Steam Data Fetch → Enrich → Cache Pipeline** — utils_priceengine_verifyandenrichgames, utils_supabase_supabaseadmin, utils_storageengine_uploadsteamheadertostorage [EXTRACTED 0.95]
- **Checkout Live Price Validation Pipeline** — api_checkout_validate_route, utils_priceengine_fetchlivesteamprice, utils_currency_getexchangerate [EXTRACTED 0.95]
- **Search Hybrid DB + Steam Enrichment Pipeline** — api_search_route, utils_supabase_supabase, utils_priceengine_verifyandenrichgames [EXTRACTED 0.95]
- **Koko BNPL Price Display Pattern (installment + total + branding)** — components_gamecard_gamecard, components_sectionspotlight_bigcard, components_sectionranked_rankeditem, concept_koko_bnpl, utils_currency_formatkokoinstallment, utils_currency_formatkokototal [INFERRED 0.95]
- **Cyberpunk Corner Bracket UI Motif** — components_gamecard_gamecard, components_sectionspotlight_bigcard, components_gamingimage_gamingimage, concept_cyberpunk_design_pattern [INFERRED 0.95]
- **Cart localStorage + gv-cart-updated Event System** — components_addtocartbutton_addtocartbutton, components_buynowbutton_buynowbutton, concept_gv_cart_localstorage, components_navbar_cartitem [EXTRACTED 1.00]

## Communities (44 total, 11 thin omitted)

### Community 0 - "Game Browse & Display"
Cohesion: 0.10
Nodes (38): normSearch(), SearchItem, Props, ErrorFallback(), GamingImage(), Props, Spinner(), Props (+30 more)

### Community 1 - "UI/UX Design System Skill"
Cohesion: 0.05
Nodes (46): 1. Accessibility (CRITICAL), 2. Touch & Interaction (CRITICAL), 3. Performance (HIGH), 4. Layout & Responsive (HIGH), 5. Typography & Color (MEDIUM), 6. Animation (MEDIUM), 7. Style Selection (MEDIUM), 8. Charts & Data (LOW) (+38 more)

### Community 2 - "Project Knowledge Docs"
Cohesion: 0.04
Nodes (44): `AddToCartButton.tsx`, API Routes, `AuthContext.tsx` + `AuthModal.tsx`, Cart Storage, Cloudflare Email Worker, code:block1 (gaming_store/), code:tsx (<GamingImage), code:sql (id                  INT PRIMARY KEY         -- Steam App ID) (+36 more)

### Community 3 - "API Layer & Search"
Cohesion: 0.10
Nodes (31): Admin Sync API Route (POST), Checkout Validate API Route (POST), Genre API Route (GET by genre), Search API Route (GET), Auto-Reconciliation (Async DB cache sync on checkout), Hybrid Search Strategy (DB + Steam API), Three-Layer Price Caching Architecture, GENRE_DB_MAPPING (+23 more)

### Community 4 - "Admin Dashboard UI"
Cohesion: 0.05
Nodes (15): AnalyticsPage(), CARD, fmt(), STATUS_COLORS, I, NAV, CARD, Customer (+7 more)

### Community 5 - "Koko Payment Docs"
Cohesion: 0.06
Nodes (39): 1. Create Order (Initiate Payment), 2. View Order (Check Payment Status), API Endpoints, Authentication, Callback URLs Reference, Cancel URL (`_cancelUrl`), code:block1 (Customer clicks "Pay with Koko"), code:block10 (_mId + _pluginName + _pluginVersion + _orderId + api_key) (+31 more)

### Community 6 - "Admin Pages"
Cohesion: 0.08
Nodes (29): AnalyticsPage Component, CustomersPage Component, AdminLogin Component, OrderDetailPage Component, OrdersPage Component, AdminDashboard(), CARD, fmt() (+21 more)

### Community 7 - "Product Display Components"
Cohesion: 0.07
Nodes (25): Props, Screenshot, GameLogo(), HeroImage(), Props, Props, Achievement, CARD (+17 more)

### Community 8 - "Design System Generator"
Cohesion: 0.08
Nodes (27): _detect_page_type(), format_ascii_box(), format_markdown(), format_master_md(), format_page_override_md(), generate_design_system(), _generate_intelligent_overrides(), persist_design_system() (+19 more)

### Community 9 - "Core Architecture Docs"
Cohesion: 0.08
Nodes (34): Email Worker Package (Cloudflare), Email Worker TypeScript Config, Core Concepts, Image Resilience, Koko Pay Integration, Sri Lanka Pricing, API Route: POST /api/checkout/validate, API Route: /api/exchange-rate (+26 more)

### Community 10 - "Project Config & Deps"
Cohesion: 0.09
Nodes (20): dependencies, next, react, react-dom, @supabase/supabase-js, devDependencies, eslint, tailwindcss (+12 more)

### Community 11 - "Cloudflare Email Worker"
Cohesion: 0.18
Nodes (18): GET(), GET(), fetch() Handler — Email Worker, SUBJECTS Email Subject Map, verifySignature() — HMAC-SHA256, Component: AuthContext.tsx + AuthModal.tsx, buildMime(), Env (+10 more)

### Community 12 - "TypeScript Config"
Cohesion: 0.10
Nodes (19): compilerOptions, allowJs, esModuleInterop, incremental, isolatedModules, jsx, lib, module (+11 more)

### Community 13 - "BM25 Search Engine"
Cohesion: 0.15
Nodes (15): BM25, detect_domain(), _load_csv(), Lowercase, split, remove punctuation, filter short words, Build BM25 index from documents, Score all documents against query, Load CSV and return list of dicts, Core search function using BM25 (+7 more)

### Community 14 - "User Auth Pages"
Cohesion: 0.13
Nodes (6): AccountPage(), CARD, inputStyle, Footer(), LOGS_SEQUENCE, supabase

### Community 15 - "App Layout & Metadata"
Cohesion: 0.16
Nodes (13): barlow, bc, metadata, RootLayout(), AuthCallbackPage Component, ForgotPasswordPage Component, ResetPasswordPage Component, AuthContext (+5 more)

### Community 16 - "Search Filter UI"
Cohesion: 0.15
Nodes (7): GameItem, GENRES, SCORE_OPTS, SearchResult, Skeleton(), SORT_OPTS, GameCardSkeleton()

### Community 17 - "Navbar Components"
Cohesion: 0.21
Nodes (6): CartItem, loadRecent(), removeRecent(), saveRecent(), Suggestion, gv_cart localStorage cart state

### Community 18 - "Knowledge Code Snippets"
Cohesion: 0.15
Nodes (13): code:typescript (getExchangeRate(): Promise<number>), code:block5 (margin = max(1000, baseLkr × 0.10)), code:block6 (Layer 1: In-memory cache (Map<id, {data, ts}>)  →  TTL 1 hou), code:typescript (returns: { success: boolean, initial?: number, final?: numbe), code:typescript (getSteamHeaderUrl(id): string    // Akamai header.jpg), code:typescript (supabase        // Anon client — reads only (NEXT_PUBLIC_SUP), `src/utils/currency.ts`, `src/utils/imageEngine.ts` (+5 more)

### Community 19 - "Checkout Flow"
Cohesion: 0.27
Nodes (6): AdminLayout(), NAV, CheckoutPage(), fmt(), Navbar(), useAuth()

### Community 20 - "Email Worker Package"
Cohesion: 0.20
Nodes (9): devDependencies, @cloudflare/workers-types, wrangler, name, private, scripts, deploy, dev (+1 more)

### Community 21 - "Email Worker TS Config"
Cohesion: 0.20
Nodes (9): compilerOptions, lib, module, moduleResolution, noEmit, strict, target, types (+1 more)

### Community 22 - "Exchange Rate & Shop"
Cohesion: 0.36
Nodes (5): Exchange Rate API Route (GET), GET(), SearchPage(), ShopPage(), getExchangeRate()

### Community 23 - "Auth Modal"
Cohesion: 0.40
Nodes (5): AuthModalProps, EyeIcon(), Field(), LOGS_LOGIN, LOGS_REGISTER

### Community 24 - "Orders Page"
Cohesion: 0.33
Nodes (3): Order, OrderItem, OrdersPage()

### Community 25 - "README Docs"
Cohesion: 0.40
Nodes (4): code:bash (npm run dev), Deploy on Vercel, Getting Started, Learn More

### Community 26 - "Root Package Config"
Cohesion: 0.40
Nodes (5): gaming_store Package, Next.js 16.2.6 Dependency, Supabase JS Dependency, Tailwind CSS 4 Dependency, PostCSS Tailwind Plugin Config

### Community 27 - "UI Skill CLI Entry"
Cohesion: 0.40
Nodes (5): core.search Function, core.search_stack Function, design_system.generate_design_system Function, design_system.persist_design_system Function, UI/UX Pro Max Search CLI

## Knowledge Gaps
- **244 isolated node(s):** `config`, `name`, `version`, `private`, `dev` (+239 more)
  These have ≤1 connection - possible missing edges or undocumented components.
- **11 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `supabase` connect `User Auth Pages` to `Game Browse & Display`, `API Layer & Search`, `Admin Dashboard UI`, `Admin Pages`, `Product Display Components`, `App Layout & Metadata`, `Checkout Flow`, `Auth Modal`, `Orders Page`?**
  _High betweenness centrality (0.050) - this node is a cross-community bridge._
- **Why does `fetch()` connect `Cloudflare Email Worker` to `Game Browse & Display`, `API Layer & Search`, `Admin Pages`, `Product Display Components`, `Exchange Rate & Shop`?**
  _High betweenness centrality (0.031) - this node is a cross-community bridge._
- **Why does `getExchangeRate()` connect `Exchange Rate & Shop` to `Game Browse & Display`, `API Layer & Search`, `Admin Pages`, `Product Display Components`, `Cloudflare Email Worker`?**
  _High betweenness centrality (0.019) - this node is a cross-community bridge._
- **Are the 11 inferred relationships involving `fetch()` (e.g. with `getData()` and `getGameData()`) actually correct?**
  _`fetch()` has 11 INFERRED edges - model-reasoned connections that need verification._
- **What connects `config`, `name`, `version` to the rest of the system?**
  _270 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Game Browse & Display` be split into smaller, more focused modules?**
  _Cohesion score 0.10377358490566038 - nodes in this community are weakly interconnected._
- **Should `UI/UX Design System Skill` be split into smaller, more focused modules?**
  _Cohesion score 0.04902867715078631 - nodes in this community are weakly interconnected._