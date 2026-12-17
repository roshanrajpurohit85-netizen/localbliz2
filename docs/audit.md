# LocalBiz AI — Phase 1 Full Codebase Audit

**Audit date:** 17 December 2026  
**Baseline commit:** `1308738` (branch `redesign/v2`)  
**Scope:** 67 TypeScript/CSS files under `src/` (20,058 lines across 33 component files), `server.ts` (2,660 lines), `index.html`, `firestore.rules` (678 lines), `public/`.

---

## a. Feature Inventory

| Feature | Status | Files | Data Source | Issues |
| :--- | :--- | :--- | :--- | :--- |
| Public Landing Page | Working (weak design) | `src/components/LandingPage.tsx`, `src/components/graphics/HeroIntelligence3D.tsx` | Static constants (`HERO_TRAJECTORY`) | Uses lazy 3D hero (`three`), `DM Serif Display` + `Manrope`, generic triplet tagline (`Understand. Discover. Grow.`), hardcoded trajectory figures, no SSR crawler text, no `og:image`, `canonical`, `sitemap.xml`, or `robots.txt`. |
| Commercial Sub-pages | Working | `src/components/website/CommercialPages.tsx`, `PublicHeader.tsx`, `PublicFooter.tsx` | Static (`SAAS_PLAN_LIST`) | Missing Privacy, Terms, and Data Sources pages linked from footer. State-only routing (cannot deep-link `/pricing` or `/contact`). |
| Quick Onboarding | Partial | `src/components/QuickOnboardingPage.tsx` | Local state -> `localStorage` / Firestore | Does not offer a 3-path "Add your numbers" step (manual / CSV with template & column mapping / sample data) cleanly inside the 5-question flow. |
| Full Business Form | Working | `src/components/BusinessFormPage.tsx` (1,110 lines) | `localStorage` / Firestore | Very long single component; mixed jargon; no field-level provenance badge or plain-English tooltips. |
| Executive Dashboard (Home) | **Broken (TS error)** | `src/components/DashboardOverview.tsx` | `runBusinessAnalysis` (deterministic) | TS2339 on line 490 (`executive.confidenceLevel` does not exist; should be `healthScore.confidenceLevel`). Too many sections and competing buttons; does not strictly show 4 KPIs + max-3 "What changed" feed + single primary Teal CTA + compact open tasks. |
| Financial Insights & Ledger | Working | `src/components/FinancialInsightsPage.tsx` (1,149 lines) | Profile + Firestore `ledger` / `localStorage` | Monolithic screen mixing revenue, expenses, break-even, CSV import, and alerts instead of separate sequential tabs (`Revenue`, `Expenses`, `Profitability`). |
| KPI Tracking (Monthly) | Working | `src/components/KpiTrackingPage.tsx` | Profile `kpiHistory` + Firestore `kpis` | Separate standalone page instead of feeding Home/Revenue/Expenses trends directly. |
| Growth Simulator & Before/After | Working | `src/components/GrowthSimulatorPage.tsx`, `BeforeAfterPage.tsx`, `src/engine/scenarioSimulator.ts` | Deterministic simulation | Two separate routes; should live inside `My Business → Profitability` as unit-economics/scenario tools, clearly labelled hypothetical. |
| Health Score & Gauge | Working | `src/engine/healthScoreEngine.ts`, `src/components/HealthScoreGauge.tsx` | Deterministic (5 pillars) | Missing one-line "what moved it" explanation on Home; jargon ("Strategic Readiness", "data completeness"). |
| SWOT Matrix | Working | `src/components/SwotPage.tsx`, `src/engine/swotGenerator.ts` | Deterministic from profile | Separate route; should merge into `My Business → Health & SWOT`. |
| Weekly & Monthly Reviews | Working | `src/components/BusinessReviewPage.tsx`, `src/engine/businessReviewEngine.ts` | Firestore `reviews` / `localStorage` | Low discoverability; fits inside `My Business → Overview` / `Reports`. |
| Executive Report & PDF | Working | `src/components/ReportPreviewPage.tsx`, `src/utils/pdfReportGenerator.ts` | Deterministic + `jspdf` | Standalone 17-section page; needs cover in Instrument Serif, methodology, data dates/sources, and placement inside `My Business → Reports`. |
| Competitor Discovery & Map | Working (complex) | `src/components/CompetitorsPage.tsx` (3,074 lines), `GoogleCompetitorMap.tsx`, `src/services/googleLocalMarketService.ts` | Google Maps Places JS SDK + `/api/research/competitors` (OSM) + `/api/research/synthesize` | 3,074-line mega-component. Demo profiles inject 2 fictional competitors (`Vashi Style Hub`, `Seawoods Studio Co.`) marked `isHypothetical: true` — acceptable only when prominently badged `Sample data`. Compare-up-to-3 and source/date stamps need consistent table/card parity. |
| Offline Market Intelligence | Partial | `src/components/OfflineMarketPanel.tsx`, `src/engine/offlineMarketEngine.ts`, `/api/market/offline-intelligence` | OpenStreetMap Overpass & Photon (public POIs) | Depends on external Overpass mirrors (can timeout/rate-limit) and does NOT count unlisted shops without owner field survey. Must be explicitly tested; if unavailable or field-unverified, label as "Coming soon" or "Owner field survey required". |
| Local Market Opportunities | Partial | `src/components/MarketOpportunitiesPage.tsx` | Deterministic from profile + competitors | Should feed into the unified 11-section `My Market → Market Analysis` report rather than a separate dashboard. |
| Online Listing / Presence Hub | Working | `src/components/PresenceHubPage.tsx`, `/api/presence/draft` | Profile + Gemini (optional) | Separate page; fold useful visibility check into `My Market → Competitors` / hide redundant listing copy studio from primary nav (accessible via link so nothing is lost). |
| Customer Voice Intelligence | **Broken (TS error on server)** | `src/components/CustomerVoicePage.tsx`, `src/engine/customerVoiceEngine.ts`, `/api/customer-voice/analyze` | Owner-supplied entries + optional Gemini | `server.ts:2463` passes `sourceType: 'Owner Survey'` (invalid enum) and omits `sourceLabel`. UI works deterministically via `analyzeCustomerVoice` across 9 topics. |
| Customer Analysis / Marketing | Working (mostly static templates) | `src/components/CustomerAnalysisPage.tsx`, `MarketingPage.tsx` | Profile + `marketingLibrary.ts` | Fragmented across separate tabs; marketing channel tips are generic rule-based templates (hide from primary nav, keep in library). |
| Strategic Recommendations & Roadmap | Working | `src/components/StrategicRecommendationsPage.tsx`, `RoadmapPage.tsx`, `src/engine/strategicRecommendationsEngine.ts` | Deterministic + `recommendationDecisions` + Firestore `tasks` | Split across two pages with weak link to Home's single "Next best action". |
| AI Business Assistant | Working (non-streaming) | `src/components/AskLocalBizPage.tsx`, `src/engine/askLocalBizEngine.ts`, `/api/consultant/chat` | Gemini (`ai.interactions.create`) + deterministic fallback | Does NOT stream responses (waits for full payload). No explicit UI control to view and clear business memory (prior decisions/outcomes). |
| Section Landing Pages | **Broken (TS errors)** | `src/components/SectionLandingPage.tsx` | `AnalysisResult` | 3 TS errors (`executive.confidenceLevel`, `profile.decisionHistory` x2). Created for 8-section nav which is now replaced by 4-section nav. |
| Data Connections & Health | **Broken (TS error)** | `src/components/DataConnectionsPage.tsx`, `/api/integrations/health`, `/api/integrations/check` | In-memory server registry | TS2741: `STATUS_STYLE` missing `'Syncing'` key. Needs stale-data warnings and placement in Profile Menu → Settings. |
| Account Settings & Admin | Working | `src/components/AccountSettingsPage.tsx`, `AdminConsolePage.tsx` | Firebase Auth + Firestore | No in-app Notifications/Security tabs; delete-account button needs confirmation modal. |
| Intelligence Engine 2.0 | Working (1 minor QC bug) | `src/engine/intelligenceEngine2.ts` | Deterministic | Line 487 `qc-10` inverts condition: `!tightCapital || !whatNotToDo.some(w => w.option.includes('paid'))` marks tight-capital profiles as FAILING QC when it rightly warns NOT to run paid ads! Also `qc-12` checks `missingData.length >= 0` (always true) and `qc-15` checks `whatWeStillNeedToKnow.length >= 0` (always true). |

