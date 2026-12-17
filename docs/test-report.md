# LocalBiz AI — Test & Verification Report (`redesign/v2`)

Date: 2026-12-17
Branch: `redesign/v2`
Runtime verified: Node.js `v22.24.0`, Vite 8.3.0, TypeScript 7 (`tsc --noEmit`), Express `server.ts` on port `3000`.

---

## 1. Automated Unit, Integration & Regression Suite (`scripts/runRebuildTests.ts`)

Command: `npx tsx scripts/runRebuildTests.ts`
Result: **27/27 passed, 0 failed.**

| Category | Cases Covered | Result |
| --- | --- | --- |
| Formatters & safety | Indian grouping (`₹`), negatives/nulls, compact `₹1.25L` / `₹2.4Cr`, `formatDeltaPct`, `safeNumber` | PASS (3/3) |
| CSV utilities | Quoted commas, CRLF, UTF-8 BOM, truncation past 2,000 rows, spreadsheet formula-injection escaping (`=`, `+`, `-`, `@`) | PASS (3/3) |
| Financial engine | Profitable shop, operating deficit, zero revenue & missing expenses, unstable break-even when variable costs ≥ revenue | PASS (4/4) |
| Health Score engine | Exact 30/20/20/15/15 (sum = 100) weights, missing inputs excluded rather than defaulted to zero | PASS (1/1) |
| Onboarding & demo | 0, 1, 3, and 12-month histories; sample demo *Urban Threads* marked `isDemo: true` | PASS (2/2) |
| Intelligence Engine 2.0 & Customer Voice 2.0 | 12-case matrix: revenue up/profit down squeeze, worsening customer reviews, dense competition discovery gap, sparse new business provisional confidence, tight capital guardrail (both thin 8% margin and healthy 20% margin, `qc-10`), restaurant industry framework, fashion slow-stock without buzzwords, deficit shop guardrail, conflicting itemized vs total expense detection, multi-period KPI shifts, zero `NaN` across numeric outputs, rejection feedback recorded in `feedbackMemorySummary` | PASS (12/12) |
| Routing & copy regression | `parsePathname`, legacy aliases, deep links, unknown-path fallback; zero banned buzzwords (`unlock`, `leverage`) across rebuilt UI and all 10 `src/engine/` files | PASS (2/2) |

---

## 2. Build, Type-Check & Production ESM Checks

| Check | Command / Tool | Result |
| --- | --- | --- |
| Production bundle | `npm run build` (`compile_applet`) | PASS (0 errors) |
| TypeScript type-check | `npm run lint` / `tsc --noEmit` (`lint_applet`) | PASS (0 errors) |
| Server syntax check (Node 22 native TS) | `node --check server.ts` | PASS |
| Server transitive ESM import check (Node 22) | `node --input-type=module` importing `./src/config/plans.ts` and `./src/engine/customerVoiceEngine.ts` | PASS (`NODE_ESM_OK`) |

---

## 3. Live HTTP Smoke Tests (`http://127.0.0.1:3000`)

Executed after `restart_dev_server` against the live Express + Vite dev server.

### 3.1 HTML, Headers, SEO & SPA Deep-Link Routing

