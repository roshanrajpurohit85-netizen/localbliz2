# Removed Files, Visuals, and Content (V2 Refinement — `refine/v3`)

Every deletion and structural reduction performed during the `refine/v3` pass, with a one-line reason.

## 1. Deleted Files (17 files + 2 empty directories)

| Path | One-line reason |
|---|---|
| `src/components/graphics/HeroIntelligence3D.tsx` | Removed decorative 3D canvas from the landing hero in favour of a flat interactive profit statement. |
| `src/components/graphics/LocalBizVisuals.tsx` | Removed decorative SVG illustrations (`EmptyStateArtwork`, `ScenarioProjectionVisual`, `ConsultantContextEmblem`, `ReportPublicationSeal`) that added visual noise without data. |
| `src/components/graphics/` (empty dir) | Removed directory after deleting its last decorative graphic module. |
| `src/components/ui/DesignSystem.tsx` | Deleted legacy duplicated design-system file superseded by `src/components/ds/index.tsx`. |
| `src/components/ui/` (empty dir) | Removed directory after deleting the legacy UI module. |
| `src/components/RoadmapPage.tsx` | Deleted unused legacy roadmap screen replaced by `ActionsPage.tsx` (`/actions`). |
| `src/components/FinancialInsightsPage.tsx` | Deleted dead standalone financial page consolidated into `MyBusinessSection.tsx`. |
| `src/components/SectionLandingPage.tsx` | Deleted filler section-intro screen that delayed reaching actual data. |
| `src/components/StrategicRecommendationsPage.tsx` | Deleted duplicate recommendations view superseded by `ActionsPage.tsx` and Home's top action. |
| `src/components/CustomerVoicePage.tsx` | Deleted orphaned feedback page consolidated into `MyMarketSection.tsx` Reviews tab. |
| `src/components/BusinessReviewPage.tsx` | Deleted legacy review screen superseded by `MyBusinessSection.tsx`. |
| `src/components/CustomerAnalysisPage.tsx` | Deleted unused customer analysis page duplicating metrics inside `MyBusinessSection.tsx`. |
| `src/components/HealthScoreGauge.tsx` | Deleted decorative circular gauge component replaced by flat 2D horizontal breakdown bars. |
| `src/components/KpiTrackingPage.tsx` | Deleted standalone KPI screen consolidated into `MyBusinessSection.tsx` Overview & Revenue tabs. |
| `src/components/MarketOpportunitiesPage.tsx` | Deleted redundant market page superseded by `MyMarketSection.tsx`. |
| `src/components/MarketingPage.tsx` | Deleted unlinked marketing page outside the four core workspace destinations. |
| `src/components/OfflineMarketPanel.tsx` | Deleted legacy offline scan panel that hardcoded Vashi coordinates and bypassed strict bounds. |
| `src/components/ProgressiveEnrichmentPanel.tsx` | Deleted unused enrichment drawer no longer referenced after strict location pipeline. |
| `src/components/website/CommercialPages.tsx` | Deleted unused legacy marketing sub-pages superseded by `LandingPage.tsx` and `PublicInfoPage.tsx`. |

## 2. Removed Decorative Visuals, Styling Patterns & Components

| Removed element | One-line reason |
|---|---|
| Recharts wrappers across `MyBusinessSection`, `GrowthSimulatorPage`, and `DesignSystemPage` | Replaced with five custom hairline SVG charts (`TrendLineChart`, `ProfitWaterfallChart`, `CostShareChart`, `CompetitorPositionMap`, `InlineSparkline`) matching the editorial token system. |
| All `bg-gradient-*` and glow shadows | Enforced flat Midnight (`#10131B`), Navy (`#18243A`), and white (`#FFFFFF`) surfaces without synthetic gradients or glowing borders. |
| All `backdrop-blur*` classes (including in `BusinessFormPage.tsx`) | Removed frosted-glass overlays to keep hierarchy crisp and avoid generic AI-dashboard styling. |
| All `border-l-*` accent stripes (including in `DesignSystemPage.tsx` and cards) | Replaced left accent bars with open 1 px `#E7E9EE` hairlines and spacing. |
| Pill badges / chip walls | Replaced boxed pill badges with quiet unboxed inline labels and tabular metadata. |
| Nested cards (`Card` inside `Card`) | Flattened to single-level surfaces and open hairline dividers. |
| `font-bold` (`700`) across reachable active components (including `ReportPreviewPage.tsx`, `GrowthSimulatorPage.tsx`) | Restricted `Manrope` strictly to weights `400`, `500`, and `600` (with `Instrument Serif` `400` italic for display titles and hero profit). |
| `animate-pulse` and `animate-bounce` | Removed continuous looping animations to respect the calm `150–240 ms` motion budget. |
| 3-icon feature grids on the landing page | Replaced with numbered `01–03` editorial rows and a real worked `InsightCard`. |
| Low-contrast `#727987` secondary text token | Replaced across active UI with `#575E6B` (`6.52:1` on `#FFFFFF`, `6.00:1` on `#F5F6F8`, WCAG AA); retained only as explanatory audit copy inside `tokens.ts` and `DesignSystemPage.tsx`. |
| Duplicate Teal primary CTA buttons on `ReportPreviewPage.tsx` | Enforced one primary Teal action per screen. |
| Unused `interactiveCls` helper in `src/components/ds/index.tsx` | Removed dead variable flagged during token cleanup. |
| Fictional `DEMO_AREA_COMPETITORS` button inside live `CompetitorsPage.tsx` | Removed 3 invented Vashi stores (`example.com`, 4,200 reviews) from the live competitor search workflow. |

