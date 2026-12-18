# Location & Result Accuracy Bug Diagnosis (Section 1a)

**Reported defect:** Searching `"Navi Mumbai"` returns restaurants listed in `"Mumbai"` and presents them as in-area results alongside genuine Navi Mumbai listings.

**Branch:** `refine/v3` (audited against baseline commit `959cc16`).

---

## End-to-End Trace & Exact Root Causes

Every step from user input to rendered results was traced across `src/components/CompetitorsPage.tsx`, `src/services/googleLocalMarketService.ts`, `src/App.tsx`, and `server.ts`.

### 1. Unstructured location resolution (no bounds, no type, no PIN, no disambiguation)
- **`src/services/googleLocalMarketService.ts` (`resolveTextQueryToArea`, line 365 & `resolvePlaceIdToArea`, line 331):**
  - Calls `Place.searchByText({ textQuery: clean, maxResultCount: 1 })` requesting only `['id', 'displayName', 'formattedAddress', 'shortFormattedAddress', 'location']`.
  - Omits `viewport`, `addressComponents`, `types`, `region: 'IN'`, and disambiguation candidates (`maxResultCount: 1` discards alternatives).
- **`server.ts` (`POST /api/maps/geocode`, lines 1352–1382):**
  - Calls Google Geocoding REST API without `components=country:IN` or `region=in`.
  - Returns only `lat`, `lng`, `formattedAddress`, and a single `locality` string — discards `place_id`, `geometry.bounds`, `geometry.viewport`, `types`, `partial_match`, postal codes, and additional candidate matches.
- **`server.ts` (`fetchNominatimGeocode`, lines 572–619):**
  - Requests `limit=1` with no `countrycodes=in`, no `addressdetails=1`, and discards `boundingbox`.
  - **Silently broadens comma-separated queries** (lines 576–579): `queries.push(parts.slice(-2).join(', '))`, dropping the user's specific neighbourhood/suburb whenever the full string returns empty.
- **Hardcoded silent fallbacks in `src/components/CompetitorsPage.tsx`:**
  - Line 1082: falls back `mapCenter` to `{ lat: 19.076, lng: 72.8777 }` (**Mumbai**) when no coordinates are set.
  - Line 484: `handleRunOfflineScan` falls back to `{ lat: 19.0709, lng: 72.9988 }` (**Vashi**) even if the business profile is in another city.

### 2. Soft `locationBias` instead of hard `locationRestriction`
- **`src/services/googleLocalMarketService.ts` (`discoverAreaCompetitors`, lines 526, 570, 589):**
  - Three of four Google Places (New) queries use `Place.searchByText` with **`locationBias`** (a soft ranking hint, not a restriction) and append `"near ${area.locality}"`. Because Mumbai sits immediately across Thane Creek and has denser, higher-review listings, Google freely returns Mumbai restaurants for `"Navi Mumbai"`.
  - Line 573 **silently widens** indirect search radius: `Math.max(radiusMeters, 3000)`.
  - Only `Place.searchNearby` (line 547) uses `locationRestriction`, with a circle rather than the resolved administrative viewport/bounds.
- **`server.ts` (`fetchOverpassPlaces`, lines 640–645 & `fetchPhotonPlaces`, line 727):**
  - Hardcodes `around:4500` (direct) and **`around:6500`** (indirect), ignoring the user's selected radius and resolved area bounds.
  - Photon hardcodes a `±0.07°` bounding box (~7.8 km × 15.6 km) centered on the point, crossing Thane Creek into Mumbai.

### 3. Missing / leaky post-filtering & fabricated address stamping
- **`src/services/googleLocalMarketService.ts` (line 652):**
  - Adds silent distance buffers: `radiusKm * 1.15` for indirect and `radiusKm * 1.05` for direct/related.
  - Performs **zero address-consistency verification**. Any Mumbai/Thane listing whose coordinates happen to fall inside the expanded circle or rectangular bounding box passes as in-area.
- **`server.ts` (`runGroundedCompetitorResearch`, lines 885–1129):**
  - Applies **zero** boundary, radius, or address post-filtering to merged Overpass + Photon results.
  - **Address stamping (`server.ts`, lines 704 & 779):** When an OpenStreetMap record lacks `addr:*` tags, the server stamps the user's searched `locationLabel` onto it (`location: streetParts || locationLabel`). An out-of-area business without an address tag is thereby actively mislabeled as being inside `"Navi Mumbai"`.
  - **`server.ts` (`POST /api/research/synthesize`, line 1922):** Also defaults missing `location` to `areaLabel`.