| Request | Status | Content-Type / Notes |
| --- | --- | --- |
| `GET /` | `200` | `text/html`; `<title>LocalBiz AI — Know why your shop's profit moved</title>`; `meta description`, `og:title`, `og:description`, `og:image: /og-image.svg`, `twitter:card`, `canonical`, `WebApplication` JSON-LD, and static crawlable fallback present inside `#root` |
| Security headers on `GET /` | `200` | `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `X-Powered-By` **absent** |
| `GET /robots.txt` | `200` | `text/plain` |
| `GET /sitemap.xml` | `200` | `text/xml` |
| `GET /og-image.svg` | `200` | `image/svg+xml` |
| `GET /my-business/profitability` | `200` | `text/html` (SPA fallback) |
| `GET /my-market/competitors` | `200` | `text/html` (SPA fallback) |
| `GET /actions` | `200` | `text/html` (SPA fallback) |
| `GET /assistant` | `200` | `text/html` (SPA fallback) |
| `GET /design` | `200` | `text/html` (SPA fallback) |
| `GET /settings/account` | `200` | `text/html` (SPA fallback) |
| `GET /pricing` | `200` | `text/html` (SPA fallback) |

### 3.2 API Endpoints & Authentication Guards

| Request | Status | Observed Behaviour |
| --- | --- | --- |
| `GET /api/health` | `200` | `ok: true`, `authVerifierReady: true`, `geminiConfigured: true`, `mapsKeyServerConfigured: true` |
| `GET /api/integrations/health` | `200` | `ok: true`, structured health records returned |
| `POST /api/integrations/check` | `200` | Live probe: `google-maps-places: Connected`, `osm-nominatim: Connected`, `gemini-interactions: Connected`, `osm-overpass-photon: Needs Attention`, `firebase-auth-firestore: Delayed` (honest real-time probe statuses) |
| `GET /api/provenance/sources` | `200` | `ok: true`, updated source manifest with session-scoped review policy |
| `GET /api/config/maps` | `200` | Serves runtime browser config (no value logged here) |
| `POST /api/consultant/chat` (no auth) | `401` | Rejected with `Sign in required to access live AI Consultant synthesis.` |
| `POST /api/consultant/chat` (invalid bearer token) | `401` | Rejected with `Sign in required to access live AI Consultant synthesis.` |
| `POST /api/consultant/chat` (`stream: true`, no auth) | `401` | Rejected before opening SSE stream |
| `POST /api/customer-voice/analyze` (no auth) | `401` | Rejected with `Sign in required to run Customer Voice analysis.` |
| `POST /api/research/synthesize` (no auth, 1 place) | `200` | Returns deterministic fallback (`marketOverview`, `underservedNeeds`, `annotations`) without calling Gemini; gated by `verifyBearerToken` + IP rate limit (30 / 15 min) |
| `POST /api/research/synthesize` (invalid bearer token) | `401` | Rejected with `Invalid authentication token.` |
| `POST /api/market/offline-intelligence` (Jaipur) | `200` | `ok: true`, `providerStatus: limited_coverage`, `totalFeaturesObserved: 2` (honest sparse-coverage note; no fabricated shop counts) |

---

## 4. Static Security, Rules & Visual-Discipline Checks

- **Firestore rules (`firestore.rules`)**:
  - Default deny-all rule on `match /{document=**}`.
  - Every `/businesses/{businessId}` and subcollection (`tasks`, `kpis`, `ledger`, `feedback`, `drafts`, `reviews`, `chats`, `reports`, `surveys`) requires `request.auth != null`, strict `ownerId == request.auth.uid` (or verified admin), `isValidId` (`^[a-zA-Z0-9_-]+$`), and `hasOnly([...])` field allowlists.
  - All rebuilt client ID generators (`biz-*`, `kpi-*`, `led-*`, `fb-*`, `task-*`, `msg-*`, `strat-*`) match `isValidId`.
  - No unknown top-level fields were added to `/businesses/{id}`; browser-only preferences (notifications, locale, Business Memory notes, collapsed sidebar, remembered tabs) stay in `localStorage`/`sessionStorage`.
  - All enums emitted by rebuilt UI (`horizon`, `priority`, `status`, `outcomeResult`, `sourceType`, `sourceMode`) match `firestore.rules` allowlists.
  - `users/{userId}` prevents self-upgrading `planId` on update; `leads` and `analyticsEvents` are write-only create for clients and readable only by verified admin.
- **Visual-discipline grep across all rebuilt UI components**:
  - Zero occurrences of `#727987` (failing 4.37:1 grey), `backdrop-blur` (one comment only), `bg-gradient-to`, or `drop-shadow`.
  - Single-primary-CTA audit verified mutually exclusive `variant="primary"` usage per rendered screen/tab/step across `LandingPage`, `DashboardOverview`, `MyBusinessSection`, `MyMarketSection`, `ActionsPage`, `AskLocalBizPage`, `SettingsSection`, and `QuickOnboardingPage`.
  - Contrast ratios for all 12 core token pairs audited in `src/styles/tokens.ts` (`CONTRAST_AUDIT`) and displayed on `/design` (all ≥ 4.5:1 AA).

---

## 5. Issues Caught & Fixed During Verification

1. **Production Node 22 ESM import crash (`src/engine/customerVoiceEngine.ts`)**: Used extensionless value import `from '../types/business'`, which worked under `tsx` and Vite but threw `ERR_MODULE_NOT_FOUND` under Node 22 native TypeScript stripping (`NODE_ENV=production node server.ts`). Fixed to `import type { ... } from '../types/business.ts'`.
2. **Sign-out method mismatch (`SettingsSection.tsx`, `WorkspaceLayout.tsx`)**: Referenced `signOutUser` instead of `AuthContext`'s `signOut`. Fixed in both files.
3. **Tight-capital paid-ads guardrail edge case (`src/engine/intelligenceEngine2.ts`)**: When a shop had `monthlyMarketingBudget <= ₹3,000` (so `tightCapital` was true) yet a healthy margin (≥ 15%), `qc-10` could fail because the paid-ads warning only checked `isDeficit || margin < 15`. Updated the guardrail to include `tightCapital` with accurate copy (`"With tight marketing capital"`), and added a regression assertion to Case 5.
4. **Type-check issues**: Widened `expenseBreakdown` `rows` color type to `string` in `MyBusinessSection.tsx`, made `onRunResearch` accept `(forceRefresh?: boolean)` in `MyMarketSection.tsx` to match `CompetitorsPage`, and removed the obsolete `surface="dark"` prop from legacy `CommercialPages.tsx`.