## 3. Navigation & Screen-Level Content Reductions

| Screen / Area | One-line reason |
|---|---|
| Primary workspace navigation (`WorkspaceLayout.tsx`) | Reduced to strictly 4 primary destinations (`Home`, `My Business`, `My Market`, `Assistant`), moving `Actions & tasks`, `Settings`, `Design system`, language, and auth into the profile menu. |
| `DashboardOverview.tsx` (Home) | Stripped down to strictly 5 elements: greeting/context line, hero monthly profit metric, one headline finding, one primary visual/trend, and one primary action. |
| `MyBusinessSection.tsx` Overview | Shows one chart at a time via a `TrendLineChart` / `ProfitWaterfallChart` toggle instead of stacking multiple competing charts. |
| `MyBusinessSection.tsx` Profitability | Capped to at most 3 insights plus open hairline hypothesis rows. |
| `ActionsPage.tsx` | Shows the top 3 prioritized recommendations by default behind an explicit `Show all (N)` toggle, with a single `X of Y completed` hairline progress line. |
| `AskLocalBizPage.tsx` | Removed outer nested `Card` shells and decorative emblem; uses an open hairline thread with Lavender (`#B9A0F5` / `#5B3FA8`) restricted strictly to AI replies. |
| `LandingPage.tsx` | Replaced multi-card marketing bloat with a flat Midnight hero, interactive *Urban Threads* baseline vs. top-action `ProfitWaterfallChart`, 3-tab preview, 4 shop photos, numbered `01–03` steps, one worked insight, pricing, and open hairline FAQ. |

## 4. Removed Server & Location Anti-Patterns

| Removed item (`server.ts` / `googleLocalMarketService.ts`) | One-line reason |
|---|---|
| `locationBias` queries in Places API (New) calls | Replaced with hard `locationRestriction` rectangles and circles so Google cannot pull Mumbai listings into Navi Mumbai. |
| Silent `1.05×` / `1.15×` radius buffers and `Math.max(radius, 3000)` widening | Removed hidden widening so the displayed scope matches the exact filtered boundary. |
| Hardcoded Mumbai (`19.076, 72.8777`) and Vashi (`19.0709, 72.9988`) coordinate fallbacks | Removed silent fallback coordinates so searches fail honestly instead of plotting another city. |
| Silent Nominatim token stripping (`parts.slice(-2)`) and hardcoded Overpass `4500/6500 m` / Photon `±0.07°` boxes | Replaced with structured geocoding and exact bbox/radius fallback only when Google Places is unavailable. |
| Address stamping onto addressless OSM records (`locationLabel` fallback) | Removed so listings without an address are displayed honestly as `"Address not listed in directory"`. |
| Raw-string competitor cache key | Replaced with `places:v3:${placeId}:${category}:${keyword}:${scope}` tied to the resolved provider Place ID. |
| Dead helper functions in `server.ts` | Removed unused geocoding/Photon helpers left behind by the strict pipeline replacement. |
| Duplicate `haversineKm` import in `server.ts` | Removed conflicting import to reuse the existing local helper and satisfy `tsc --noEmit`. |
| Temporary `.gmp_cache/` directory and `/tmp/live_location_test.json` | Deleted scratch cache/test artifacts so they are never committed. |

## 5. Plain-Language Jargon & Buzzword Removals

| Replaced term | Plain-language replacement |
|---|---|
| `gross operating surplus` / `Estimated Gross Operating Surplus` | `monthly profit` / `operating profit` |
| `contribution margin` | plain-English explanation of what stays after variable costs |
| `TAM` / `SAM` | `total local market` / `reachable neighbourhood market` |
| `CAGR` | `average yearly growth` |
| `sentiment polarity` | `customer tone` / `positive vs. negative feedback` |
| `unlock`, `supercharge`, `seamless`, `powerful`, `revolutionary`, `leverage`, `empower`, `elevate` | Replaced across all active UI, engine files (`financialCalculations.ts`, `intelligenceEngine2.ts`, `swotGenerator.ts`), `server.ts` (`unlock` → `enable`), and `BrandLogo.tsx` with plain, specific verbs. |