**TypeScript compile status at baseline (`npx tsc --noEmit`):** **6 errors** (1 in `server.ts`, 1 in `DashboardOverview.tsx`, 1 in `DataConnectionsPage.tsx`, 3 in `SectionLandingPage.tsx`).

---

## b. Navigation Audit

- **Current routing mechanism:** Pure React `useState<AppPage>('landing')` in `src/App.tsx:205`. **Zero URL synchronization.**
- **Total `AppPage` union values:** 37 distinct page IDs (`landing`, 9 commercial pages, `onboarding`, `form`, `dashboard`, 6 `section-*` hubs, 15 workspace modules, `account`, `connections`, `admin`).
- **Why tabs behave inconsistently:**
  1. Browser Back/Forward exits the entire application instead of returning to the previous tab.
  2. Page refresh resets the user straight back to `'landing'`, losing current section and tab.
  3. Deep links (e.g., `/my-business/profitability`) cannot work.
  4. `WorkspaceLayout.tsx` defines an **8-section** collapsible sidebar (`Home`, `My Business`, `My Market`, `My Customers`, `Growth Centre`, `Reports`, `AI Business Assistant`, `Settings`), while `App.tsx` defines a **4-group** `HUB_TABS` bar with different labels (`Understand My Business`, `Explore My Market`, `Understand My Customers`, `Improve My Business`) — mismatch between sidebar and tab bar!
  5. `HUB_TABS` only renders on 14 of 22 workspace pages; `form`, `report`, `ask`, `account`, `connections`, and `section-*` drop the tab bar entirely.
  6. Switching between sections resets the target to its `section-*` hub page instead of remembering the user's last active tab.
  7. No sequential `"Next: [tab]"` button exists at the bottom of tabs.
  8. Mobile bottom bar shows 5 items (`Home`, `Business`, `Market`, `Growth`, `More`), burying `Assistant` inside `More`.

