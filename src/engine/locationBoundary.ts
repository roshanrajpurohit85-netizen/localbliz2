/**
 * Deterministic location resolution, strict boundary/radius filtering,
 * and Indian twin-city address consistency guard.
 *
 * Pure module (no browser APIs, no network calls) shared by `server.ts`,
 * the client UI, and automated unit tests.
 */

export interface GeoPoint {
  lat: number;
  lng: number;
}

export interface GeoBounds {
  south: number;
  west: number;
  north: number;
  east: number;
}

export type PlaceGranularity =
  | 'neighbourhood'
  | 'suburb'
  | 'city'
  | 'district'
  | 'postal_code'
  | 'address'
  | 'unknown';

export type LocationScopeMode = 'bounds' | 'radius';

export type LocationProvider = 'google-geocoding' | 'osm-nominatim';

export interface ResolvedLocationCandidate {
  placeId: string;
  name: string;
  displayName: string;
  type: PlaceGranularity;
  center: GeoPoint;
  bounds: GeoBounds;
  pinCodes: string[];
  parentRegion: string | null;
}

export interface ResolvedLocation extends ResolvedLocationCandidate {
  locality: string | null;
  sublocality: string | null;
  adminArea2: string | null;
  state: string | null;
  country: string | null;
  recommendedRadiusMeters: number;
  partialMatch?: boolean;
  provider: LocationProvider;
}

export interface AddressComponentLike {
  longName?: string;
  long_name?: string;
  longText?: string;
  shortName?: string;
  short_name?: string;
  shortText?: string;
  types?: string[];
}

export type DropReason =
  | 'missing_coords'
  | 'outside_bounds'
  | 'outside_radius'
  | 'address_mismatch'
  | 'pin_mismatch'
  | 'owner_self'
  | 'closed_permanently'
  | 'duplicate';

export interface LocationFilterReport {
  totalReceived: number;
  keptCount: number;
  droppedCount: number;
  droppedByReason: Record<DropReason, number>;
  scopeMode: LocationScopeMode;
  radiusMeters: number;
}

export interface AddressConsistencyResult {
  consistent: boolean;
  reason?: 'address_mismatch' | 'pin_mismatch';
  detectedArea: string | null;
  detectedCity: string | null;
  detectedPin: string | null;
}

export const EMPTY_DROP_COUNTS = (): Record<DropReason, number> => ({
  missing_coords: 0,
  outside_bounds: 0,
  outside_radius: 0,
  address_mismatch: 0,
  pin_mismatch: 0,
  owner_self: 0,
  closed_permanently: 0,
  duplicate: 0,
});

export const DROP_REASON_LABELS: Record<DropReason, string> = {
  missing_coords: 'Missing map coordinates',
  outside_bounds: 'Outside area boundary',
  outside_radius: 'Beyond selected radius',
  address_mismatch: 'Address in a different city or area',
  pin_mismatch: 'Different PIN code',
  owner_self: 'Matched your own business name',
  closed_permanently: 'Marked permanently closed',
  duplicate: 'Duplicate listing',
};

export const ADDRESS_NOT_LISTED = 'Address not listed in directory';

/** Normalize human text for word-boundary comparisons (keeps single spaces). */
export function normalizeGeoText(raw: string | null | undefined): string {
  if (!raw) return '';
  return raw
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

export function normalizeEntityName(raw: string | null | undefined): string {
  if (!raw) return '';
  return raw.toLowerCase().replace(/[^a-z0-9]/g, '');
}

/** Exact Haversine distance in km (rounded to 2 decimal places). */
export function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const km = R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(Math.max(0, 1 - a)));
  return Math.round(km * 100) / 100;
}

/** Strict containment inside a rectangular bounding box — zero silent buffer. */
export function isPointInBounds(lat: number, lng: number, bounds: GeoBounds): boolean {
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return false;
  return lat >= bounds.south && lat <= bounds.north && lng >= bounds.west && lng <= bounds.east;
}

/** Convert a centre + radius (meters) into a strict axis-aligned bounding rectangle. */
export function radiusToBounds(center: GeoPoint, radiusMeters: number): GeoBounds {
  const safeMeters = Math.max(200, Math.min(50000, radiusMeters));
  const km = safeMeters / 1000;
  const cosLat = Math.max(0.2, Math.cos((center.lat * Math.PI) / 180));
  const dLat = km / 111.32;
  const dLng = km / (111.32 * cosLat);
  return {
    south: Number(Math.max(-90, center.lat - dLat).toFixed(6)),
    north: Number(Math.min(90, center.lat + dLat).toFixed(6)),
    west: Number(Math.max(-180, center.lng - dLng).toFixed(6)),
    east: Number(Math.min(180, center.lng + dLng).toFixed(6)),
  };
}

/** Clamp a Google/OSM bounds box if malformed or zero-area. */
export function normalizeBounds(center: GeoPoint, raw?: Partial<GeoBounds> | null, fallbackMeters = 1500): GeoBounds {
  if (
    raw &&
    typeof raw.south === 'number' &&
    typeof raw.north === 'number' &&
    typeof raw.west === 'number' &&
    typeof raw.east === 'number' &&
    Number.isFinite(raw.south) &&
    Number.isFinite(raw.north) &&
    Number.isFinite(raw.west) &&
    Number.isFinite(raw.east) &&
    raw.north >= raw.south &&
    raw.east >= raw.west
  ) {
    // Expand degenerate exact-point bounds only to a tiny 250m box for rectangle queries
    const spanLat = raw.north - raw.south;
    const spanLng = raw.east - raw.west;
    if (spanLat < 0.0005 && spanLng < 0.0005) {
      return radiusToBounds(center, Math.max(250, Math.min(fallbackMeters, 600)));
    }
    return {
      south: raw.south,
      west: raw.west,
      north: raw.north,
      east: raw.east,
    };
  }
  return radiusToBounds(center, fallbackMeters);
}

