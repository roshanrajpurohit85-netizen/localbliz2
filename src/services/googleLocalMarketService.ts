import {
  BusinessCategory,
  BusinessProfile,
  CompetitiveActionPlan,
  CompetitorClassification,
  CompetitorResearchState,
  DiscoveredCompetitor,
  SearchAreaConfig,
  SessionGoogleReviewItem,
  SessionGoogleReviewSummary,
} from '../types/business';
import { getAuthBearerHeaders } from '../firebase';

export interface ResearchStageInfo {
  stage: number;
  label: string;
}

export const RESEARCH_STAGES: ResearchStageInfo[] = [
  { stage: 1, label: 'Validating business category, offerings & target segment' },
  { stage: 2, label: 'Confirming selected locality coordinates & search radius' },
  { stage: 3, label: 'Querying Google Maps Places API (New) across area radius' },
  { stage: 4, label: 'Filtering radius bounds & eliminating duplicate listings' },
  { stage: 5, label: 'Classifying direct, indirect & related competitors + relevance scoring' },
  { stage: 6, label: 'Loading session-only public review attributions (top peers)' },
  { stage: 7, label: 'Synthesizing market gaps & competitive action plans (non-review metadata)' },
  { stage: 8, label: 'Finalizing verifiable sources & area intelligence report' },
];

export interface AreaSuggestion {
  placeId: string;
  mainText: string;
  secondaryText: string;
  fullText: string;
}

interface CategoryQuerySpec {
  directPrimaryTypes: string[];
  relatedTypes: string[];
  directKeywords: string[];
  indirectQuery: string;
  relatedQuery: string;
}

function isQuotaError(err: unknown): boolean {
  const msg = (err instanceof Error ? err.message : String(err || '')).toUpperCase();
  return (
    msg.includes('429') ||
    msg.includes('RESOURCE_EXHAUSTED') ||
    msg.includes('OVER_QUERY_LIMIT') ||
    msg.includes('OVERQUOTA') ||
    msg.includes('QUOTA')
  );
}

function dispatchQuotaExceeded(): void {
  if (typeof window !== 'undefined') {
    window.__gmpQuotaExceeded = true;
    window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
  }
}

export function normalizeName(name: string): string {
  return name.toLowerCase().replace(/[^a-z0-9]/g, '');
}

export function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  return Math.round(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)) * 100) / 100;
}

function getCategoryQuerySpec(
  category: BusinessCategory,
  productsOrServices: string
): CategoryQuerySpec {
  const prod = productsOrServices.trim();
  const c = category.toLowerCase();

  if (c.includes('clothing') || c.includes('fashion')) {
    return {
      directPrimaryTypes: ['clothing_store', 'shoe_store'],
      relatedTypes: ['shopping_mall', 'department_store', 'tailor'],
      directKeywords: prod ? [prod, 'clothing store boutique'] : ['clothing store fashion boutique'],
      indirectQuery: 'shopping mall department store',
      relatedQuery: 'tailor footwear fashion accessories store',
    };
  }
  if (c.includes('restaurant') || c.includes('cafe')) {
    return {
      directPrimaryTypes: ['restaurant', 'cafe', 'bakery', 'fast_food_restaurant'],
      relatedTypes: ['meal_takeaway', 'ice_cream_shop', 'supermarket'],
      directKeywords: prod ? [prod, 'restaurant cafe'] : ['restaurant cafe bistro'],
      indirectQuery: 'food court sweet shop fast food',
      relatedQuery: 'bakery coffee tea shop dessert',
    };
  }
  if (c.includes('grocery') || c.includes('retail')) {
    return {
      directPrimaryTypes: ['supermarket', 'grocery_store', 'convenience_store'],
      relatedTypes: ['department_store', 'shopping_mall', 'bakery'],
      directKeywords: prod ? [prod, 'supermarket grocery store'] : ['supermarket kirana grocery store'],
      indirectQuery: 'hypermarket department store wholesale market',
      relatedQuery: 'organic store dairy bakery convenience store',
    };
  }
  if (c.includes('electronics')) {
    return {
      directPrimaryTypes: ['electronics_store', 'cell_phone_store'],
      relatedTypes: ['department_store', 'shopping_mall', 'home_goods_store'],
      directKeywords: prod ? [prod, 'electronics store'] : ['electronics mobile laptop store'],
      indirectQuery: 'electronics showroom department store',
      relatedQuery: 'mobile repair computer accessories shop',
    };
  }
  if (c.includes('beauty')) {
    return {
      directPrimaryTypes: ['beauty_salon', 'hair_salon', 'spa'],
      relatedTypes: ['cosmetics_store', 'pharmacy', 'wellness_center'],
      directKeywords: prod ? [prod, 'beauty salon parlour'] : ['beauty salon hair studio spa'],
      indirectQuery: 'cosmetics skincare wellness clinic',
      relatedQuery: 'barber shop makeup studio nail salon',
    };
  }
  if (c.includes('education')) {
    return {
      directPrimaryTypes: ['school', 'university', 'library'],
      relatedTypes: ['book_store'],
      directKeywords: prod ? [prod, 'coaching classes institute'] : ['coaching classes training institute'],
      indirectQuery: 'tuition centre skill training academy',
      relatedQuery: 'book store study centre library',
    };
  }
  if (c.includes('professional')) {
    return {
      directPrimaryTypes: ['accounting', 'lawyer', 'insurance_agency', 'real_estate_agency'],
      relatedTypes: ['bank', 'travel_agency'],
      directKeywords: prod ? [prod, 'consulting agency'] : ['business consulting chartered accountant agency'],
      indirectQuery: 'coworking office corporate service firm',
      relatedQuery: 'tax consultant legal advisor financial planner',
    };
  }

  return {
    directPrimaryTypes: ['store', 'home_goods_store'],
    relatedTypes: ['shopping_mall', 'department_store'],
    directKeywords: prod ? [prod, 'local store'] : ['local retail business store'],
    indirectQuery: 'shopping mall market store',
    relatedQuery: 'local service provider shop',
  };
}