---

## c. Design Audit (Automated Scan Counts across `src/`)

| Dimension | Distinct Count | Examples / Findings | Inconsistencies Flagged |
| :--- | :---: | :--- | :--- |
| Font families | 4 classes (3 loaded) | `DM Serif Display`, `Manrope`, `JetBrains Mono` | Target spec mandates `Inter` (UI/body) + `Instrument Serif` (ONLY landing headline, report covers & titles) with tabular lining numerals. |
| Font sizes | 17 size utilities | `text-[10px]`, `text-[11px]`, `text-xs`, `text-[13px]`, `text-sm`, `text-[14px]`, `text-[15px]`, `text-base`, `text-[17px]`, `text-lg`, `text-xl`, `text-2xl`..`text-5xl` + fluid `clamp()` CSS | Target spec mandates a fixed 6-step scale: `12 / 14 / 16 / 20 / 28 / 40` px. |
| Font weights | 4 | `normal`, `medium`, `semibold`, `bold` | Acceptable, needs strict role mapping. |
| Hex colours | **58** | `#0B1120`, `#0C1018`, `#0F1726`, `#10131B`, `#101724`, `#131926`, `#141821`, `#141B29`, `#141C2B`, `#151E2E`, `#162133`, `#18243A`, `#1E283D`, `#1E293B`, `#1E2A3F` (15 near-identical dark blues!) | Massive colour sprawl. Plus **WCAG AA contrast failures**: `#727987` on `#FFFFFF` = **4.37:1 (FAIL)**; `#727987` on `#F5F6F8` = **4.05:1 (FAIL)**; `#13B8A6` text on `#FFFFFF` = **2.49:1 (FAIL)**; `#E7A85C` text on `#FFFFFF` = **2.07:1 (FAIL)**. |
| Tailwind palette classes | **69** | `slate-*`, `red-*`, `amber-*`, `emerald-*`, `teal-*`, `sky-*`, `blue-*`, `violet-*`, `purple-*`, `indigo-*` | Unconstrained palette usage across components. |
| Padding utilities | **58** | Arbitrary values (`p-1.5`, `p-2.5`, `p-3.5`, `px-2.5`, etc.) mixed with 4px scale | Target spec mandates strict 4px scale: `4, 8, 12, 16, 24, 32, 48, 64`. |
| Border radii | **15** | `rounded`, `rounded-md`, `rounded-lg`, `rounded-xl`, `rounded-2xl`, `rounded-full`, `rounded-[3px]`, `[6px]`, `[7px]`, `[8px]`, `[10px]`, `[12px]`, `[14px]`, `[16px]`, `[20px]` | Target spec mandates **one card radius (`12px`)** and **one control radius (`8px`)**. |
| Shadow / elevation styles | **8** | `elevation-1/2/3`, `shadow`, `shadow-sm`, `shadow-md`, `shadow-lg`, `shadow-level-*` | Target spec mandates 1px borders + at most **2 subtle shadow levels**. |
| Inline `style={{}}` | 9 | Scattered progress bars / chart containers | Should be eliminated or strictly confined to dynamic chart widths/CSS variables. |
| Glassmorphism (`backdrop-blur`, `.glass-*`) | 12 | `PublicHeader.tsx`, `WorkspaceLayout.tsx`, `index.css` | Prohibited by rebuild brief ("No glow, no glassmorphism, no decorative gradients"). |
| Gradients (`bg-gradient-*`, `linear-gradient`) | 8 | `index.css` grid backgrounds, cards, SVGs | Prohibited decorative gradients. |
| Button styles | 5 variants in `DesignSystem.tsx` + ~18 ad-hoc `<button className=...>` patterns | Competing dark `#10131B` and `#13B8A6` primary buttons on the same screen | Target spec: `primary` (Teal `#13B8A6` — **only ONE per screen**), `secondary`, `ghost`, `destructive`. |