/** Inscribed radius (meters) that stays strictly inside the bounds box for Nearby Search. */
export function boundsToInscribedRadiusMeters(center: GeoPoint, bounds: GeoBounds): number {
  const halfHeightKm = haversineKm(center.lat, center.lng, bounds.north, center.lng);
  const halfWidthKm = haversineKm(center.lat, center.lng, center.lat, bounds.east);
  const minHalfMeters = Math.round(Math.min(halfHeightKm, halfWidthKm) * 1000);
  return Math.max(300, Math.min(25000, minHalfMeters));
}

export function boundsToRecommendedRadiusMeters(
  center: GeoPoint,
  bounds: GeoBounds,
  type: PlaceGranularity
): number {
  const northKm = haversineKm(center.lat, center.lng, bounds.north, center.lng);
  const eastKm = haversineKm(center.lat, center.lng, center.lat, bounds.east);
  const rawMeters = Math.round(Math.max(northKm, eastKm) * 1000);
  switch (type) {
    case 'neighbourhood':
      return clamp(rawMeters || 1200, 800, 2500);
    case 'suburb':
      return clamp(rawMeters || 2200, 1200, 4500);
    case 'postal_code':
      return clamp(rawMeters || 2000, 1000, 4000);
    case 'city':
      return clamp(rawMeters || 5000, 3000, 14000);
    case 'district':
      return clamp(rawMeters || 10000, 6000, 20000);
    case 'address':
      return clamp(rawMeters || 1500, 500, 2500);
    default:
      return clamp(rawMeters || 2500, 1000, 8000);
  }
}

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

export function extractIndianPinCodes(text: string | null | undefined): string[] {
  if (!text) return [];
  const matches = text.match(/\b[1-9][0-9]{5}\b/g);
  if (!matches) return [];
  return Array.from(new Set(matches));
}

export function isIndianPinQuery(query: string): boolean {
  return /^[1-9][0-9]{5}$/.test(query.trim());
}

/**
 * Multi-word canonical city aliases ordered longest-first so `"navi mumbai"`
 * matches before `"mumbai"`, `"greater noida"` before `"noida"`, etc.
 */
const CITY_ALIAS_ENTRIES: Array<[string, string]> = [
  ['pimpri chinchwad', 'pimpri chinchwad'],
  ['kalyan dombivli', 'kalyan dombivli'],
  ['mira bhayandar', 'mira bhayandar'],
  ['mira bhayander', 'mira bhayandar'],
  ['mumbai suburban', 'mumbai'],
  ['greater mumbai', 'mumbai'],
  ['brihanmumbai', 'mumbai'],
  ['ulhasnagar', 'ulhasnagar'],
  ['vasai virar', 'vasai virar'],
  ['navi mumbai', 'navi mumbai'],
  ['new mumbai', 'navi mumbai'],
  ['greater noida', 'greater noida'],
  ['secunderabad', 'secunderabad'],
  ['new panvel', 'panvel'],
  ['old panvel', 'panvel'],
  ['new delhi', 'delhi'],
  ['badlapur', 'badlapur'],
  ['ambarnath', 'ambarnath'],
  ['dombivli', 'kalyan dombivli'],
  ['bhiwandi', 'bhiwandi'],
  ['faridabad', 'faridabad'],
  ['ghaziabad', 'ghaziabad'],
  ['hyderabad', 'hyderabad'],
  ['bengaluru', 'bengaluru'],
  ['bangalore', 'bengaluru'],
  ['gurugram', 'gurugram'],
  ['gurgaon', 'gurugram'],
  ['kolkata', 'kolkata'],
  ['calcutta', 'kolkata'],
  ['bombay', 'mumbai'],
  ['mumbai', 'mumbai'],
  ['panvel', 'panvel'],
  ['kalyan', 'kalyan dombivli'],
  ['howrah', 'howrah'],
  ['haora', 'howrah'],
  ['thane', 'thane'],
  ['noida', 'noida'],
  ['delhi', 'delhi'],
  ['pune', 'pune'],
  ['vasai', 'vasai virar'],
  ['virar', 'vasai virar'],
  ['pimpri', 'pimpri chinchwad'],
  ['chinchwad', 'pimpri chinchwad'],
];

/**
 * Distinct neighbouring metro jurisdictions where a listing from one MUST NEVER
 * be shown as in-area for the other.
 */
const INCOMPATIBLE_CITY_PAIRS: Array<[string, string]> = [
  ['navi mumbai', 'mumbai'],
  ['navi mumbai', 'thane'],
  ['navi mumbai', 'mira bhayandar'],
  ['navi mumbai', 'vasai virar'],
  ['navi mumbai', 'kalyan dombivli'],
  ['navi mumbai', 'panvel'],
  ['mumbai', 'thane'],
  ['mumbai', 'panvel'],
  ['mumbai', 'mira bhayandar'],
  ['mumbai', 'vasai virar'],
  ['mumbai', 'kalyan dombivli'],
  ['thane', 'kalyan dombivli'],
  ['thane', 'bhiwandi'],
  ['thane', 'mira bhayandar'],
  ['thane', 'panvel'],
  ['noida', 'greater noida'],
  ['noida', 'delhi'],
  ['noida', 'ghaziabad'],
  ['noida', 'faridabad'],
  ['noida', 'gurugram'],
  ['delhi', 'gurugram'],
  ['delhi', 'faridabad'],
  ['delhi', 'ghaziabad'],
  ['delhi', 'greater noida'],
  ['gurugram', 'faridabad'],
  ['pune', 'pimpri chinchwad'],
  ['hyderabad', 'secunderabad'],
  ['kolkata', 'howrah'],
];