const EXCLUDED_NON_COMMERCIAL_TYPES = [
  'locality',
  'political',
  'sublocality',
  'postal_code',
  'country',
  'administrative_area_level_1',
  'administrative_area_level_2',
  'park',
  'atm',
  'parking',
  'bus_station',
  'train_station',
  'subway_station',
];

function formatPriceLevel(priceLevel?: google.maps.places.PriceLevel | string | null): string {
  switch (String(priceLevel || '')) {
    case 'FREE':
      return 'Free / Public';
    case 'INEXPENSIVE':
      return 'Budget (₹)';
    case 'MODERATE':
      return 'Mid-Range (₹₹)';
    case 'EXPENSIVE':
      return 'Premium (₹₹₹)';
    case 'VERY_EXPENSIVE':
      return 'Luxury (₹₹₹₹)';
    default:
      return 'Not publicly available';
  }
}

function classifyPlace(
  place: google.maps.places.Place,
  spec: CategoryQuerySpec,
  sourceBucket: 'direct' | 'indirect' | 'related',
  productsOrServices: string
): CompetitorClassification {
  const primary = (place.primaryType || '').toLowerCase();
  const types = (place.types || []).map((t) => t.toLowerCase());
  const displayName = (place.displayName || '').toLowerCase();

  if (
    primary === 'shopping_mall' ||
    primary === 'department_store' ||
    types.includes('shopping_mall') ||
    types.includes('department_store')
  ) {
    return 'indirect';
  }

  if (spec.directPrimaryTypes.includes(primary) || types.some((t) => spec.directPrimaryTypes.includes(t))) {
    return 'direct';
  }

  if (productsOrServices.trim().length > 2) {
    const tokens = productsOrServices
      .toLowerCase()
      .split(/[\s,;/]+/)
      .filter((w) => w.length > 3);
    if (tokens.some((tok) => displayName.includes(tok))) {
      return 'direct';
    }
  }

  if (spec.relatedTypes.includes(primary) || sourceBucket === 'related') {
    return 'related';
  }

  return sourceBucket;
}

function computeRelevance(params: {
  competitorType: CompetitorClassification;
  distanceKm: number | null;
  radiusMeters: number;
  rating: number | null;
  userRatingCount: number | null;
  hasWebsite: boolean;
  hasHours: boolean;
  matchesProductKeyword: boolean;
}): {
  score: number;
  breakdown: string;
  confidence: 'High' | 'Medium' | 'Low';
  confidenceReasoning: string;
} {
  const categoryFit =
    params.competitorType === 'direct'
      ? params.matchesProductKeyword
        ? 35
        : 31
      : params.competitorType === 'indirect'
        ? 22
        : 17;

  const radiusKm = Math.max(0.5, params.radiusMeters / 1000);
  const proximity =
    params.distanceKm === null
      ? 12
      : params.distanceKm <= radiusKm * 0.35
        ? 25
        : params.distanceKm <= radiusKm * 0.7
          ? 21
          : params.distanceKm <= radiusKm
            ? 16
            : 9;

  const segmentOverlap =
    params.competitorType === 'direct' ? 19 : params.competitorType === 'indirect' ? 14 : 11;

  const evidenceSignals =
    (params.rating !== null ? 7 : 0) +
    (params.userRatingCount !== null && params.userRatingCount >= 10 ? 5 : params.userRatingCount ? 2 : 0) +
    (params.hasWebsite ? 4 : 0) +
    (params.hasHours ? 4 : 0);

  const score = Math.min(98, Math.max(28, categoryFit + proximity + segmentOverlap + evidenceSignals));

  let confidence: 'High' | 'Medium' | 'Low' = 'Medium';
  let confidenceReasoning =
    'Verified Google Maps listing with basic address and category classification.';
  if (params.rating !== null && (params.userRatingCount ?? 0) >= 20 && (params.hasWebsite || params.hasHours)) {
    confidence = 'High';
    confidenceReasoning = `High public data completeness (${params.userRatingCount} Google user ratings, verified location${params.hasWebsite ? ', website listed' : ''}${params.hasHours ? ', operating hours' : ''}).`;
  } else if (params.rating === null && !params.hasWebsite && !params.hasHours) {
    confidence = 'Low';
    confidenceReasoning =
      'Minimal public profile details (no website, operating hours, or rating count currently listed).';
  }

  return {
    score,
    breakdown: `Category fit (${categoryFit}/35) · Proximity (${proximity}/25) · Overlap (${segmentOverlap}/20) · Public evidence (${evidenceSignals}/20)`,
    confidence,
    confidenceReasoning,
  };
}

