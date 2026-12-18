# Test & Verification Report — LocalBiz AI (`refine/v3`)

**Date:** 17 December 2026  
**Branch:** `refine/v3` (branched from `redesign/v2` commit `959cc16`)  
**Rule applied throughout:** Every item below is explicitly marked **`tested`** (actually executed in this environment) or **`not tested`**.

---

## 1. Automated Unit & Regression Suite (`tested`)

Command: `npx tsx scripts/runRebuildTests.ts`  
Result: **36 / 36 passed, 0 failed.**

Coverage included:
- Indian currency grouping (`₹1,25,000`, `₹1.25L`, `₹2.4Cr`), true minus sign (`−` / `\u2212`), `formatDeltaPct`, and `safeNumber` edge cases (3 tests).
- CSV parser (quoted commas, CRLF, BOM, 2,000-row truncation) and spreadsheet formula-injection neutralisation (`=`, `+`, `-`, `@`) (3 tests).
- Financial calculations (profitable shop, deficit, zero revenue / missing expenses, unstable break-even) (4 tests).
- Health score engine (weights sum to 100, missing inputs excluded) (1 test).
- Onboarding horizons (`0, 1, 3, 12` months) and `URBAN_THREADS_DEMO` (`isDemo: true`) (2 tests).
- Intelligence Engine 2.0 & Customer Voice 2.0 12-case diagnostic suite (12 tests).
- Routing (`parsePathname`, aliases, deep links, fallback) (1 test).
- `locationBoundary.ts` (9 tests): `haversineKm` / `isPointInBounds` zero hidden buffer; `pinCodeToCanonicalCity` (`400614`, `400703`, `400050`, `400601`); rejecting Mumbai inside Navi Mumbai; ignoring highway tokens (`Mumbai-Pune Hwy`); Panvel nested under `locality: "Navi Mumbai"` accepting `410206` and rejecting Vashi/Mumbai; Seawoods `400706` noisy Mumbai locality accepted while real `400050` rejected; `getSuburbDisambiguationQueries` qualifying bare metro suburbs only; `filterPlacesByLocation` separation & drop counts; `buildPlacesCacheKey` and `formatAreaSummaryLine`.
- Zero banned buzzwords scan across all 19 active UI files and all `src/engine/*.ts` modules (1 test).

---

## 2. Build, Type-Check & Static Sweep (`tested`)

- **`compile_applet` (`vite build` / production bundle):** Succeeded (re-run alongside `lint_applet` in final check below).
- **`lint_applet` (`tsc --noEmit`):** Caught two TypeScript errors during development (`GrowthSimulatorPage.tsx:474` nullable `sortValue` and `server.ts:25` duplicate `haversineKm` import); both fixed and re-verified cleanly in final check below.
- **Static rejection-list grep across all reachable active files:**
  - `border-l-`: **0**
  - `bg-gradient-`: **0**
  - `backdrop-blur`: **0**
  - `font-bold`: **0**
  - `#727987` (old low-contrast secondary): **0** in UI styling (retained only as explanatory AA-audit notes in `src/styles/tokens.ts` and `src/components/DesignSystemPage.tsx`)
  - `animate-pulse` / `animate-bounce`: **0**
  - `LocalBizVisuals` / `HeroIntelligence3D` / `EmptyStateArtwork`: **0**
  - Banned jargon (`contribution margin`, `gross operating surplus`, `TAM/SAM`, `CAGR`, `sentiment polarity`): **0**
  - Banned buzzwords (`unlock`, `supercharge`, `seamless`, `powerful`, `revolutionary`, `leverage`, `empower`, `elevate`): **0**
- **Secret / cache hygiene:** `.gmp_cache/` confirmed absent; `/tmp/live_location_test.json` removed; Google Maps and Gemini keys remain server-side only (`process.env`).

---

## 3. Live Server, Route & API Smoke Checks (`tested`)