const INCOMPATIBLE_CITY_MAP = new Map<string, Set<string>>();
for (const [a, b] of INCOMPATIBLE_CITY_PAIRS) {
  if (!INCOMPATIBLE_CITY_MAP.has(a)) INCOMPATIBLE_CITY_MAP.set(a, new Set());
  if (!INCOMPATIBLE_CITY_MAP.has(b)) INCOMPATIBLE_CITY_MAP.set(b, new Set());
  INCOMPATIBLE_CITY_MAP.get(a)!.add(b);
  INCOMPATIBLE_CITY_MAP.get(b)!.add(a);
}

const NAVI_MUMBAI_NODES = [
  'kopar khairane',
  'koparkhairane',
  'cbd belapur',
  'palm beach',
  'belapur',
  'seawoods',
  'kharghar',
  'kalamboli',
  'juinagar',
  'ghansoli',
  'sanpada',
  'kamothe',
  'dronagiri',
  'taloja',
  'turbhe',
  'airoli',
  'rabale',
  'mahape',
  'vashi',
  'nerul',
  'ulwe',
  'shiravane',
  'darave',
  'karave',
];

const MUMBAI_SUBURBS = [
  'nariman point',
  'lower parel',
  'vile parle',
  'churchgate',
  'santacruz',
  'jogeshwari',
  'prabhadevi',
  'kanjurmarg',
  'ghatkopar',
  'kandivali',
  'borivali',
  'goregaon',
  'vikhroli',
  'bhandup',
  'mankhurd',
  'chembur',
  'andheri',
  'versova',
  'dahisar',
  'govandi',
  'trombay',
  'matunga',
  'byculla',
  'malabar hill',
  'bandra',
  'colaba',
  'mulund',
  'deonar',
  'wadala',
  'worli',
  'dadar',
  'powai',
  'kurla',
  'malad',
  'parel',
  'mahim',
  'juhu',
  'sion',
  'khar',
  'fort',
  'cuffe parade',
  'bhendi bazar',
  'tardeo',
  'marol',
  'saki naka',
  'chandivali',
];

const THANE_SUBURBS = [
  'ghodbunder',
  'wagle estate',
  'majiwada',
  'hiranandani estate',
  'manpada',
  'kopri',
  'naupada',
  'vartak nagar',
  'kasarvadavali',
  'kalwa',
  'mumbra',
  'kausa',
  'kapurbawdi',
  'patlipada',
  'balkum',
  'pokhran',
  'panchpakhadi',
];

const PANVEL_SUBURBS = ['new panvel', 'old panvel', 'takka', 'sukapur', 'karanjade', 'kalundre', 'khanda colony'];

function hasPhrase(normalizedText: string, phrase: string): boolean {
  if (!normalizedText || !phrase) return false;
  return ` ${normalizedText} `.includes(` ${phrase} `);
}

function stripPhrase(normalizedText: string, phrase: string): string {
  if (!normalizedText || !phrase) return normalizedText;
  const escaped = phrase.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return normalizedText.replace(new RegExp(`(^|\\s)${escaped}(?=\\s|$)`, 'g'), ' ').replace(/\s+/g, ' ').trim();
}

/** Map well-known metro PIN codes to canonical city when unambiguous. */
export function pinCodeToCanonicalCity(pin: string | null | undefined): string | null {
  if (!pin || !/^[1-9][0-9]{5}$/.test(pin)) return null;
  const n = Number(pin);
  if (n >= 400001 && n <= 400104) return 'mumbai';
  if (n === 400614) return 'navi mumbai'; // CBD Belapur
  if (n >= 400601 && n <= 400615) return 'thane';
  if (n >= 400701 && n <= 400710) return 'navi mumbai';
  if (n === 410206) return 'panvel';
  if ([410208, 410209, 410210, 410218, 410221].includes(n)) return 'navi mumbai';
  if (n >= 401101 && n <= 401107) return 'mira bhayandar';
  if (n >= 401201 && n <= 401305) return 'vasai virar';
  if (n >= 421201 && n <= 421306) return 'kalyan dombivli';
  if (n >= 110001 && n <= 110096) return 'delhi';
  if ([201306, 201308, 201310, 201312, 201314, 201318].includes(n)) return 'greater noida';
  if (n >= 201301 && n <= 201315) return 'noida';
  if (n >= 122001 && n <= 122105) return 'gurugram';
  if (n >= 121001 && n <= 121015) return 'faridabad';
  if (n >= 201001 && n <= 201017) return 'ghaziabad';
  if (
    [411017, 411018, 411019, 411026, 411027, 411033, 411034, 411039, 411044, 411057, 411061, 411062].includes(n)
  ) {
    return 'pimpri chinchwad';
  }
  if (n >= 711101 && n <= 711114) return 'howrah';
  return null;
}