export async function fetchAreaAutocomplete(
  placesLib: google.maps.PlacesLibrary | null,
  input: string
): Promise<AreaSuggestion[]> {
  if (!placesLib || input.trim().length < 2) return [];
  try {
    const res = await placesLib.AutocompleteSuggestion.fetchAutocompleteSuggestions({
      input: input.trim(),
    });
    return (res.suggestions || [])
      .map((s) => s.placePrediction)
      .filter((p): p is google.maps.places.PlacePrediction => Boolean(p && p.placeId))
      .slice(0, 6)
      .map((p) => ({
        placeId: p.placeId,
        mainText: p.mainText?.text || p.text?.text || '',
        secondaryText: p.secondaryText?.text || '',
        fullText: p.text?.text || '',
      }));
  } catch (err) {
    if (isQuotaError(err)) dispatchQuotaExceeded();
    return [];
  }
}

export async function resolvePlaceIdToArea(
  placesLib: google.maps.PlacesLibrary,
  placeId: string,
  selectionMode: SearchAreaConfig['selectionMode'],
  radiusMeters: number
): Promise<SearchAreaConfig | null> {
  try {
    const place = new placesLib.Place({ id: placeId });
    await place.fetchFields({
      fields: ['id', 'displayName', 'formattedAddress', 'shortFormattedAddress', 'location'],
    });
    if (!place.location) return null;
    const lat = place.location.lat();
    const lng = place.location.lng();
    const formattedAddress = place.formattedAddress || place.displayName || `${lat.toFixed(4)}, ${lng.toFixed(4)}`;
    const locality = place.shortFormattedAddress || place.displayName || formattedAddress;
    return {
      query: locality,
      formattedAddress,
      locality,
      lat,
      lng,
      radiusMeters,
      selectionMode,
    };
  } catch (err) {
    if (isQuotaError(err)) dispatchQuotaExceeded();
    return null;
  }
}

export async function resolveTextQueryToArea(
  placesLib: google.maps.PlacesLibrary | null,
  query: string,
  selectionMode: SearchAreaConfig['selectionMode'],
  radiusMeters: number
): Promise<SearchAreaConfig | null> {
  const clean = query.trim();
  if (!clean) return null;

  if (placesLib) {
    try {
      const { places } = await placesLib.Place.searchByText({
        textQuery: clean,
        fields: ['id', 'displayName', 'formattedAddress', 'shortFormattedAddress', 'location'],
        maxResultCount: 1,
      });
      const first = places?.[0];
      if (first?.location) {
        const lat = first.location.lat();
        const lng = first.location.lng();
        const formattedAddress = first.formattedAddress || first.displayName || clean;
        const locality = first.shortFormattedAddress || first.displayName || clean;
        return {
          query: clean,
          formattedAddress,
          locality,
          lat,
          lng,
          radiusMeters,
          selectionMode,
        };
      }
    } catch (err) {
      if (isQuotaError(err)) dispatchQuotaExceeded();
    }
  }

  // Fallback to backend geocoding endpoint
  try {
    const res = await fetch('/api/maps/geocode', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ address: clean }),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as {
      ok?: boolean;
      lat?: number;
      lng?: number;
      formattedAddress?: string;
      locality?: string;
    };
    if (data.ok && typeof data.lat === 'number' && typeof data.lng === 'number') {
      return {
        query: clean,
        formattedAddress: data.formattedAddress || clean,
        locality: data.locality || clean,
        lat: data.lat,
        lng: data.lng,
        radiusMeters,
        selectionMode,
      };
    }
  } catch {
    // ignore
  }
  return null;
}