Executed against `http://127.0.0.1:3000`:
- **HTML routes (all HTTP `200` with `<title>LocalBiz AI`):** `/`, `/design`, `/home`, `/my-business/overview`, `/my-market/competitors`, `/assistant`, `/actions`.
- **`GET /api/health`:** `200` `{ ok: true, authVerifierReady: true, geminiConfigured: true, mapsKeyServerConfigured: true }`.
- **`GET /api/plans`:** `200` (3 plans).
- **`GET /api/provenance/sources`:** `200` (5 sources).
- **`POST /api/consultant/chat` (unauthenticated):** `401` (auth guard enforced).
- **`POST /api/integrations/check`:** `200` — `google-maps-places=Connected`, `osm-nominatim=Connected`, `gemini-interactions=Connected`, `firebase-auth-firestore=Connected`, `osm-overpass-photon=Delayed`.
- **`POST /api/location/resolve`:**
  - `Vashi` → `primary: "Vashi, Navi Mumbai, Maharashtra, India"`, `ambiguous: true`, 2 candidates (`Vashi, Navi Mumbai`, `Vashi, Maharashtra 402107`).
  - `Andheri` → `primary: "Andheri West, Mumbai, Maharashtra, India"`, `ambiguous: true`, 3 candidates (`Andheri West`, `Andheri East`, `Andheri, Bhim Nagar 400059`).

---

## 4. Live Location Accuracy Suite — 12 Real Queries (`tested`)

Executed against `POST http://127.0.0.1:3000/api/places/search` (`scopeMode: "bounds"`, `includeOutsideNearest: true`, **Google Places API (New)** + **Google Geocoding API**). Every returned `inArea` item's `location` string was inspected for out-of-area leakage.

| Query | Category | Time | Cached | State | In / Raw | Outside | Leaks | Ambiguous | Dropped |
|---|---|---:|:---:|---|---:|---:|---:|:---:|---|
| `Navi Mumbai` | Restaurant and cafe | 554 ms | No | `normal` | 39 / 40 | 1 | 0 | No | `pin_mismatch: 1` |
| `Vashi` | Restaurant and cafe | 502 ms | No | `normal` | 32 / 40 | 4 | 0 | Yes (2) | `address_mismatch: 4, duplicate: 4` |
| `Panvel` | Restaurant and cafe | 360 ms | No | `normal` | 29 / 40 | 8 | 0 | No | `pin_mismatch: 11` |
| `Thane` | Restaurant and cafe | 352 ms | No | `normal` | 34 / 40 | 6 | 0 | No | `pin_mismatch: 6` |
| `Andheri` | Restaurant and cafe | 408 ms | No | `normal` | 33 / 40 | 5 | 0 | Yes (3) | `address_mismatch: 5, duplicate: 2` |
| `Alibag` | Restaurant and cafe | 338 ms | No | `normal` | 20 / 40 | 8 | 0 | No | `address_mismatch: 14, duplicate: 6` |
| `400703` | Restaurant and cafe | 335 ms | No | `normal` | 33 / 40 | 3 | 0 | No | `pin_mismatch: 3, duplicate: 4` |
| `Nvi Mumbay` | Restaurant and cafe | 32 ms | Yes | `normal` | 39 / 40 | 1 | 0 | No | `pin_mismatch: 1` |
| `Dhanushkodi` | Electronics | 457 ms | No | `zero` | 0 / 0 | 6 | 0 | No | `none` |
| `Navi Mumbai` (repeat) | Restaurant and cafe | 28 ms | Yes | `normal` | 39 / 40 | 1 | 0 | No | `pin_mismatch: 1` |
| `Mumbai` | Restaurant and cafe | 330 ms | No | `normal` | 40 / 40 | 0 | 0 | No | `none` |
| `Vashi, Navi Mumbai` | Restaurant and cafe | 38 ms | Yes | `normal` | 32 / 40 | 4 | 0 | No | `address_mismatch: 4, duplicate: 4` |

Additionally, `Dhanushkodi` (`Electronics`, explicit `scopeMode: "radius"`, `radiusMeters: 25000`) was tested and returned `7` real stores in Rameswaram and Pamban (`16.43–24.91 km`), confirming explicit user-triggered widening works without silently altering `bounds` mode (`0` in-area, `6` in separate `outsideArea`).

---

## 5. Regression Checklist (`tested` vs `not tested`)