/** Extract canonical metro city from structured locality/sublocality, address text, or PIN. */
export function detectCanonicalCity(input: {
  locality?: string | null;
  sublocality?: string | null;
  formattedAddress?: string | null;
  postalCode?: string | null;
  name?: string | null;
}): string | null {
  // 1. Structured locality first (highest precision; avoids street names like "Mumbai-Pune Hwy")
  const localityNorm = normalizeGeoText(input.locality);
  if (localityNorm) {
    for (const [alias, canonical] of CITY_ALIAS_ENTRIES) {
      if (hasPhrase(localityNorm, alias)) return canonical;
    }
    if (NAVI_MUMBAI_NODES.some((n) => hasPhrase(localityNorm, n))) return 'navi mumbai';
    if (PANVEL_SUBURBS.some((n) => hasPhrase(localityNorm, n))) return 'panvel';
    if (THANE_SUBURBS.some((n) => hasPhrase(localityNorm, n))) return 'thane';
    if (MUMBAI_SUBURBS.some((n) => hasPhrase(localityNorm, n))) return 'mumbai';
  }

  // 2. Explicit PIN code (very reliable across Mumbai / Navi Mumbai / Thane / NCR)
  const pins = input.postalCode
    ? [input.postalCode, ...extractIndianPinCodes(input.formattedAddress)]
    : extractIndianPinCodes(input.formattedAddress);
  for (const pin of pins) {
    const byPin = pinCodeToCanonicalCity(pin);
    if (byPin) return byPin;
  }

  // 3. Structured sublocality
  const subNorm = normalizeGeoText(input.sublocality);
  if (subNorm) {
    if (NAVI_MUMBAI_NODES.some((n) => hasPhrase(subNorm, n))) return 'navi mumbai';
    if (PANVEL_SUBURBS.some((n) => hasPhrase(subNorm, n))) return 'panvel';
    if (THANE_SUBURBS.some((n) => hasPhrase(subNorm, n))) return 'thane';
    if (MUMBAI_SUBURBS.some((n) => hasPhrase(subNorm, n))) return 'mumbai';
  }

  // 4. Address segments right-to-left (skip highway/road tokens and country/state)
  const rawAddr = input.formattedAddress || input.name || '';
  if (rawAddr) {
    const segments = rawAddr
      .split(',')
      .map((s) => normalizeGeoText(s))
      .filter((s) => s.length > 0 && s !== 'india');
    // Check from city-end backwards, stripping PINs & state names
    for (let i = segments.length - 1; i >= 0; i--) {
      let seg = segments[i]
        .replace(/\b[1-9][0-9]{5}\b/g, '')
        .replace(/\b(maharashtra|delhi|uttar pradesh|haryana|telangana|west bengal|karnataka|gujarat|tamil nadu|district|dist|division|konkan)\b/g, '')
        .replace(/\s+/g, ' ')
        .trim();
      if (!seg) continue;
      // Ignore highway names such as "mumbai pune expressway" or "mumbai goa highway" or "thane belapur road"
      if (/\b(road|rd|highway|hwy|expressway|expy|marg|lane|street|st|flyover|bridge|nh|sh|chowk|naka)\b/.test(seg)) {
        continue;
      }
      // Match longest aliases first, stripping matched multi-word alias so "navi mumbai" doesn't re-match "mumbai"
      for (const [alias, canonical] of CITY_ALIAS_ENTRIES) {
        if (hasPhrase(seg, alias)) {
          seg = stripPhrase(seg, alias);
          return canonical;
        }
      }
    }

    // 5. Suburb name in non-road address segments
    for (let i = segments.length - 1; i >= 0; i--) {
      const seg = segments[i];
      if (/\b(road|rd|highway|hwy|expressway|expy|marg|lane|street|st|flyover|bridge|chowk)\b/.test(seg)) {
        continue;
      }
      if (NAVI_MUMBAI_NODES.some((n) => hasPhrase(seg, n))) return 'navi mumbai';
      if (PANVEL_SUBURBS.some((n) => hasPhrase(seg, n))) return 'panvel';
      if (THANE_SUBURBS.some((n) => hasPhrase(seg, n))) return 'thane';
      if (MUMBAI_SUBURBS.some((n) => hasPhrase(seg, n))) return 'mumbai';
    }
  }

  return null;
}

export function detectKnownSuburb(text: string | null | undefined, canonicalCity: string | null): string | null {
  const norm = normalizeGeoText(text);
  if (!norm) return null;
  const list =
    canonicalCity === 'navi mumbai'
      ? NAVI_MUMBAI_NODES
      : canonicalCity === 'mumbai'
        ? MUMBAI_SUBURBS
        : canonicalCity === 'thane'
          ? THANE_SUBURBS
          : canonicalCity === 'panvel'
            ? PANVEL_SUBURBS
            : [...NAVI_MUMBAI_NODES, ...MUMBAI_SUBURBS, ...THANE_SUBURBS, ...PANVEL_SUBURBS];

  for (const sub of list) {
    if (hasPhrase(norm, sub)) {
      if (sub === 'koparkhairane') return 'kopar khairane';
      if (sub === 'cbd belapur') return 'belapur';
      return sub;
    }
  }
  return null;
}

export function areCitiesIncompatible(cityA: string | null, cityB: string | null): boolean {
  if (!cityA || !cityB || cityA === cityB) return false;
  return Boolean(INCOMPATIBLE_CITY_MAP.get(cityA)?.has(cityB));
}