export async function reverseGeocodeCoords(
  lat: number,
  lng: number,
  radiusMeters: number
): Promise<SearchAreaConfig> {
  try {
    const res = await fetch('/api/maps/reverse-geocode', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ lat, lng }),
    });
    if (res.ok) {
      const data = (await res.json()) as {
        ok?: boolean;
        formattedAddress?: string;
        locality?: string;
      };
      if (data.ok && data.formattedAddress) {
        return {
          query: data.locality || data.formattedAddress,
          formattedAddress: data.formattedAddress,
          locality: data.locality || data.formattedAddress,
          lat,
          lng,
          radiusMeters,
          selectionMode: 'map',
        };
      }
    }
  } catch {
    // fallback below
  }
  const fallback = `${lat.toFixed(4)}, ${lng.toFixed(4)}`;
  return {
    query: fallback,
    formattedAddress: fallback,
    locality: fallback,
    lat,
    lng,
    radiusMeters,
    selectionMode: 'map',
  };
}

export async function discoverAreaCompetitors(params: {
  placesLib: google.maps.PlacesLibrary;
  profile: BusinessProfile;
  area: SearchAreaConfig;
  productsOrServices: string;
  targetSegment: string;
  onStageUpdate?: (stage: number, label: string) => void;
}): Promise<CompetitorResearchState> {
  const { placesLib, profile, area, productsOrServices, targetSegment, onStageUpdate } = params;
  const step = (stageNum: number) => {
    const info = RESEARCH_STAGES.find((s) => s.stage === stageNum);
    onStageUpdate?.(stageNum, info?.label || '');
  };

  step(1);
  const spec = getCategoryQuerySpec(profile.category, productsOrServices);
  const center = { lat: area.lat, lng: area.lng };
  const radiusMeters = Math.max(250, Math.min(25000, area.radiusMeters || 2000));
  const radiusKm = radiusMeters / 1000;
  const researchedAt = new Date().toISOString();

  step(2);

  const searchFields = [
    'id',
    'displayName',
    'formattedAddress',
    'shortFormattedAddress',
    'location',
    'primaryType',
    'primaryTypeDisplayName',
    'types',
    'rating',
    'userRatingCount',
    'priceLevel',
    'websiteURI',
    'googleMapsURI',
    'regularOpeningHours',
    'businessStatus',
  ];

  step(3);

  interface RawCandidate {
    place: google.maps.places.Place;
    sourceBucket: 'direct' | 'indirect' | 'related';
    queryUsed: string;
  }

  const rawCandidates: RawCandidate[] = [];
  let encounteredQuotaError = false;
  let apiErrorMessage: string | null = null;

  const textQueryDirect = `${spec.directKeywords[0]} near ${area.locality}`;
  const textQueryIndirect = `${spec.indirectQuery} near ${area.locality}`;
  const textQueryRelated = `${spec.relatedQuery} near ${area.locality}`;

  const searchPromises: Array<Promise<void>> = [
    // 1. Text search for primary offerings in the selected area
    placesLib.Place.searchByText({
      textQuery: textQueryDirect,
      fields: searchFields,
      locationBias: { center, radius: Math.min(50000, radiusMeters) },
      maxResultCount: 15,
    })
      .then((res) => {
        for (const p of res.places || []) {
          rawCandidates.push({ place: p, sourceBucket: 'direct', queryUsed: textQueryDirect });
        }
      })
      .catch((err) => {
        if (isQuotaError(err)) {
          encounteredQuotaError = true;
          dispatchQuotaExceeded();
        } else {
          apiErrorMessage = err instanceof Error ? err.message : String(err);
        }
      }),

    // 2. Nearby search strictly restricted to radius circle for primary business types
    placesLib.Place.searchNearby({
      fields: searchFields,
      locationRestriction: { center, radius: Math.min(50000, radiusMeters) },
      includedPrimaryTypes: spec.directPrimaryTypes,
      maxResultCount: 15,
    })
      .then((res) => {
        for (const p of res.places || []) {
          rawCandidates.push({
            place: p,
            sourceBucket: 'direct',
            queryUsed: `Nearby ${spec.directPrimaryTypes.join(', ')}`,
          });
        }
      })
      .catch((err) => {
        if (isQuotaError(err)) {
          encounteredQuotaError = true;
          dispatchQuotaExceeded();
        }
      }),

    // 3. Indirect & anchor destinations inside/near area
    placesLib.Place.searchByText({
      textQuery: textQueryIndirect,
      fields: searchFields,
      locationBias: { center, radius: Math.min(50000, Math.max(radiusMeters, 3000)) },
      maxResultCount: 8,
    })
      .then((res) => {
        for (const p of res.places || []) {
          rawCandidates.push({ place: p, sourceBucket: 'indirect', queryUsed: textQueryIndirect });
        }
      })
      .catch((err) => {
        if (isQuotaError(err)) {
          encounteredQuotaError = true;
          dispatchQuotaExceeded();
        }
      }),

    // 4. Related alternatives
    placesLib.Place.searchByText({
      textQuery: textQueryRelated,
      fields: searchFields,
      locationBias: { center, radius: Math.min(50000, radiusMeters) },
      maxResultCount: 8,
    })
      .then((res) => {
        for (const p of res.places || []) {
          rawCandidates.push({ place: p, sourceBucket: 'related', queryUsed: textQueryRelated });
        }
      })
      .catch((err) => {
        if (isQuotaError(err)) {
          encounteredQuotaError = true;
          dispatchQuotaExceeded();
        }
      }),
  ];

  await Promise.all(searchPromises);

  if (encounteredQuotaError && rawCandidates.length === 0) {
    throw new Error(
      'Google Maps API demo quota limit reached for this session. Wait briefly or attach your own billing key.'
    );
  }
  if (apiErrorMessage && rawCandidates.length === 0) {
    throw new Error(`Google Places search could not complete: ${apiErrorMessage}`);
  }

  step(4);

  const ownerNorm = normalizeName(profile.businessName || '');
  const dedupedById: Record<string, RawCandidate & { distanceKm: number | null }> = {};
  const seenNames: Record<string, boolean> = {};

  for (const cand of rawCandidates) {
    const p = cand.place;
    const name = (p.displayName || '').trim();
    const norm = normalizeName(name);
    if (!name || !norm || (ownerNorm && norm === ownerNorm)) continue;
    if (p.businessStatus === 'CLOSED_PERMANENTLY') continue;

    const primaryType = (p.primaryType || '').toLowerCase();
    const types = (p.types || []).map((t) => t.toLowerCase());
    if (
      EXCLUDED_NON_COMMERCIAL_TYPES.includes(primaryType) &&
      !spec.directPrimaryTypes.includes(primaryType)
    ) {
      continue;
    }
    if (types.length > 0 && types.every((t) => EXCLUDED_NON_COMMERCIAL_TYPES.includes(t))) {
      continue;
    }

    const lat = p.location?.lat();
    const lng = p.location?.lng();
    const distanceKm =
      typeof lat === 'number' && typeof lng === 'number'
        ? haversineKm(area.lat, area.lng, lat, lng)
        : null;

    // Enforce selected radius filter (allowing small 10% buffer only for indirect malls on the boundary)
    const maxDist = cand.sourceBucket === 'indirect' ? radiusKm * 1.15 : radiusKm * 1.05;
    if (distanceKm !== null && distanceKm > maxDist) {
      continue;
    }

    const key = p.id || `${norm}-${lat?.toFixed(3) ?? '0'}`;
    if (dedupedById[key]) continue;
    if (seenNames[norm] && distanceKm !== null && distanceKm < 0.15) continue;

    dedupedById[key] = { ...cand, distanceKm };
    seenNames[norm] = true;
  }

  step(5);

  const productTokens = productsOrServices
    .toLowerCase()
    .split(/[\s,;/]+/)
    .filter((t) => t.length > 3);

  const scoredCandidates = Object.values(dedupedById)
    .map((item) => {
      const { place, sourceBucket, queryUsed, distanceKm } = item;
      const competitorType = classifyPlace(place, spec, sourceBucket, productsOrServices);
      const name = (place.displayName || '').trim();
      const matchesProductKeyword = productTokens.some((tok) => name.toLowerCase().includes(tok));
      const rating = typeof place.rating === 'number' ? Math.round(place.rating * 10) / 10 : null;
      const userRatingCount =
        typeof place.userRatingCount === 'number' ? place.userRatingCount : null;
      const hasWebsite = Boolean(place.websiteURI);
      const hasHours = Boolean(place.regularOpeningHours?.weekdayDescriptions?.length);
      const rel = computeRelevance({
        competitorType,
        distanceKm,
        radiusMeters,
        rating,
        userRatingCount,
        hasWebsite,
        hasHours,
        matchesProductKeyword,
      });

      return {
        place,
        competitorType,
        queryUsed,
        distanceKm,
        rating,
        userRatingCount,
        hasWebsite,
        hasHours,
        rel,
      };
    })
    .sort((a, b) => b.rel.score - a.rel.score);

  // Keep balanced coverage up to 16 peers inside radius
  const selectedDirect = scoredCandidates.filter((c) => c.competitorType === 'direct').slice(0, 9);
  const selectedIndirect = scoredCandidates.filter((c) => c.competitorType === 'indirect').slice(0, 4);
  const selectedRelated = scoredCandidates.filter((c) => c.competitorType === 'related').slice(0, 3);
  const selected = [...selectedDirect, ...selectedIndirect, ...selectedRelated].sort(
    (a, b) => b.rel.score - a.rel.score
  );

  step(6);

  // Fetch session-only verbatim Google reviews & reviewSummary ONLY for top 4 highest-relevance peers
  const sessionReviewsByPlaceId: Record<string, SessionGoogleReviewItem[]> = {};
  const sessionSummaryByPlaceId: Record<string, SessionGoogleReviewSummary | null> = {};
  const reviewsUriByPlaceId: Record<string, string | null> = {};

  await Promise.all(
    selected.slice(0, 4).map(async ({ place }) => {
      if (!place.id) return;
      try {
        await place.fetchFields({ fields: ['reviews', 'reviewSummary', 'googleMapsLinks'] });
        const rawReviews = Array.isArray(place.reviews) ? place.reviews : [];
        sessionReviewsByPlaceId[place.id] = rawReviews.slice(0, 5).map((r) => ({
          authorName: r.authorAttribution?.displayName || 'Google Maps User',
          authorUri: r.authorAttribution?.uri || null,
          authorPhotoUri: r.authorAttribution?.photoURI || null,
          rating: typeof r.rating === 'number' ? r.rating : 0,
          relativeTime: r.relativePublishTimeDescription || '',
          text: r.text || r.originalText || '',
          reviewUri: r.googleMapsURI || null,
        }));

        if (place.reviewSummary && place.reviewSummary.text) {
          sessionSummaryByPlaceId[place.id] = {
            text: place.reviewSummary.text,
            disclosureText:
              place.reviewSummary.disclosureText || 'Summarized by Google AI from user reviews',
            reviewsUri: place.reviewSummary.reviewsURI || null,
            flagContentUri: place.reviewSummary.flagContentURI || null,
          };
        }
        reviewsUriByPlaceId[place.id] =
          place.googleMapsLinks?.reviewsURI || place.reviewSummary?.reviewsURI || place.googleMapsURI || null;
      } catch {
        // Optional atmosphere fields may be unavailable in some regions/tiers; continue gracefully
      }
    })
  );

  step(7);

  // Build strict non-review metadata payload for strategic synthesis (NEVER send Google review text or reviewSummary to Gemini/backend)
  const nonReviewSynthesisInput = selected.map((item) => ({
    name: item.place.displayName || 'Local Business',
    competitorType: item.competitorType,
    category: item.place.primaryTypeDisplayName || (item.place.primaryType || profile.category).replace(/_/g, ' '),
    location: item.place.shortFormattedAddress || item.place.formattedAddress || area.locality,
    distanceKm: item.distanceKm,
    publicRating: item.rating,
    reviewCount: item.userRatingCount,
    pricePositioning: formatPriceLevel(item.place.priceLevel),
    hasWebsite: item.hasWebsite,
    openingHours: item.place.regularOpeningHours?.weekdayDescriptions?.[0] || null,
  }));

  let synthesizedOverview = '';
  let synthesizedNeeds: string[] = [];
  const annotationsByName: Record<
    string,
    {
      apparentPositioning?: string;
      strengths?: string[];
      weaknessesOrGaps?: string[];
      whyRelevant?: string;
      competitiveActionPlan?: CompetitiveActionPlan;
    }
  > = {};

  if (nonReviewSynthesisInput.length > 0) {
    try {
      const headers = await getAuthBearerHeaders();
      const resp = await fetch('/api/research/synthesize', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          businessName: profile.businessName,
          category: profile.category,
          areaLabel: area.locality,
          radiusKm,
          productsOrServices: productsOrServices || profile.industry || profile.category,
          targetSegment: targetSegment || profile.targetCustomerCategory,
          places: nonReviewSynthesisInput,
        }),
      });
      if (resp.ok) {
        const json = (await resp.json()) as {
          marketOverview?: string;
          underservedNeeds?: string[];
          annotations?: Array<{
            name: string;
            apparentPositioning?: string;
            strengths?: string[];
            weaknessesOrGaps?: string[];
            whyRelevant?: string;
            competitiveActionPlan?: CompetitiveActionPlan;
          }>;
        };
        if (typeof json.marketOverview === 'string') synthesizedOverview = json.marketOverview;
        if (Array.isArray(json.underservedNeeds)) {
          synthesizedNeeds = json.underservedNeeds.filter((s) => typeof s === 'string');
        }
        for (const a of json.annotations || []) {
          if (a?.name) {
            annotationsByName[normalizeName(a.name)] = a;
          }
        }
      }
    } catch {
      // Deterministic fallbacks below handle synthesis failure gracefully
    }
  }

  step(8);

  const sourceRefs: CompetitorResearchState['sources'] = [];
  const competitors: DiscoveredCompetitor[] = selected.map((item, idx) => {
    const p = item.place;
    const name = (p.displayName || 'Local Business').trim();
    const norm = normalizeName(name);
    const ann = annotationsByName[norm];
    const lat = p.location?.lat() ?? null;
    const lng = p.location?.lng() ?? null;
    const address = p.shortFormattedAddress || p.formattedAddress || area.locality;
    const catLabel =
      p.primaryTypeDisplayName || (p.primaryType || profile.category).replace(/_/g, ' ');
    const hoursText = p.regularOpeningHours?.weekdayDescriptions
      ? p.regularOpeningHours.weekdayDescriptions.slice(0, 2).join(' | ')
      : null;
    const mapsUrl =
      p.googleMapsURI ||
      (p.id ? `https://www.google.com/maps/place/?q=place_id:${p.id}` : `https://www.google.com/maps/search/${encodeURIComponent(`${name} ${address}`)}`);

    const defaultStrengths: string[] = [
      item.distanceKm !== null
        ? `Located ${item.distanceKm} km from ${area.locality} inside your ${radiusKm} km radius`
        : `Operating inside ${area.locality}`,
      ...(item.rating !== null && item.userRatingCount !== null
        ? [`Public Google rating of ${item.rating}★ across ${item.userRatingCount} customer ratings`]
        : item.rating !== null
          ? [`Public Google rating of ${item.rating}★`]
          : []),
      ...(item.hasWebsite ? ['Active public website linked on Google Maps profile'] : []),
      ...(hoursText ? [`Published operating hours (${hoursText})`] : []),
    ];

    const defaultGaps: string[] = [
      ...(!item.hasWebsite
        ? ['No website listed on Google Maps (opportunity to capture online pre-visit discovery)']
        : []),
      ...(item.userRatingCount !== null && item.userRatingCount < 25
        ? ['Moderate review volume indicates scope to out-rank via consistent genuine customer feedback']
        : []),
      ...(item.rating !== null && item.rating < 4.1
        ? [`Public rating of ${item.rating}★ suggests service consistency gaps you can outperform`]
        : []),
      ...(item.hasWebsite && (item.rating ?? 5) >= 4.1
        ? ['Broad category positioning leaves room for niche specialization and personalized repeat retention']
        : []),
    ];

    const defaultPlan: CompetitiveActionPlan = {
      whatTheyDoWell:
        defaultStrengths[0] || `Established local presence in ${area.locality}`,
      publicEvidence: `${catLabel}${item.rating !== null ? ` · ${item.rating}★ (${item.userRatingCount ?? 0} reviews)` : ''}${item.hasWebsite ? ' · Website listed' : ' · No website listed'}`,
      differentiationOpportunity: !item.hasWebsite
        ? 'Win pre-visit searchers with a complete Google Business Profile, WhatsApp catalog, and transparent pricing.'
        : 'Differentiate through faster local service, curated assortment, and proactive repeat-buyer follow-up.',
      action: !item.hasWebsite
        ? `Publish transparent prices and local pickup/delivery on your Google Business Profile and WhatsApp Business to capture searchers near ${address}.`
        : `Offer a specialized bundle or loyalty perk tailored to ${targetSegment || profile.targetCustomerCategory} within ${item.distanceKm ?? radiusKm} km.`,
      estimatedCostInr: !item.hasWebsite ? '₹500 – ₹1,500' : '₹1,500 – ₹4,000',
      timeline: '14–30 days',
      kpi: 'Direction clicks, local calls & repeat customer visits',
    };

    sourceRefs.push({
      sourceName: `Google Maps Places API (New): ${name}`,
      sourceUrl: mapsUrl,
      dateAccessed: researchedAt,
      summary: `${item.competitorType.toUpperCase()} · ${catLabel}${item.distanceKm !== null ? ` · ${item.distanceKm} km` : ''}${item.rating !== null ? ` · ${item.rating}★ (${item.userRatingCount ?? 0})` : ''}`,
      confidence: item.rel.confidence,
    });

    return {
      id: p.id ? `gplace-${p.id.slice(0, 16)}-${idx + 1}` : `gplace-${norm.slice(0, 14)}-${idx + 1}`,
      placeId: p.id || null,
      name,
      competitorType: item.competitorType,
      location: address,
      lat,
      lng,
      distanceKm: item.distanceKm,
      category: catLabel,
      primaryType: p.primaryType || null,
      types: p.types || [],
      websiteUrl: p.websiteURI || null,
      googleMapsUri: mapsUrl,
      googleReviewsUri: (p.id && reviewsUriByPlaceId[p.id]) || mapsUrl,
      businessStatus: p.businessStatus || null,
      publicRating: item.rating,
      reviewCount: item.userRatingCount,
      openingHours: hoursText,
      pricePositioning: formatPriceLevel(p.priceLevel),
      mainOfferings: `${catLabel} listed on Google Maps${item.hasWebsite ? ' (Website active)' : ''}`,
      apparentPositioning:
        ann?.apparentPositioning?.trim() ||
        (item.competitorType === 'indirect'
          ? 'Multi-category destination / indirect alternative competing for local footfall'
          : item.competitorType === 'related'
            ? 'Adjacent category operator overlapping with local buyer needs'
            : `Direct ${catLabel.toLowerCase()} peer serving ${area.locality}`),
      onlineVisibility:
        item.hasWebsite && (item.userRatingCount ?? 0) >= 30
          ? 'Strong Maps + Website Presence'
          : item.hasWebsite
            ? 'Website & Maps Listed'
            : (item.userRatingCount ?? 0) >= 15
              ? 'Active Maps Profile (No Website)'
              : 'Basic Maps Listing',
      searchQueryMatched: item.queryUsed,
      strengths: ann?.strengths?.length ? ann.strengths : defaultStrengths,
      weaknessesOrGaps: ann?.weaknessesOrGaps?.length ? ann.weaknessesOrGaps : defaultGaps,
      positiveReviewThemes: [],
      negativeReviewThemes: [],
      whyRelevant:
        ann?.whyRelevant?.trim() ||
        `${item.competitorType === 'direct' ? 'Direct' : item.competitorType === 'indirect' ? 'Indirect' : 'Related'} peer within ${item.distanceKm ?? radiusKm} km for customers searching ${productsOrServices || profile.category}.`,
      relevanceScore: item.rel.score,
      relevanceBreakdown: item.rel.breakdown,
      confidence: item.rel.confidence,
      confidenceReasoning: item.rel.confidenceReasoning,
      sources: [
        {
          sourceName: 'Google Maps Places API (New)',
          sourceUrl: mapsUrl,
          dateAccessed: researchedAt,
          supportingInfo: `Public Google Maps listing (${catLabel})${item.rating !== null ? ` · ${item.rating}★ (${item.userRatingCount ?? 0} reviews)` : ''}`,
          confidence: item.rel.confidence,
        },
        ...(p.websiteURI
          ? [
              {
                sourceName: 'Official Listed Website',
                sourceUrl: p.websiteURI,
                dateAccessed: researchedAt,
                supportingInfo: `Website URI published on ${name}'s listing`,
                confidence: 'High' as const,
              },
            ]
          : []),
      ],
      competitiveActionPlan: ann?.competitiveActionPlan || defaultPlan,
      sessionGoogleReviews: (p.id && sessionReviewsByPlaceId[p.id]) || [],
      sessionReviewSummary: (p.id && sessionSummaryByPlaceId[p.id]) || null,
      lastResearchedAt: researchedAt,
    };
  });

  const directCount = competitors.filter((c) => c.competitorType === 'direct').length;
  const indirectCount = competitors.filter((c) => c.competitorType === 'indirect').length;
  const relatedCount = competitors.filter((c) => c.competitorType === 'related').length;

  const connected = competitors.length > 0;

  return {
    connected,
    isDemoMode: false,
    stageCompleted: 8,
    searchArea: area,
    providerSummary: connected
      ? 'Google Maps Platform Places API (New) · Verified Local Discovery'
      : 'Google Maps Places API (New) — Zero Matches in Radius',
    statusMessage: connected
      ? `Discovered ${competitors.length} relevant businesses within ${radiusKm} km of ${area.locality} (${directCount} direct, ${indirectCount} indirect, ${relatedCount} related).`
      : `No commercial competitors matched inside ${radiusKm} km of ${area.locality}. Try expanding the search radius or broadening your product keywords.`,
    marketOverview:
      synthesizedOverview ||
      (connected
        ? `Within a ${radiusKm} km radius of ${area.locality}, LocalBiz AI discovered ${directCount} direct competitors, ${indirectCount} indirect alternatives, and ${relatedCount} related businesses serving overlapping buyers.`
        : ''),
    underservedNeeds:
      synthesizedNeeds.length > 0
        ? synthesizedNeeds
        : connected
          ? [
              `Transparent digital storefront & instant inquiry (several nearby listings in ${area.locality} do not list a public website)`,
              `Consistent customer service & niche curation tailored to ${targetSegment || profile.targetCustomerCategory}`,
            ]
          : [],
    researchedAt,
    cached: false,
    competitors,
    sources: sourceRefs.slice(0, 16),
    fallbackLinks: [
      {
        label: `Explore ${profile.category} near ${area.locality} on Google Maps`,
        url: `https://www.google.com/maps/search/${encodeURIComponent(`${productsOrServices || profile.category} near ${area.locality}`)}/@${area.lat},${area.lng},15z`,
      },
    ],
    researchLimitations: [
      'Private competitor financials (monthly revenue, profit margins, rent, and advertising spend) are never publicly disclosed and are never fabricated.',
      'Google Maps public ratings reflect customer review counts rather than sales volume; a 4.7★ score with 8 reviews differs materially in sample size from 4.3★ with 400 reviews.',
      'Session Google review snippets and review summaries are displayed verbatim with Google attribution for live viewing only and are never saved permanently or sent to external AI models.',
      'Relevance Score (0–100) is a deterministic rule-based weighted score across category fit, distance within radius, overlap, and public profile completeness.',
    ],
    independentReviewAnalysis: profile.discoveredResearch?.independentReviewAnalysis ?? null,
  };
}