---

## d. Copy Audit (Representative Weak Copy → Rewrites)

17 files contained banned buzzwords (`unlock`, `leverage`). Zero `Lorem ipsum` hits.

| Location | Weak Original Copy | Problem | Plain-English Rewrite |
| :--- | :--- | :--- | :--- |
| `index.html` title & `PublicFooter` | `"Understand Your Business. Discover Your Market. Grow Smarter."` | Generic verb triplet; names no audience or outcome. | `"Know why your shop's profit moved—and what to fix next."` |
| `index.html` meta description | `"Understand your numbers, find nearby competitors, read customer feedback..."` | Doesn't match owner search intent. | `"Wondering why your shop's profit is falling? See your numbers, nearby competitors, and customer reviews—then get one clear next step. Free beta."` |
| `financialCalculations.ts:146` | `"...to unlock profitability margins..."` | Banned word `"unlock"`; jargon `"profitability margins"`. | `"...to calculate your profit and see how much of each rupee you keep."` |
| `financialCalculations.ts:81` | `"contributionMarginRatio"` / `"contribution margin ≤ 5%"` | Finance jargon unfamiliar to shop owners. | `"money left after direct costs (stock, packaging, delivery)"` |
| `healthScoreEngine.ts:48` | `"Add monthly operating expenses to unlock Financial Health scoring."` | Banned word `"unlock"`. | `"Add your monthly expenses to calculate your Financial Health score."` |
| `SectionLandingPage.tsx` | `"ranked by business leverage"` | Banned word `"leverage"`. | `"ranked by impact on your monthly profit"` |
| `WorkspaceLayout.tsx` | `"Ask Intelligence Engine 2.0 grounded in your dossier"` | Internal/robotic jargon (`Intelligence Engine 2.0`, `dossier`). | `"Ask questions about your numbers, customers, and local rivals."` |
| `DashboardOverview.tsx` | `"Root-Cause Hypotheses, Cross-Metric Signals & Guardrails"` | Academic/consultant jargon. | `"Why your profit changed—and what to avoid"` |
| `DashboardOverview.tsx` | `"Gross Operating Surplus"` | Accounting jargon. | `"Monthly profit (before tax and loans)"` |
| `AccountSettingsPage.tsx` | `"Data portability & billing tier"` | Enterprise jargon. | `"Download your data or check your plan"` |
| `LandingPage.tsx` | `"Analyse My Business"` (British) mixed with `"Analyze"` (US) | Inconsistent spelling. | Standardize on `"Check your business"` / `"Analyse"` consistently (plain English). |
| `Empty states` | `"No customer feedback logged yet. Add at least 3–5 manual entries or upload a survey CSV above..."` | Multi-clause, slightly dense. | `"No customer comments yet. Add three recent comments or upload a CSV to see what buyers say."` |