export function parseAddressComponents(components?: AddressComponentLike[] | null): {
  locality: string | null;
  sublocality: string | null;
  adminArea2: string | null;
  state: string | null;
  country: string | null;
  postalCode: string | null;
} {
  const get = (type: string): string | null => {
    if (!Array.isArray(components)) return null;
    const found = components.find((c) => Array.isArray(c.types) && c.types.includes(type));
    if (!found) return null;
    return (found.longText || found.long_name || found.longName || found.shortText || found.short_name || found.shortName || '').trim() || null;
  };
  return {
    locality: get('locality') || get('postal_town'),
    sublocality:
      get('sublocality_level_1') || get('sublocality') || get('neighborhood') || get('sublocality_level_2'),
    adminArea2: get('administrative_area_level_2'),
    state: get('administrative_area_level_1'),
    country: get('country'),
    postalCode: get('postal_code'),
  };
}

export function inferGranularityFromTypes(types?: string[] | null, query?: string): PlaceGranularity {
  if (query && isIndianPinQuery(query)) return 'postal_code';
  if (!Array.isArray(types)) return 'unknown';
  const t = new Set(types);
  if (t.has('postal_code')) return 'postal_code';
  if (t.has('street_address') || t.has('premise') || t.has('subpremise') || t.has('route')) return 'address';
  if (t.has('neighborhood') || t.has('sublocality_level_2') || t.has('sublocality_level_3')) return 'neighbourhood';
  if (t.has('sublocality') || t.has('sublocality_level_1')) return 'suburb';
  if (t.has('locality') || t.has('postal_town')) return 'city';
  if (t.has('administrative_area_level_2') || t.has('administrative_area_level_3')) return 'district';
  return 'unknown';
}

function titleCase(s: string): string {
  return s
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
}

function extractReadableAreaLabel(
  formattedAddress: string | null | undefined,
  locality: string | null,
  sublocality: string | null,
  detectedCity: string | null
): string | null {
  if (sublocality && locality && normalizeGeoText(sublocality) !== normalizeGeoText(locality)) {
    return `${sublocality}, ${locality}`;
  }
  if (locality) return locality;
  if (detectedCity) return titleCase(detectedCity);
  if (!formattedAddress) return null;
  const parts = formattedAddress
    .split(',')
    .map((p) => p.trim())
    .filter((p) => p.length > 1 && !/^india$/i.test(p));
  if (parts.length >= 2) {
    return parts.slice(-2).join(', ').replace(/\s+\b[1-9][0-9]{5}\b/g, '').trim() || null;
  }
  return parts[0] || null;
}

function matchCanonicalCityAlias(text: string | null | undefined): string | null {
  const norm = normalizeGeoText(text);
  if (!norm) return null;
  for (const [alias, canonical] of CITY_ALIAS_ENTRIES) {
    if (hasPhrase(norm, alias)) return canonical;
  }
  if (PANVEL_SUBURBS.some((n) => hasPhrase(norm, n))) return 'panvel';
  return null;
}

function nonRoadAddressConfirmsCity(
  formattedAddress: string | null | undefined,
  sublocality: string | null | undefined,
  canonicalCity: string
): boolean {
  const subMatch = matchCanonicalCityAlias(sublocality);
  if (subMatch === canonicalCity) return true;
  if (
    sublocality &&
    (canonicalCity === 'navi mumbai' ||
      canonicalCity === 'panvel' ||
      canonicalCity === 'thane' ||
      canonicalCity === 'mumbai') &&
    detectKnownSuburb(sublocality, canonicalCity) !== null
  ) {
    return true;
  }
  if (!formattedAddress) return false;
  const segments = formattedAddress
    .split(',')
    .filter(
      (seg) =>
        !/\b(road|rd|highway|hwy|expressway|expy|marg|lane|street|st|flyover|bridge|nh|sh|chowk|naka)\b/i.test(
          seg
        )
    )
    .map((seg) => normalizeGeoText(seg))
    .filter(Boolean);
  for (const seg of segments) {
    let rest = seg;
    for (const [alias, canonical] of CITY_ALIAS_ENTRIES) {
      if (hasPhrase(rest, alias)) {
        if (canonical === canonicalCity) return true;
        rest = stripPhrase(rest, alias);
      }
    }
    if (canonicalCity === 'navi mumbai' && NAVI_MUMBAI_NODES.some((n) => hasPhrase(seg, n))) return true;
    if (canonicalCity === 'panvel' && PANVEL_SUBURBS.some((n) => hasPhrase(seg, n))) return true;
    if (canonicalCity === 'thane' && THANE_SUBURBS.some((n) => hasPhrase(seg, n))) return true;
    if (canonicalCity === 'mumbai' && MUMBAI_SUBURBS.some((n) => hasPhrase(seg, n))) return true;
  }
  return false;
}

/**
 * Verify that a candidate place's address, structured components, and PIN code
 * are consistent with the resolved target location.
 */
