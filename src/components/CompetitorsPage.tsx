import React, { useEffect, useMemo, useState } from 'react';
import { useMapsLibrary } from '@vis.gl/react-google-maps';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
  ZAxis,
} from 'recharts';
import {
  AlertCircle,
  BarChart3,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Compass,
  ExternalLink,
  Eye,
  Globe,
  Grid3X3,
  Info,
  Layers,
  Loader2,
  Map as MapIcon,
  MapPin,
  MessageSquareQuote,
  Navigation,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
  Store,
  Target,
  Trash2,
} from 'lucide-react';
import {
  BUSINESS_CATEGORIES,
  DEMO_COMPETITORS,
  MARKETING_CHANNEL_OPTIONS,
} from '../data/demoBusiness';
import { buildCompetitorDensityGrid } from '../engine/localVisibilityGridEngine';
import {
  buildOfflineMarketIntelligenceReport,
  recomputeOfflineReportWithSurveys,
  ServerOsmAreaPayload,
} from '../engine/offlineMarketEngine';
import {
  AreaSuggestion,
  RESEARCH_STAGES,
  discoverAreaCompetitors,
  fetchAreaAutocomplete,
  resolvePlaceIdToArea,
  resolveTextQueryToArea,
  reverseGeocodeCoords,
} from '../services/googleLocalMarketService';
import {
  AnalysisResult,
  BusinessCategory,
  BusinessProfile,
  CompetitorClassification,
  CompetitorEntry,
  CompetitorResearchState,
  CompetitorSynthesis,
  DiscoveredCompetitor,
  FieldSurveyObservation,
  LocalVisibilityGridCell,
  LocalVisibilityGridSnapshot,
  MarketingChannel,
  SearchAreaConfig,
} from '../types/business';
import { useAuth } from '../contexts/AuthContext';
import { getAuthBearerHeaders } from '../firebase';
import {
  deleteFieldSurveyFromFirestore,
  loadFieldSurveys,
  saveFieldSurveyToFirestore,
  trackProductEvent,
} from '../services/firestoreSaasService';
import { GoogleCompetitorMap } from './GoogleCompetitorMap';
import { OfflineMarketPanel } from './OfflineMarketPanel';
import { CompetitorPositioningGraphic } from './graphics/LocalBizVisuals';

interface CompetitorsPageProps {
  profile: BusinessProfile;
  analysis: AnalysisResult;
  synthesis: CompetitorSynthesis;
  mapsApiKey: string;
  isResearching?: boolean;
  onRunResearch?: (forceRefresh?: boolean) => void;
  onSaveResearchState: (research: CompetitorResearchState, updatedProfilePatch?: Partial<BusinessProfile>) => void;
  onUpdateCompetitors: (competitors: CompetitorEntry[]) => void;
}

type ModuleTab =
  | 'area'
  | 'discovery'
  | 'map'
  | 'offline'
  | 'grid'
  | 'profiles'
  | 'reviews'
  | 'gaps'
  | 'analytics'
  | 'actions';

const RADIUS_PRESETS: Array<{ label: string; meters: number }> = [
  { label: '500 m', meters: 500 },
  { label: '1 km', meters: 1000 },
  { label: '2 km', meters: 2000 },
  { label: '3 km', meters: 3000 },
  { label: '5 km', meters: 5000 },
  { label: '10 km', meters: 10000 },
];

const DEMO_AREA_COMPETITORS: DiscoveredCompetitor[] = [
  {
    id: 'demo-comp-1',
    placeId: 'demo-place-1',
    name: 'Vashi Style Hub (Demo Example)',
    competitorType: 'direct',
    location: 'Sector 17, Vashi, Navi Mumbai',
    lat: 19.0706,
    lng: 72.9998,
    distanceKm: 0.4,
    category: 'Clothing Store',
    websiteUrl: 'https://example.com',
    googleMapsUri: 'https://www.google.com/maps/search/?api=1&query=Sector+17+Vashi+Navi+Mumbai',
    publicRating: 4.4,
    reviewCount: 185,
    openingHours: '10:30 AM – 9:30 PM',
    pricePositioning: 'Mid-Range (₹₹)',
    mainOfferings: 'Men’s & women’s casual wear, seasonal collections',
    apparentPositioning: 'Established high-street casual apparel retailer in Sector 17',
    onlineVisibility: 'Strong Maps + Website Presence',
    searchQueryMatched: 'casual clothing store near Sector 17, Vashi',
    strengths: [
      '0.4 km walk-in proximity along main Sector 17 market corridor',
      '4.4★ rating supported by 185 Google user reviews',
      'Active website listed for catalog discovery',
    ],
    weaknessesOrGaps: [
      'Standardized sizing with limited custom alteration speed',
      'Higher retail markup compared to neighborhood curated boutiques',
    ],
    positiveReviewThemes: [],
    negativeReviewThemes: [],
    whyRelevant: 'Direct casual apparel competitor targeting the exact same Sector 17 shoppers.',
    relevanceScore: 91,
    relevanceBreakdown: 'Category fit (35/35) · Proximity (25/25) · Overlap (19/20) · Public evidence (12/20)',
    confidence: 'High',
    confidenceReasoning: 'Demonstrates high public completeness (rating, 185 reviews, website, hours).',
    sources: [
      {
        sourceName: 'Demonstration Mode Placeholder (Fictional Example)',
        sourceUrl: 'https://www.google.com/maps',
        dateAccessed: new Date().toISOString(),
        supportingInfo: 'Illustrative demo record — switch to Live Research Mode for real Google Maps places.',
        confidence: 'Medium',
      },
    ],
    competitiveActionPlan: {
      whatTheyDoWell: 'Strong footfall location and 185+ public ratings',
      publicEvidence: 'Clothing Store · 0.4 km · 4.4★ (185 reviews) · Website listed',
      differentiationOpportunity: 'Offer same-day minor tailoring & WhatsApp size confirmation before store visits.',
      action: 'Add a "Same-Day Fit & Curated Combo" highlight on your Google Business Profile.',
      estimatedCostInr: '₹1,000 – ₹2,000',
      timeline: '14 days',
      kpi: 'Direction requests & combo orders per week',
    },
    lastResearchedAt: new Date().toISOString(),
  },
  {
    id: 'demo-comp-2',
    placeId: 'demo-place-2',
    name: 'Inorbit Mall Apparel Wing (Demo Example)',
    competitorType: 'indirect',
    location: 'Palm Beach Rd, Sector 30A, Vashi',
    lat: 19.0653,
    lng: 73.0011,
    distanceKm: 1.1,
    category: 'Shopping Mall',
    websiteUrl: 'https://example.com',
    googleMapsUri: 'https://www.google.com/maps/search/?api=1&query=Vashi+Navi+Mumbai',
    publicRating: 4.5,
    reviewCount: 4200,
    openingHours: '11:00 AM – 10:00 PM',
    pricePositioning: 'Mid-Range to Premium (₹₹–₹₹₹)',
    mainOfferings: 'Multi-brand mall anchor stores & lifestyle retail',
    apparentPositioning: 'Weekend destination shopping capturing broad family footfall',
    onlineVisibility: 'Strong Maps + Website Presence',
    searchQueryMatched: 'shopping mall department store near Vashi',
    strengths: [
      'Large parking & weekend family destination footfall',
      'High review volume across multi-brand outlets',
    ],
    weaknessesOrGaps: [
      'Slower weekend checkout & higher price points than standalone Sector 17 stores',
      'Less personalized styling or quick weekday neighborhood pickup',
    ],
    positiveReviewThemes: [],
    negativeReviewThemes: [],
    whyRelevant: 'Indirect destination alternative competing for weekend casual clothing budgets.',
    relevanceScore: 76,
    relevanceBreakdown: 'Category fit (22/35) · Proximity (21/25) · Overlap (14/20) · Public evidence (19/20)',
    confidence: 'High',
    confidenceReasoning: 'Major regional landmark with full public metadata.',
    sources: [
      {
        sourceName: 'Demonstration Mode Placeholder (Fictional Example)',
        sourceUrl: 'https://www.google.com/maps',
        dateAccessed: new Date().toISOString(),
        supportingInfo: 'Illustrative demo record only.',
        confidence: 'Medium',
      },
    ],
    competitiveActionPlan: {
      whatTheyDoWell: 'Captures weekend destination traffic',
      publicEvidence: 'Shopping Mall · 1.1 km · 4.5★ (4,200 reviews)',
      differentiationOpportunity: 'Win weekday convenience shoppers who want curated casual wear in 10 minutes without mall parking fees.',
      action: 'Promote "10-Minute Express Fitting & Free Local Delivery" to office/college buyers nearby.',
      estimatedCostInr: '₹500 – ₹1,500',
      timeline: '14–30 days',
      kpi: 'Weekday walk-in & WhatsApp order conversion',
    },
    lastResearchedAt: new Date().toISOString(),
  },
  {
    id: 'demo-comp-3',
    placeId: 'demo-place-3',
    name: 'TrendFit Custom Tailors & Menswear (Demo Example)',
    competitorType: 'related',
    location: 'Sector 17, Vashi, Navi Mumbai',
    lat: 19.0725,
    lng: 72.9972,
    distanceKm: 0.7,
    category: 'Tailor & Apparel',
    websiteUrl: null,
    googleMapsUri: 'https://www.google.com/maps/search/?api=1&query=Sector+17+Vashi',
    publicRating: 4.1,
    reviewCount: 24,
    openingHours: '10:00 AM – 8:30 PM',
    pricePositioning: 'Budget to Mid-Range (₹)',
    mainOfferings: 'Custom fitting, casual shirts, formal alterations',
    apparentPositioning: 'Specialized neighborhood fit & tailoring operator',
    onlineVisibility: 'Active Maps Profile (No Website)',
    searchQueryMatched: 'tailor fashion store near Sector 17, Vashi',
    strengths: ['Personal fit customization and repeat neighborhood regulars'],
    weaknessesOrGaps: ['No website URI listed and only 24 reviews for online search visibility'],
    positiveReviewThemes: [],
    negativeReviewThemes: [],
    whyRelevant: 'Related apparel operator capturing fit-conscious buyers within 1 km.',
    relevanceScore: 68,
    relevanceBreakdown: 'Category fit (17/35) · Proximity (25/25) · Overlap (11/20) · Public evidence (15/20)',
    confidence: 'Medium',
    confidenceReasoning: 'Verified listing without website or extended catalog metadata.',
    sources: [
      {
        sourceName: 'Demonstration Mode Placeholder (Fictional Example)',
        sourceUrl: 'https://www.google.com/maps',
        dateAccessed: new Date().toISOString(),
        supportingInfo: 'Illustrative demo record only.',
        confidence: 'Medium',
      },
    ],
    competitiveActionPlan: {
      whatTheyDoWell: 'Loyal neighborhood repeat base',
      publicEvidence: 'Tailor · 0.7 km · 4.1★ (24 reviews) · No website',
      differentiationOpportunity: 'Outperform on digital discovery and ready-to-wear weekend bundles.',
      action: 'Publish weekly new-arrival photos on Google Business Profile and invite happy buyers to leave honest reviews.',
      estimatedCostInr: '₹0 – ₹1,000',
      timeline: '7–21 days',
      kpi: 'Verified Google review growth & profile views',
    },
    lastResearchedAt: new Date().toISOString(),
  },
];

const PlacesLibraryBridge: React.FC<{
  onReady: (lib: google.maps.PlacesLibrary | null) => void;
}> = ({ onReady }) => {
  const placesLib = useMapsLibrary('places');
  React.useEffect(() => {
    onReady(placesLib ?? null);
  }, [placesLib, onReady]);
  return null;
};