---

## e. Data-Flow Map

```text
Browser (React 19 SPA)
 ├── AuthContext ──────────────► Firebase Auth (Google popup sign-in)
 ├── App.tsx (state) ──────────► localStorage (localbiz_ai_profiles_v1, demo/offline fallback)
 │                               └── sanitizeResearchForStorage() strips Google review text
 ├── firestoreSaasService.ts ──► Firestore (db: ai-studio-localbizai-be7ba8c5-b203-41fe-a439-79f99124b170)
 │                               ├── /users/{uid}
 │                               └── /businesses/{businessId} (+ tasks, kpis, ledger, feedback, drafts, reviews, chats, reports, surveys)
 ├── Deterministic Engines ────► Pure client-side TypeScript (src/engine/*):
 │   (ALL calculations here)     financialCalculations, healthScoreEngine, intelligenceEngine2,
 │                               customerVoiceEngine, strategicRecommendationsEngine, swotGenerator,
 │                               scenarioSimulator, roadmapGenerator, competitorAnalyzer
 ├── googleLocalMarketService ─► Google Maps JS SDK / Places (client key VITE_GOOGLE_MAPS_API_KEY)
 │                               └── Review snippets kept in React memory ONLY (never stored or sent to LLM)
 └── Express Backend (server.ts, port 3000)
     ├── GET  /api/health, /api/integrations/health, /api/plans, /api/provenance/sources
     ├── POST /api/integrations/check ────────► OSM Nominatim, Overpass, Google Geocode status probes
     ├── POST /api/maps/geocode, reverse ─────► Google Geocode / OSM Nominatim
     ├── POST /api/research/competitors ──────► OSM Overpass & Photon + optional Gemini annotations
     ├── POST /api/research/synthesize ───────► Gemini AI (ai.interactions.create, non-review metadata only)
     ├── POST /api/market/offline-intelligence► OSM Overpass & Photon POI density scan
     ├── POST /api/consultant/chat ───────────► Gemini AI (requires Firebase Bearer token)
     ├── POST /api/presence/draft ────────────► Gemini AI (requires Firebase Bearer token)
     ├── POST /api/customer-voice/analyze ────► analyzeCustomerVoice + optional Gemini (requires Bearer token)
     └── POST /api/reviews/reply-draft ───────► Gemini AI (requires Firebase Bearer token)
```

**Where sample/synthetic data exists:**
- `src/data/demoBusiness.ts`: `URBAN_THREADS_DEMO`, `FOOD_JUNCTION_DEMO`, `SMART_MART_DEMO` (`isDemo: true`) and hypothetical competitors (`isHypothetical: true`).
- `src/components/LandingPage.tsx`: `HERO_TRAJECTORY` hardcoded example curve (must be labelled `"Sample data"`).
- `src/engine/healthScoreEngine.ts`: applies neutral baseline points (`4/7` rent, `3/5` tenure, `4/7` budget, `4/8` customers, `3/5` ATV) when an individual sub-field is missing inside an otherwise-populated pillar — documented transparently inside component `factors` and methodology note.

---

## f. Security Snapshot