export function checkAddressConsistency(
  target: ResolvedLocation,
  candidate: {
    formattedAddress?: string | null;
    addressComponents?: AddressComponentLike[] | null;
    postalCode?: string | null;
    locality?: string | null;
    sublocality?: string | null;
  },
  scopeMode: LocationScopeMode = 'bounds'
): AddressConsistencyResult {
  const parsed = parseAddressComponents(candidate.addressComponents);
  const candLocality = candidate.locality ?? parsed.locality;
  const candSublocality = candidate.sublocality ?? parsed.sublocality;
  const candPin =
    candidate.postalCode ??
    parsed.postalCode ??
    extractIndianPinCodes(candidate.formattedAddress)[0] ??
    null;

  // Prefer explicit canonical city in target.name / target.sublocality first
  // (e.g. Google Geocoding nests "Panvel" under locality "Navi Mumbai").
  const explicitTargetCity =
    matchCanonicalCityAlias(target.name) ?? matchCanonicalCityAlias(target.sublocality);
  const targetCity =
    explicitTargetCity ??
    detectCanonicalCity({
      locality: target.locality,
      sublocality: target.sublocality,
      formattedAddress: target.displayName,
      postalCode: target.pinCodes[0] ?? null,
      name: target.name,
    });

  let candCity = detectCanonicalCity({
    locality: candLocality,
    sublocality: candSublocality,
    formattedAddress: candidate.formattedAddress,
    postalCode: candPin,
  });

  const detectedArea = extractReadableAreaLabel(
    candidate.formattedAddress,
    candLocality,
    candSublocality,
    candCity
  );

  // 1. Exact PIN-code search: reject if candidate carries a different PIN code
  if (target.type === 'postal_code' && target.pinCodes.length > 0 && candPin) {
    if (!target.pinCodes.includes(candPin)) {
      return {
        consistent: false,
        reason: 'pin_mismatch',
        detectedArea,
        detectedCity: candCity,
        detectedPin: candPin,
      };
    }
  }

  // 2. PIN-derived incompatible metro city (e.g. searching Navi Mumbai, candidate PIN is 400088 Mumbai)
  if (targetCity && candPin) {
    const pinCity = pinCodeToCanonicalCity(candPin);
    if (pinCity && areCitiesIncompatible(targetCity, pinCity)) {
      return {
        consistent: false,
        reason: 'pin_mismatch',
        detectedArea: detectedArea || titleCase(pinCity),
        detectedCity: pinCity,
        detectedPin: candPin,
      };
    }
  }

  // 2b. When a provider attaches a noisy parent locality (e.g. "Seawoods, Mumbai, Navi Mumbai 400706"
  // or "Panvel, Navi Mumbai 410206"), trust an exact PIN match + non-road address confirmation,
  // or an explicit canonical sublocality match when PIN is omitted (e.g. sublocality "Panvel").
  if (targetCity && areCitiesIncompatible(targetCity, candCity)) {
    const pinCity = candPin ? pinCodeToCanonicalCity(candPin) : null;
    const confirmedByPin =
      pinCity === targetCity &&
      nonRoadAddressConfirmsCity(candidate.formattedAddress, candSublocality, targetCity);
    const confirmedByExplicitSublocality =
      !candPin &&
      matchCanonicalCityAlias(candSublocality) === targetCity &&
      explicitTargetCity === targetCity;
    if (confirmedByPin || confirmedByExplicitSublocality) {
      candCity = targetCity;
    }
  }

  // 3. Incompatible twin/neighbouring metro cities (Navi Mumbai vs Mumbai, Thane, Panvel, etc.)
  if (areCitiesIncompatible(targetCity, candCity)) {
    return {
      consistent: false,
      reason: 'address_mismatch',
      detectedArea: detectedArea || (candCity ? titleCase(candCity) : null),
      detectedCity: candCity,
      detectedPin: candPin,
    };
  }

  // 4. Non-metro locality mismatch when searching a named city/town in bounds mode
  if (
    scopeMode === 'bounds' &&
    !targetCity &&
    (target.type === 'city' || target.type === 'suburb') &&
    target.locality &&
    candLocality
  ) {
    const tLoc = normalizeGeoText(target.locality);
    const cLoc = normalizeGeoText(candLocality);
    if (tLoc && cLoc && tLoc !== cLoc && !hasPhrase(cLoc, tLoc) && !hasPhrase(tLoc, cLoc)) {
      return {
        consistent: false,
        reason: 'address_mismatch',
        detectedArea,
        detectedCity: candCity,
        detectedPin: candPin,
      };
    }
  }

  // 5. Suburb/neighbourhood guard (only in strict bounds mode, so explicit radius search allows cross-suburb within same city)
  if (
    scopeMode === 'bounds' &&
    (target.type === 'suburb' || target.type === 'neighbourhood') &&
    targetCity
  ) {
    const targetSub = detectKnownSuburb(target.sublocality || target.name, targetCity);
    if (targetSub) {
      const candText = [candSublocality, candidate.formattedAddress].filter(Boolean).join(', ');
      // Ignore road segments when checking sibling suburb
      const nonRoadAddr = candText
        .split(',')
        .filter((seg) => !/\b(road|rd|highway|hwy|expressway|expy|marg|flyover|bridge)\b/i.test(seg))
        .join(', ');
      const candNorm = normalizeGeoText(nonRoadAddr);
      if (candNorm && !hasPhrase(candNorm, targetSub)) {
        const candSub = detectKnownSuburb(nonRoadAddr, targetCity);
        if (candSub && candSub !== targetSub) {
          return {
            consistent: false,
            reason: 'address_mismatch',
            detectedArea: detectedArea || `${titleCase(candSub)}, ${titleCase(targetCity)}`,
            detectedCity: candCity,
            detectedPin: candPin,
          };
        }
      }
    }
  }

  return {
    consistent: true,
    detectedArea,
    detectedCity: candCity,
    detectedPin: candPin,
  };
}

export interface FilterablePlaceInput {
  id?: string | null;
  placeId?: string | null;
  name: string;
  lat?: number | null;
  lng?: number | null;
  formattedAddress?: string | null;
  addressComponents?: AddressComponentLike[] | null;
  postalCode?: string | null;
  locality?: string | null;
  sublocality?: string | null;
  businessStatus?: string | null;
}