function safeHref(url: string | null | undefined): string | null {
  if (!url) return null;
  try {
    const parsed = new URL(url);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

export const CompetitorsPage: React.FC<CompetitorsPageProps> = ({
  profile,
  analysis,
  synthesis,
  mapsApiKey,
  isResearching = false,
  onSaveResearchState,
  onUpdateCompetitors,
}) => {
  const { user, plan, recordResearchScanUsage } = useAuth();
  const research = profile.discoveredResearch ?? null;
  const discoveredList = research?.competitors ?? [];

  const [activeTab, setActiveTab] = useState<ModuleTab>(
    discoveredList.length > 0 ? 'map' : 'area'
  );
  const [placesLib, setPlacesLib] = useState<google.maps.PlacesLibrary | null>(null);

  // Area Selection State (Mode 1: Locality, Mode 2: Address, Mode 3: Map Click)
  const [selectionMode, setSelectionMode] = useState<'locality' | 'address' | 'map'>(
    research?.searchArea?.selectionMode || 'locality'
  );
  const [categoryInput, setCategoryInput] = useState<BusinessCategory>(profile.category);
  const [productsInput, setProductsInput] = useState(
    profile.industry || profile.category
  );
  const [searchKeywordsInput, setSearchKeywordsInput] = useState(
    profile.searchKeywords || ''
  );
  const [segmentInput, setSegmentInput] = useState<string>(profile.targetCustomerCategory);
  const [gridSize, setGridSize] = useState<3 | 5>(3);
  const [selectedGridCell, setSelectedGridCell] = useState<LocalVisibilityGridCell | null>(null);
  const [areaQueryInput, setAreaQueryInput] = useState(
    research?.searchArea?.query || profile.location || ''
  );
  const [radiusMeters, setRadiusMeters] = useState<number>(
    research?.searchArea?.radiusMeters || profile.searchRadiusMeters || 2000
  );
  const [resolvedArea, setResolvedArea] = useState<SearchAreaConfig | null>(
    research?.searchArea ||
      (profile.locationCoords
        ? {
            query: profile.location,
            formattedAddress: profile.location,
            locality: profile.location,
            lat: profile.locationCoords.lat,
            lng: profile.locationCoords.lng,
            radiusMeters: profile.searchRadiusMeters || 2000,
            selectionMode: 'locality',
          }
        : null)
  );
  const [suggestions, setSuggestions] = useState<AreaSuggestion[]>([]);
  const [isResolvingArea, setIsResolvingArea] = useState(false);
  const [areaError, setAreaError] = useState<string | null>(null);

  // Live Discovery Progress & Mode
  const [liveProgressStage, setLiveProgressStage] = useState<number>(
    research?.stageCompleted || 0
  );
  const [liveProgressLabel, setLiveProgressLabel] = useState<string>('');
  const [runningDiscovery, setRunningDiscovery] = useState(false);
  const [discoveryError, setDiscoveryError] = useState<string | null>(null);

  // Map & Directory Filters
  const [selectedCompetitorId, setSelectedCompetitorId] = useState<string | null>(
    discoveredList[0]?.id ?? null
  );
  const [typeFilter, setTypeFilter] = useState<'all' | CompetitorClassification>('all');
  const [sortBy, setSortBy] = useState<'relevance' | 'distance' | 'rating' | 'reviews'>('relevance');
  const [directorySearch, setDirectorySearch] = useState('');
  const [expandedProfileIds, setExpandedProfileIds] = useState<Record<string, boolean>>({});

  // Independent Permitted Feedback Analyzer State
  const [feedbackSourceLabel, setFeedbackSourceLabel] = useState(
    'Owner Customer Survey / WhatsApp & Website Testimonials'
  );
  const [feedbackInputText, setFeedbackInputText] = useState(
    profile.ownerPermittedFeedback || ''
  );
  const [analyzingFeedback, setAnalyzingFeedback] = useState(false);
  const [feedbackError, setFeedbackError] = useState<string | null>(null);

  // Manual Competitor Notes Form State (preserved from 3.0)
  const [showManualForm, setShowManualForm] = useState(false);
  const [name, setName] = useState('');
  const [offerings, setOfferings] = useState('');
  const [priceRange, setPriceRange] = useState<'Budget' | 'Mid-Range' | 'Premium'>('Mid-Range');
  const [channels, setChannels] = useState<MarketingChannel[]>([]);
  const [strengths, setStrengths] = useState('');
  const [weaknesses, setWeaknesses] = useState('');
  const [manualError, setManualError] = useState('');

  // Offline Market Intelligence & Street Survey State
  const [surveys, setSurveys] = useState<FieldSurveyObservation[]>([]);
  const [isScanningOffline, setIsScanningOffline] = useState(false);
  const [offlineScanError, setOfflineScanError] = useState<string | null>(null);
  const [selectedActivityCellId, setSelectedActivityCellId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const localKey = `localbiz_ai_surveys_${profile.id}`;
    const readLocal = (): FieldSurveyObservation[] => {
      try {
        const raw = localStorage.getItem(localKey);
        const parsed = raw ? JSON.parse(raw) : [];
        return Array.isArray(parsed) ? parsed : [];
      } catch {
        return [];
      }
    };

    const loadSurveys = async () => {
      if (user && !profile.isDemo) {
        const cloud = await loadFieldSurveys(user.uid, profile.id);
        if (!active) return;
        const local = readLocal();
        const merged = cloud.length > 0 ? cloud : local;
        setSurveys(merged);
      } else {
        const local = readLocal();
        if (!active) return;
        setSurveys(local);
      }
    };

    void loadSurveys();
    return () => {
      active = false;
    };
  }, [user, profile.id, profile.isDemo]);

  const offlineReport = useMemo(() => {
    if (!research?.offlineIntelligence) return null;
    return recomputeOfflineReportWithSurveys(research.offlineIntelligence, surveys);
  }, [research?.offlineIntelligence, surveys]);

  const surveyedCellIds = useMemo(
    () =>
      Array.from(
        new Set(surveys.map((s) => s.cellId).filter((id): id is string => Boolean(id)))
      ),
    [surveys]
  );

  const persistSurveysLocal = (nextList: FieldSurveyObservation[]) => {
    try {
      localStorage.setItem(`localbiz_ai_surveys_${profile.id}`, JSON.stringify(nextList));
    } catch {
      // ignore storage errors
    }
  };

  const handleRunOfflineScan = async () => {
    setOfflineScanError(null);
    let areaToUse = resolvedArea;
    if (!areaToUse && areaQueryInput.trim()) {
      setIsResolvingArea(true);
      areaToUse = await resolveTextQueryToArea(
        placesLib,
        areaQueryInput,
        selectionMode,
        radiusMeters
      );
      setIsResolvingArea(false);
      if (areaToUse) setResolvedArea(areaToUse);
    }

    const center = areaToUse
      ? { lat: areaToUse.lat, lng: areaToUse.lng }
      : profile.locationCoords || { lat: 19.0709, lng: 72.9988 };
    const areaTitle =
      areaToUse?.locality || areaQueryInput.trim() || profile.location || 'Selected Area';

    setIsScanningOffline(true);
    try {
      const resp = await fetch('/api/market/offline-intelligence', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          lat: center.lat,
          lng: center.lng,
          radiusMeters,
          areaLabel: areaTitle,
        }),
      });
      const json = (await resp.json()) as ServerOsmAreaPayload & { error?: string };
      if (!resp.ok || !json.ok) {
        setOfflineScanError(json.error || 'Could not scan open geographic activity right now.');
        return;
      }

      const built = buildOfflineMarketIntelligenceReport({
        areaLabel: areaTitle,
        center,
        radiusMeters,
        category: categoryInput,
        onlinePeers: discoveredList,
        osmPayload: json,
        surveys,
      });

      const baseResearch: CompetitorResearchState = research ?? {
        connected: false,
        providerSummary: 'Offline Commercial Activity Scan',
        statusMessage: 'Independent OpenStreetMap commercial activity scan completed.',
        marketOverview: '',
        researchedAt: new Date().toISOString(),
        cached: false,
        competitors: discoveredList,
        sources: [],
        fallbackLinks: [],
        researchLimitations: [],
      };

      onSaveResearchState(
        {
          ...baseResearch,
          offlineIntelligence: built,
        },
        {
          locationCoords: center,
        }
      );

      void trackProductEvent('offline_market_scanned', 'competitors', {
        userId: user?.uid,
        category: categoryInput,
      });
    } catch {
      setOfflineScanError('Network error while scanning open geographic data.');
    } finally {
      setIsScanningOffline(false);
    }
  };

  const handleAddSurvey = (
    draft: Omit<FieldSurveyObservation, 'id' | 'businessId' | 'createdAt'>
  ) => {
    const newObs: FieldSurveyObservation = {
      ...draft,
      id: `surv-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      businessId: profile.id,
      ownerId: user?.uid,
      createdAt: new Date().toISOString(),
    };
    const next = [newObs, ...surveys];
    setSurveys(next);
    persistSurveysLocal(next);

    if (user && !profile.isDemo) {
      void saveFieldSurveyToFirestore(user.uid, profile.id, newObs);
    }

    if (research?.offlineIntelligence) {
      onSaveResearchState({
        ...research,
        offlineIntelligence: recomputeOfflineReportWithSurveys(research.offlineIntelligence, next),
      });
    }
  };

  const handleDeleteSurvey = (surveyId: string) => {
    const next = surveys.filter((s) => s.id !== surveyId);
    setSurveys(next);
    persistSurveysLocal(next);

    if (user && !profile.isDemo) {
      void deleteFieldSurveyFromFirestore(profile.id, surveyId);
    }

    if (research?.offlineIntelligence) {
      onSaveResearchState({
        ...research,
        offlineIntelligence: recomputeOfflineReportWithSurveys(research.offlineIntelligence, next),
      });
    }
  };

  const handleAreaTextChange = async (val: string) => {
    setAreaQueryInput(val);
    setAreaError(null);
    if (placesLib && selectionMode === 'locality' && val.trim().length >= 2) {
      const list = await fetchAreaAutocomplete(placesLib, val);
      setSuggestions(list);
    } else {
      setSuggestions([]);
    }
  };

  const handleSelectSuggestion = async (item: AreaSuggestion) => {
    if (!placesLib) return;
    setSuggestions([]);
    setIsResolvingArea(true);
    setAreaError(null);
    const resolved = await resolvePlaceIdToArea(placesLib, item.placeId, selectionMode, radiusMeters);
    setIsResolvingArea(false);
    if (resolved) {
      setResolvedArea(resolved);
      setAreaQueryInput(resolved.formattedAddress);
    } else {
      setAreaError('Could not resolve coordinates for that suggestion. Try typing city + locality.');
    }
  };

  const handleConfirmAddressOrLocality = async () => {
    if (!areaQueryInput.trim()) {
      setAreaError('Please enter a locality, landmark, or street address.');
      return;
    }
    setSuggestions([]);
    setIsResolvingArea(true);
    setAreaError(null);
    const area = await resolveTextQueryToArea(
      placesLib,
      areaQueryInput,
      selectionMode,
      radiusMeters
    );
    setIsResolvingArea(false);
    if (area) {
      setResolvedArea(area);
    } else {
      setAreaError('Location could not be resolved. Include the city or click directly on the map.');
    }
  };

  const handleMapClickPick = async (coords: { lat: number; lng: number }) => {
    if (selectionMode !== 'map' && activeTab !== 'area') return;
    setIsResolvingArea(true);
    setAreaError(null);
    const area = await reverseGeocodeCoords(coords.lat, coords.lng, radiusMeters);
    setIsResolvingArea(false);
    setResolvedArea(area);
    setAreaQueryInput(area.locality);
  };

  const handleRunLiveAreaDiscovery = async () => {
    setDiscoveryError(null);
    setAreaError(null);

    let areaToUse = resolvedArea;
    if (!areaToUse && areaQueryInput.trim()) {
      setIsResolvingArea(true);
      areaToUse = await resolveTextQueryToArea(
        placesLib,
        areaQueryInput,
        selectionMode,
        radiusMeters
      );
      setIsResolvingArea(false);
      if (areaToUse) setResolvedArea(areaToUse);
    }

    if (!areaToUse) {
      setAreaError('Please confirm a locality, street address, or map pin before running discovery.');
      setActiveTab('area');
      return;
    }

    const activeArea: SearchAreaConfig = {
      ...areaToUse,
      radiusMeters,
    };
    setResolvedArea(activeArea);

    if (!mapsApiKey || !placesLib) {
      setDiscoveryError(
        'Google Maps Places library is not active in this browser right now. Check your Maps key or activate Demonstration Mode below to preview the full interface.'
      );
      setActiveTab('discovery');
      return;
    }

    const quota = await recordResearchScanUsage();
    if (!quota.allowed) {
      setDiscoveryError(
        `Monthly live market scan limit reached on your ${plan.name} plan (${plan.entitlements.monthlyMarketScans}/month). Upgrade in Account Settings or use Demonstration Mode.`
      );
      setActiveTab('discovery');
      return;
    }

    setRunningDiscovery(true);
    setLiveProgressStage(1);
    setLiveProgressLabel(RESEARCH_STAGES[0].label);
    setActiveTab('discovery');

    try {
      const combinedProductsKeywords = [productsInput.trim(), searchKeywordsInput.trim()]
        .filter(Boolean)
        .join(', ');

      const result = await discoverAreaCompetitors({
        placesLib,
        profile: {
          ...profile,
          category: categoryInput,
          industry: productsInput,
          searchKeywords: searchKeywordsInput.trim(),
          location: activeArea.locality,
        },
        area: activeArea,
        productsOrServices: combinedProductsKeywords || categoryInput,
        targetSegment: segmentInput,
        onStageUpdate: (stage, label) => {
          setLiveProgressStage(stage);
          setLiveProgressLabel(label);
        },
      });

      onSaveResearchState(result, {
        category: categoryInput,
        industry: productsInput,
        searchKeywords: searchKeywordsInput.trim(),
        location: activeArea.locality,
        searchRadiusMeters: radiusMeters,
        locationCoords: { lat: activeArea.lat, lng: activeArea.lng },
      });

      void trackProductEvent('market_scan_completed', 'competitors', {
        userId: user?.uid,
        planId: plan.id,
        category: categoryInput,
      });

      if (result.competitors[0]) {
        setSelectedCompetitorId(result.competitors[0].id);
      }
      if (result.connected) {
        setActiveTab('map');
      }
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Live Google Places discovery failed. Please try again.';
      setDiscoveryError(msg);
    } finally {
      setRunningDiscovery(false);
    }
  };

  const handleActivateDemoMode = () => {
    const demoCenter: SearchAreaConfig = {
      query: 'Sector 17, Vashi, Navi Mumbai',
      formattedAddress: 'Sector 17, Vashi, Navi Mumbai, Maharashtra 400703',
      locality: 'Sector 17, Vashi, Navi Mumbai',
      lat: 19.0709,
      lng: 72.9988,
      radiusMeters: 2000,
      selectionMode: 'locality',
    };
    setResolvedArea(demoCenter);
    setAreaQueryInput(demoCenter.locality);
    setRadiusMeters(2000);
    setDiscoveryError(null);
    setLiveProgressStage(8);

    const demoState: CompetitorResearchState = {
      connected: true,
      isDemoMode: true,
      stageCompleted: 8,
      searchArea: demoCenter,
      providerSummary: 'Demonstration Mode (Fictional Illustrative Dataset — Not Live Google Data)',
      statusMessage:
        'Demonstration Mode active with 3 illustrative competitor examples in Sector 17, Vashi (2.0 km radius). Switch to Live Research Mode anytime for real Google Maps listings.',
      marketOverview:
        'Illustrative Demo Landscape: In Sector 17, Vashi (2 km radius), standalone retail peers compete alongside regional shopping mall destinations and specialty operators.',
      underservedNeeds: [
        'Demo Example: Same-day tailoring & instant WhatsApp size confirmation before walk-in visits',
        'Demo Example: Fast weekday local delivery without mall parking friction',
      ],
      researchedAt: new Date().toISOString(),
      cached: false,
      competitors: DEMO_AREA_COMPETITORS,
      sources: DEMO_AREA_COMPETITORS.flatMap((c) =>
        c.sources.map((s) => ({
          sourceName: `${c.name} — ${s.sourceName}`,
          sourceUrl: s.sourceUrl,
          dateAccessed: s.dateAccessed,
          summary: s.supportingInfo,
          confidence: s.confidence,
        }))
      ),
      fallbackLinks: [],
      researchLimitations: [
        'Demonstration Mode shows clearly labeled fictional illustrative examples only. Never confuse Demonstration Mode with Live Google Maps market research.',
      ],
      independentReviewAnalysis: research?.independentReviewAnalysis ?? null,
    };

    onSaveResearchState(demoState);
    setSelectedCompetitorId(DEMO_AREA_COMPETITORS[0].id);
    setActiveTab('map');
  };

  const handleAnalyzeIndependentFeedback = async () => {
    setFeedbackError(null);
    if (feedbackInputText.trim().length < 15) {
      setFeedbackError('Enter at least 15 characters of customer survey notes or permitted testimonials.');
      return;
    }
    setAnalyzingFeedback(true);
    try {
      const headers = await getAuthBearerHeaders();
      const res = await fetch('/api/review/independent-analysis', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          businessName: profile.businessName,
          category: categoryInput,
          sourceLabel: feedbackSourceLabel,
          feedbackText: feedbackInputText,
        }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        error?: string;
        sourceLabel?: string;
        feedbackCount?: number;
        positiveThemes?: string[];
        negativeThemes?: string[];
        summary?: string;
        analyzedAt?: string;
      };
      if (!res.ok || !json.ok) {
        setFeedbackError(json.error || 'Could not analyze feedback notes.');
        return;
      }

      const nextResearch: CompetitorResearchState = {
        ...(research || {
          connected: false,
          providerSummary: 'Not Connected',
          statusMessage: 'Independent customer feedback analyzed.',
          marketOverview: '',
          researchedAt: null,
          cached: false,
          competitors: [],
          sources: [],
          fallbackLinks: [],
          researchLimitations: [],
        }),
        independentReviewAnalysis: {
          sourceLabel: json.sourceLabel || feedbackSourceLabel,
          feedbackCount: json.feedbackCount || 1,
          positiveThemes: json.positiveThemes || [],
          negativeThemes: json.negativeThemes || [],
          summary: json.summary || '',
          analyzedAt: json.analyzedAt || new Date().toISOString(),
        },
      };

      onSaveResearchState(nextResearch, { ownerPermittedFeedback: feedbackInputText });
    } catch {
      setFeedbackError('Server request failed while analyzing feedback.');
    } finally {
      setAnalyzingFeedback(false);
    }
  };

  // Directory filtering & sorting
  const filteredDirectory = useMemo(() => {
    const q = directorySearch.trim().toLowerCase();
    return discoveredList
      .filter((c) => (typeFilter === 'all' ? true : c.competitorType === typeFilter))
      .filter((c) => {
        if (!q) return true;
        return (
          c.name.toLowerCase().includes(q) ||
          c.category.toLowerCase().includes(q) ||
          c.location.toLowerCase().includes(q) ||
          (c.searchQueryMatched || '').toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        if (sortBy === 'distance') return (a.distanceKm ?? 999) - (b.distanceKm ?? 999);
        if (sortBy === 'rating') return (b.publicRating ?? -1) - (a.publicRating ?? -1);
        if (sortBy === 'reviews') return (b.reviewCount ?? -1) - (a.reviewCount ?? -1);
        return b.relevanceScore - a.relevanceScore;
      });
  }, [discoveredList, typeFilter, directorySearch, sortBy]);

  // Analytics Datasets (7 Charts)
  const classificationMixData = useMemo(() => {
    const direct = discoveredList.filter((c) => c.competitorType === 'direct').length;
    const indirect = discoveredList.filter((c) => c.competitorType === 'indirect').length;
    const related = discoveredList.filter((c) => c.competitorType === 'related').length;
    return [
      { name: 'Direct', value: direct, color: '#EF4444' },
      { name: 'Indirect', value: indirect, color: '#38BDF8' },
      { name: 'Related', value: related, color: '#8E96A4' },
    ].filter((d) => d.value > 0);
  }, [discoveredList]);

  const distanceBandData = useMemo(() => {
    const bands = [
      { band: '0 – 0.5 km', count: 0 },
      { band: '0.5 – 1.5 km', count: 0 },
      { band: '1.5 – 3 km', count: 0 },
      { band: '3+ km', count: 0 },
    ];
    for (const c of discoveredList) {
      if (c.distanceKm === null) continue;
      if (c.distanceKm <= 0.5) bands[0].count += 1;
      else if (c.distanceKm <= 1.5) bands[1].count += 1;
      else if (c.distanceKm <= 3) bands[2].count += 1;
      else bands[3].count += 1;
    }
    return bands;
  }, [discoveredList]);

  const ratingChartData = useMemo(
    () =>
      discoveredList
        .filter((c) => c.publicRating !== null)
        .slice(0, 10)
        .map((c) => ({
          name: c.name.length > 15 ? `${c.name.slice(0, 14)}…` : c.name,
          fullName: c.name,
          rating: c.publicRating,
          reviewCount: c.reviewCount ?? 0,
        })),
    [discoveredList]
  );

  const reviewVolumeData = useMemo(
    () =>
      [...discoveredList]
        .filter((c) => c.reviewCount !== null)
        .sort((a, b) => (b.reviewCount ?? 0) - (a.reviewCount ?? 0))
        .slice(0, 10)
        .map((c) => ({
          name: c.name.length > 15 ? `${c.name.slice(0, 14)}…` : c.name,
          fullName: c.name,
          reviews: c.reviewCount ?? 0,
          rating: c.publicRating,
        })),
    [discoveredList]
  );

  const positioningScatterData = useMemo(
    () =>
      discoveredList
        .filter((c) => c.distanceKm !== null)
        .map((c) => ({
          name: c.name,
          distanceKm: c.distanceKm!,
          relevanceScore: c.relevanceScore,
          reviewCount: Math.max(15, Math.min(400, c.reviewCount ?? 20)),
          type: c.competitorType,
        })),
    [discoveredList]
  );

  const opportunityMatrixData = useMemo(
    () =>
      analysis.marketOpportunities.map((opp) => ({
        title: opp.title,
        category: opp.category,
        difficulty: opp.difficultyScore,
        impact: opp.impactScore,
      })),
    [analysis.marketOpportunities]
  );

  // Manual Notes handlers (3.0 preserved)
  const toggleChannel = (ch: MarketingChannel) => {
    if (ch === 'None') {
      setChannels(channels.includes('None') ? [] : ['None']);
      return;
    }
    const clean = channels.filter((c) => c !== 'None');
    setChannels(clean.includes(ch) ? clean.filter((c) => c !== ch) : [...clean, ch]);
  };

  const handleAddManualCompetitor = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setManualError('Please enter a competitor name.');
      return;
    }
    const next: CompetitorEntry = {
      id: `comp-${Date.now()}`,
      name: name.trim(),
      offerings: offerings.trim() || 'General products / services',
      priceRange,
      marketingChannels: channels.length > 0 ? channels : ['None'],
      strengths: strengths.trim() || 'Established local presence',
      weaknesses: weaknesses.trim() || 'Unclear differentiation',
      isHypothetical: false,
    };
    onUpdateCompetitors([...profile.competitors, next]);
    setName('');
    setOfferings('');
    setChannels([]);
    setStrengths('');
    setWeaknesses('');
    setManualError('');
    setShowManualForm(false);
  };

  const activeGridSnapshot = useMemo<LocalVisibilityGridSnapshot | null>(() => {
    const center = resolvedArea
      ? { lat: resolvedArea.lat, lng: resolvedArea.lng }
      : profile.locationCoords || null;
    if (!center) return null;
    return buildCompetitorDensityGrid({
      centerLat: center.lat,
      centerLng: center.lng,
      radiusMeters,
      areaLabel: resolvedArea?.locality || profile.location || 'Selected Area',
      searchKeywords: searchKeywordsInput.trim() || productsInput.trim() || categoryInput,
      gridSize,
      competitors: discoveredList,
    });
  }, [
    resolvedArea,
    profile.locationCoords,
    profile.location,
    radiusMeters,
    searchKeywordsInput,
    productsInput,
    categoryInput,
    gridSize,
    discoveredList,
  ]);

  const gridHistory = profile.visibilityGridHistory ?? [];
  const latestSavedGrid = gridHistory[0] ?? null;

  const handleSaveGridSnapshot = () => {
    if (!activeGridSnapshot) return;
    const baseResearch: CompetitorResearchState = research ?? {
      connected: false,
      providerSummary: 'Grid Snapshot',
      statusMessage: 'Saved geographical competitor-density snapshot.',
      marketOverview: '',
      researchedAt: new Date().toISOString(),
      cached: false,
      competitors: discoveredList,
      sources: [],
      fallbackLinks: [],
      researchLimitations: [],
    };
    const nextHistory = [activeGridSnapshot, ...gridHistory].slice(0, 12);
    onSaveResearchState(baseResearch, {
      searchKeywords: searchKeywordsInput.trim(),
      visibilityGridHistory: nextHistory,
    });
  };

  const TABS: Array<{ id: ModuleTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'area', label: '1. Select Area', icon: MapPin },
    { id: 'discovery', label: '2. Discovery', icon: Search },
    { id: 'map', label: '3. Map View', icon: MapIcon },
    { id: 'offline', label: '4. Offline & Activity', icon: Store },
    { id: 'grid', label: '5. Area Crowding', icon: Grid3X3 },
    { id: 'profiles', label: '6. Store Profiles', icon: Layers },
    { id: 'reviews', label: '7. Public Ratings', icon: MessageSquareQuote },
    { id: 'gaps', label: '8. Opportunities', icon: Compass },
    { id: 'analytics', label: '9. Market Charts', icon: BarChart3 },
    { id: 'actions', label: '10. Next Steps', icon: Target },
  ];

  const mapCenter = resolvedArea
    ? { lat: resolvedArea.lat, lng: resolvedArea.lng }
    : { lat: 19.076, lng: 72.8777 };

  const directCount = discoveredList.filter((c) => c.competitorType === 'direct').length;
  const indirectCount = discoveredList.filter((c) => c.competitorType === 'indirect').length;
  const relatedCount = discoveredList.filter((c) => c.competitorType === 'related').length;

  return (
    <div className="space-y-6">
      {mapsApiKey && <PlacesLibraryBridge onReady={setPlacesLib} />}

      {/* Hero Header & Live vs Demo Mode Banner */}
      <div className="bg-[#10131B] text-white rounded-[16px] elevation-2 border border-white/10 p-6 sm:p-7 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#13B8A6]">
              <Compass className="w-3.5 h-3.5" />
              <span>Explore My Market · Automatic Google Maps Discovery</span>
            </div>
            <h2 className="font-editorial font-normal text-2xl sm:text-3xl tracking-tight text-white">
              Find Nearby Competitors Around Your Store
            </h2>
            <p className="text-sm text-slate-300 max-w-3xl">
              Enter your street or neighborhood and pick a search radius (500 m to 10 km). We find
              nearby direct and indirect stores automatically so you can spot gaps to win more buyers.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <CompetitorPositioningGraphic
              peerCount={discoveredList.length}
              directCount={directCount}
              radiusKm={
                radiusMeters >= 1000
                  ? `${(radiusMeters / 1000).toFixed(1)} km`
                  : `${radiusMeters} m`
              }
              className="w-52 hidden xl:block shrink-0"
            />
            <button
              type="button"
              onClick={handleRunLiveAreaDiscovery}
              disabled={runningDiscovery || isResearching}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-bold text-[#10131B] bg-[#13B8A6] hover:bg-[#22d3be] disabled:opacity-60 rounded-[10px] transition-colors cursor-pointer"
            >
              {runningDiscovery ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Finding Competitors...</span>
                </>
              ) : (
                <>
                  <RefreshCw className="w-4 h-4" />
                  <span>Find Nearby Competitors</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleActivateDemoMode}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-semibold rounded-[10px] border transition-colors cursor-pointer ${
                research?.isDemoMode
                  ? 'bg-amber-400/20 border-amber-400/60 text-amber-200'
                  : 'bg-white/10 border-white/15 text-slate-200 hover:bg-white/20'
              }`}
            >
              <Eye className="w-3.5 h-3.5" />
              <span>{research?.isDemoMode ? 'Demo Mode Active' : 'View Demo Example'}</span>
            </button>
          </div>
        </div>

        {/* Mode & Summary Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 pt-2 border-t border-white/10 text-xs">
          <div className="bg-white/5 rounded-[16px] p-3">
            <div className="text-slate-400">Mode</div>
            <div className="mt-0.5 font-semibold text-white">
              {research?.isDemoMode
                ? 'Demonstration Mode'
                : research?.connected
                  ? 'Live Google Places'
                  : 'Ready to Discover'}
            </div>
          </div>
          <div className="bg-white/5 rounded-[16px] p-3">
            <div className="text-slate-400">Selected Area & Radius</div>
            <div className="mt-0.5 font-semibold text-white truncate">
              {resolvedArea
                ? `${resolvedArea.locality} (${radiusMeters >= 1000 ? `${(radiusMeters / 1000).toFixed(1)} km` : `${radiusMeters} m`})`
                : profile.location || 'Not set'}
            </div>
          </div>
          <div className="bg-white/5 rounded-[16px] p-3">
            <div className="text-slate-400">Direct Peers</div>
            <div className="mt-0.5 font-mono-num font-bold text-base text-red-300">{directCount}</div>
          </div>
          <div className="bg-white/5 rounded-[16px] p-3">
            <div className="text-slate-400">Indirect Peers</div>
            <div className="mt-0.5 font-mono-num font-bold text-base text-sky-300">{indirectCount}</div>
          </div>
          <div className="bg-white/5 rounded-[16px] p-3">
            <div className="text-slate-400">Related Alternatives</div>
            <div className="mt-0.5 font-mono-num font-bold text-base text-slate-200">{relatedCount}</div>
          </div>
        </div>
      </div>

      {research?.isDemoMode && (
        <div className="bg-amber-50 border border-amber-300 rounded-[16px] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-amber-950">
          <div className="flex items-start gap-2.5">
            <Info className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
            <div>
              <span className="font-bold">Demonstration Mode Active:</span> The listings below are
              clearly labeled fictional examples in Sector 17, Vashi so you can explore every map,
              analytics chart, and action card. Click <strong>Discover Nearby Competitors</strong>{' '}
              anytime to switch to Live Research Mode.
            </div>
          </div>
        </div>
      )}

      {/* 8-Section Interactive Navigation Bar */}
      <div className="bg-white border border-[#E7E9EE] rounded-[16px] elevation-1 p-2 flex flex-wrap gap-1.5">
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-[10px] text-xs font-semibold transition-colors cursor-pointer ${
                active
                  ? 'bg-[#10131B] text-white'
                  : 'text-[#727987] hover:text-[#10131B] hover:bg-slate-100'
              }`}
            >
              <Icon className={`w-3.5 h-3.5 ${active ? 'text-[#13B8A6]' : ''}`} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* SECTION 1: EXACT LOCATION & RADIUS SELECTION */}
      {activeTab === 'area' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 bg-white border border-[#E7E9EE] rounded-[16px] elevation-1 p-6 space-y-5">
            <div>
              <h3 className="font-display font-bold text-lg text-[#10131B]">
                Step 1: Define Trade Area & Search Parameters
              </h3>
              <p className="text-xs text-[#727987] mt-0.5">
                Choose any locality, full street address, or click directly on the map. We never
                force automatic GPS tracking.
              </p>
            </div>

            {/* 3 Area Selection Modes */}
            <div className="grid grid-cols-3 gap-2">
              {[
                { id: 'locality' as const, label: 'Search Locality' },
                { id: 'address' as const, label: 'Street Address' },
                { id: 'map' as const, label: 'Click on Map' },
              ].map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => {
                    setSelectionMode(m.id);
                    setSuggestions([]);
                  }}
                  className={`py-2 px-2.5 rounded-[10px] text-xs font-semibold border transition-colors cursor-pointer ${
                    selectionMode === m.id
                      ? 'bg-[#0F766E]/10 border-[#0F766E] text-[#0F766E]'
                      : 'bg-slate-50 border-[#E7E9EE] text-[#727987] hover:text-[#10131B]'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>

            {/* Location Input + Autocomplete */}
            <div className="relative space-y-2">
              <label className="block text-xs font-semibold text-[#10131B]">
                {selectionMode === 'locality'
                  ? 'Locality, Sector, Market, or Landmark'
                  : selectionMode === 'address'
                    ? 'Complete Business Street Address'
                    : 'Selected Map Locality (click map to update)'}
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={areaQueryInput}
                  onChange={(e) => void handleAreaTextChange(e.target.value)}
                  placeholder={
                    selectionMode === 'address'
                      ? 'e.g., Shop 12, Sector 17, Vashi, Navi Mumbai 400703'
                      : 'e.g., Sector 17, Vashi, Navi Mumbai'
                  }
                  className="flex-1 rounded-[10px] border border-[#E7E9EE] px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#13B8A6]"
                />
                <button
                  type="button"
                  onClick={() => void handleConfirmAddressOrLocality()}
                  disabled={isResolvingArea}
                  className="px-3.5 py-2 rounded-[10px] bg-[#10131B] text-white text-xs font-semibold hover:bg-[#18243A] disabled:opacity-60 cursor-pointer shrink-0"
                >
                  {isResolvingArea ? 'Finding...' : 'Confirm'}
                </button>
              </div>

              {suggestions.length > 0 && (
                <div className="absolute left-0 right-0 top-full mt-1 z-30 bg-white border border-[#E7E9EE] rounded-[16px] elevation-1 shadow-lg divide-y divide-[#E7E9EE] max-h-56 overflow-y-auto">
                  {suggestions.map((s) => (
                    <button
                      key={s.placeId}
                      type="button"
                      onClick={() => void handleSelectSuggestion(s)}
                      className="w-full text-left px-3.5 py-2.5 hover:bg-slate-50 text-xs cursor-pointer"
                    >
                      <div className="font-semibold text-[#10131B]">{s.mainText}</div>
                      {s.secondaryText && (
                        <div className="text-[11px] text-[#727987]">{s.secondaryText}</div>
                      )}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {areaError && (
              <div className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-[10px] px-3 py-2">
                {areaError}
              </div>
            )}

            {/* Resolved Coordinates Confirmation */}
            {resolvedArea && (
              <div className="rounded-[16px] bg-[#13B8A6]/10 border border-[#13B8A6]/35 p-3.5 text-xs space-y-1">
                <div className="flex items-center gap-1.5 font-bold text-[#0F766E]">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Area Confirmed for Search</span>
                </div>
                <div className="text-[#10131B] font-medium">{resolvedArea.formattedAddress}</div>
                <div className="text-[11px] text-[#727987] font-mono-num">
                  Coordinates: {resolvedArea.lat.toFixed(5)}, {resolvedArea.lng.toFixed(5)}
                </div>
              </div>
            )}

            {/* Adjustable Search Radius */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-[#10131B]">Search Radius</span>
                <span className="font-mono-num font-bold text-[#0F766E]">
                  {radiusMeters >= 1000 ? `${(radiusMeters / 1000).toFixed(1)} km` : `${radiusMeters} m`}
                </span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {RADIUS_PRESETS.map((preset) => (
                  <button
                    key={preset.meters}
                    type="button"
                    onClick={() => setRadiusMeters(preset.meters)}
                    className={`px-2.5 py-1.5 rounded-[10px] text-xs font-semibold border cursor-pointer ${
                      radiusMeters === preset.meters
                        ? 'bg-[#10131B] text-white border-[#10131B]'
                        : 'bg-slate-50 text-[#727987] border-[#E7E9EE] hover:text-[#10131B]'
                    }`}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-3">
                <input
                  type="range"
                  min={250}
                  max={15000}
                  step={250}
                  value={radiusMeters}
                  onChange={(e) => setRadiusMeters(Number(e.target.value))}
                  className="flex-1 accent-[#13B8A6]"
                />
                <span className="text-[11px] text-[#727987] w-16 text-right">Custom</span>
              </div>
            </div>

            {/* Category, Offerings, Target Segment */}
            <div className="space-y-3 pt-2 border-t border-[#E7E9EE]">
              <div>
                <label className="block text-xs font-semibold text-[#10131B] mb-1">
                  Business Category
                </label>
                <select
                  value={categoryInput}
                  onChange={(e) => setCategoryInput(e.target.value as BusinessCategory)}
                  className="w-full rounded-[10px] border border-[#E7E9EE] px-3 py-2 text-sm bg-white"
                >
                  {BUSINESS_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#10131B] mb-1">
                  Main Products or Services
                </label>
                <input
                  type="text"
                  value={productsInput}
                  onChange={(e) => setProductsInput(e.target.value)}
                  placeholder="e.g., Men's and women's casual clothing"
                  className="w-full rounded-[10px] border border-[#E7E9EE] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#10131B] mb-1">
                  Search Keywords (Drives Local Discovery &amp; Grid)
                </label>
                <input
                  type="text"
                  value={searchKeywordsInput}
                  onChange={(e) => setSearchKeywordsInput(e.target.value)}
                  placeholder="e.g., linen shirts, weekend brunch, bridal salon"
                  className="w-full rounded-[10px] border border-[#E7E9EE] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#10131B] mb-1">
                  Optional Target Customer Segment
                </label>
                <input
                  type="text"
                  value={segmentInput}
                  onChange={(e) => setSegmentInput(e.target.value)}
                  placeholder="e.g., Young adults, office buyers, families"
                  className="w-full rounded-[10px] border border-[#E7E9EE] px-3 py-2 text-sm"
                />
              </div>
            </div>

            <button
              type="button"
              onClick={handleRunLiveAreaDiscovery}
              disabled={runningDiscovery}
              className="w-full py-3 rounded-[16px] bg-[#0F766E] hover:bg-[#0c5d56] text-white text-sm font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              {runningDiscovery ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Running Area-Wise Competitor Discovery...</span>
                </>
              ) : (
                <>
                  <Search className="w-4 h-4" />
                  <span>Discover Nearby Competitors</span>
                </>
              )}
            </button>
          </div>

          <div className="lg:col-span-7 bg-white border border-[#E7E9EE] rounded-[16px] elevation-1 p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="font-display font-bold text-base text-[#10131B]">
                  Interactive Area & Radius Preview
                </h3>
                <p className="text-xs text-[#727987]">
                  Click anywhere on the map to move the search pin and preview the exact{' '}
                  {radiusMeters >= 1000 ? `${(radiusMeters / 1000).toFixed(1)} km` : `${radiusMeters} m`}{' '}
                  boundary.
                </p>
              </div>
            </div>

            {mapsApiKey ? (
              <GoogleCompetitorMap
                center={mapCenter}
                radiusMeters={radiusMeters}
                areaLabel={resolvedArea?.locality || areaQueryInput || 'Selected Area'}
                businessName={profile.businessName}
                competitors={discoveredList}
                selectedCompetitorId={selectedCompetitorId}
                pickMode={selectionMode === 'map' || !resolvedArea}
                activityCells={offlineReport?.cells}
                surveyedCellIds={surveyedCellIds}
                selectedCellId={selectedActivityCellId}
                onSelectCell={setSelectedActivityCellId}
                onSelectCompetitor={setSelectedCompetitorId}
                onMapClick={(c) => void handleMapClickPick(c)}
              />
            ) : (
              <div className="h-[440px] rounded-[16px] border border-dashed border-[#E7E9EE] bg-slate-50 flex flex-col items-center justify-center p-6 text-center">
                <MapIcon className="w-10 h-10 text-slate-400 mb-3" />
                <div className="font-semibold text-sm text-[#10131B]">
                  Google Maps JavaScript API Key Not Detected
                </div>
                <p className="mt-1 text-xs text-[#727987] max-w-md">
                  You can still confirm a locality/address using geocoding or preview the full
                  workbench using Demonstration Mode.
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* SECTION 2: DISCOVERY PROGRESS & MANUAL NOTES */}
      {activeTab === 'discovery' && (
        <div className="space-y-6">
          <div className="bg-white border border-[#E7E9EE] rounded-[16px] elevation-1 p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="font-display font-bold text-lg text-[#10131B]">
                  Area-Wise Discovery Execution Tracker
                </h3>
                <p className="text-xs text-[#727987]">
                  Transparent step-by-step discovery across Google Maps Places API (New) — zero
                  simulated completion on errors.
                </p>
              </div>
              <button
                type="button"
                onClick={handleRunLiveAreaDiscovery}
                disabled={runningDiscovery}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-[10px] bg-[#10131B] text-white text-xs font-semibold hover:bg-[#18243A] disabled:opacity-60 cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${runningDiscovery ? 'animate-spin' : ''}`} />
                <span>{runningDiscovery ? 'Running...' : 'Re-Run Discovery'}</span>
              </button>
            </div>

            {discoveryError && (
              <div className="rounded-[16px] bg-red-50 border border-red-200 p-4 flex items-start gap-3 text-xs text-red-900">
                <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <div className="font-bold">Live Discovery Could Not Complete</div>
                  <div>{discoveryError}</div>
                </div>
              </div>
            )}

            {runningDiscovery && liveProgressLabel && (
              <div className="rounded-[16px] bg-[#13B8A6]/10 border border-[#13B8A6]/40 px-4 py-3 text-xs font-medium text-[#0F766E] flex items-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>
                  Stage {liveProgressStage} of 8: {liveProgressLabel}
                </span>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {RESEARCH_STAGES.map((st) => {
                const done =
                  !runningDiscovery && research?.connected && (research.stageCompleted ?? 8) >= st.stage
                    ? true
                    : liveProgressStage > st.stage ||
                      (!runningDiscovery && liveProgressStage === 8);
                const active = runningDiscovery && liveProgressStage === st.stage;
                return (
                  <div
                    key={st.stage}
                    className={`rounded-[16px] border p-3.5 text-xs space-y-1.5 ${
                      done
                        ? 'bg-[#13B8A6]/10 border-[#13B8A6]/40 text-[#10131B]'
                        : active
                          ? 'bg-sky-50 border-sky-300 text-sky-950'
                          : 'bg-slate-50 border-[#E7E9EE] text-[#727987]'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono-num font-bold">Stage {st.stage}</span>
                      {done ? (
                        <CheckCircle2 className="w-4 h-4 text-[#0F766E]" />
                      ) : active ? (
                        <Loader2 className="w-4 h-4 animate-spin text-sky-600" />
                      ) : (
                        <Clock className="w-3.5 h-3.5 text-slate-400" />
                      )}
                    </div>
                    <div className="font-medium leading-snug">{st.label}</div>
                  </div>
                );
              })}
            </div>

            {research && (
              <div className="rounded-[16px] bg-slate-50 border border-[#E7E9EE] p-4 text-xs space-y-1.5">
                <div className="font-bold text-[#10131B]">
                  Relevant Businesses Discovered in the Selected Area
                </div>
                <p className="text-[#727987]">{research.statusMessage}</p>
                {research.marketOverview && (
                  <p className="text-[#10131B] pt-1">{research.marketOverview}</p>
                )}
              </div>
            )}
          </div>

          {/* Preserved Manual Competitor Notes Section */}
          <div className="bg-white border border-[#E7E9EE] rounded-[16px] elevation-1 p-6 space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h3 className="font-display font-bold text-base text-[#10131B]">
                  Optional Owner Competitor Notes ({profile.competitors.length}/3)
                </h3>
                <p className="text-xs text-[#727987]">
                  Log specific local competitors you personally track alongside automated discovery.
                </p>
              </div>
              <div className="flex gap-2">
                {profile.competitors.length === 0 && (
                  <button
                    type="button"
                    onClick={() => onUpdateCompetitors(DEMO_COMPETITORS)}
                    className="px-3 py-1.5 rounded-[10px] border border-[#E7E9EE] text-xs font-medium text-[#10131B] hover:bg-slate-50 cursor-pointer"
                  >
                    Load Example Notes
                  </button>
                )}
                {profile.competitors.length < 3 && (
                  <button
                    type="button"
                    onClick={() => setShowManualForm((v) => !v)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-[10px] bg-[#10131B] text-white text-xs font-semibold hover:bg-[#18243A] cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Note</span>
                  </button>
                )}
              </div>
            </div>

            {showManualForm && (
              <form
                onSubmit={handleAddManualCompetitor}
                className="p-4 rounded-[16px] bg-slate-50 border border-[#E7E9EE] space-y-3"
              >
                {manualError && <div className="text-xs text-red-600">{manualError}</div>}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <input
                    type="text"
                    placeholder="Competitor Name *"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="rounded-[10px] border border-[#E7E9EE] bg-white px-3 py-2 text-xs"
                  />
                  <input
                    type="text"
                    placeholder="Main Offerings"
                    value={offerings}
                    onChange={(e) => setOfferings(e.target.value)}
                    className="rounded-[10px] border border-[#E7E9EE] bg-white px-3 py-2 text-xs"
                  />
                  <select
                    value={priceRange}
                    onChange={(e) =>
                      setPriceRange(e.target.value as 'Budget' | 'Mid-Range' | 'Premium')
                    }
                    className="rounded-[10px] border border-[#E7E9EE] bg-white px-3 py-2 text-xs"
                  >
                    <option value="Budget">Budget Tier</option>
                    <option value="Mid-Range">Mid-Range Tier</option>
                    <option value="Premium">Premium Tier</option>
                  </select>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {MARKETING_CHANNEL_OPTIONS.map((ch) => (
                    <button
                      key={ch}
                      type="button"
                      onClick={() => toggleChannel(ch)}
                      className={`px-2.5 py-1 rounded-md text-[11px] font-medium border cursor-pointer ${
                        channels.includes(ch)
                          ? 'bg-[#0F766E] text-white border-[#0F766E]'
                          : 'bg-white text-[#727987] border-[#E7E9EE]'
                      }`}
                    >
                      {channels.includes(ch) && <Check className="w-3 h-3 inline mr-1" />}
                      {ch}
                    </button>
                  ))}
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <input
                    type="text"
                    placeholder="Observed Strengths"
                    value={strengths}
                    onChange={(e) => setStrengths(e.target.value)}
                    className="rounded-[10px] border border-[#E7E9EE] bg-white px-3 py-2 text-xs"
                  />
                  <input
                    type="text"
                    placeholder="Observed Weaknesses"
                    value={weaknesses}
                    onChange={(e) => setWeaknesses(e.target.value)}
                    className="rounded-[10px] border border-[#E7E9EE] bg-white px-3 py-2 text-xs"
                  />
                </div>
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowManualForm(false)}
                    className="px-3 py-1.5 text-xs text-[#727987] cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-1.5 rounded-[10px] bg-[#0F766E] text-white text-xs font-semibold cursor-pointer"
                  >
                    Save Competitor Note
                  </button>
                </div>
              </form>
            )}

            {profile.competitors.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {profile.competitors.map((comp) => (
                  <div
                    key={comp.id}
                    className="rounded-[16px] border border-[#E7E9EE] p-4 text-xs space-y-1.5 relative"
                  >
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateCompetitors(profile.competitors.filter((c) => c.id !== comp.id))
                      }
                      className="absolute top-3 right-3 text-slate-400 hover:text-red-600 cursor-pointer"
                      aria-label="Delete competitor note"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                    <div className="font-bold text-[#10131B] pr-5">{comp.name}</div>
                    <div className="text-[#0F766E] font-medium">{comp.priceRange}</div>
                    <div className="text-[#727987]">{comp.offerings}</div>
                    <div className="pt-1 text-[11px] text-[#727987]">
                      <strong>Gap:</strong> {comp.weaknesses}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* SECTION 3: INTERACTIVE MAP & SORTABLE DIRECTORY */}
      {activeTab === 'map' && (
        <div className="space-y-6">
          <div className="bg-white border border-[#E7E9EE] rounded-[16px] elevation-1 p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h3 className="font-display font-bold text-lg text-[#10131B]">
                  Area Competitor Map ({discoveredList.length} Discovered Businesses)
                </h3>
                <p className="text-xs text-[#727987]">
                  Click any map pin or directory row below to inspect details and open on Google Maps.
                </p>
              </div>
              {discoveredList.length === 0 && (
                <button
                  type="button"
                  onClick={() => setActiveTab('area')}
                  className="px-3.5 py-2 rounded-[10px] bg-[#0F766E] text-white text-xs font-semibold cursor-pointer"
                >
                  Select Area & Search
                </button>
              )}
            </div>

            {mapsApiKey ? (
              <GoogleCompetitorMap
                center={mapCenter}
                radiusMeters={radiusMeters}
                areaLabel={resolvedArea?.locality || profile.location || 'Selected Area'}
                businessName={profile.businessName}
                competitors={filteredDirectory}
                selectedCompetitorId={selectedCompetitorId}
                activityCells={offlineReport?.cells}
                surveyedCellIds={surveyedCellIds}
                selectedCellId={selectedActivityCellId}
                onSelectCell={setSelectedActivityCellId}
                onSelectCompetitor={setSelectedCompetitorId}
                onMapClick={(coords) => void handleMapClickPick(coords)}
              />
            ) : (
              <div className="h-[300px] rounded-[16px] border border-dashed border-[#E7E9EE] bg-slate-50 flex items-center justify-center p-6 text-center text-xs text-[#727987]">
                Google Maps visual map requires an active Google Maps JavaScript key. Directory
                table below remains available.
              </div>
            )}
          </div>

          {/* Filterable & Sortable Competitor Directory */}
          <div className="bg-white border border-[#E7E9EE] rounded-[16px] elevation-1 p-6 space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div className="flex flex-wrap gap-1.5">
                {(['all', 'direct', 'indirect', 'related'] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setTypeFilter(t)}
                    className={`px-3 py-1.5 rounded-[10px] text-xs font-semibold capitalize cursor-pointer ${
                      typeFilter === t
                        ? 'bg-[#10131B] text-white'
                        : 'bg-slate-100 text-[#727987] hover:text-[#10131B]'
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="text"
                  value={directorySearch}
                  onChange={(e) => setDirectorySearch(e.target.value)}
                  placeholder="Filter name, address, query..."
                  className="rounded-[10px] border border-[#E7E9EE] px-3 py-1.5 text-xs"
                />
                <select
                  value={sortBy}
                  onChange={(e) =>
                    setSortBy(e.target.value as 'relevance' | 'distance' | 'rating' | 'reviews')
                  }
                  className="rounded-[10px] border border-[#E7E9EE] px-2.5 py-1.5 text-xs bg-white"
                >
                  <option value="relevance">Sort: Relevance Score</option>
                  <option value="distance">Sort: Nearest Distance</option>
                  <option value="rating">Sort: Highest Rating</option>
                  <option value="reviews">Sort: Most Reviews</option>
                </select>
              </div>
            </div>

            {filteredDirectory.length === 0 ? (
              <div className="py-10 text-center text-xs text-[#727987]">
                No competitors match the current filter. Run discovery from Select Area or switch
                filter to All.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-[#E7E9EE] text-[#727987]">
                      <th className="py-2.5 pr-3 font-semibold">Business</th>
                      <th className="py-2.5 pr-3 font-semibold">Classification</th>
                      <th className="py-2.5 pr-3 font-semibold">Distance</th>
                      <th className="py-2.5 pr-3 font-semibold">Rating & Reviews</th>
                      <th className="py-2.5 pr-3 font-semibold">Relevance</th>
                      <th className="py-2.5 font-semibold text-right">Links</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E7E9EE]">
                    {filteredDirectory.map((comp) => {
                      const selected = comp.id === selectedCompetitorId;
                      return (
                        <tr
                          key={comp.id}
                          onClick={() => setSelectedCompetitorId(comp.id)}
                          className={`cursor-pointer transition-colors ${
                            selected ? 'bg-[#13B8A6]/10' : 'hover:bg-slate-50'
                          }`}
                        >
                          <td className="py-3 pr-3">
                            <div className="font-semibold text-[#10131B]">{comp.name}</div>
                            <div className="text-[11px] text-[#727987]">{comp.location}</div>
                          </td>
                          <td className="py-3 pr-3">
                            <span
                              className={`inline-block px-2 py-0.5 rounded font-semibold uppercase text-[10px] ${
                                comp.competitorType === 'direct'
                                  ? 'bg-red-100 text-red-700'
                                  : comp.competitorType === 'indirect'
                                    ? 'bg-sky-100 text-sky-700'
                                    : 'bg-slate-200 text-slate-700'
                              }`}
                            >
                              {comp.competitorType}
                            </span>
                            <div className="text-[11px] text-[#727987] mt-0.5">{comp.category}</div>
                          </td>
                          <td className="py-3 pr-3 font-mono-num">
                            {comp.distanceKm !== null ? `${comp.distanceKm} km` : '—'}
                          </td>
                          <td className="py-3 pr-3">
                            {comp.publicRating !== null ? (
                              <span className="inline-flex items-center gap-1 font-semibold text-[#10131B]">
                                <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-400" />
                                {comp.publicRating}
                                <span className="text-[#727987] font-normal">
                                  ({comp.reviewCount ?? 0})
                                </span>
                              </span>
                            ) : (
                              <span className="text-[#727987]">Not listed</span>
                            )}
                          </td>
                          <td className="py-3 pr-3">
                            <span className="font-mono-num font-bold text-[#0F766E]">
                              {comp.relevanceScore}/100
                            </span>
                          </td>
                          <td className="py-3 text-right space-x-2 whitespace-nowrap">
                            {safeHref(comp.googleMapsUri) && (
                              <a
                                href={safeHref(comp.googleMapsUri)!}
                                target="_blank"
                                rel="noreferrer"
                                onClick={(e) => e.stopPropagation()}
                                className="inline-flex items-center gap-1 text-[#0F766E] font-semibold hover:underline"
                              >
                                <span>Maps</span>
                                <ExternalLink className="w-3 h-3" />
                              </a>
                            )}
                            {safeHref(comp.websiteUrl) && (
                              <a
                                href={safeHref(comp.websiteUrl)!}
                                target="_blank"
                                rel="noreferrer"
                                onClick={(e) => e.stopPropagation()}
                                className="inline-flex items-center gap-1 text-sky-700 font-medium hover:underline"
                              >
                                <Globe className="w-3 h-3" />
                                <span>Site</span>
                              </a>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* SECTION 4: OFFLINE MARKET INTELLIGENCE & COMMERCIAL ACTIVITY POTENTIAL */}
      {activeTab === 'offline' && (
        <OfflineMarketPanel
          areaLabel={resolvedArea?.locality || areaQueryInput || profile.location || 'Selected Area'}
          radiusMeters={radiusMeters}
          category={categoryInput}
          onlinePeersCount={discoveredList.length}
          report={offlineReport}
          surveys={surveys}
          isScanning={isScanningOffline}
          scanError={offlineScanError}
          selectedCellId={selectedActivityCellId}
          onSelectCell={setSelectedActivityCellId}
          onRunOfflineScan={() => void handleRunOfflineScan()}
          onAddSurvey={handleAddSurvey}
          onDeleteSurvey={handleDeleteSurvey}
        />
      )}

      {/* SECTION 5: GEOGRAPHICAL COMPETITOR-DENSITY & PROXIMITY OPPORTUNITY GRID */}
      {activeTab === 'grid' && (
        <div className="space-y-6">
          <div className="bg-white border border-[#E7E9EE] rounded-[16px] elevation-1 p-6 space-y-5">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div>
                <div className="text-xs font-semibold text-[#0F766E]">
                  Local Visibility Grid · Geographical Proximity Matrix
                </div>
                <h3 className="mt-1 font-display font-bold text-lg text-[#10131B]">
                  Area Competitor-Density &amp; Proximity Opportunity Grid
                </h3>
                <p className="text-xs text-[#727987] max-w-3xl mt-1">
                  Maps competitor concentration across {gridSize}×{gridSize} coordinate zones inside
                  your selected {(radiusMeters / 1000).toFixed(1)} km trade boundary.{' '}
                  <strong className="text-[#10131B]">Honest Disclosure:</strong> This measures
                  physical competitor proximity from verified Google Places coordinates—it does{' '}
                  <strong>not</strong> simulate or fabricate Google Search ranking positions.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <div className="inline-flex rounded-[10px] border border-[#E7E9EE] bg-slate-50 p-1 text-xs">
                  {([3, 5] as const).map((sz) => (
                    <button
                      key={sz}
                      type="button"
                      onClick={() => {
                        setGridSize(sz);
                        setSelectedGridCell(null);
                      }}
                      className={`px-3 py-1.5 rounded-md font-semibold cursor-pointer ${
                        gridSize === sz
                          ? 'bg-[#10131B] text-white'
                          : 'text-[#727987] hover:text-[#10131B]'
                      }`}
                    >
                      {sz}×{sz} Grid
                    </button>
                  ))}
                </div>
                {activeGridSnapshot && (
                  <button
                    type="button"
                    onClick={handleSaveGridSnapshot}
                    className="px-3.5 py-2 rounded-[10px] bg-[#0F766E] hover:bg-[#0c5d56] text-white text-xs font-semibold cursor-pointer"
                  >
                    Save Grid Snapshot
                  </button>
                )}
              </div>
            </div>

            {!activeGridSnapshot ? (
              <div className="py-10 text-center rounded-[16px] bg-slate-50 border border-[#E7E9EE] text-xs text-[#727987]">
                Confirm a locality, address, or map pin in <strong>1. Select Area</strong> first so
                coordinates are available to compute the proximity grid.
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                <div className="lg:col-span-7 space-y-4">
                  <div className="flex flex-wrap items-center gap-4 text-[11px] text-[#727987]">
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-3 h-3 rounded bg-emerald-100 border border-emerald-400" />
                      Uncontested (0 peers)
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-3 h-3 rounded bg-sky-100 border border-sky-400" />
                      Moderate (1–2 peers)
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-3 h-3 rounded bg-amber-100 border border-amber-400" />
                      Clustered (3–4 peers)
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-3 h-3 rounded bg-red-100 border border-red-400" />
                      Dense (5+ / 3+ direct)
                    </span>
                  </div>

                  <div
                    className={`grid gap-2.5 ${
                      gridSize === 3 ? 'grid-cols-3' : 'grid-cols-5'
                    }`}
                  >
                    {activeGridSnapshot.cells.map((cell) => {
                      const tone =
                        cell.densityLevel === 'Uncontested'
                          ? 'bg-emerald-50 border-emerald-300 text-emerald-950 hover:border-emerald-500'
                          : cell.densityLevel === 'Moderate'
                            ? 'bg-sky-50 border-sky-300 text-sky-950 hover:border-sky-500'
                            : cell.densityLevel === 'Clustered'
                              ? 'bg-amber-50 border-amber-300 text-amber-950 hover:border-amber-500'
                              : 'bg-red-50 border-red-300 text-red-950 hover:border-red-500';
                      const isSelected =
                        selectedGridCell?.row === cell.row && selectedGridCell?.col === cell.col;

                      return (
                        <button
                          key={`${cell.row}-${cell.col}`}
                          type="button"
                          onClick={() => setSelectedGridCell(cell)}
                          className={`rounded-[16px] border p-3 text-left transition-all cursor-pointer ${tone} ${
                            isSelected ? 'ring-2 ring-[#10131B]' : ''
                          }`}
                        >
                          <div className="text-[10px] font-semibold truncate">{cell.label}</div>
                          <div className="mt-1 font-mono-num font-bold text-base">
                            {cell.nearbyTotalCount}
                            <span className="text-[10px] font-normal ml-1">peers</span>
                          </div>
                          <div className="text-[10px] opacity-80">
                            {cell.directCount} direct · {cell.densityLevel}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="lg:col-span-5 space-y-4">
                  <div className="rounded-[16px] bg-[#F5F6F8] border border-[#E7E9EE] p-4 space-y-2 text-xs">
                    <div className="font-bold text-[#10131B]">
                      Grid Summary · {activeGridSnapshot.areaLabel}
                    </div>
                    <div className="grid grid-cols-3 gap-2 pt-1 font-mono-num">
                      <div className="bg-white rounded-[10px] border border-[#E7E9EE] p-2.5">
                        <div className="text-[10px] text-[#727987]">Geocoded Peers</div>
                        <div className="font-bold text-sm text-[#10131B]">
                          {activeGridSnapshot.totalDiscovered}
                        </div>
                      </div>
                      <div className="bg-white rounded-[10px] border border-[#E7E9EE] p-2.5">
                        <div className="text-[10px] text-[#727987]">Uncontested Zones</div>
                        <div className="font-bold text-sm text-emerald-700">
                          {activeGridSnapshot.uncontestedZones}
                        </div>
                      </div>
                      <div className="bg-white rounded-[10px] border border-[#E7E9EE] p-2.5">
                        <div className="text-[10px] text-[#727987]">Clustered/Dense</div>
                        <div className="font-bold text-sm text-amber-700">
                          {activeGridSnapshot.clusteredZones}
                        </div>
                      </div>
                    </div>
                  </div>

                  {selectedGridCell ? (
                    <div className="rounded-[16px] bg-white border border-[#E7E9EE] p-4 space-y-2 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="font-display font-bold text-sm text-[#10131B]">
                          Zone: {selectedGridCell.label}
                        </span>
                        <span className="font-semibold text-[#0F766E]">
                          {selectedGridCell.densityLevel}
                        </span>
                      </div>
                      <div className="font-mono-num text-[11px] text-[#727987]">
                        {selectedGridCell.lat.toFixed(4)}, {selectedGridCell.lng.toFixed(4)} ·{' '}
                        {selectedGridCell.distanceFromCenterKm} km from center
                      </div>
                      <div className="text-[#10131B] leading-relaxed">
                        {selectedGridCell.interpretation}
                      </div>
                      <div className="pt-1 grid grid-cols-2 gap-2 text-[11px] text-[#727987]">
                        <div>
                          Direct / Indirect:{' '}
                          <strong className="text-[#10131B]">
                            {selectedGridCell.directCount} / {selectedGridCell.indirectCount}
                          </strong>
                        </div>
                        <div>
                          Avg Peer Rating:{' '}
                          <strong className="text-[#10131B]">
                            {selectedGridCell.avgPeerRating !== null
                              ? `${selectedGridCell.avgPeerRating}★`
                              : 'Unavailable'}
                          </strong>
                        </div>
                      </div>
                      {selectedGridCell.topPeerName && (
                        <div className="text-[11px] text-[#727987]">
                          Nearest peer: <strong className="text-[#10131B]">{selectedGridCell.topPeerName}</strong>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="rounded-[16px] bg-white border border-[#E7E9EE] p-4 text-xs text-[#727987]">
                      Click any cell in the {gridSize}×{gridSize} matrix to inspect zone coordinates,
                      nearest competitor, direct count, and whitespace notes.
                    </div>
                  )}

                  {gridHistory.length > 0 && (
                    <div className="rounded-[16px] bg-white border border-[#E7E9EE] p-4 space-y-2 text-xs">
                      <div className="font-bold text-[#10131B]">
                        Saved Grid Snapshots ({gridHistory.length})
                      </div>
                      {gridHistory.length >= 2 && latestSavedGrid && (
                        <div className="text-[11px] text-[#0F766E]">
                          Delta vs. previous scan:{' '}
                          {latestSavedGrid.totalDiscovered - gridHistory[1].totalDiscovered >= 0
                            ? `+${latestSavedGrid.totalDiscovered - gridHistory[1].totalDiscovered}`
                            : latestSavedGrid.totalDiscovered - gridHistory[1].totalDiscovered}{' '}
                          geocoded peers · {latestSavedGrid.uncontestedZones} uncontested zones.
                        </div>
                      )}
                      <div className="space-y-1 max-h-32 overflow-y-auto">
                        {gridHistory.slice(0, 4).map((snap) => (
                          <div
                            key={snap.id}
                            className="flex items-center justify-between text-[11px] text-[#727987] border-t border-[#E7E9EE] pt-1"
                          >
                            <span>
                              {snap.gridSize}×{snap.gridSize} · {snap.areaLabel}
                            </span>
                            <span className="font-mono-num">
                              {snap.totalDiscovered} peers · {snap.createdAt.slice(0, 10)}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* SECTION 5: COMPETITOR PROFILES (VERIFIED EVIDENCE VS ANALYTICAL INTERPRETATION) */}
      {activeTab === 'profiles' && (
        <div className="space-y-4">
          <div className="bg-white border border-[#E7E9EE] rounded-[16px] elevation-1 p-4 flex flex-wrap items-center justify-between gap-2 text-xs text-[#727987]">
            <span>
              Each profile strictly separates <strong>Verified Public Evidence</strong> from{' '}
              <strong>Analytical Interpretation</strong>. Private revenue, margins, and ad spend
              are never fabricated.
            </span>
            <span className="font-semibold text-[#10131B]">
              {discoveredList.length} Competitor Profiles
            </span>
          </div>

          {discoveredList.length === 0 ? (
            <div className="bg-white border border-[#E7E9EE] rounded-[16px] elevation-1 p-10 text-center text-sm text-[#727987]">
              Run discovery in Select Area to generate verified competitor profiles.
            </div>
          ) : (
            discoveredList.map((comp) => {
              const expanded = Boolean(expandedProfileIds[comp.id]);
              return (
                <div
                  key={comp.id}
                  className="bg-white border border-[#E7E9EE] rounded-[16px] elevation-1 overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() =>
                      setExpandedProfileIds((prev) => ({ ...prev, [comp.id]: !expanded }))
                    }
                    className="w-full p-5 text-left flex flex-col md:flex-row md:items-center justify-between gap-3 hover:bg-slate-50/70 cursor-pointer"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-display font-bold text-base text-[#10131B]">
                          {comp.name}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                            comp.competitorType === 'direct'
                              ? 'bg-red-100 text-red-700'
                              : comp.competitorType === 'indirect'
                                ? 'bg-sky-100 text-sky-700'
                                : 'bg-slate-200 text-slate-700'
                          }`}
                        >
                          {comp.competitorType}
                        </span>
                        <span className="px-2 py-0.5 rounded bg-[#13B8A6]/10 text-[#0F766E] text-[10px] font-semibold">
                          Relevance {comp.relevanceScore}/100
                        </span>
                        <span className="px-2 py-0.5 rounded bg-slate-100 text-[#727987] text-[10px] font-medium">
                          {comp.confidence} Confidence
                        </span>
                      </div>
                      <div className="text-xs text-[#727987] flex flex-wrap items-center gap-3">
                        <span>{comp.location}</span>
                        {comp.distanceKm !== null && (
                          <span className="inline-flex items-center gap-1 font-medium text-[#10131B]">
                            <Navigation className="w-3 h-3 text-[#0F766E]" />
                            {comp.distanceKm} km away
                          </span>
                        )}
                        {comp.publicRating !== null && (
                          <span className="inline-flex items-center gap-1 font-semibold text-[#10131B]">
                            <Star className="w-3 h-3 text-amber-500 fill-amber-400" />
                            {comp.publicRating} ({comp.reviewCount ?? 0} reviews)
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 text-xs font-semibold text-[#0F766E] shrink-0">
                      <span>{expanded ? 'Hide Profile' : 'Inspect Evidence & Gaps'}</span>
                      {expanded ? (
                        <ChevronUp className="w-4 h-4" />
                      ) : (
                        <ChevronDown className="w-4 h-4" />
                      )}
                    </div>
                  </button>

                  {expanded && (
                    <div className="border-t border-[#E7E9EE] p-5 grid grid-cols-1 lg:grid-cols-2 gap-6 bg-slate-50/40 text-xs">
                      {/* Verified Evidence */}
                      <div className="bg-white border border-[#E7E9EE] rounded-[16px] elevation-1 p-4 space-y-2.5">
                        <div className="font-bold text-[#0F766E] flex items-center gap-1.5">
                          <ShieldCheck className="w-4 h-4" />
                          <span>Verified Public Evidence</span>
                        </div>
                        <div className="space-y-1 text-[#10131B]">
                          <div>
                            <strong>Category:</strong> {comp.category}
                          </div>
                          <div>
                            <strong>Price Tier:</strong> {comp.pricePositioning}
                          </div>
                          <div>
                            <strong>Digital Visibility:</strong> {comp.onlineVisibility}
                          </div>
                          <div>
                            <strong>Hours:</strong> {comp.openingHours || 'Not publicly listed'}
                          </div>
                          <div>
                            <strong>Private Financials:</strong>{' '}
                            <span className="text-[#727987]">
                              Revenue, profit & ad spend are private / unavailable
                            </span>
                          </div>
                        </div>
                        <div className="pt-2 border-t border-[#E7E9EE] flex flex-wrap gap-3">
                          {safeHref(comp.googleMapsUri) && (
                            <a
                              href={safeHref(comp.googleMapsUri)!}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 font-semibold text-[#0F766E] hover:underline"
                            >
                              <span>View on Google Maps</span>
                              <ExternalLink className="w-3 h-3" />
                            </a>
                          )}
                          {safeHref(comp.websiteUrl) && (
                            <a
                              href={safeHref(comp.websiteUrl)!}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 font-semibold text-sky-700 hover:underline"
                            >
                              <Globe className="w-3 h-3" />
                              <span>Official Website</span>
                            </a>
                          )}
                        </div>
                      </div>

                      {/* Analytical Interpretation */}
                      <div className="bg-white border border-[#E7E9EE] rounded-[16px] elevation-1 p-4 space-y-2.5">
                        <div className="font-bold text-[#10131B] flex items-center gap-1.5">
                          <Sparkles className="w-4 h-4 text-[#0F766E]" />
                          <span>Analytical Interpretation</span>
                        </div>
                        <p className="text-[#727987]">{comp.apparentPositioning}</p>
                        <div>
                          <div className="font-semibold text-[#10131B] mb-1">
                            Competitive Strengths
                          </div>
                          <ul className="list-disc pl-4 space-y-0.5 text-[#727987]">
                            {comp.strengths.map((s, i) => (
                              <li key={i}>{s}</li>
                            ))}
                          </ul>
                        </div>
                        <div>
                          <div className="font-semibold text-[#10131B] mb-1">
                            Potential Weaknesses / Gaps
                          </div>
                          <ul className="list-disc pl-4 space-y-0.5 text-[#727987]">
                            {comp.weaknessesOrGaps.map((w, i) => (
                              <li key={i}>{w}</li>
                            ))}
                          </ul>
                        </div>
                        <div className="pt-2 border-t border-[#E7E9EE] text-[11px] text-[#727987]">
                          <div>
                            <strong>Relevance Formula:</strong> {comp.relevanceBreakdown}
                          </div>
                          {comp.confidenceReasoning && (
                            <div className="mt-0.5">
                              <strong>Confidence Basis:</strong> {comp.confidenceReasoning}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}

      {/* SECTION 5: REVIEW & REPUTATION INTELLIGENCE (STRICT ToS COMPLIANCE) */}
      {activeTab === 'reviews' && (
        <div className="space-y-6">
          {/* Google Maps Verbatim Session Display */}
          <div className="bg-white border border-[#E7E9EE] rounded-[16px] elevation-1 p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h3 className="font-display font-bold text-lg text-[#10131B]">
                  Google Maps Public Ratings & Session-Only Reviews (Verbatim)
                </h3>
                <p className="text-xs text-[#727987]">
                  Displayed directly from Google Maps for live session inspection with full author
                  attributions. Never stored permanently, scraped, or sent to external AI models.
                </p>
              </div>
              <span className="px-2.5 py-1 rounded-[10px] bg-slate-100 text-[11px] font-medium text-[#727987] shrink-0">
                Google Sort Order: Most Relevant
              </span>
            </div>

            {discoveredList.length === 0 ? (
              <div className="py-6 text-xs text-[#727987]">
                Run Live Area Discovery in Select Area to load public Google ratings and session
                review attributions for nearby competitors.
              </div>
            ) : (
              <div className="space-y-4">
                {discoveredList.slice(0, 6).map((comp) => (
                  <div
                    key={comp.id}
                    className="rounded-[16px] border border-[#E7E9EE] p-4 space-y-3 text-xs"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <div className="font-bold text-sm text-[#10131B]">{comp.name}</div>
                        <div className="text-[#727987]">{comp.location}</div>
                      </div>
                      <div className="flex items-center gap-3">
                        {comp.publicRating !== null ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-[10px] bg-amber-50 border border-amber-200 font-bold text-[#10131B]">
                            <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-400" />
                            {comp.publicRating} ({comp.reviewCount ?? 0} reviews)
                          </span>
                        ) : (
                          <span className="text-[#727987]">No rating listed</span>
                        )}
                        {safeHref(comp.googleReviewsUri || comp.googleMapsUri) && (
                          <a
                            href={safeHref(comp.googleReviewsUri || comp.googleMapsUri)!}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 font-semibold text-[#0F766E] hover:underline"
                          >
                            <span>View on Google Maps</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                      </div>
                    </div>

                    {/* Google AI ReviewSummary (Verbatim + Mandatory Disclosures) */}
                    {comp.sessionReviewSummary && (
                      <div className="rounded-[10px] bg-slate-50 border border-[#E7E9EE] p-3 space-y-1.5">
                        <div className="text-[11px] font-semibold text-[#727987]">
                          {comp.sessionReviewSummary.disclosureText}
                        </div>
                        <p className="text-[#10131B] leading-relaxed">
                          {comp.sessionReviewSummary.text}
                        </p>
                        <div className="flex flex-wrap gap-3 text-[11px]">
                          {safeHref(comp.sessionReviewSummary.reviewsUri) && (
                            <a
                              href={safeHref(comp.sessionReviewSummary.reviewsUri)!}
                              target="_blank"
                              rel="noreferrer"
                              className="text-[#0F766E] font-medium hover:underline"
                            >
                              See all reviews on Google Maps
                            </a>
                          )}
                          {safeHref(comp.sessionReviewSummary.flagContentUri) && (
                            <a
                              href={safeHref(comp.sessionReviewSummary.flagContentUri)!}
                              target="_blank"
                              rel="noreferrer"
                              className="text-[#727987] hover:underline"
                            >
                              Report a problem
                            </a>
                          )}
                        </div>
                      </div>
                    )}

                    {/* Verbatim Individual Google Reviews with Author Attribution */}
                    {comp.sessionGoogleReviews && comp.sessionGoogleReviews.length > 0 ? (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {comp.sessionGoogleReviews.slice(0, 2).map((rev, rIdx) => (
                          <div
                            key={rIdx}
                            className="rounded-[10px] border border-[#E7E9EE] bg-slate-50/50 p-3 space-y-1.5"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center gap-2 min-w-0">
                                {safeHref(rev.authorPhotoUri) ? (
                                  <img
                                    src={safeHref(rev.authorPhotoUri)!}
                                    alt={rev.authorName}
                                    className="w-5 h-5 rounded-full object-cover"
                                  />
                                ) : (
                                  <div className="w-5 h-5 rounded-full bg-slate-200" />
                                )}
                                {safeHref(rev.authorUri) ? (
                                  <a
                                    href={safeHref(rev.authorUri)!}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="font-semibold text-[#10131B] hover:underline truncate"
                                  >
                                    {rev.authorName}
                                  </a>
                                ) : (
                                  <span className="font-semibold text-[#10131B] truncate">
                                    {rev.authorName}
                                  </span>
                                )}
                              </div>
                              <span className="font-semibold text-amber-600 shrink-0">
                                {rev.rating}★
                              </span>
                            </div>
                            <p className="text-[#727987] leading-relaxed">
                              {rev.text || '(Rating submitted without text)'}
                            </p>
                            <div className="flex items-center justify-between text-[11px] text-[#727987]">
                              <span>{rev.relativeTime}</span>
                              {safeHref(rev.reviewUri) && (
                                <a
                                  href={safeHref(rev.reviewUri)!}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="text-[#0F766E] hover:underline"
                                >
                                  View review on Google Maps
                                </a>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="text-[11px] text-[#727987]">
                        {research?.isDemoMode
                          ? 'Demonstration Mode does not fabricate Google review text.'
                          : 'Individual review snippets are shown here when returned for top local listings during an active live session.'}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Independent Permitted Customer Feedback Analyzer */}
          <div className="bg-white border border-[#E7E9EE] rounded-[16px] elevation-1 p-6 space-y-4">
            <div>
              <div className="text-xs font-semibold text-[#0F766E]">
                Permitted Feedback Intelligence
              </div>
              <h3 className="font-display font-bold text-lg text-[#10131B]">
                Independent Customer Survey & Testimonial Theme Extractor
              </h3>
              <p className="text-xs text-[#727987] mt-0.5">
                Paste your own customer survey notes, WhatsApp feedback, or website testimonials
                (never paste scraped third-party review directories) to extract recurring praise and
                friction themes.
              </p>
            </div>

            <div className="space-y-3">
              <input
                type="text"
                value={feedbackSourceLabel}
                onChange={(e) => setFeedbackSourceLabel(e.target.value)}
                placeholder="Feedback source label (e.g. Post-Purchase WhatsApp Survey)"
                className="w-full rounded-[10px] border border-[#E7E9EE] px-3 py-2 text-xs"
              />
              <textarea
                rows={4}
                value={feedbackInputText}
                onChange={(e) => setFeedbackInputText(e.target.value)}
                placeholder="Paste 1 customer remark per line, e.g.:&#10;Loved the fabric quality and polite staff, but weekend checkout took 15 mins.&#10;Prices feel fair compared to mall stores; wish you posted new arrivals on WhatsApp."
                className="w-full rounded-[10px] border border-[#E7E9EE] px-3 py-2 text-xs"
              />
              {feedbackError && (
                <div className="text-xs text-red-600">{feedbackError}</div>
              )}
              <button
                type="button"
                onClick={() => void handleAnalyzeIndependentFeedback()}
                disabled={analyzingFeedback}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-[10px] bg-[#10131B] text-white text-xs font-semibold hover:bg-[#18243A] disabled:opacity-60 cursor-pointer"
              >
                {analyzingFeedback ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Analyzing Themes...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-3.5 h-3.5 text-[#13B8A6]" />
                    <span>Extract Recurring Feedback Themes</span>
                  </>
                )}
              </button>
            </div>

            {research?.independentReviewAnalysis && (
              <div className="rounded-[16px] bg-[#13B8A6]/10 border border-[#13B8A6]/35 p-4 space-y-3 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-[#10131B]">
                    Extracted Insights ({research.independentReviewAnalysis.sourceLabel})
                  </span>
                  <span className="text-[#727987]">
                    {research.independentReviewAnalysis.feedbackCount} entries analyzed
                  </span>
                </div>
                <p className="text-[#10131B]">{research.independentReviewAnalysis.summary}</p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <div className="font-semibold text-[#0F766E] mb-1">
                      Recurring Positive Themes
                    </div>
                    <ul className="list-disc pl-4 space-y-1 text-[#10131B]">
                      {research.independentReviewAnalysis.positiveThemes.map((t, i) => (
                        <li key={i}>{t}</li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <div className="font-semibold text-amber-700 mb-1">
                      Recurring Improvement / Friction Themes
                    </div>
                    <ul className="list-disc pl-4 space-y-1 text-[#10131B]">
                      {research.independentReviewAnalysis.negativeThemes.map((t, i) => (
                        <li key={i}>{t}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* SECTION 6: COMPETITIVE GAP ANALYSIS & OPPORTUNITY MATRIX */}
      {activeTab === 'gaps' && (
        <div className="space-y-6">
          <div className="bg-white border border-[#E7E9EE] rounded-[16px] elevation-1 p-6 space-y-4">
            <h3 className="font-display font-bold text-lg text-[#10131B]">
              Competitive Gap Analysis vs. {profile.businessName || 'Your Business'}
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
              <div className="rounded-[16px] border border-[#E7E9EE] p-4 space-y-1.5">
                <div className="font-bold text-[#0F766E]">Competitive Advantages</div>
                <ul className="list-disc pl-4 space-y-1 text-[#727987]">
                  {synthesis.competitiveAdvantages.map((a, i) => (
                    <li key={i}>{a}</li>
                  ))}
                </ul>
              </div>
              <div className="rounded-[16px] border border-[#E7E9EE] p-4 space-y-1.5">
                <div className="font-bold text-amber-700">Current Visibility & Margin Gaps</div>
                <ul className="list-disc pl-4 space-y-1 text-[#727987]">
                  {synthesis.potentialWeaknesses.map((w, i) => (
                    <li key={i}>{w}</li>
                  ))}
                </ul>
              </div>
              <div className="rounded-[16px] border border-[#E7E9EE] p-4 space-y-1.5">
                <div className="font-bold text-[#10131B]">Underserved Local Opportunities</div>
                <ul className="list-disc pl-4 space-y-1 text-[#727987]">
                  {synthesis.differentiationOpportunities.map((d, i) => (
                    <li key={i}>{d}</li>
                  ))}
                </ul>
              </div>
            </div>
            <div className="rounded-[10px] bg-slate-50 border border-[#E7E9EE] p-3.5 text-xs text-[#10131B]">
              <strong>Pricing & Marketing Position:</strong> {synthesis.pricingPosition}{' '}
              {synthesis.marketingGapSummary}
            </div>
          </div>

          <div className="bg-white border border-[#E7E9EE] rounded-[16px] elevation-1 p-6 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h3 className="font-display font-bold text-base text-[#10131B]">
                  Opportunity Impact vs. Execution Difficulty Matrix
                </h3>
                <p className="text-xs text-[#727987]">
                  LocalBiz AI estimate based on stated assumptions — high impact + lower difficulty
                  initiatives sit in the top-left quadrant.
                </p>
              </div>
              <span className="px-2.5 py-1 rounded-md bg-slate-100 text-[11px] font-medium text-[#727987]">
                LocalBiz AI estimate based on stated assumptions
              </span>
            </div>

            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <ScatterChart margin={{ top: 15, right: 20, bottom: 20, left: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E7E9EE" />
                  <XAxis
                    type="number"
                    dataKey="difficulty"
                    name="Execution Difficulty"
                    domain={[0, 100]}
                    tick={{ fontSize: 11 }}
                    label={{ value: 'Execution Difficulty (0-100)', position: 'bottom', fontSize: 11 }}
                  />
                  <YAxis
                    type="number"
                    dataKey="impact"
                    name="Business Impact"
                    domain={[0, 100]}
                    tick={{ fontSize: 11 }}
                    label={{ value: 'Impact', angle: -90, position: 'insideLeft', fontSize: 11 }}
                  />
                  <Tooltip
                    cursor={{ strokeDasharray: '3 3' }}
                    content={({ payload }) => {
                      if (!payload || !payload[0]) return null;
                      const d = payload[0].payload as {
                        title: string;
                        category: string;
                        impact: number;
                        difficulty: number;
                      };
                      return (
                        <div className="bg-white border border-[#E7E9EE] rounded-[10px] p-2.5 shadow text-xs">
                          <div className="font-bold text-[#10131B]">{d.title}</div>
                          <div className="text-[#727987]">{d.category}</div>
                          <div className="mt-1 font-mono-num">
                            Impact {d.impact}/100 · Difficulty {d.difficulty}/100
                          </div>
                        </div>
                      );
                    }}
                  />
                  <Scatter data={opportunityMatrixData} fill="#0F766E" />
                </ScatterChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {/* SECTION 7: 7 COMPETITOR ANALYTICS CHARTS */}
      {activeTab === 'analytics' && (
        <div className="space-y-6">
          {discoveredList.length === 0 ? (
            <div className="bg-white border border-[#E7E9EE] rounded-[16px] elevation-1 p-10 text-center text-sm text-[#727987]">
              Run Live Area Discovery or Preview Demo Mode to populate all 7 competitive analytics
              visualizations.
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Chart 1: Relevance Ranking */}
              <div className="bg-white border border-[#E7E9EE] rounded-[16px] elevation-1 p-5">
                <h4 className="font-display font-bold text-sm text-[#10131B] mb-1">
                  1. Competitor Relevance Ranking (0–100)
                </h4>
                <p className="text-[11px] text-[#727987] mb-3">
                  Composite of category fit, distance within radius, overlap, and public evidence.
                </p>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={discoveredList.slice(0, 8).map((c) => ({
                        name: c.name.length > 16 ? `${c.name.slice(0, 15)}…` : c.name,
                        score: c.relevanceScore,
                        type: c.competitorType,
                      }))}
                      layout="vertical"
                      margin={{ left: 10, right: 16 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="#E7E9EE" />
                      <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 11 }} />
                      <YAxis type="category" dataKey="name" width={115} tick={{ fontSize: 11 }} />
                      <Tooltip />
                      <Bar dataKey="score" name="Relevance Score" radius={[0, 6, 6, 0]}>
                        {discoveredList.slice(0, 8).map((c, idx) => (
                          <Cell
                            key={idx}
                            fill={
                              c.competitorType === 'direct'
                                ? '#EF4444'
                                : c.competitorType === 'indirect'
                                  ? '#38BDF8'
                                  : '#8E96A4'
                            }
                          />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
                <p className="mt-2 text-[11px] text-[#727987]">
                  Metric: Relevance Score (0–100) · Period: Latest Scan · Source: Deterministic Fit + Proximity · Interpretation: Higher bars indicate closer direct overlap · Limitations: Public listings only.
                </p>
              </div>

              {/* Chart 2: Geographic Distance Distribution */}
              <div className="bg-white border border-[#E7E9EE] rounded-[16px] elevation-1 p-5">
                <h4 className="font-display font-bold text-sm text-[#10131B] mb-1">
                  2. Geographic Distance Distribution
                </h4>
                <p className="text-[11px] text-[#727987] mb-3">
                  Number of discovered competitors grouped by distance from your selected center.
                </p>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={distanceBandData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E7E9EE" />
                      <XAxis dataKey="band" tick={{ fontSize: 11 }} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                      <Tooltip />
                      <Bar dataKey="count" name="Competitors" fill="#0F766E" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
                <p className="mt-2 text-[11px] text-[#727987]">
                  Metric: Peer Count by Distance · Period: Latest Scan · Source: Geocoded Coordinates · Interpretation: Shows physical competition bands · Limitations: Straight-line distance, not drive time.
                </p>
              </div>

              {/* Chart 3: Public Rating Comparison */}
              <div className="bg-white border border-[#E7E9EE] rounded-[16px] elevation-1 p-5">
                <h4 className="font-display font-bold text-sm text-[#10131B] mb-1">
                  3. Public Google Rating Comparison (★)
                </h4>
                <p className="text-[11px] text-[#727987] mb-3">
                  Always compare star rating alongside review count—small review samples vary widely.
                </p>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={ratingChartData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E7E9EE" />
                      <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                      <YAxis domain={[0, 5]} tick={{ fontSize: 11 }} />
                      <Tooltip
                        formatter={(val: unknown, _name: unknown, item: { payload?: { reviewCount?: number } }) => [
                          `${val}★ (${item?.payload?.reviewCount ?? 0} reviews)`,
                          'Public Rating',
                        ]}
                      />
                      <Bar dataKey="rating" fill="#F59E0B" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
                <p className="mt-2 text-[11px] text-[#727987]">
                  Metric: Star Rating (0–5) · Period: Live Snapshot · Source: Google Places Metadata · Interpretation: Benchmark public sentiment · Limitations: Small review counts skew averages.
                </p>
              </div>

              {/* Chart 4: Review-Count Comparison */}
              <div className="bg-white border border-[#E7E9EE] rounded-[16px] elevation-1 p-5">
                <h4 className="font-display font-bold text-sm text-[#10131B] mb-1">
                  4. Public Review Volume Comparison
                </h4>
                <p className="text-[11px] text-[#727987] mb-3">
                  Total user rating count signals search prominence (not private sales revenue).
                </p>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={reviewVolumeData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E7E9EE" />
                      <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                      <YAxis tick={{ fontSize: 11 }} />
                      <Tooltip />
                      <Bar dataKey="reviews" name="Review Count" fill="#0284C7" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
                <p className="mt-2 text-[11px] text-[#727987]">
                  Metric: Review Count · Period: Live Snapshot · Source: Google Places Metadata · Interpretation: Signals search visibility · Limitations: Not a measure of private sales volume.
                </p>
              </div>

              {/* Chart 5: Direct vs Indirect vs Related Distribution */}
              <div className="bg-white border border-[#E7E9EE] rounded-[16px] elevation-1 p-5">
                <h4 className="font-display font-bold text-sm text-[#10131B] mb-1">
                  5. Direct vs. Indirect vs. Related Mix
                </h4>
                <p className="text-[11px] text-[#727987] mb-3">
                  Breakdown of discovered operators within your selected search radius.
                </p>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={classificationMixData}
                        dataKey="value"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        innerRadius={50}
                        outerRadius={82}
                        label
                      >
                        {classificationMixData.map((entry, index) => (
                          <Cell key={index} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip />
                      <Legend />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Chart 6: Evidence-Based Competitive Positioning Matrix */}
              <div className="bg-white border border-[#E7E9EE] rounded-[16px] elevation-1 p-5">
                <h4 className="font-display font-bold text-sm text-[#10131B] mb-1">
                  6. Distance vs. Relevance Positioning Matrix
                </h4>
                <p className="text-[11px] text-[#727987] mb-3">
                  Bubble size indicates public review count; closest high-relevance peers need immediate focus.
                </p>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <ScatterChart margin={{ top: 10, right: 16, bottom: 16, left: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E7E9EE" />
                      <XAxis
                        type="number"
                        dataKey="distanceKm"
                        name="Distance (km)"
                        tick={{ fontSize: 11 }}
                      />
                      <YAxis
                        type="number"
                        dataKey="relevanceScore"
                        name="Relevance"
                        domain={[20, 100]}
                        tick={{ fontSize: 11 }}
                      />
                      <ZAxis type="number" dataKey="reviewCount" range={[60, 400]} />
                      <Tooltip
                        content={({ payload }) => {
                          if (!payload || !payload[0]) return null;
                          const d = payload[0].payload as {
                            name: string;
                            distanceKm: number;
                            relevanceScore: number;
                            type: string;
                          };
                          return (
                            <div className="bg-white border border-[#E7E9EE] rounded-[10px] p-2 shadow text-xs">
                              <div className="font-bold text-[#10131B]">{d.name}</div>
                              <div className="text-[#727987] capitalize">
                                {d.type} · {d.distanceKm} km · Score {d.relevanceScore}/100
                              </div>
                            </div>
                          );
                        }}
                      />
                      <Scatter data={positioningScatterData} fill="#DC2626" />
                    </ScatterChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Chart 7: Opportunity vs Execution Difficulty Matrix */}
              <div className="lg:col-span-2 bg-white border border-[#E7E9EE] rounded-[16px] elevation-1 p-5">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                  <div>
                    <h4 className="font-display font-bold text-sm text-[#10131B]">
                      7. Opportunity Impact vs. Execution Difficulty Matrix
                    </h4>
                    <p className="text-[11px] text-[#727987]">
                      LocalBiz AI estimate based on stated assumptions — prioritizes practical moves
                      with low cost and high local conversion potential.
                    </p>
                  </div>
                </div>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <ScatterChart margin={{ top: 10, right: 20, bottom: 16, left: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E7E9EE" />
                      <XAxis
                        type="number"
                        dataKey="difficulty"
                        name="Difficulty"
                        domain={[0, 100]}
                        tick={{ fontSize: 11 }}
                      />
                      <YAxis
                        type="number"
                        dataKey="impact"
                        name="Impact"
                        domain={[0, 100]}
                        tick={{ fontSize: 11 }}
                      />
                      <Tooltip />
                      <Scatter data={opportunityMatrixData} fill="#0F766E" />
                    </ScatterChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* SECTION 8: HOW TO COMPETE MORE EFFECTIVELY */}
      {activeTab === 'actions' && (
        <div className="space-y-4">
          <div className="bg-white border border-[#E7E9EE] rounded-[16px] elevation-1 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h3 className="font-display font-bold text-lg text-[#10131B]">
                How to Compete More Effectively (Ethical Differentiation Plan)
              </h3>
              <p className="text-xs text-[#727987]">
                Concrete, ethical differentiation moves grounded in observable market gaps — zero
                fake reviews, harassment, or deceptive practices.
              </p>
            </div>
          </div>

          {discoveredList.length === 0 ? (
            <div className="bg-white border border-[#E7E9EE] rounded-[16px] elevation-1 p-10 text-center text-sm text-[#727987]">
              Run Live Area Discovery or Preview Demo Mode to unlock competitor-specific action plans.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {discoveredList.slice(0, 8).map((comp) => {
                const plan = comp.competitiveActionPlan;
                if (!plan) return null;
                return (
                  <div
                    key={comp.id}
                    className="bg-white border border-[#E7E9EE] rounded-[16px] elevation-1 p-5 space-y-3 text-xs"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="font-display font-bold text-base text-[#10131B]">
                          {comp.name}
                        </div>
                        <div className="text-[11px] text-[#727987]">{plan.publicEvidence}</div>
                      </div>
                      <span className="px-2 py-0.5 rounded bg-[#13B8A6]/10 text-[#0F766E] font-bold uppercase text-[10px]">
                        {comp.competitorType}
                      </span>
                    </div>

                    <div className="rounded-[10px] bg-slate-50 border border-[#E7E9EE] p-3 space-y-1.5">
                      <div>
                        <strong className="text-[#10131B]">What they do well:</strong>{' '}
                        <span className="text-[#727987]">{plan.whatTheyDoWell}</span>
                      </div>
                      <div>
                        <strong className="text-[#0F766E]">Differentiation opportunity:</strong>{' '}
                        <span className="text-[#10131B]">{plan.differentiationOpportunity}</span>
                      </div>
                      <div>
                        <strong className="text-[#10131B]">Recommended action:</strong>{' '}
                        <span className="text-[#10131B]">{plan.action}</span>
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-2 pt-1 text-[11px]">
                      <div className="bg-slate-50 rounded-[10px] p-2">
                        <div className="text-[#727987]">Est. Cost</div>
                        <div className="font-semibold text-[#10131B]">{plan.estimatedCostInr}</div>
                      </div>
                      <div className="bg-slate-50 rounded-[10px] p-2">
                        <div className="text-[#727987]">Timeline</div>
                        <div className="font-semibold text-[#10131B]">{plan.timeline}</div>
                      </div>
                      <div className="bg-slate-50 rounded-[10px] p-2">
                        <div className="text-[#727987]">Primary KPI</div>
                        <div className="font-semibold text-[#0F766E] truncate" title={plan.kpi}>
                          {plan.kpi}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Limitations Footer */}
          {research?.researchLimitations && research.researchLimitations.length > 0 && (
            <div className="bg-slate-50 border border-[#E7E9EE] rounded-[16px] p-4 text-[11px] text-[#727987] space-y-1">
              <div className="font-bold text-[#10131B]">Methodology & Data Integrity Notes</div>
              {research.researchLimitations.map((lim, i) => (
                <div key={i}>• {lim}</div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