- **No dropped-result logging or outside-area separation:** Dropped candidates were neither counted nor logged with a reason, and there was no separate `"Nearest outside your area"` bucket.

### 4. Substring / twin-city trap
- Indian metro areas contain compound names where one city name is a literal substring of its neighbour: `"navi mumbai"` contains `"mumbai"`, `"mumbai suburban"` contains `"mumbai"`, `"new delhi"` contains `"delhi"`, `"greater noida"` contains `"noida"`.
- Naive `.includes()` checks treat `"Mumbai"` as matching `"Navi Mumbai"`. The two cities are distinct municipal jurisdictions with distinct PIN prefixes (`Navi Mumbai`: `4007xx` / `4102xx`; `Mumbai`: `4000xx`; `Thane`: `4006xx`; `Panvel`: `410206`).

### 5. Raw-string cache key (not resolved Place ID)
- **`server.ts` (`POST /api/research/competitors`, line 2231):** Caches by `${category.toLowerCase()}|${location.toLowerCase()}|${productsOrServices.toLowerCase()}` instead of resolved `placeId + category + scope + radius + timestamp`.
- **`src/services/googleLocalMarketService.ts`:** No cache keyed by resolved Place ID.

### 6. Demo placeholder leakage in live component
- **`src/components/CompetitorsPage.tsx` (lines 128–289):** Embeds `DEMO_AREA_COMPETITORS` (3 fictional Vashi stores with `https://example.com` and `4,200` reviews) behind a `"View Demo Example"` button inside the live competitor workflow.

---

## Fix Architecture (Implemented on `refine/v3`)

1. **Shared deterministic module `src/engine/locationBoundary.ts`:**
   - Structured `ResolvedLocation` (`placeId`, `name`, `displayName`, `type`, `center`, `bounds`, `pinCodes`, `locality`, `sublocality`, `adminArea2`, `state`, `parentRegion`, `provider`).
   - Strict `isPointInBounds` / `haversineKm` with **zero silent buffer or widening**.
   - Twin-city / compound-locality guard (`checkAddressConsistency`) distinguishing `Navi Mumbai` vs `Mumbai` vs `Thane` vs `Panvel`, `New Delhi` vs `Noida`/`Gurugram`/`Faridabad`/`Ghaziabad`, `Greater Noida` vs `Noida`, `Pimpri-Chinchwad` vs `Pune`, `Secunderabad` vs `Hyderabad`, `Howrah` vs `Kolkata`, `Mira Bhayandar` / `Vasai-Virar` vs `Mumbai`, `Kalyan-Dombivli` vs `Thane`, plus PIN prefix checks and Navi Mumbai node awareness (`Vashi`, `Nerul`, `Kharghar`, `Belapur`, `Airoli`, `Kopar Khairane`, `Sanpada`, `Seawoods`, `Turbhe`, `Ghansoli`, `Juinagar`, `Kamothe`, `Kalamboli`, `Ulwe`, `Taloja`).
   - `filterPlacesByLocation` separates `inArea` and `outsideArea` (sorted nearest-first with `detectedArea` and `dropReason`) and returns a full `LocationFilterReport` (`totalReceived`, `keptCount`, `droppedCount`, `droppedByReason`).
   - Never stamps the searched area name onto an addressless place (leaves `formattedAddress` blank / `"Address not listed in directory"`).
2. **Backend pipeline (`server.ts`):**
   - `POST /api/location/resolve`: Google Geocoding REST API with `components=country:IN&region=in`, returning `primary` + `candidates` for `"Did you mean"` disambiguation chips. Nominatim fallback uses `countrycodes=in&addressdetails=1&limit=5` with **no silent token stripping**.
   - `POST /api/places/search`: Keyed by `places:v3:${placeId}:${category}:${keyword}:${mode}:${radius}` with 30-minute TTL and timestamp. Primary query uses Google Places API (New) `places:searchText` (`locationRestriction.rectangle`) and `places:searchNearby` (`locationRestriction.circle`) with explicit `X-Goog-FieldMask` and **zero `locationBias`**. Halts immediately on `429`/`403`/`400` without automatic retry.
   - OSM Overpass fallback uses exact bbox / radius (no hardcoded 4500/6500m, no Photon `±0.07°`, no address stamping) and only triggers when Google Maps is unconfigured or errors.
   - Logs kept vs dropped counts and reasons on every search.
   - Separate `outsideArea` results are **never** merged into `inArea`, averages, charts, or AI synthesis.
   - Explicit user-triggered widening only (never automatic).
