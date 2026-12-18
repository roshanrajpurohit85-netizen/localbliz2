import React, { useMemo, useState } from 'react';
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
  Input,
  Select,
  Skeleton,
} from './ds';
import { MOTION_DURATIONS, MOTION_EASE, Reveal } from './motion';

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
        className="rounded-[16px] border border-[#E2E5DF] bg-white p-5 ds-elevation-sm grid grid-cols-1 md:grid-cols-12 gap-3 items-end"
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
                <div className="pt-3 border-t border-[#E3E8E3] grid grid-cols-3 gap-4">
                  <div>
                    <div className="type-label text-[#566374]">Average rating</div>
                    <div className="text-[22px] font-medium text-[#0C1420] tabular-nums mt-0.5">
                      {summaryStats.avgRating !== null ? `${summaryStats.avgRating.toFixed(1)} / 5` : '—'}
                    </div>
                    <div className="text-[12px] text-[#566374] tabular-nums">
                      {summaryStats.ratedCount > 0
                        ? `Across ${summaryStats.ratedCount} rated in-area`
                        : 'No ratings listed'}
                    </div>
                  </div>
                  <div>
                    <div className="type-label text-[#566374]">Reviews</div>
                    <div className="text-[22px] font-medium text-[#0C1420] tabular-nums mt-0.5">
                      {summaryStats.ratedCount > 0
                        ? summaryStats.totalReviews.toLocaleString('en-IN')
                        : '—'}
                    </div>
                    <div className="text-[12px] text-[#566374]">In-area total</div>
                  </div>
                  <div>
                    <div className="type-label text-[#566374]">With website</div>
                    <div className="text-[22px] font-medium text-[#0C1420] tabular-nums mt-0.5">
                      {summaryStats.websiteCount} / {summaryStats.total}
                    </div>
                    <div className="text-[12px] text-[#566374] tabular-nums">
                      {summaryStats.noWebsiteCount} without
                    </div>
                  </div>
                </div>
              )}
            </div>

            <Reveal delay={0.08} className="lg:col-span-7">
              <GoogleCompetitorMap
                apiKey={mapsApiKey}
                center={resolved?.center ?? null}
                bounds={resolved?.bounds ?? null}
                scopeMode={scopeMode}
                radiusMeters={activeRadius}
                areaLabel={resolved?.name || queryInput}
                competitors={inArea}
                selectedId={selectedId}
                onSelectCompetitor={(c) => setSelectedId(c.id)}
                heightClass="h-[260px]"
              />
            </Reveal>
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
                <h3 className="type-section text-[#0C1420]">
                  In-area listings ({inArea.length})
                </h3>
                <span className="text-[13px] text-[#566374]">
                  Only businesses inside {resolved?.name || 'the searched boundary'} are counted.
                </span>
              </div>

              <DataTable
                caption={`In-area ${categoryInput.toLowerCase()} listings`}
                rows={inArea}
                rowKey={(c) => c.id}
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
                    initial={reduced ? false : { opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: MOTION_DURATIONS.normal, ease: MOTION_EASE }}
                    className="overflow-hidden"
                  >
                    <div className="bg-[#F5F6F2] border border-dashed border-[#D4DCD6] rounded-[10px] divide-y divide-[#E3E8E3]">
                      {outsideArea.map((c, idx) => (
                        <motion.div
                          key={c.id}
                          initial={reduced ? false : { opacity: 0, y: 10 }}
                          whileInView={{ opacity: 1, y: 0 }}
                          viewport={{ once: true, amount: 0.1 }}
                          transition={{
                            duration: 0.45,
                            delay: Math.min(idx, 6) * 0.05,
                            ease: MOTION_EASE,
                          }}
                          className="px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[13px] transition-colors duration-[160ms] hover:bg-white/75"
                        >
                          <div className="min-w-0">
                            <div className="font-medium text-[#17222D] truncate">{c.name}</div>
                            <div className="text-[12.5px] text-[#566374] truncate">
                              {c.detectedArea || (c.addressUnavailable ? ADDRESS_NOT_LISTED : c.location)}
                              {c.dropReason
                                ? ` · ${DROP_REASON_LABELS[c.dropReason as DropReason] || c.dropReason}`
                                : ''}
                            </div>
                          </div>
                          <div className="flex items-center gap-4 shrink-0 tabular-nums text-[#566374]">
                            <span>{c.distanceKm !== null ? `${c.distanceKm.toFixed(1)} km` : '—'}</span>
                            <span>{c.publicRating !== null ? `${c.publicRating.toFixed(1)} / 5` : '—'}</span>
                            {c.googleMapsUri && (
                              <a
                                href={c.googleMapsUri}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-[#006B5F] hover:underline font-medium"
                              >
                                Map
                              </a>
                            )}
                          </div>
                        </motion.div>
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
            {profile.competitors.map((comp, idx) => (
              <motion.div
                key={comp.id}
                initial={reduced ? false : { opacity: 0, y: 10 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.1 }}
                transition={{
                  duration: 0.45,
                  delay: Math.min(idx, 6) * 0.05,
                  ease: MOTION_EASE,
                }}
                className="group py-3 px-2 -mx-2 rounded-[8px] flex items-center justify-between gap-4 text-[13.5px] transition-colors duration-[160ms] hover:bg-[#F5F6F2]/80"
              >
                <div className="min-w-0">
                  <div className="font-medium text-[#0C1420] group-hover:text-[#006B5F] transition-colors duration-[160ms]">
                    {comp.name}
                    {comp.isHypothetical ? (
                      <span className="ml-2 text-[12px] font-normal text-[#566374]">Sample</span>
                    ) : null}
                  </div>
                  <div className="text-[12.5px] text-[#566374] truncate">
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
                  className="text-[#566374] hover:text-[#9F3C38] transition-colors duration-[160ms] cursor-pointer shrink-0"
                >
                  <Trash2 className="w-4 h-4" strokeWidth={1.5} aria-hidden="true" />
                </button>
              </motion.div>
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