export interface OutsideAreaEntry<T> {
  item: T;
  distanceKm: number;
  detectedArea: string | null;
  dropReason: DropReason;
}

export interface FilterPlacesResult<T> {
  inArea: Array<{ item: T; distanceKm: number; detectedArea: string | null; postalCode: string | null }>;
  outsideArea: Array<OutsideAreaEntry<T>>;
  report: LocationFilterReport;
}

/**
 * Strictly partition raw provider candidates into `inArea` and `outsideArea`
 * (nearest-first), counting and labelling every drop reason.
 */
export function filterPlacesByLocation<T extends FilterablePlaceInput>(
  target: ResolvedLocation,
  candidates: T[],
  options: {
    scopeMode: LocationScopeMode;
    radiusMeters?: number;
    ownerName?: string | null;
    maxOutside?: number;
  }
): FilterPlacesResult<T> {
  const scopeMode = options.scopeMode;
  const effectiveRadiusMeters = clamp(
    options.radiusMeters ?? target.recommendedRadiusMeters ?? 2500,
    300,
    50000
  );
  const radiusKm = effectiveRadiusMeters / 1000;
  const ownerNorm = normalizeEntityName(options.ownerName);
  const droppedByReason = EMPTY_DROP_COUNTS();
  const seenKeys = new Set<string>();

  const inArea: FilterPlacesResult<T>['inArea'] = [];
  const outsideArea: FilterPlacesResult<T>['outsideArea'] = [];

  for (const item of candidates) {
    const nameNorm = normalizeEntityName(item.name);
    if (!nameNorm) continue;

    if (ownerNorm && (nameNorm === ownerNorm || (ownerNorm.length >= 5 && nameNorm.includes(ownerNorm)))) {
      droppedByReason.owner_self += 1;
      continue;
    }

    if (item.businessStatus === 'CLOSED_PERMANENTLY') {
      droppedByReason.closed_permanently += 1;
      continue;
    }

    const dedupeKey = item.placeId ? `pid:${item.placeId}` : `nm:${nameNorm}`;
    if (seenKeys.has(dedupeKey)) {
      droppedByReason.duplicate += 1;
      continue;
    }
    seenKeys.add(dedupeKey);

    if (typeof item.lat !== 'number' || typeof item.lng !== 'number' || !Number.isFinite(item.lat) || !Number.isFinite(item.lng)) {
      droppedByReason.missing_coords += 1;
      continue;
    }

    const distanceKm = haversineKm(target.center.lat, target.center.lng, item.lat, item.lng);
    const addrCheck = checkAddressConsistency(
      target,
      {
        formattedAddress: item.formattedAddress,
        addressComponents: item.addressComponents,
        postalCode: item.postalCode,
        locality: item.locality,
        sublocality: item.sublocality,
      },
      scopeMode
    );

    if (!addrCheck.consistent) {
      const reason = addrCheck.reason ?? 'address_mismatch';
      droppedByReason[reason] += 1;
      outsideArea.push({
        item,
        distanceKm,
        detectedArea: addrCheck.detectedArea,
        dropReason: reason,
      });
      continue;
    }

    if (scopeMode === 'bounds') {
      if (!isPointInBounds(item.lat, item.lng, target.bounds)) {
        droppedByReason.outside_bounds += 1;
        outsideArea.push({
          item,
          distanceKm,
          detectedArea: addrCheck.detectedArea,
          dropReason: 'outside_bounds',
        });
        continue;
      }
    } else {
      if (distanceKm > radiusKm) {
        droppedByReason.outside_radius += 1;
        outsideArea.push({
          item,
          distanceKm,
          detectedArea: addrCheck.detectedArea,
          dropReason: 'outside_radius',
        });
        continue;
      }
    }

    inArea.push({
      item,
      distanceKm,
      detectedArea: addrCheck.detectedArea,
      postalCode: addrCheck.detectedPin,
    });
  }

  outsideArea.sort((a, b) => a.distanceKm - b.distanceKm);
  const maxOutside = options.maxOutside ?? 8;
  const droppedCount = Object.values(droppedByReason).reduce((s, n) => s + n, 0);

  return {
    inArea,
    outsideArea: outsideArea.slice(0, maxOutside),
    report: {
      totalReceived: candidates.length,
      keptCount: inArea.length,
      droppedCount,
      droppedByReason,
      scopeMode,
      radiusMeters: effectiveRadiusMeters,
    },
  };
}