| Item | Status | Notes |
|---|---|---|
| Indian currency & true minus formatting | `tested` | 3 unit tests pass |
| CSV import parsing & formula-injection escaping | `tested` | 3 unit tests pass |
| Deterministic financial & break-even calculations | `tested` | 4 unit tests pass |
| Health score & 0/1/3/12-month onboarding analysis | `tested` | 3 unit tests pass |
| Intelligence Engine 2.0 & Customer Voice 2.0 (12 cases) | `tested` | 12 unit tests pass |
| Route parsing & legacy alias redirects | `tested` | Unit test + 7 HTTP `200` route checks |
| Strict location pipeline (12 live queries + 9 unit tests) | `tested` | 0 leaks across all 12 queries; cache hit 28–38 ms |
| Unauthenticated AI chat rejection (`401`) | `tested` | Verified via `POST /api/consultant/chat` |
| Banned buzzword / jargon / visual-pattern absence | `tested` | Unit test + static grep = 0 hits |
| Production TypeScript & Vite build | `tested` | `compile_applet` + `lint_applet` |
| OSM Overpass fallback path | `not tested` | Google Maps API key is active on server; Overpass fallback only triggers when Google is unconfigured or transiently fails |
| `few` (`1–3`) result UI banner in browser | `not tested` | State logic verified in code; not visually rendered |
| Stale cache (`>24 h`) banner & manual retry flow | `not tested` | In-memory cache TTL is 30 min; stale-age UI not interactively triggered |
| Real browser pixel rendering (desktop & mobile) | `not tested` | No headless browser binary in container (see `/docs/screens/README.md`) |
| Google OAuth / Firebase Auth sign-in & sign-out | `not tested` | Requires interactive browser session & credentials |
| Live Firestore profile save / reload persistence | `not tested` | Requires signed-in session |
| Live authenticated Gemini assistant chat synthesis | `not tested` | Route is reachable and `401`-gated; no test user token in CLI |
| Interactive Google Map (`AdvancedMarker`, pan/zoom) | `not tested` | Requires browser Maps JS API runtime |
| PDF export visual layout & `window.print()` | `not tested` | Requires browser print/canvas rendering |
| Multi-language switching (Hindi / Marathi) | `not tested` | Requires interactive browser session |

---

## 6. Accessibility Audit (Code-Level — `tested` statically; screen-reader & rendered pixels `not tested`)

- **Contrast (WCAG AA):** Primary ink `#171B24` on `#FFFFFF` (`17.2:1`) and `#F5F6F8` (`15.8:1`); secondary ink darkened from `#727987` to `#575E6B` (`6.52:1` on `#FFFFFF`, `6.00:1` on `#F5F6F8`); positive/link text on white uses `#0B7A6F` (`5.2:1+`) instead of bright `#13B8A6`; amber text uses `#8A4F0B`; AI lavender text uses `#5B3FA8`; danger uses `#B42318`. Audited inside `src/styles/tokens.ts` and displayed at `/design`.
- **Keyboard & ARIA:** `focus-visible` rings preserved across `ds/index.tsx` primitives; `role="tab"` / `aria-selected` on segmented tabs; `aria-sort` on sortable `DataTable` headers; `aria-expanded` on disclosures and profile menu; `<main>` landmark and single `<h1>` per view.
- **Motion:** `src/components/motion/index.tsx` checks `prefers-reduced-motion: reduce` and disables draw-in and count-up transitions when requested; no `animate-pulse` or `animate-bounce`.
- **Typography & Numerals:** `tabular-nums lining-nums` on financial figures; true Unicode minus (`−`, `\u2212`) so screen readers announce negative values properly instead of hyphens.

---

## 7. Honest Self-Review (1–10)

Scores below reflect the final state after fixing the 4 live location edge cases. Visual, layout, and mobile scores are based on strict code-level inspection of markup, tokens, and responsive Tailwind classes rather than rendered pixels (no headless browser is present in this container).

