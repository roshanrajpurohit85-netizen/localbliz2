import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronRight,
  ExternalLink,
  MapPin,
  Plus,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import type {
  AnalysisResult,
  BusinessCategory,
  BusinessProfile,
  CompetitorEntry,
  CompetitorResearchState,
  CompetitorSynthesis,
  DiscoveredCompetitor,
} from '../types/business';
import {
  ADDRESS_NOT_LISTED,
  DROP_REASON_LABELS,
  formatAreaSummaryLine,
  type DropReason,
  type LocationScopeMode,
} from '../engine/locationBoundary';
import {
  searchAreaCompetitors,
  summarizeInAreaCompetitors,
} from '../services/googleLocalMarketService';
import { formatShortDate } from '../utils/formatters';
import { GoogleCompetitorMap } from './GoogleCompetitorMap';
import {
  Button,
  DataTable,
  Drawer,
  EmptyState,
  ErrorState,
  FilterChip,
  Input,
  Select,
  Skeleton,
} from './ds';
import { MOTION_DURATIONS, MOTION_EASE } from './motion';

interface CompetitorsPageProps {
  profile: BusinessProfile;
  analysis: AnalysisResult;
  synthesis: CompetitorSynthesis;
  mapsApiKey: string;
  isResearching: boolean;
  onRunResearch: (forceRefresh?: boolean) => void;
  onSaveResearchState: (
    research: CompetitorResearchState,
    updatedProfilePatch?: Partial<BusinessProfile>
  ) => void;
  onUpdateCompetitors: (competitors: CompetitorEntry[]) => void;
  compareIds?: string[];
  onToggleCompare?: (id: string) => void;
  selectedId?: string | null;
  onSelectCompetitor?: (id: string | null) => void;
}

const CATEGORIES: BusinessCategory[] = [
  'Clothing and fashion',
  'Restaurant and cafe',
  'Grocery and retail',
  'Electronics',
  'Beauty and personal care',
  'Education',
  'Professional services',
  'Other',
];

const SCOPE_OPTIONS = [
  { value: 'bounds', label: 'Area boundary' },
  { value: '1000', label: 'Within 1 km' },
  { value: '2000', label: 'Within 2 km' },
  { value: '3000', label: 'Within 3 km' },
  { value: '5000', label: 'Within 5 km' },
  { value: '10000', label: 'Within 10 km' },
  { value: '15000', label: 'Within 15 km' },
];

const TYPE_LABELS: Record<string, string> = {
  neighbourhood: 'Neighbourhood',
  suburb: 'Suburb',
  city: 'City',
  district: 'District',
  postal_code: 'PIN code',
  address: 'Address',
  unknown: 'Area',
};

function nextWiderRadius(currentMeters: number, scopeMode: LocationScopeMode): number {
  if (scopeMode === 'bounds') return 5000;
  if (currentMeters < 3000) return 3000;
  if (currentMeters < 5000) return 5000;
  if (currentMeters < 10000) return 10000;
  return 15000;
}