const MAJOR_INDIAN_SUBURB_DISAMBIGUATION: Record<string, string[]> = {
  // Navi Mumbai nodes (prevents resolving bare "Vashi" to Vashi village 402107 in Raigad)
  vashi: ['Vashi, Navi Mumbai'],
  nerul: ['Nerul, Navi Mumbai'],
  seawoods: ['Seawoods, Navi Mumbai'],
  kharghar: ['Kharghar, Navi Mumbai'],
  airoli: ['Airoli, Navi Mumbai'],
  'kopar khairane': ['Kopar Khairane, Navi Mumbai'],
  koparkhairane: ['Kopar Khairane, Navi Mumbai'],
  sanpada: ['Sanpada, Navi Mumbai'],
  juinagar: ['Juinagar, Navi Mumbai'],
  ghansoli: ['Ghansoli, Navi Mumbai'],
  turbhe: ['Turbhe, Navi Mumbai'],
  belapur: ['CBD Belapur, Navi Mumbai'],
  'cbd belapur': ['CBD Belapur, Navi Mumbai'],
  kamothe: ['Kamothe, Navi Mumbai'],
  kalamboli: ['Kalamboli, Navi Mumbai'],
  ulwe: ['Ulwe, Navi Mumbai'],
  // Mumbai suburbs (prevents resolving bare "Andheri" to a single 200m pocket)
  andheri: ['Andheri West, Mumbai', 'Andheri East, Mumbai'],
  bandra: ['Bandra West, Mumbai', 'Bandra East, Mumbai'],
  borivali: ['Borivali West, Mumbai', 'Borivali East, Mumbai'],
  kandivali: ['Kandivali West, Mumbai', 'Kandivali East, Mumbai'],
  malad: ['Malad West, Mumbai', 'Malad East, Mumbai'],
  goregaon: ['Goregaon West, Mumbai', 'Goregaon East, Mumbai'],
  dadar: ['Dadar, Mumbai'],
  powai: ['Powai, Mumbai'],
  chembur: ['Chembur, Mumbai'],
  kurla: ['Kurla, Mumbai'],
  ghatkopar: ['Ghatkopar West, Mumbai', 'Ghatkopar East, Mumbai'],
  mulund: ['Mulund West, Mumbai', 'Mulund East, Mumbai'],
  juhu: ['Juhu, Mumbai'],
  colaba: ['Colaba, Mumbai'],
  worli: ['Worli, Mumbai'],
  'lower parel': ['Lower Parel, Mumbai'],
  santacruz: ['Santacruz West, Mumbai', 'Santacruz East, Mumbai'],
  'vile parle': ['Vile Parle West, Mumbai', 'Vile Parle East, Mumbai'],
  // Bengaluru
  koramangala: ['Koramangala, Bengaluru'],
  indiranagar: ['Indiranagar, Bengaluru'],
  whitefield: ['Whitefield, Bengaluru'],
  jayanagar: ['Jayanagar, Bengaluru'],
  'hsr layout': ['HSR Layout, Bengaluru'],
  'btm layout': ['BTM Layout, Bengaluru'],
  // Hyderabad
  'banjara hills': ['Banjara Hills, Hyderabad'],
  'jubilee hills': ['Jubilee Hills, Hyderabad'],
  madhapur: ['Madhapur, Hyderabad'],
  gachibowli: ['Gachibowli, Hyderabad'],
  kukatpally: ['Kukatpally, Hyderabad'],
  // Pune
  kothrud: ['Kothrud, Pune'],
  baner: ['Baner, Pune'],
  wakad: ['Wakad, Pune'],
  hinjewadi: ['Hinjewadi, Pune'],
  'viman nagar': ['Viman Nagar, Pune'],
  'koregaon park': ['Koregaon Park, Pune'],
  aundh: ['Aundh, Pune'],
};

/**
 * For bare, comma-free Indian metro suburb queries (e.g. "Vashi", "Andheri"),
 * return canonical city-qualified disambiguation queries so a tiny homonymous
 * village or 200m neighbourhood pocket never silently overrides the major hub.
 */
export function getSuburbDisambiguationQueries(query: string): string[] {
  if (!query || query.includes(',')) return [];
  const norm = normalizeGeoText(query);
  if (!norm) return [];
  return MAJOR_INDIAN_SUBURB_DISAMBIGUATION[norm] ? [...MAJOR_INDIAN_SUBURB_DISAMBIGUATION[norm]] : [];
}

/** Build a stable cache key tied strictly to resolved place ID + category + scope. */
export function buildPlacesCacheKey(params: {
  placeId: string;
  category: string;
  keyword?: string | null;
  scopeMode: LocationScopeMode;
  radiusMeters: number;
}): string {
  const pid = (params.placeId || 'unknown').trim();
  const cat = normalizeEntityName(params.category) || 'general';
  const kw = normalizeEntityName(params.keyword || '');
  const rad = params.scopeMode === 'bounds' ? 'bounds' : `${Math.round(params.radiusMeters)}m`;
  return `places:v3:${pid}:${cat}:${kw}:${rad}`;
}

export function categoryPluralLabel(category: string): string {
  const c = category.toLowerCase();
  if (c.includes('restaurant') || c.includes('cafe')) return 'restaurants & cafes';
  if (c.includes('clothing') || c.includes('fashion')) return 'clothing & fashion stores';
  if (c.includes('grocery') || c.includes('retail')) return 'grocery & retail stores';
  if (c.includes('electronics')) return 'electronics stores';
  if (c.includes('beauty') || c.includes('salon')) return 'salons & beauty stores';
  if (c.includes('education')) return 'education centres';
  if (c.includes('professional')) return 'service offices';
  return 'businesses';
}

export function formatAreaSummaryLine(params: {
  count: number;
  category: string;
  areaName: string;
  updatedAtIso?: string | null;
  providerLabel: string;
  scopeMode?: LocationScopeMode;
  radiusMeters?: number;
}): string {
  const plural = categoryPluralLabel(params.category);
  const scopeText =
    params.scopeMode === 'radius' && params.radiusMeters
      ? `within ${(params.radiusMeters / 1000).toFixed(params.radiusMeters % 1000 === 0 ? 0 : 1)} km of ${params.areaName}`
      : `in ${params.areaName}`;
  let dateText = 'just now';
  if (params.updatedAtIso) {
    const d = new Date(params.updatedAtIso);
    if (!Number.isNaN(d.getTime())) {
      dateText = d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
    }
  }
  return `${params.count} ${plural} ${scopeText} · updated ${dateText} · source: ${params.providerLabel}`;
}