---

## 6. Explicitly NOT Tested (Requires Manual / Headed Browser)

- **Live two-account Firebase Google OAuth popup isolation**: Cannot complete interactive Google OAuth popups in this headless environment; isolation is verified by static inspection of `firestore.rules` and `firestoreSaasService.ts`, not live two-user session testing.
- **Live authenticated Gemini SSE streaming (`POST /api/consultant/chat` with `stream: true`)**: Unauthenticated/invalid-token rejection (`401`) was verified; end-to-end token-by-token Gemini streaming with a signed Firebase ID token and valid `GEMINI_API_KEY` quota requires an interactive signed-in browser session.
- **Live Google Maps Places search, map rendering & session-only review drawer**: Requires a real browser session with the Maps JS SDK loaded.
- **Live authenticated Firestore CRUD round-trip** (creating/editing a workspace, logging a KPI month, converting a task, clearing Business Memory, deleting all data, and refreshing to verify persistence) under an active Google-signed-in account.
- **Pixel-level visual & responsive inspection** in a real browser at `375px`, `768px`, and `1280px` widths (including keyboard focus rings, modal focus-trap ergonomics, Recharts hover tooltips, print/PDF layout, and Hindi/Hinglish string wrapping).
- **Live rate-limit exhaustion test** (sending 31+ requests to `POST /api/research/synthesize` within 15 minutes was not run to avoid polluting server rate-limit buckets).
- **Production Cloud Run cold start** with `NODE_ENV=production node server.ts` on the deployed container (only Node 22 `--check` and transitive ESM imports were verified locally; never launched a second server process).

---

## 7. Visual Transformation Verification Addendum

Date: 2026-12-17
Branch: `redesign/v2` (continuing from `98183f6`)

### Scope Integrity
- **Untouched backend & core engine:** `server.ts`, `firestore.rules`, `src/services/firestoreSaasService.ts`, `src/contexts/AuthContext.tsx`, `package.json`, and all `src/engine/*` files remained completely unmodified.
- **Dependencies:** Zero new npm packages installed.

### Verified Checks
| Check | Command / Tool | Result |
| --- | --- | --- |
| Production bundle | `compile_applet` (`npm run build`) | PASS (0 errors) |
| TypeScript type-check | `lint_applet` (`tsc --noEmit`) | PASS (0 errors, after removing an unreachable `'Low'` branch on `StrategicRecommendation['priority']` in `ActionsPage.tsx`) |
| Automated unit, integration & copy suite | `npx tsx scripts/runRebuildTests.ts` | PASS (**27/27 passed, 0 failed**) |
| Contrast & hygiene grep (19 modified UI/style files) | `grep` across modified files | PASS — zero live `#727987` uses (only documentation comments/audit note in `index.css` & `tokens.ts`), zero `border-l-4`, zero `animate-pulse`, zero `// 01` prefixes, zero live `backdrop-blur` over WebGL in `HeroIntelligence3D.tsx` / `LandingPage.tsx` / `PublicHeader.tsx`, zero banned buzzwords (`unlock`, `leverage`, `supercharge`, `empower`, `elevate`, `revolutionary`, `ecosystem`, `transformative`, `next-generation`) |
| Dev server restart & live HTTP smoke checks | `restart_dev_server` + `curl` on `127.0.0.1:3000` | PASS — `/`, `/home`, `/design`, `/actions`, `/my-business/overview`, `/my-market/competitors`, `/api/health` all returned `200`; unauthenticated `POST /api/consultant/chat` returned `401` |

### Issues Caught & Fixed During Visual Pass
1. **Banned copy word (`unlock`)**: Replaced `"unlock"` with `"see"` in the `DashboardOverview.tsx` empty state and replaced `"Unlock"` with `"use the simulator"` in `GrowthSimulatorPage.tsx`.
2. **Legacy muted grey & styling (`GrowthSimulatorPage.tsx`)**: Replaced `#727987` with WCAG AA `#575E6B`, `#0F766E` with `#0B7A6F`, and `font-mono-num` with `tabular-nums`.
3. **TypeScript union narrowing (`ActionsPage.tsx`)**: Simplified `ImpactEffortMatrixGraphic` impact mapping to match `StrategicRecommendation['priority']` (`'Critical' | 'High' | 'Medium'`).

### Explicitly NOT Tested in This Pass
- **Live headed/headless browser pixel & WebGL inspection** at `375px`, `768px`, and `1280px` viewports (Three.js hero rendering/FPS, font loading, `⌘K` search modal, notifications popover, Recharts tooltips, scroll/tab animations, and `prefers-reduced-motion`).
- **Live Google OAuth sign-in & Firestore persistence** (including two-account isolation).
- **Live authenticated Gemini SSE streaming** (`POST /api/consultant/chat` with `stream: true`) and live Google Maps Places queries.