export const CompetitorsPage: React.FC<CompetitorsPageProps> = ({
  profile,
  mapsApiKey,
  isResearching,
  onSaveResearchState,
  onUpdateCompetitors,
  compareIds = [],
  onToggleCompare,
  selectedId: controlledSelectedId,
  onSelectCompetitor,
}) => {
  const reduced = useReducedMotion();
  const research = profile.discoveredResearch ?? null;
  const savedScope =
    research?.searchArea?.scopeMode === 'radius' && research?.searchArea?.radiusMeters
      ? String(research.searchArea.radiusMeters)
      : 'bounds';

  const [queryInput, setQueryInput] = useState(
    research?.searchArea?.query || profile.location || ''
  );
  const [categoryInput, setCategoryInput] = useState<string>(profile.category || 'Restaurant and cafe');
  const [keywordInput, setKeywordInput] = useState(profile.searchKeywords || '');
  const [scopeChoice, setScopeChoice] = useState<string>(
    SCOPE_OPTIONS.some((o) => o.value === savedScope) ? savedScope : 'bounds'
  );

  const [loading, setLoading] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const [showFilterDetail, setShowFilterDetail] = useState(false);
  const [showOutside, setShowOutside] = useState(false);
  const [internalSelectedId, setInternalSelectedId] = useState<string | null>(null);
  const [manualOpen, setManualOpen] = useState(false);
  const [manualName, setManualName] = useState('');
  const [manualOfferings, setManualOfferings] = useState('');
  const [manualPrice, setManualPrice] = useState<'Budget' | 'Mid-Range' | 'Premium'>('Mid-Range');
  const [manualNotes, setManualNotes] = useState('');
  const [pendingFilters, setPendingFilters] = useState<string[]>([]);
  const [appliedFilters, setAppliedFilters] = useState<string[]>([]);
  const [listDimmed, setListDimmed] = useState(false);
  const [filterAnimKey, setFilterAnimKey] = useState<string | undefined>(undefined);
  const filterTimerRef = useRef<number | null>(null);

  const selectedId = controlledSelectedId !== undefined ? controlledSelectedId : internalSelectedId;
  const setSelectedId = (id: string | null) => {
    setInternalSelectedId(id);
    onSelectCompetitor?.(id);
  };

  const inArea = research?.competitors ?? [];
  const outsideArea = research?.outsideAreaCompetitors ?? [];
  const resolved = research?.resolvedLocation ?? null;
  const candidates = research?.ambiguousCandidates ?? [];
  const filterReport = research?.filterReport ?? null;
  const scopeMode: LocationScopeMode =
    research?.searchArea?.scopeMode === 'radius' ? 'radius' : 'bounds';
  const activeRadius = research?.searchArea?.radiusMeters ?? resolved?.recommendedRadiusMeters ?? 2500;
  const providerLabel = research?.providerLabel || research?.providerSummary || 'Directory';
  const searchedAt = research?.researchedAt ?? null;
  const isStale = useMemo(() => {
    if (!searchedAt) return false;
    const ms = Date.now() - Date.parse(searchedAt);
    return Number.isFinite(ms) && ms > 24 * 60 * 60 * 1000;
  }, [searchedAt]);

  const resultState =
    localError || research?.resultState === 'error'
      ? 'error'
      : !research
        ? 'idle'
        : inArea.length === 0
          ? 'zero'
          : inArea.length <= 3
            ? 'few'
            : 'normal';

  const summaryStats = useMemo(() => summarizeInAreaCompetitors(inArea), [inArea]);

  useEffect(() => {
    if (filterTimerRef.current !== null) {
      window.clearTimeout(filterTimerRef.current);
      filterTimerRef.current = null;
    }
    setPendingFilters([]);
    setAppliedFilters([]);
    setListDimmed(false);
    setFilterAnimKey(undefined);
    return () => {
      if (filterTimerRef.current !== null) {
        window.clearTimeout(filterTimerRef.current);
      }
    };
  }, [searchedAt, profile.id]);

  const filterChips = useMemo(() => {
    if (inArea.length < 2) return [];
    const defs: Array<{ id: string; label: string; test: (c: DiscoveredCompetitor) => boolean }> = [
      { id: 'rated-4', label: 'Rated 4.0+', test: (c) => c.publicRating !== null && c.publicRating >= 4 },
      { id: 'has-site', label: 'Has website', test: (c) => Boolean(c.websiteUrl) },
      { id: 'within-2km', label: 'Within 2 km', test: (c) => c.distanceKm !== null && c.distanceKm <= 2 },
      { id: 'direct', label: 'Direct', test: (c) => c.competitorType === 'direct' },
    ];
    const seenPrices = new Set<string>();
    for (const c of inArea) {
      const p = (c.pricePositioning || '').trim();
      if (p && p !== 'Not publicly available' && !seenPrices.has(p)) {
        seenPrices.add(p);
        defs.push({ id: `price:${p}`, label: p, test: (row) => (row.pricePositioning || '').trim() === p });
      }
    }
    return defs
      .map((d) => ({ ...d, count: inArea.filter(d.test).length }))
      .filter((d) => d.count > 0 && d.count < inArea.length);
  }, [inArea]);

  const applyFilterChange = (next: string[]) => {
    setPendingFilters(next);
    if (filterTimerRef.current !== null) {
      window.clearTimeout(filterTimerRef.current);
      filterTimerRef.current = null;
    }
    if (reduced) {
      setAppliedFilters(next);
      setListDimmed(false);
      return;
    }
    setListDimmed(true);
    filterTimerRef.current = window.setTimeout(() => {
      setAppliedFilters(next);
      setFilterAnimKey(`f-${Date.now()}`);
      setListDimmed(false);
      filterTimerRef.current = null;
    }, 140);
  };

  const toggleFilterChip = (id: string) => {
    const next = pendingFilters.includes(id)
      ? pendingFilters.filter((x) => x !== id)
      : [...pendingFilters, id];
    applyFilterChange(next);
  };

  const filteredInArea = useMemo(() => {
    if (appliedFilters.length === 0) return inArea;
    return inArea.filter((row) =>
      appliedFilters.every((fid) => {
        if (fid === 'rated-4') return row.publicRating !== null && row.publicRating >= 4;
        if (fid === 'has-site') return Boolean(row.websiteUrl);
        if (fid === 'within-2km') return row.distanceKm !== null && row.distanceKm <= 2;
        if (fid === 'direct') return row.competitorType === 'direct';
        if (fid.startsWith('price:')) return (row.pricePositioning || '').trim() === fid.slice(6);
        return true;
      })
    );
  }, [inArea, appliedFilters]);

  const selectedCompetitor = useMemo(
    () =>
      inArea.find((c) => c.id === selectedId) ??
      outsideArea.find((c) => c.id === selectedId) ??
      null,
    [inArea, outsideArea, selectedId]
  );

  const summaryLine = useMemo(() => {
    if (!research) return '';
    if (!resolved) {
      return research.providerWarning || research.statusMessage || '';
    }
    return formatAreaSummaryLine({
      count: inArea.length,
      category: categoryInput,
      areaName: resolved.name,
      updatedAtIso: searchedAt,
      providerLabel,
      scopeMode,
      radiusMeters: activeRadius,
    });
  }, [research, resolved, inArea.length, categoryInput, searchedAt, providerLabel, scopeMode, activeRadius]);

  const runSearch = async (opts?: {
    query?: string;
    placeId?: string;
    scope?: string;
    forceRefresh?: boolean;
  }) => {
    const q = (opts?.query ?? queryInput).trim();
    const pid = opts?.placeId?.trim();
    if (!q && !pid) {
      setLocalError('Enter a neighbourhood, city, or 6-digit PIN code first.');
      return;
    }
    const chosenScope = opts?.scope ?? scopeChoice;
    const mode: LocationScopeMode = chosenScope === 'bounds' ? 'bounds' : 'radius';
    const radiusMeters = mode === 'radius' ? Number(chosenScope) : undefined;

    setLoading(true);
    setLocalError(null);
    setShowFilterDetail(false);
    try {
      const res = await searchAreaCompetitors({
        query: q || undefined,
        placeId: pid,
        category: categoryInput,
        keyword: keywordInput.trim() || undefined,
        scopeMode: mode,
        radiusMeters,
        businessName: profile.businessName,
        forceRefresh: Boolean(opts?.forceRefresh),
        includeOutsideNearest: true,
      });
      if (!res.ok) {
        setLocalError(res.error || 'Could not complete the area search. Please retry.');
        return;
      }
      if (opts?.query) setQueryInput(opts.query);
      if (opts?.scope) setScopeChoice(opts.scope);
      onSaveResearchState(res, {
        ...(res.resolvedLocation ? { locationCoords: res.resolvedLocation.center } : {}),
        ...(keywordInput.trim() !== (profile.searchKeywords || '')
          ? { searchKeywords: keywordInput.trim() }
          : {}),
      });
      if (res.competitors.length === 0 && (res.outsideAreaCompetitors?.length ?? 0) > 0) {
        setShowOutside(true);
      } else {
        setShowOutside(false);
      }
    } catch {
      setLocalError('The directory service could not be reached. Check your connection and retry.');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void runSearch();
  };

  const handleAddManual = (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualName.trim()) return;
    const next: CompetitorEntry = {
      id: `manual-${Date.now()}`,
      name: manualName.trim().slice(0, 100),
      offerings: manualOfferings.trim().slice(0, 160) || profile.category,
      priceRange: manualPrice,
      marketingChannels: [],
      strengths: manualNotes.trim().slice(0, 240),
      weaknesses: '',
    };
    onUpdateCompetitors([...profile.competitors, next]);
    setManualName('');
    setManualOfferings('');
    setManualNotes('');
    setManualOpen(false);
  };

  const busy = loading || isResearching;
  const droppedEntries = filterReport
    ? (Object.entries(filterReport.droppedByReason) as Array<[DropReason, number]>).filter(
        ([, count]) => count > 0
      )
    : [];
  const widerMeters = nextWiderRadius(activeRadius, scopeMode);

  return (
    <div className="space-y-8">
      {/* Search form — rounded white card matching Stitch 05_my_market */}
      <form
        onSubmit={handleSubmit}
        className="rounded-[16px] border border-[#E2E6EC] bg-white p-5 ds-elevation-sm grid grid-cols-1 md:grid-cols-12 gap-3 items-end"
      >
        <Input
          wrapperClassName="md:col-span-3"
          label="Area or PIN code"
          placeholder="e.g. Navi Mumbai, Vashi, or 400703"
          value={queryInput}
          onChange={(e) => setQueryInput(e.target.value)}
        />
        <Select
          wrapperClassName="md:col-span-3"
          label="Category"
          value={categoryInput}
          onChange={(e) => setCategoryInput(e.target.value)}
          options={CATEGORIES.map((c) => ({ value: c, label: c }))}
        />
        <Input
          wrapperClassName="md:col-span-2"
          label="Keyword (optional)"
          placeholder="e.g. biryani, kurta"
          value={keywordInput}
          onChange={(e) => setKeywordInput(e.target.value)}
        />
        <Select
          wrapperClassName="md:col-span-2"
          label="Scope"
          value={scopeChoice}
          onChange={(e) => setScopeChoice(e.target.value)}
          options={SCOPE_OPTIONS}
        />
        <div className="md:col-span-2">
          <Button type="submit" variant="primary" fullWidth disabled={busy}>
            {busy ? 'Searching…' : 'Search'}
          </Button>
        </div>
      </form>

      {/* Disambiguation: "Did you mean" chips */}
      {!busy && (candidates.length > 1 || resolved?.partialMatch) && (
        <div className="flex flex-wrap items-center gap-2 text-[13px]">
          <span className="text-[#566374]">Did you mean:</span>
          {candidates.map((cand) => {
            const isCurrent = resolved?.placeId === cand.placeId;
            return (
              <button
                key={cand.placeId}
                type="button"
                onClick={() =>
                  void runSearch({ query: cand.displayName, placeId: cand.placeId, scope: 'bounds' })
                }
                className={`px-2.5 py-1 rounded-[4px] border text-[13px] transition-colors cursor-pointer ${
                  isCurrent
                    ? 'border-[#0C1420] text-[#0C1420] bg-white font-medium'
                    : 'border-[#E3E8E3] text-[#566374] hover:border-[#0C1420] hover:text-[#0C1420]'
                }`}
              >
                {cand.displayName}
              </button>
            );
          })}
        </div>
      )}

      {/* Loading skeleton */}
      {busy && (
        <div className="space-y-4">
          <Skeleton className="h-[240px] w-full" />
          <Skeleton className="h-40 w-full" />
        </div>
      )}

      {/* Error state */}
      {!busy && resultState === 'error' && (
        <ErrorState
          title="Area search could not complete"
          reason={localError || research?.statusMessage || 'The directory did not respond.'}
          action={
            <Button variant="secondary" onClick={() => void runSearch({ forceRefresh: true })}>
              Retry search
            </Button>
          }
        />
      )}

      {/* Idle empty state — 1 sentence + 1 button */}
      {!busy && resultState === 'idle' && (
        <EmptyState
          title="No area searched yet"
          description="Search your neighbourhood or 6-digit PIN code to list online competitors strictly inside its boundary."
          action={
            <Button variant="secondary" onClick={() => void runSearch()}>
              Search {profile.location || 'area'}
            </Button>
          }
        />
      )}

      {/* Resolved area header, boundary map & summary line */}
      {!busy && research && resultState !== 'error' && (
        <>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-5 space-y-4">
              {resolved && (
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2 text-[11px] uppercase tracking-[0.06em] text-[#566374] font-medium">
                    <MapPin className="w-3.5 h-3.5 text-[#172538]" strokeWidth={1.5} aria-hidden="true" />
                    <span>Searched area</span>
                    <span>·</span>
                    <span>{TYPE_LABELS[resolved.type] || 'Area'}</span>
                    {resolved.pinCodes.length > 0 && (
                      <>
                        <span>·</span>
                        <span className="tabular-nums">PIN {resolved.pinCodes[0]}</span>
                      </>
                    )}
                  </div>
                  <div className="text-[20px] font-medium text-[#0C1420] leading-snug">
                    {resolved.name}
                    {resolved.parentRegion ? (
                      <span className="text-[#566374] font-normal">, {resolved.parentRegion}</span>
                    ) : null}
                  </div>
                </div>
              )}

              {summaryLine && (
                <p className="text-[13px] text-[#566374] tabular-nums leading-relaxed">
                  {summaryLine}
                  {research.cached ? ' · cached' : ''}
                </p>
              )}

              {isStale && (
                <div className="flex flex-wrap items-center gap-3 text-[13px] text-[#8F5A16]">
                  <span>Results are older than 24 hours ({formatShortDate(searchedAt)}).</span>
                  <button
                    type="button"
                    onClick={() => void runSearch({ forceRefresh: true })}
                    className="inline-flex items-center gap-1 underline underline-offset-4 hover:text-[#0C1420] cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" strokeWidth={1.5} aria-hidden="true" />
                    Refresh
                  </button>
                </div>
              )}

              {research.providerWarning && (
                <p className="text-[13px] text-[#8F5A16] max-w-[65ch]">{research.providerWarning}</p>
              )}

              {resultState === 'few' && (
                <p className="text-[13px] text-[#566374] max-w-[65ch]">
                  Only {inArea.length} matching {inArea.length === 1 ? 'listing' : 'listings'} found
                  inside this boundary. Smaller shops may not be listed online.
                </p>
              )}

              {/* Quiet filter transparency */}
              {filterReport && (
                <div className="pt-2 border-t border-[#E3E8E3] space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[13px]">
                    <button
                      type="button"
                      onClick={() => setShowFilterDetail((v) => !v)}
                      className="inline-flex items-center gap-1 text-[#566374] hover:text-[#0C1420] cursor-pointer"
                      aria-expanded={showFilterDetail}
                    >
                      {showFilterDetail ? (
                        <ChevronDown className="w-3.5 h-3.5" strokeWidth={1.5} aria-hidden="true" />
                      ) : (
                        <ChevronRight className="w-3.5 h-3.5" strokeWidth={1.5} aria-hidden="true" />
                      )}
                      <span className="tabular-nums">
                        {filterReport.totalReceived} retrieved · {filterReport.keptCount} inside area ·{' '}
                        {filterReport.droppedCount} dropped
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => void runSearch({ forceRefresh: true })}
                      className="inline-flex items-center gap-1 text-[13px] text-[#566374] hover:text-[#0C1420] cursor-pointer"
                    >
                      <RefreshCw className="w-3.5 h-3.5" strokeWidth={1.5} aria-hidden="true" />
                      Refresh
                    </button>
                  </div>
                  {showFilterDetail && (
                    <dl className="grid grid-cols-1 gap-1 text-[12.5px] text-[#566374] pl-4">
                      {droppedEntries.length === 0 ? (
                        <dd>No listings were dropped by boundary or address checks.</dd>
                      ) : (
                        droppedEntries.map(([reason, count]) => (
                          <div key={reason} className="flex items-center justify-between gap-4">
                            <dt>{DROP_REASON_LABELS[reason] || reason}</dt>
                            <dd className="tabular-nums text-[#17222D]">{count}</dd>
                          </div>
                        ))
                      )}
                    </dl>
                  )}
                </div>
              )}

              {/* Explicit derived metrics with exact sample basis */}
              {inArea.length > 0 && (
                <div className="pt-3 border-t border-[#E2E6EC] space-y-2">
                  <div className="grid grid-cols-3 gap-4">
                    <div>
                      <div className="type-label text-[#4E5A6B]">Average rating</div>
                      <div className="text-[22px] font-semibold text-[#10131B] tabular-nums mt-0.5">
                        {summaryStats.avgRating !== null ? `${summaryStats.avgRating.toFixed(1)} / 5` : '—'}
                      </div>
                      <div className="text-[12px] text-[#4E5A6B] tabular-nums">
                        {summaryStats.ratedCount > 0
                          ? `Across ${summaryStats.ratedCount} rated in-area`
                          : 'No ratings listed'}
                      </div>
                    </div>
                    <div>
                      <div className="type-label text-[#4E5A6B]">Reviews</div>
                      <div className="text-[22px] font-semibold text-[#10131B] tabular-nums mt-0.5">
                        {summaryStats.ratedCount > 0
                          ? summaryStats.totalReviews.toLocaleString('en-IN')
                          : '—'}
                      </div>
                      <div className="text-[12px] text-[#4E5A6B]">In-area total</div>
                    </div>
                    <div>
                      <div className="type-label text-[#4E5A6B]">With website</div>
                      <div className="text-[22px] font-semibold text-[#10131B] tabular-nums mt-0.5">
                        {summaryStats.websiteCount} / {summaryStats.total}
                      </div>
                      <div className="text-[12px] text-[#4E5A6B] tabular-nums">
                        {summaryStats.noWebsiteCount} without
                      </div>
                    </div>
                  </div>
                  <p
                    data-provenance={profile.isDemo ? 'Sample data · in-area only' : `${providerLabel} · in-area only`}
                    className="text-[11px] uppercase tracking-[0.06em] text-[#5D697A]"
                  >
                    {profile.isDemo ? 'Sample data · in-area only' : `${providerLabel} · in-area only`}
                  </p>
                </div>
              )}
            </div>

            <div className="lg:col-span-7">
              <GoogleCompetitorMap
                apiKey={mapsApiKey}
                center={resolved?.center ?? null}
                bounds={resolved?.bounds ?? null}
                scopeMode={scopeMode}
                radiusMeters={activeRadius}
                areaLabel={resolved?.name || queryInput}
                competitors={inArea}
                outsideCompetitors={outsideArea}
                searchKey={`${searchedAt || resolved?.placeId || 'init'}-${inArea.length}`}
                zeroResultMessage={
                  resolved
                    ? `No ${categoryInput.toLowerCase()} listings found inside ${resolved.name}.`
                    : undefined
                }
                selectedId={selectedId}
                onSelectCompetitor={(c) => setSelectedId(c.id)}
                heightClass="h-[260px]"
              />
            </div>
          </div>

          {/* Zero-result state */}
          {resultState === 'zero' && (
            <div className="py-6 border-t border-b border-[#E3E8E3] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <p className="text-[15px] text-[#17222D] max-w-[65ch]">
                {resolved
                  ? `No ${categoryInput.toLowerCase()} listings were found inside ${scopeMode === 'radius' ? `${(activeRadius / 1000).toFixed(1)} km of ` : ''}${resolved.name}.`
                  : `No matching location found for "${queryInput}". Check the spelling or enter a 6-digit PIN code.`}
              </p>
              {resolved && research.wideningAvailable !== false && (
                <Button
                  variant="secondary"
                  onClick={() => void runSearch({ scope: String(widerMeters) })}
                >
                  Search within {widerMeters / 1000} km
                </Button>
              )}
            </div>
          )}

          {/* Primary supporting table: strictly in-area listings */}
          {inArea.length > 0 && (
            <section className="space-y-3">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h3 className="type-section text-[#10131B]">
                  In-area listings ({inArea.length})
                </h3>
                <span className="text-[13px] text-[#4E5A6B]">
                  Only businesses inside {resolved?.name || 'the searched boundary'} are counted.
                </span>
              </div>

              {filterChips.length > 0 && (
                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filter in-area listings">
                    {filterChips.map((chip) => (
                      <FilterChip
                        key={chip.id}
                        label={chip.label}
                        count={chip.count}
                        active={pendingFilters.includes(chip.id)}
                        onClick={() => toggleFilterChip(chip.id)}
                      />
                    ))}
                    <AnimatePresence initial={false}>
                      {pendingFilters.length > 0 && (
                        <motion.button
                          key="clear-filters"
                          type="button"
                          initial={reduced ? { opacity: 1 } : { opacity: 0, scale: 0.9 }}
                          animate={{ opacity: 1, scale: 1 }}
                          exit={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.9 }}
                          transition={{ duration: 0.16, ease: MOTION_EASE }}
                          onClick={() => applyFilterChange([])}
                          className="h-8 px-2.5 text-[12.5px] font-medium text-[#4E5A6B] hover:text-[#10131B] underline underline-offset-4 cursor-pointer"
                        >
                          Clear
                        </motion.button>
                      )}
                    </AnimatePresence>
                  </div>
                  <p
                    data-filter-summary="true"
                    aria-live="polite"
                    className="text-[13px] font-medium text-[#4E5A6B] tabular-nums"
                  >
                    {filteredInArea.length} {filteredInArea.length === 1 ? 'result' : 'results'} in{' '}
                    {resolved?.name || 'area'}
                    {appliedFilters.length > 0 ? ` (filtered from ${inArea.length})` : ''}
                  </p>
                </div>
              )}

              {filteredInArea.length === 0 && appliedFilters.length > 0 ? (
                <EmptyState
                  title="No listings match the selected filters."
                  description={`None of the ${inArea.length} in-area listings in ${
                    resolved?.name || 'this area'
                  } match all active filters.`}
                  actionLabel="Clear filters"
                  onAction={() => applyFilterChange([])}
                />
              ) : (
              <DataTable
                caption={`In-area ${categoryInput.toLowerCase()} listings`}
                rows={filteredInArea}
                rowKey={(c) => c.id}
                dimmed={listDimmed}
                animateRowsKey={filterAnimKey}
                onRowClick={(c) => setSelectedId(c.id)}
                selectedRowKey={selectedId ?? undefined}
                columns={[
                  ...(onToggleCompare
                    ? [
                        {
                          key: 'compare',
                          header: '',
                          render: (c: DiscoveredCompetitor) => (
                            <input
                              type="checkbox"
                              checked={compareIds.includes(c.id)}
                              onChange={() => onToggleCompare(c.id)}
                              onClick={(e) => e.stopPropagation()}
                              aria-label={`Compare ${c.name}`}
                              className="w-3.5 h-3.5 accent-[#0C1420] cursor-pointer"
                            />
                          ),
                        },
                      ]
                    : []),
                  {
                    key: 'name',
                    header: 'Business',
                    sortValue: (c) => c.name.toLowerCase(),
                    render: (c) => (
                      <div className="min-w-[180px]">
                        <div className="font-medium text-[#0C1420]">{c.name}</div>
                        <div className="text-[12px] text-[#566374] truncate max-w-[300px]">
                          {c.addressUnavailable ? ADDRESS_NOT_LISTED : c.location}
                        </div>
                      </div>
                    ),
                  },
                  {
                    key: 'category',
                    header: 'Type',
                    sortValue: (c) => c.category.toLowerCase(),
                    render: (c) => (
                      <span className="text-[#566374] capitalize">{c.category}</span>
                    ),
                  },
                  {
                    key: 'distanceKm',
                    header: 'Distance',
                    align: 'right',
                    sortValue: (c) => c.distanceKm ?? 999,
                    render: (c) => (
                      <span className="tabular-nums text-[#17222D]">
                        {c.distanceKm !== null ? `${c.distanceKm.toFixed(1)} km` : '—'}
                      </span>
                    ),
                  },
                  {
                    key: 'publicRating',
                    header: 'Rating',
                    align: 'right',
                    sortValue: (c) => c.publicRating ?? -1,
                    render: (c) => (
                      <span className="tabular-nums text-[#17222D]">
                        {c.publicRating !== null ? c.publicRating.toFixed(1) : '—'}
                      </span>
                    ),
                  },
                  {
                    key: 'reviewCount',
                    header: 'Reviews',
                    align: 'right',
                    sortValue: (c) => c.reviewCount ?? -1,
                    render: (c) => (
                      <span className="tabular-nums text-[#566374]">
                        {c.reviewCount !== null ? c.reviewCount.toLocaleString('en-IN') : '—'}
                      </span>
                    ),
                  },
                  {
                    key: 'pricePositioning',
                    header: 'Price',
                    sortValue: (c) => c.pricePositioning || '',
                    render: (c) => (
                      <span className="text-[#566374]">
                        {c.pricePositioning && c.pricePositioning !== 'Not publicly available'
                          ? c.pricePositioning
                          : '—'}
                      </span>
                    ),
                  },
                  {
                    key: 'websiteUrl',
                    header: 'Site',
                    render: (c) =>
                      c.websiteUrl ? (
                        <a
                          href={c.websiteUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          className="inline-flex items-center gap-1 text-[#0C7A6E] hover:underline"
                        >
                          <span>Visit</span>
                          <ExternalLink className="w-3 h-3" strokeWidth={1.5} aria-hidden="true" />
                        </a>
                      ) : (
                        <span className="text-[#566374]">None</span>
                      ),
                  },
                ]}
              />
              )}
            </section>
          )}

          {/* Visually separate "Nearest outside your area" — NEVER mixed into counts/charts/averages */}
          {outsideArea.length > 0 && (
            <section className="pt-6 border-t border-[#E3E8E3] space-y-3">
              <button
                type="button"
                onClick={() => setShowOutside((v) => !v)}
                aria-expanded={showOutside}
                className="w-full flex items-center justify-between gap-4 text-left cursor-pointer"
              >
                <div className="space-y-0.5">
                  <div className="flex items-center gap-1.5 text-[15px] font-medium text-[#566374]">
                    {showOutside ? (
                      <ChevronDown className="w-4 h-4" strokeWidth={1.5} aria-hidden="true" />
                    ) : (
                      <ChevronRight className="w-4 h-4" strokeWidth={1.5} aria-hidden="true" />
                    )}
                    <span>Nearest outside your area ({outsideArea.length})</span>
                  </div>
                  <p className="text-[12.5px] text-[#566374] pl-5.5">
                    Excluded from counts, averages, charts, and recommendations.
                  </p>
                </div>
              </button>

              <AnimatePresence initial={false}>
                {showOutside && (
                  <motion.div
                    initial={reduced ? false : { opacity: 0, y: -6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={reduced ? { opacity: 0 } : { opacity: 0, y: -6 }}
                    transition={{ duration: MOTION_DURATIONS.normal, ease: MOTION_EASE }}
                  >
                    <div className="bg-[#F5F6F8] border border-dashed border-[#9AA5B4] rounded-[10px] divide-y divide-dashed divide-[#CFD6E0] opacity-85">
                      {outsideArea.map((c) => (
                        <div
                          key={c.id}
                          className="px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[13px] hover:bg-white/70"
                        >
                          <div className="min-w-0 space-y-0.5">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-medium text-[#4E5A6B] truncate">{c.name}</span>
                              <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10.5px] font-medium border border-dashed border-[#9AA5B4] text-[#4E5A6B] bg-white/70">
                                Outside area
                              </span>
                            </div>
                            <div className="text-[12.5px] text-[#5D697A] truncate">
                              {c.detectedArea || (c.addressUnavailable ? ADDRESS_NOT_LISTED : c.location)}
                              {c.dropReason
                                ? ` · ${DROP_REASON_LABELS[c.dropReason as DropReason] || c.dropReason}`
                                : ''}
                            </div>
                          </div>
                          <div className="flex items-center gap-4 shrink-0 tabular-nums text-[#5D697A]">
                            <span>{c.distanceKm !== null ? `${c.distanceKm.toFixed(1)} km` : '—'}</span>
                            <span>{c.publicRating !== null ? `${c.publicRating.toFixed(1)} / 5` : '—'}</span>
                            {c.googleMapsUri && (
                              <a
                                href={c.googleMapsUri}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-[#0B7A6E] hover:underline font-medium"
                              >
                                Map
                              </a>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </section>
          )}
        </>
      )}

      {/* Owner-entered unlisted shops (kept separate from live directory stats) */}
      <section className="pt-6 border-t border-[#E3E8E3] space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h3 className="text-[16px] font-medium text-[#0C1420]">
              Added by you ({profile.competitors.length})
            </h3>
            <p className="text-[13px] text-[#566374]">
              Track nearby shops that are not listed online.
            </p>
          </div>
          <Button variant="ghost" size="sm" onClick={() => setManualOpen(true)}>
            <Plus className="w-3.5 h-3.5" strokeWidth={1.5} aria-hidden="true" />
            <span>Add shop</span>
          </Button>
        </div>

        {profile.competitors.length > 0 && (
          <div className="divide-y divide-[#E3E8E3] border-t border-b border-[#E3E8E3]">
            {profile.competitors.map((comp) => (
              <div
                key={comp.id}
                className="group py-3 px-2 -mx-2 rounded-[8px] flex items-center justify-between gap-4 text-[13.5px] hover:bg-[#F5F6F8]/80"
              >
                <div className="min-w-0">
                  <div className="font-medium text-[#10131B] group-hover:text-[#0B7A6E]">
                    {comp.name}
                    {comp.isHypothetical ? (
                      <span className="ml-2 text-[12px] font-normal text-[#4E5A6B]">Sample</span>
                    ) : null}
                  </div>
                  <div className="text-[12.5px] text-[#4E5A6B] truncate">
                    {comp.offerings} · {comp.priceRange}
                    {comp.strengths ? ` · ${comp.strengths}` : ''}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    onUpdateCompetitors(profile.competitors.filter((x) => x.id !== comp.id))
                  }
                  aria-label={`Remove ${comp.name}`}
                  className="text-[#4E5A6B] hover:text-[#B03632] cursor-pointer shrink-0"
                >
                  <Trash2 className="w-4 h-4" strokeWidth={1.5} aria-hidden="true" />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Detail drawer for clicked listing */}
      <Drawer
        open={Boolean(selectedCompetitor)}
        onClose={() => setSelectedId(null)}
        title={selectedCompetitor?.name || ''}
        description={
          selectedCompetitor
            ? `${selectedCompetitor.category} · ${selectedCompetitor.dropReason ? 'Outside searched area' : 'Inside searched area'}`
            : ''
        }
      >
        {selectedCompetitor && (
          <div className="space-y-5 text-[14px]">
            <dl className="divide-y divide-[#E3E8E3] border-t border-b border-[#E3E8E3]">
              <div className="py-2.5 flex justify-between gap-4">
                <dt className="text-[#566374]">Address</dt>
                <dd className="text-right text-[#17222D] max-w-[65%]">
                  {selectedCompetitor.addressUnavailable
                    ? ADDRESS_NOT_LISTED
                    : selectedCompetitor.location}
                </dd>
              </div>
              <div className="py-2.5 flex justify-between gap-4">
                <dt className="text-[#566374]">Distance from centre</dt>
                <dd className="tabular-nums text-[#17222D]">
                  {selectedCompetitor.distanceKm !== null
                    ? `${selectedCompetitor.distanceKm.toFixed(1)} km`
                    : '—'}
                </dd>
              </div>
              <div className="py-2.5 flex justify-between gap-4">
                <dt className="text-[#566374]">Public rating</dt>
                <dd className="tabular-nums text-[#17222D]">
                  {selectedCompetitor.publicRating !== null
                    ? `${selectedCompetitor.publicRating.toFixed(1)} / 5 (${(selectedCompetitor.reviewCount ?? 0).toLocaleString('en-IN')} reviews)`
                    : 'Not listed'}
                </dd>
              </div>
              <div className="py-2.5 flex justify-between gap-4">
                <dt className="text-[#566374]">Price tier</dt>
                <dd className="text-[#17222D]">{selectedCompetitor.pricePositioning || 'Not listed'}</dd>
              </div>
              {selectedCompetitor.openingHours && (
                <div className="py-2.5 flex justify-between gap-4">
                  <dt className="text-[#566374]">Hours</dt>
                  <dd className="text-right text-[#17222D]">{selectedCompetitor.openingHours}</dd>
                </div>
              )}
              <div className="py-2.5 flex justify-between gap-4">
                <dt className="text-[#566374]">Source</dt>
                <dd className="text-[#17222D]">
                  {selectedCompetitor.sources?.[0]?.sourceName || providerLabel} ·{' '}
                  {formatShortDate(selectedCompetitor.lastResearchedAt)}
                </dd>
              </div>
            </dl>

            <div className="flex flex-wrap gap-2">
              {selectedCompetitor.googleMapsUri && (
                <a
                  href={selectedCompetitor.googleMapsUri}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 h-9 px-3 rounded-[6px] border border-[#E3E8E3] text-[13px] font-medium text-[#0C1420] hover:border-[#0C1420]"
                >
                  Open in Google Maps
                  <ExternalLink className="w-3.5 h-3.5" strokeWidth={1.5} aria-hidden="true" />
                </a>
              )}
              {selectedCompetitor.googleReviewsUri && (
                <a
                  href={selectedCompetitor.googleReviewsUri}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 h-9 px-3 rounded-[6px] border border-[#E3E8E3] text-[13px] font-medium text-[#0C1420] hover:border-[#0C1420]"
                >
                  Read reviews on Google
                  <ExternalLink className="w-3.5 h-3.5" strokeWidth={1.5} aria-hidden="true" />
                </a>
              )}
              {selectedCompetitor.websiteUrl && (
                <a
                  href={selectedCompetitor.websiteUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 h-9 px-3 rounded-[6px] border border-[#E3E8E3] text-[13px] font-medium text-[#0C1420] hover:border-[#0C1420]"
                >
                  Website
                  <ExternalLink className="w-3.5 h-3.5" strokeWidth={1.5} aria-hidden="true" />
                </a>
              )}
            </div>
          </div>
        )}
      </Drawer>

      {/* Manual competitor drawer */}
      <Drawer
        open={manualOpen}
        onClose={() => setManualOpen(false)}
        title="Add an unlisted competitor"
        description="Saved only to your workspace and kept separate from directory averages."
      >
        <form onSubmit={handleAddManual} className="space-y-4">
          <Input
            label="Shop name"
            required
            value={manualName}
            onChange={(e) => setManualName(e.target.value)}
            placeholder="e.g. Sharma Textiles"
          />
          <Input
            label="What they sell"
            value={manualOfferings}
            onChange={(e) => setManualOfferings(e.target.value)}
            placeholder="e.g. Everyday cotton wear"
          />
          <Select
            label="Price tier"
            value={manualPrice}
            onChange={(e) => setManualPrice(e.target.value as 'Budget' | 'Mid-Range' | 'Premium')}
            options={[
              { value: 'Budget', label: 'Budget' },
              { value: 'Mid-Range', label: 'Mid-Range' },
              { value: 'Premium', label: 'Premium' },
            ]}
          />
          <Input
            label="Note (optional)"
            value={manualNotes}
            onChange={(e) => setManualNotes(e.target.value)}
            placeholder="e.g. Busy on Sunday evenings, lower prices on shirts"
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" onClick={() => setManualOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="dark">
              Save shop
            </Button>
          </div>
        </form>
      </Drawer>
    </div>
  );
};