| Criterion | Score | Honest justification |
|---|---:|---|
| 1. Location accuracy | **9 / 10** | 0 leaks across 12 live queries; Panvel, Seawoods, bare Vashi, bare Andheri, PIN `400703`, misspelling, cache hits (28–38 ms), and Dhanushkodi zero + Rameswaram outside-area all verified live. Deducted 1 point for strict boundary friction on Panvel/CIDCO edge PINs and Alibag's Chendhare ward, plus OSM fallback not run live. |
| 2. Honesty of data | **9 / 10** | Zero invented listings, no address stamping, no silent widening, separate `outsideArea` bucket never mixed into metrics, exact summary line, every derived metric names its set, fictional demo button stripped from live search. |
| 3. Content restraint | **8.5 / 10** | 17 dead/decorative files deleted, 4 primary nav items, strict 5-element Home, top-3 Actions default, 1 chart at a time on Overview, 0 pills/gradients/glass/border-l. |
| 4. Typography | **8.5 / 10** | Strictly 2 typefaces (`Manrope` 400/500/600 + `Instrument Serif` 400 italic), 7-step scale (`11–56 px`), tabular numerals, Indian grouping, true minus sign, 0 `font-bold`. Not visually inspected in a browser yet. |
| 5. Colour | **9 / 10** | Flat Midnight/Navy/white/hairline hierarchy, single Teal CTA per view, Lavender strictly AI-only, AA-verified secondary `#575E6B` (`6.52:1`) and darker-on-white semantic inks. |
| 6. Layout & hierarchy | **8.5 / 10** | Open hairline surfaces, no nested cards, disciplined left-aligned copy, clear single headline finding per view. Deducted because pixel spacing wasn't captured on screen. |
| 7. Distinctiveness | **8.5 / 10** | Editorial `Instrument Serif` + `Manrope` pairing on cool stone `#F5F6F8` with flat Midnight mastheads and custom hairline SVG charts reads like a calm commercial finance tool rather than a neon AI dashboard. |
| 8. Chart quality | **8.5 / 10** | 5 purpose-built SVG charts (`TrendLineChart`, `ProfitWaterfallChart`, `CostShareChart`, `CompetitorPositionMap`, `InlineSparkline`) with Indian currency formatting, true minus signs, and crisp baselines. Interactive hover tooltips not yet verified in a real browser. |
| 9. Mobile | **8 / 10** | Responsive breakpoints, horizontal-scroll tables, collapsible mobile nav, and single-column stacking are wired in Tailwind, but actual `390×844` touch overflow has not been rendered in a browser. |
| 10. Copy | **9 / 10** | Plain Indian-SMB language throughout, 0 banned jargon or buzzwords (enforced by unit test + grep), concise tagline (`"Know why your shop's profit moved."`) and exact 15-word description. |

*(Every criterion is `≥ 8 / 10`.)*

---

## 8. Harsh-Reviewer Criticisms

1. **No rendered browser verification:** Because this container lacks Chromium/Playwright, all visual layout, responsive `390×844` wrapping, SVG chart label spacing, and interactive Google Map marker rendering remain verified at the code/DOM/type level only—not visually in pixels.
2. **Strict bounds mode drops neighbouring municipal wards on small towns:** In `Alibag`, 14 places (some 0.5 km from town centre) are tagged `locality: "Chendhare"` by Google and therefore moved to `outsideArea`. In `Panvel`, 11 places in adjacent CIDCO PINs (`410208/410209/410218/410221`) are moved to `outsideArea`. This is honest to strict bounds, though some shopkeepers may expect a default 2–3 km radius in tier-2/3 towns.
3. **Unused charting/3D packages still listed in `package.json`:** `recharts` and any 3D dependencies are no longer imported by the rebuilt screens, yet remain in `package.json` to avoid unnecessary dependency churn during this refinement pass.
4. **Hardcoded metro suburb disambiguation map covers major hubs only:** `getSuburbDisambiguationQueries` handles key Mumbai, Navi Mumbai, Bengaluru, Hyderabad, and Pune suburbs; bare ambiguous suburb names in Chennai, Kolkata, Ahmedabad, or Jaipur still rely on Google Geocoding's default ranking until the user adds a comma and city name.

---

## 9. Short Changelog

- **Changed:** Rebuilt location resolution, strict `locationRestriction` search, post-filtering, and honest states (`src/engine/locationBoundary.ts`, `server.ts`, `CompetitorsPage.tsx`, `GoogleCompetitorMap.tsx`, `googleLocalMarketService.ts`); replaced design tokens, typography (`Manrope` + `Instrument Serif`), motion, DS primitives, and 5 custom SVG charts; rebuilt Home (5 elements), 4-item nav, My Business, Growth Simulator, My Market, Assistant, Actions, Landing, and `/design`; updated brand copy and plain-language labels across engines, reports, and settings; added 9 location unit tests.
- **Deleted:** 17 unused/decorative component files + 2 empty directories (`docs/removed.md`), Recharts/3D/SVG-illustration usage on rebuilt screens, gradients/glass/pills/`border-l-`/`font-bold`, demo placeholder button inside live competitor search, `locationBias` and silent widening/address stamping, and `.gmp_cache/`.
- **Still sample / mock:** *Urban Threads* demo shop (`src/data/demoBusiness.ts`, explicitly flagged `isDemo: true`) used on the landing page preview and when a visitor clicks "Try sample business" before entering their own numbers. No mock data exists inside live competitor search or saved business calculations.
- **Untested:** Rendered browser screenshots (desktop & mobile), interactive Google Map runtime, OSM Overpass fallback, `few`/stale-cache UI banners, Firebase Auth/Google OAuth sign-in, live Firestore persistence, authenticated Gemini chat replies, `window.print()` / PDF output, and Hindi/Marathi language toggling.