3. **Honest UI states (`MyMarketSection.tsx` / `GoogleCompetitorMap.tsx`):**
   - Normal, Few (`1–3`), Zero (with visually separate `"Nearest outside your area"` + explicit wider-search button), and Error/Stale (`>24h`) states.
   - Exact summary line: `"{count} {category} in {area} · updated {date} · source: {provider}"`.
   - Every competitor-derived metric states which result set it uses (`"Across N rated in-area businesses"`).

---

## Edge Cases Caught During First Live Run & Fixes Applied

Running 11 live queries against Google Geocoding and Google Places API (New) exposed four real-world defects that were fixed and re-tested:

1. **Panvel nested under `locality: "Navi Mumbai"` (`8/40` → `29/40`):** Google Geocoding returns Panvel with `locality: "Navi Mumbai"` and `sublocality: "Panvel"`. `checkAddressConsistency` previously read `locality` first, assigning `targetCity = "navi mumbai"` and rejecting 27 genuine Panvel (`410206`) restaurants as `pin_mismatch`. Fixed by checking explicit canonical city aliases in `target.name` / `target.sublocality` before `target.locality`, and accepting PIN + non-road address confirmation when a provider attaches a noisy parent locality.
2. **Noisy provider locality on Seawoods `400706` (`37/40` → `39/40`):** Google returns `"..., Seawoods, Mumbai, Navi Mumbai, Maharashtra 400706"` (McDonald's, Hawares Centurion Mall) and `"..., Airoli, Thane, Maharashtra 400708"` with `locality` set to `Mumbai` / `Thane` despite Navi Mumbai PINs and addresses. Fixed via PIN + non-road address confirmation while still strictly rejecting any `4000xx` Mumbai or `400601–400615` (except `400614`) Thane listing.
3. **Bare Indian metro suburb disambiguation (`Vashi` `4/7` → `32/40`; `Andheri` `5/25` → `33/40`):** Google Geocoding resolved bare `"Vashi"` to a small village (`Vashi, Maharashtra 402107`, Raigad) and bare `"Andheri"` to a 200 m neighbourhood pocket (`Bhim Nagar, Andheri East 400059`). Added `getSuburbDisambiguationQueries` in `src/engine/locationBoundary.ts` and parallel Google Geocoding lookup in `resolveStructuredLocation` for comma-free major Indian metro suburbs; the major hub is ranked first and `ambiguous: true` surfaces `"Did you mean"` chips for all alternatives (e.g. `Vashi, Maharashtra 402107`, `Andheri East, Mumbai`).
4. **Remote zero-result separate outside-area lookup (`Dhanushkodi` `out: 0` → `out: 6`):** With `inArea` strictly `0`, the separate `includeOutsideNearest` lookup previously used a `15 km` minimum floor and `rankPreference: 'DISTANCE'`, missing Rameswaram (~16.4 km away). Raised the floor to `30 km` (capped at `50 km`), switched `searchNearby` to `POPULARITY` (sorted nearest-first locally), and added a bounded `searchText` fallback when `searchNearby` returns zero. These entries remain **strictly** in `outsideArea` and never enter `inArea`, counts, averages, or charts.

---

## Live Verification Results (Section 1d — 17 Dec 2026)

Executed against the restarted local Express server (`POST http://127.0.0.1:3000/api/places/search`, `scopeMode: "bounds"`, `includeOutsideNearest: true`, provider: **Google Places API (New)** + **Google Geocoding API**). Every returned `inArea` record's `location` string was checked for out-of-area PIN/city leakage.

| # | Query | Category | HTTP | Time | Cached | State | In-area / Raw | Outside (separate) | Leaks | Ambiguous / Chips | Dropped by reason | Resolved area |
|---|---|---|---|---:|:---:|---|---:|---:|---:|---|---|---|
| 1 | `Navi Mumbai` | Restaurant and cafe | 200 | 554 ms | No | `normal` | 39 / 40 | 1 | 0 | No (1) | `pin_mismatch: 1` (Mumbra, Thane) | Navi Mumbai, Maharashtra |
| 2 | `Vashi` | Restaurant and cafe | 200 | 502 ms | No | `normal` | 32 / 40 | 4 | 0 | **Yes (2)**: Vashi, Navi Mumbai; Vashi 402107 | `address_mismatch: 4`, `duplicate: 4` | Vashi, Navi Mumbai, Maharashtra |
| 3 | `Panvel` | Restaurant and cafe | 200 | 360 ms | No | `normal` | 29 / 40 | 8 | 0 | No (1) | `pin_mismatch: 11` (neighbouring 4102xx nodes) | Panvel, Navi Mumbai, Maharashtra |
| 4 | `Thane` | Restaurant and cafe | 200 | 352 ms | No | `normal` | 34 / 40 | 6 | 0 | No (1) | `pin_mismatch: 6` (Airoli, Mulund, Dive Anjur) | Thane, Maharashtra |
| 5 | `Andheri` | Restaurant and cafe | 200 | 408 ms | No | `normal` | 33 / 40 | 5 | 0 | **Yes (3)**: Andheri West; Andheri East; Bhim Nagar | `address_mismatch: 5`, `duplicate: 2` | Andheri West, Mumbai, Maharashtra |
| 6 | `Alibag` | Restaurant and cafe | 200 | 338 ms | No | `normal` | 20 / 40 | 8 | 0 | No (1) | `address_mismatch: 14`, `duplicate: 6` | Alibag, Maharashtra |
| 7 | `400703` | Restaurant and cafe | 200 | 335 ms | No | `normal` | 33 / 40 | 3 | 0 | No (1) | `pin_mismatch: 3`, `duplicate: 4` | Vashi, Navi Mumbai, Maharashtra 400703 |
| 8 | `Nvi Mumbay` | Restaurant and cafe | 200 | 32 ms | **Yes** | `normal` | 39 / 40 | 1 | 0 | No (1) | `pin_mismatch: 1` | Navi Mumbai, Maharashtra |
| 9 | `Dhanushkodi` | Electronics | 200 | 457 ms | No | `zero` | **0 / 0** | **6** (Rameswaram, 16.4 km+) | 0 | No (1) | `none` | Dhanushkodi, Tamil Nadu |
| 10 | `Navi Mumbai` (repeat) | Restaurant and cafe | 200 | **28 ms** | **Yes** | `normal` | 39 / 40 | 1 | 0 | No (1) | `pin_mismatch: 1` | Navi Mumbai, Maharashtra |
| 11 | `Mumbai` | Restaurant and cafe | 200 | 330 ms | No | `normal` | 40 / 40 | 0 | 0 | No (1) | `none` | Mumbai, Maharashtra |
| 12 | `Vashi, Navi Mumbai` | Restaurant and cafe | 200 | 38 ms | **Yes** | `normal` | 32 / 40 | 4 | 0 | No (1) | `address_mismatch: 4`, `duplicate: 4` | Vashi, Navi Mumbai, Maharashtra |

### Remaining Border Nuances (Documented Honestly)
- **Panvel / CIDCO boundary:** PIN `410206` maps to `panvel`, while surrounding CIDCO nodes (`410208`, `410209`, `410210`, `410218`, `410221`) map to `navi mumbai`. Thus 11 places in Kolkhe/Kamothe/Kalamboli (~1.6–2.9 km from Panvel) are separated into `outsideArea` when searching `"Panvel"` in strict bounds mode.
- **Alibag adjacent wards:** Google Places tags several listings immediately outside Alibag municipal limits with `locality: "Chendhare"` (0.5–0.6 km away). Strict bounds-mode locality checking separates those 14 entries into `outsideArea`; users who want surrounding wards can switch to explicit radius mode (e.g. `2 km` or `5 km`).
- **Navi Mumbai 39/39 PIN audit:** All 39 in-area results carried verified Navi Mumbai PINs (`400614`, `400701–400710`, `410208–410221`). The single listing containing `", Mumbai"` in Google's formatted string is McDonald's at Hawares Centurion Mall, Seawoods, Nerul East, Navi Mumbai `400706` — physically inside Navi Mumbai.