- **Auth:** Firebase Auth (Google popup). Server verifies `Authorization: Bearer <idToken>` via `firebase-admin/auth` `verifyIdToken` (no IAM required).
- **Data isolation (`firestore.rules`):** Strong. Default deny-all. Every business document and subcollection checks `ownerId == request.auth.uid` (or verified admin email `roshanrajpurohit85@gmail.com`). Strict `hasOnly([...])` key whitelists and field length/type checks. `users/{uid}` blocks self-upgrading `planId`.
- **Key handling:** `GEMINI_API_KEY` is server-side only (never `VITE_`). `VITE_GOOGLE_MAPS_API_KEY` is the scoped browser key. No hardcoded secrets found in `src/` or `server.ts`.
- **Headers:** `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy` are set in `server.ts:1132`. No `X-Frame-Options` (correctly allows AI Studio iframe).
- **Gaps identified (to fix in rebuild):**
  1. `POST /api/research/synthesize` has **no rate limit** and **no auth check** while calling Gemini AI. Fix: add IP/user rate limit; only invoke Gemini when authenticated with valid Bearer token (return deterministic fallback otherwise so unauthenticated/demo previews still work without abuse).
  2. `GET /api/health` and `GET /api/integrations/health` have no rate limit (low risk, read-only), and `POST /api/integrations/check` has IP rate limit (15/5m).
  3. No explicit CSV file size limit / row cap check on onboarding CSV upload — enforce 2 MB / 2,000 rows max + formula-injection neutralization on exports.
  4. CORS: same-origin default (no wildcard `*` on authenticated routes — good). Keep explicit origin check clean.
  5. `server.ts:2463` TypeScript mismatch on `sourceType` (`'Owner Survey'` vs `'survey'`).
  6. Note on two-account isolation test: live Firebase Auth cannot issue two independent Google ID tokens in this headless container, so we will verify static rule coverage + server auth rejection (`401` on missing/invalid Bearer token) and mark live two-account browser login explicitly in `/docs/test-report.md`.

---

## g. Prioritised Top 10 Highest-Impact Problems

1. **6 active TypeScript errors** (`server.ts`, `DashboardOverview`, `DataConnectionsPage`, `SectionLandingPage`) breaking strict type-check.
2. **No URL-driven routing:** refresh drops users to the landing page; Back/Forward and deep links fail.
3. **Fragmented 8-section / 37-page navigation** with mismatched `HUB_TABS` labels and no sequential workflow (`Next: [tab]`).
4. **WCAG AA contrast failures** on secondary text (`#727987` = 4.37:1 / 4.05:1), teal text (`#13B8A6` = 2.49:1), and amber text (`#E7A85C` = 2.07:1).
5. **Unconstrained visual system:** 58 hex colours, 69 Tailwind colour classes, 15 radii, 8 shadows, glassmorphism, decorative 3D hero, and wrong font pair (`DM Serif Display` + `Manrope` instead of `Instrument Serif` + `Inter`).
6. **Weak/generic positioning & buzzword copy:** verb-triplet tagline (`Understand. Discover. Grow.`), accounting jargon (`contribution margin`, `gross operating surplus`), and `unlock`/`leverage` in 17 files.
7. **Unstreamed AI Assistant without memory controls:** no streaming output, and no UI to inspect/clear business memory (past decisions and outcomes).
8. **Missing unified 11-section Market Analysis report** with source/date/period/geography labels, historical-vs-forecast separation, and honest "no data" handling.
9. **Monolithic screens & missing onboarding CSV path:** Home mixes too many competing actions (multiple primary buttons); Onboarding lacks manual / CSV-with-column-mapping / sample-data paths; `CompetitorsPage` is 3,074 lines.
10. **Security & SEO gaps:** `POST /api/research/synthesize` lacks rate-limit/auth gate before Gemini; `qc-10` bug in `intelligenceEngine2.ts`; missing `og:image`, `canonical`, `sitemap.xml`, `robots.txt`, Privacy/Terms/Data Sources pages, and SSR crawler HTML on `/`.
