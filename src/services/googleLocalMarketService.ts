import type {
  BusinessCategory,
  CompetitorResearchState,
  DiscoveredCompetitor,
  SearchAreaConfig,
} from '../types/business';
import type {
  LocationFilterReport,
  LocationScopeMode,
  ResolvedLocation,
  ResolvedLocationCandidate,
} from '../engine/locationBoundary';

export interface ResolveLocationResponse {
  ok: boolean;
  primary: ResolvedLocation | null;
  candidates: ResolvedLocationCandidate[];
  ambiguous: boolean;
  provider: 'google-geocoding' | 'osm-nominatim' | 'none';
  resolvedAt?: string;
  error?: string;
}

export interface StrictPlacesSearchParams {
  query?: string;
  placeId?: string;
  category: BusinessCategory | string;
  keyword?: string;
  scopeMode?: LocationScopeMode;
  radiusMeters?: number;
  businessName?: string;
  forceRefresh?: boolean;
  includeOutsideNearest?: boolean;
}

export interface StrictPlacesSearchResponse extends CompetitorResearchState {
  ok: boolean;
  error?: string;
  errorStatus?: number;
  provider?: string;
  summaryLine?: string;
  cacheAgeMinutes?: number;
  candidates?: ResolvedLocationCandidate[];
  ambiguous?: boolean;
  inArea?: DiscoveredCompetitor[];
  outsideArea?: DiscoveredCompetitor[];
  filterReport?: LocationFilterReport | null;
  resolvedLocation?: ResolvedLocation | null;
  searchArea?: SearchAreaConfig | null;
}

export function normalizeName(name: string): string {
  return name.toLowerCase().replace(/[^a-z0-9]/g, '');
}

/** Resolve a neighbourhood, city, address, or 6-digit Indian PIN code into structured bounds. */
export async function resolveLocationQuery(params: {
  query?: string;
  placeId?: string;
  countryCode?: string;
}): Promise<ResolveLocationResponse> {
  const res = await fetch('/api/location/resolve', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      query: params.query?.trim() || undefined,
      placeId: params.placeId?.trim() || undefined,
      countryCode: params.countryCode || 'IN',
    }),
  });
  const data = (await res.json().catch(() => ({}))) as ResolveLocationResponse;
  if (!res.ok || !data.ok) {
    return {
      ok: false,
      primary: null,
      candidates: [],
      ambiguous: false,
      provider: 'none',
      error: data.error || `Location lookup failed (HTTP ${res.status}).`,
    };
  }
  return data;
}

/** Run a strict boundary/radius competitor search via the server proxy (zero silent widening). */
export async function searchAreaCompetitors(
  params: StrictPlacesSearchParams
): Promise<StrictPlacesSearchResponse> {
  const res = await fetch('/api/places/search', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      query: params.query?.trim() || undefined,
      placeId: params.placeId?.trim() || undefined,
      category: params.category,
      keyword: params.keyword?.trim() || undefined,
      scopeMode: params.scopeMode || 'bounds',
      radiusMeters: params.radiusMeters,
      businessName: params.businessName?.trim() || undefined,
      forceRefresh: Boolean(params.forceRefresh),
      includeOutsideNearest: params.includeOutsideNearest !== false,
    }),
  });
  const data = (await res.json().catch(() => ({}))) as StrictPlacesSearchResponse;
  if (!res.ok || data.ok === false) {
    return {
      ok: false,
      connected: false,
      error: data.error || `Directory search failed (HTTP ${res.status}). Please try again.`,
      errorStatus: res.status,
      resultState: 'error',
      providerSummary: 'Unavailable',
      providerLabel: 'Unavailable',
      statusMessage: data.error || 'Could not reach the directory right now.',
      marketOverview: '',
      researchedAt: new Date().toISOString(),
      cached: false,
      competitors: [],
      outsideAreaCompetitors: [],
      inArea: [],
      outsideArea: [],
      sources: [],
      fallbackLinks: [],
      researchLimitations: [],
      resolvedLocation: data.resolvedLocation ?? null,
      ambiguousCandidates: data.candidates ?? [],
    };
  }
  return data;
}

/** Compute competitor summary metrics strictly over the supplied in-area list. */
export function summarizeInAreaCompetitors(inArea: DiscoveredCompetitor[]): {
  total: number;
  directCount: number;
  indirectCount: number;
  ratedCount: number;
  avgRating: number | null;
  totalReviews: number;
  websiteCount: number;
  noWebsiteCount: number;
} {
  const rated = inArea.filter((c) => typeof c.publicRating === 'number' && Number.isFinite(c.publicRating));
  const avgRating =
    rated.length > 0
      ? Math.round((rated.reduce((s, c) => s + (c.publicRating as number), 0) / rated.length) * 10) / 10
      : null;
  const totalReviews = inArea.reduce(
    (s, c) => s + (typeof c.reviewCount === 'number' && Number.isFinite(c.reviewCount) ? c.reviewCount : 0),
    0
  );
  const websiteCount = inArea.filter((c) => Boolean(c.websiteUrl)).length;
  const directCount = inArea.filter((c) => c.competitorType === 'direct').length;
  return {
    total: inArea.length,
    directCount,
    indirectCount: inArea.length - directCount,
    ratedCount: rated.length,
    avgRating,
    totalReviews,
    websiteCount,
    noWebsiteCount: inArea.length - websiteCount,
  };
}
