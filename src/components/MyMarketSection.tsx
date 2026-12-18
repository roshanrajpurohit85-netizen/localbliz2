import React, { Suspense, lazy, useMemo, useState } from 'react';
import { ArrowRight, Globe, MapPin, Plus, Star, Trash2, Upload } from 'lucide-react';
import type {
  AnalysisResult,
  BusinessProfile,
  CompetitorEntry,
  CompetitorResearchState,
  ContentDraftRecord,
  CustomerFeedbackRecord,
  CustomerVoiceTopicKey,
} from '../types/business';
import { analyzeCustomerVoice } from '../engine/customerVoiceEngine';
import { MarketTab } from '../routing/routes';
import { parseCsvText, validateCsvFile } from '../utils/csv';
import { formatShortDate } from '../utils/formatters';
import { CompetitorPositionMap, HorizontalBarChart } from './charts';
import {
  Badge,
  Button,
  ChartWrapper,
  DataTable,
  Drawer,
  EmptyState,
  ErrorState,
  Input,
  NextTabFooter,
  SectionHeader,
  Select,
  Skeleton,
  Tabs,
  Textarea,
} from './ds';
import { MarketAnalysisReport } from './MarketAnalysisReport';
import { Reveal, StaggerGroup, StaggerItem } from './motion';

const CompetitorsPage = lazy(() =>
  import('./CompetitorsPage').then((m) => ({ default: m.CompetitorsPage }))
);
const PresenceHubPage = lazy(() =>
  import('./PresenceHubPage').then((m) => ({ default: m.PresenceHubPage }))
);

const ALL_NINE_TOPICS: CustomerVoiceTopicKey[] = [
  'Product quality',
  'Pricing',
  'Staff behaviour',
  'Delivery',
  'Customer support',
  'Cleanliness',
  'Availability',
  'Service speed',
  'Value for money',
];

interface MyMarketSectionProps {
  activeTab: MarketTab;
  onChangeTab: (tab: MarketTab) => void;
  profile: BusinessProfile;
  analysis: AnalysisResult;
  mapsApiKey: string;
  isResearching: boolean;
  onRunResearch: (forceRefresh?: boolean) => void;
  onSaveResearchState: (
    research: CompetitorResearchState,
    patch?: Partial<BusinessProfile>
  ) => void;
  onUpdateCompetitors: (competitors: CompetitorEntry[]) => void;
  feedbackRecords: CustomerFeedbackRecord[];
  onAddFeedbackBatch: (records: CustomerFeedbackRecord[]) => void;
  onUpdateFeedback: (record: CustomerFeedbackRecord) => void;
  onDeleteFeedback: (id: string) => void;
  drafts: ContentDraftRecord[];
  onSaveProfile: (updated: BusinessProfile, label: string) => void;
  onSaveDraft: (draft: ContentDraftRecord) => void;
  onDeleteDraft: (id: string) => void;
  onCreateTaskFromTopic: (topic: string, action: string) => void;
  onNavigatePath: (path: string) => void;
}

export const MyMarketSection: React.FC<MyMarketSectionProps> = ({
  activeTab,
  onChangeTab,
  profile,
  analysis,
  mapsApiKey,
  isResearching,
  onRunResearch,
  onSaveResearchState,
  onUpdateCompetitors,
  feedbackRecords,
  onAddFeedbackBatch,
  onUpdateFeedback,
  onDeleteFeedback,
  drafts,
  onSaveProfile,
  onSaveDraft,
  onDeleteDraft,
  onCreateTaskFromTopic,
  onNavigatePath,
}) => {
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [presenceOpen, setPresenceOpen] = useState(false);

  const [fbText, setFbText] = useState('');
  const [fbRating, setFbRating] = useState('4');
  const [fbSource, setFbSource] = useState('WhatsApp / counter');
  const [fbCsvErr, setFbCsvErr] = useState<string | null>(null);
  const [replyTargetId, setReplyTargetId] = useState<string | null>(null);
  const [replyDraftText, setReplyDraftText] = useState('');

  const discovered = profile.discoveredResearch?.competitors || [];
  const scanDate = profile.discoveredResearch?.researchedAt
    ? formatShortDate(profile.discoveredResearch.researchedAt)
    : null;
  const provider =
    profile.discoveredResearch?.providerLabel ||
    profile.discoveredResearch?.providerSummary ||
    'Public directory';

  const comparedPeers = useMemo(
    () => discovered.filter((c) => compareIds.includes(c.id)).slice(0, 3),
    [discovered, compareIds]
  );

  const plotPoints = useMemo(
    () =>
      discovered
        .filter((c) => typeof c.publicRating === 'number')
        .map((c) => ({
          id: c.id,
          name: c.name,
          rating: c.publicRating as number,
          reviewCount: c.reviewCount ?? 0,
          priceTier: c.pricePositioning || 'Unlisted',
          distanceKm: c.distanceKm,
        })),
    [discovered]
  );

  const avgPlotRating = useMemo(() => {
    if (plotPoints.length === 0) return null;
    const sum = plotPoints.reduce((s, p) => s + p.rating, 0);
    return (sum / plotPoints.length).toFixed(1);
  }, [plotPoints]);

  const sortedRatedPeers = useMemo(
    () =>
      [...plotPoints].sort((a, b) =>
        b.rating !== a.rating ? b.rating - a.rating : b.reviewCount - a.reviewCount
      ),
    [plotPoints]
  );

  const topPeer = sortedRatedPeers[0] ?? null;

  const topRatedBars = useMemo(
    () =>
      sortedRatedPeers.slice(0, 6).map((p, idx) => ({
        id: p.id,
        label: p.name,
        value: p.rating,
        valueLabel: `${p.rating.toFixed(1)} / 5`,
        meta:
          p.reviewCount > 0
            ? `${p.reviewCount.toLocaleString('en-IN')} reviews · ${p.priceTier}`
            : p.priceTier,
        highlight: idx === 0,
      })),
    [sortedRatedPeers]
  );

  const toggleCompare = (id: string) => {
    setCompareIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= 3) return [...prev.slice(1), id];
      return [...prev, id];
    });
  };

  const voiceAnalysis = useMemo(
    () => analyzeCustomerVoice(feedbackRecords, profile.businessName, profile.category),
    [feedbackRecords, profile.businessName, profile.category]
  );

  const topicRows = useMemo(() => {
    const byTopic = new Map(
      (voiceAnalysis.topicBreakdown || []).map((t) => [t.topic, t])
    );
    return ALL_NINE_TOPICS.map((topic) => {
      const found = byTopic.get(topic);
      return (
        found ?? {
          topic,
          mentionCount: 0,
          positiveCount: 0,
          neutralCount: 0,
          negativeCount: 0,
          sentiment: 'Mixed' as const,
          worseningOverTime: false,
          confidence: 'Low' as const,
          evidenceQuotes: [],
          recommendedAction: `Ask 3 customers about ${topic.toLowerCase()} this week.`,
        }
      );
    }).sort((a, b) => b.mentionCount - a.mentionCount);
  }, [voiceAnalysis]);

  const handleAddFeedback = (e: React.FormEvent) => {
    e.preventDefault();
    if (fbText.trim().length < 4) return;
    const ratingNum = fbRating ? Number(fbRating) : null;
    const sentiment: CustomerFeedbackRecord['sentiment'] =
      ratingNum !== null
        ? ratingNum >= 4
          ? 'Positive'
          : ratingNum <= 2
            ? 'Negative'
            : 'Neutral'
        : 'Neutral';
    onAddFeedbackBatch([
      {
        id: `fb-${Date.now()}`,
        businessId: profile.id,
        sourceType: 'manual',
        sourceLabel: fbSource.trim() || 'In-store note',
        feedbackDate: new Date().toISOString().slice(0, 10),
        rating: ratingNum,
        customerText: fbText.trim(),
        sentiment,
      },
    ]);
    setFbText('');
  };

  const handleImportFeedbackCsv = async (file: File | undefined) => {
    if (!file) return;
    const err = validateCsvFile(file);
    if (err) {
      setFbCsvErr(err);
      return;
    }
    try {
      const parsed = parseCsvText(await file.text());
      if (parsed.rows.length === 0) {
        setFbCsvErr('No feedback rows found in this CSV.');
        return;
      }
      const textCol = Math.max(
        0,
        parsed.headers.findIndex((h) => /text|comment|feedback|review|note/i.test(h))
      );
      const ratingCol = parsed.headers.findIndex((h) => /rating|star|score/i.test(h));
      const dateCol = parsed.headers.findIndex((h) => /date/i.test(h));
      const records: CustomerFeedbackRecord[] = [];
      parsed.rows.slice(0, 200).forEach((row, idx) => {
        const txt = (row[textCol] || '').trim();
        if (txt.length < 4) return;
        const rRaw = ratingCol >= 0 ? Number(row[ratingCol]) : NaN;
        const rating = Number.isFinite(rRaw) && rRaw >= 1 && rRaw <= 5 ? rRaw : null;
        records.push({
          id: `fb-csv-${Date.now()}-${idx}`,
          businessId: profile.id,
          sourceType: 'csv',
          sourceLabel: file.name,
          feedbackDate: (dateCol >= 0 && row[dateCol]) || new Date().toISOString().slice(0, 10),
          rating,
          customerText: txt.slice(0, 600),
          sentiment:
            rating !== null ? (rating >= 4 ? 'Positive' : rating <= 2 ? 'Negative' : 'Neutral') : 'Neutral',
        });
      });
      if (records.length === 0) {
        setFbCsvErr('No usable text cells found (minimum 4 characters).');
        return;
      }
      setFbCsvErr(null);
      onAddFeedbackBatch(records);
    } catch {
      setFbCsvErr('Could not read that CSV file.');
    }
  };

  return (
    <div className="space-y-8 ds-enter">
      <SectionHeader
        title="My Market"
        description="Verified listings inside your area, customer remarks, and a sourced market report."
        action={
          activeTab === 'competitors' ? (
            <Button variant="secondary" size="sm" onClick={() => setPresenceOpen(true)}>
              <Globe className="w-4 h-4" strokeWidth={1.5} aria-hidden="true" />
              <span>Audit my listing</span>
            </Button>
          ) : undefined
        }
      />

      <Tabs
        ariaLabel="My Market sections"
        activeId={activeTab}
        onChange={onChangeTab}
        items={[
          { id: 'competitors', label: 'Competitors', count: discovered.length },
          { id: 'customers', label: 'Customers', count: feedbackRecords.length },
          { id: 'market-analysis', label: 'Market report' },
        ]}
      />

      {/* TAB 1: COMPETITORS */}
      {activeTab === 'competitors' && (
        <div className="space-y-8">
          <Suspense fallback={<Skeleton className="h-80 w-full" />}>
            <CompetitorsPage
              profile={profile}
              analysis={analysis}
              synthesis={analysis.competitorSynthesis}
              mapsApiKey={mapsApiKey}
              isResearching={isResearching}
              onRunResearch={onRunResearch}
              onSaveResearchState={onSaveResearchState}
              onUpdateCompetitors={onUpdateCompetitors}
              compareIds={compareIds}
              onToggleCompare={toggleCompare}
              selectedId={selectedId}
              onSelectCompetitor={setSelectedId}
            />
          </Suspense>

          {discovered.length > 0 && (
            <StaggerGroup stagger={0.08} className="grid grid-cols-1 md:grid-cols-3 gap-4 text-left">
              <StaggerItem className="h-full">
                <div className="h-full rounded-[16px] border border-[#E2E5DF] bg-white p-6 ds-elevation-sm card-lifted-hover space-y-2.5">
                  <div className="font-sans text-[11px] font-semibold uppercase tracking-[0.06em] text-[#545F6C]">
                    IN-AREA LISTINGS
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <span className="font-mono text-[26px] font-semibold tracking-[-0.02em] text-[#0C1420] tabular-nums">
                      {discovered.length}
                    </span>
                    <span className="inline-flex rounded-full px-2.5 py-0.5 bg-[#E5F4F0] text-[#006B5F] font-mono text-[11px] font-medium whitespace-nowrap">
                      {plotPoints.length} rated
                    </span>
                  </div>
                  <p className="text-[12.5px] text-[#545F6C] truncate">
                    {scanDate ? `${provider} · ${scanDate}` : provider}
                  </p>
                </div>
              </StaggerItem>

              <StaggerItem className="h-full">
                <div className="h-full rounded-[16px] border border-[#E2E5DF] bg-white p-6 ds-elevation-sm card-lifted-hover space-y-2.5">
                  <div className="font-sans text-[11px] font-semibold uppercase tracking-[0.06em] text-[#545F6C]">
                    AVERAGE PUBLIC RATING
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <span className="font-mono text-[26px] font-semibold tracking-[-0.02em] text-[#0C1420] tabular-nums">
                      {avgPlotRating ? `${avgPlotRating} / 5` : '—'}
                    </span>
                    <span className="inline-flex rounded-full px-2.5 py-0.5 bg-[#E5F4F0] text-[#006B5F] font-mono text-[11px] font-medium whitespace-nowrap">
                      In-area peers
                    </span>
                  </div>
                  <p className="text-[12.5px] text-[#545F6C]">
                    Mean across rated listings inside your boundary
                  </p>
                </div>
              </StaggerItem>

              <StaggerItem className="h-full">
                <div className="h-full rounded-[16px] border border-[#E2E5DF] bg-white p-6 ds-elevation-sm card-lifted-hover space-y-2.5">
                  <div className="font-sans text-[11px] font-semibold uppercase tracking-[0.06em] text-[#545F6C]">
                    TOP-RATED PEER
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <span className="font-mono text-[26px] font-semibold tracking-[-0.02em] text-[#0C1420] tabular-nums">
                      {topPeer ? `${topPeer.rating.toFixed(1)} ★` : '—'}
                    </span>
                    {topPeer && topPeer.reviewCount > 0 && (
                      <span className="inline-flex rounded-full px-2.5 py-0.5 bg-[#FFEEDF] text-[#835416] font-mono text-[11px] font-medium tabular-nums whitespace-nowrap">
                        {topPeer.reviewCount.toLocaleString('en-IN')} reviews
                      </span>
                    )}
                  </div>
                  <p className="text-[12.5px] text-[#545F6C] truncate">
                    {topPeer ? topPeer.name : 'No rated peer yet'}
                  </p>
                </div>
              </StaggerItem>
            </StaggerGroup>
          )}

          {plotPoints.length >= 2 && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <Reveal className="lg:col-span-8 min-w-0">
                <ChartWrapper
                  findingTitle={`Average rating is ${avgPlotRating} / 5 across ${plotPoints.length} rated in-area listings`}
                  period="Price tier vs. public rating · circle size shows review count"
                  source={scanDate ? `${provider}, ${scanDate}` : provider}
                  provenanceVariant={profile.isDemo ? 'sample' : 'source'}
                  footnote="Includes only rated listings inside your selected area. Click a point to inspect."
                >
                  <CompetitorPositionMap
                    points={plotPoints}
                    selectedId={selectedId}
                    onSelect={(id) => setSelectedId(id)}
                  />
                </ChartWrapper>
              </Reveal>

              <Reveal delay={0.08} className="lg:col-span-4 min-w-0">
                <aside className="rounded-[16px] border border-[#E3E8E3] bg-white p-5 sm:p-6 space-y-5 text-left">
                <div className="space-y-1">
                  <p className="type-label text-[#0C7A6E]">In-area summary</p>
                  <h2 className="type-card text-[#17222D]">Market insight &amp; opportunities</h2>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-[12px] bg-[#F5F6F2] border border-[#E3E8E3] p-3.5">
                    <div className="type-label text-[#566374]">Listings</div>
                    <div className="text-[24px] font-semibold tracking-[-0.02em] tabular-nums text-[#17222D] mt-1">
                      {discovered.length}
                    </div>
                  </div>
                  <div className="rounded-[12px] bg-[#F5F6F2] border border-[#E3E8E3] p-3.5">
                    <div className="type-label text-[#566374]">Avg. rating</div>
                    <div className="text-[24px] font-semibold tracking-[-0.02em] tabular-nums text-[#17222D] mt-1">
                      {avgPlotRating}
                      <span className="text-[13px] font-normal text-[#566374]"> / 5</span>
                    </div>
                  </div>
                </div>

                {topPeer && (
                  <div className="rounded-[12px] border border-[#E3E8E3] p-3.5 space-y-1">
                    <div className="flex items-center gap-1.5 type-label text-[#566374]">
                      <Star className="w-3.5 h-3.5 text-[#D49A56]" strokeWidth={1.75} aria-hidden="true" />
                      <span>Highest-rated peer</span>
                    </div>
                    <p className="text-[14px] font-semibold text-[#17222D] truncate">{topPeer.name}</p>
                    <p className="text-[13px] text-[#566374] tabular-nums">
                      {topPeer.rating.toFixed(1)} / 5
                      {topPeer.reviewCount > 0
                        ? ` · ${topPeer.reviewCount.toLocaleString('en-IN')} reviews`
                        : ''}
                      {` · ${topPeer.priceTier}`}
                    </p>
                  </div>
                )}

                {analysis.competitorSynthesis?.positioningSummary && (
                  <p className="text-[13.5px] leading-[1.55] text-[#566374]">
                    {analysis.competitorSynthesis.positioningSummary}
                  </p>
                )}

                {analysis.competitorSynthesis?.differentiationOpportunities &&
                  analysis.competitorSynthesis.differentiationOpportunities.length > 0 && (
                    <div className="space-y-2 pt-3 border-t border-[#E3E8E3]">
                      <div className="type-label text-[#566374]">Observed opportunities</div>
                      <ul className="space-y-1.5 text-[13px] leading-[1.5] text-[#17222D]">
                        {analysis.competitorSynthesis.differentiationOpportunities
                          .slice(0, 3)
                          .map((opp) => (
                            <li key={opp} className="flex items-start gap-2">
                              <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-[#109889] shrink-0" />
                              <span>{opp}</span>
                            </li>
                          ))}
                      </ul>
                    </div>
                  )}

                <div className="pt-3 border-t border-[#E3E8E3] flex items-center gap-1.5 text-[12px] text-[#566374]">
                  <MapPin className="w-3.5 h-3.5 shrink-0" strokeWidth={1.5} aria-hidden="true" />
                  <span>
                    {scanDate ? `${provider} · ${scanDate}` : provider} · In-area only
                  </span>
                </div>
                </aside>
              </Reveal>
            </div>
          )}

          {topRatedBars.length >= 2 && (
            <Reveal>
              <ChartWrapper
                findingTitle={`Public rating comparison across top ${topRatedBars.length} in-area listings`}
                period="Scale: 0 to 5.0 public rating"
                source={scanDate ? `${provider}, ${scanDate}` : provider}
                provenanceVariant={profile.isDemo ? 'sample' : 'source'}
                footnote="Sorted by public rating, then review count. Only rated listings inside your selected area are included."
              >
                <HorizontalBarChart
                  items={topRatedBars}
                  maxValue={5}
                  ariaLabel="Public rating comparison across top in-area listings"
                />
              </ChartWrapper>
            </Reveal>
          )}

          {comparedPeers.length > 0 && (
            <section className="space-y-3 text-left">
              <div className="flex items-baseline justify-between gap-2">
                <h2 className="type-lead text-[#0C1420]">
                  Side-by-side comparison ({comparedPeers.length}/3)
                </h2>
                <button
                  type="button"
                  onClick={() => setCompareIds([])}
                  className="text-[13px] text-[#566374] hover:text-[#17222D] cursor-pointer"
                >
                  Clear
                </button>
              </div>
              <DataTable
                caption="Side-by-side competitor comparison"
                rows={[
                  {
                    field: 'Distance',
                    vals: comparedPeers.map((c) =>
                      typeof c.distanceKm === 'number' ? `${c.distanceKm.toFixed(1)} km` : '—'
                    ),
                  },
                  {
                    field: 'Rating',
                    vals: comparedPeers.map((c) =>
                      typeof c.publicRating === 'number' ? `${c.publicRating.toFixed(1)} / 5` : 'Unlisted'
                    ),
                  },
                  {
                    field: 'Reviews',
                    vals: comparedPeers.map((c) =>
                      typeof c.reviewCount === 'number' ? c.reviewCount.toLocaleString('en-IN') : '—'
                    ),
                  },
                  {
                    field: 'Price tier',
                    vals: comparedPeers.map((c) => c.pricePositioning || 'Unlisted'),
                  },
                  {
                    field: 'Website',
                    vals: comparedPeers.map((c) => (c.websiteUrl ? 'Listed' : 'None')),
                  },
                ]}
                rowKey={(r) => r.field}
                columns={[
                  { key: 'field', header: 'Attribute', render: (r) => <span className="font-medium">{r.field}</span> },
                  ...comparedPeers.map((c, idx) => ({
                    key: c.id,
                    header: c.name,
                    render: (r: { field: string; vals: string[] }) => r.vals[idx],
                  })),
                ]}
              />
            </section>
          )}

          {/* 2-column opportunity cards (Stitch 05 polarity — strictly from competitorSynthesis) */}
          {analysis.competitorSynthesis &&
            (analysis.competitorSynthesis.differentiationOpportunities?.length > 0 ||
              analysis.competitorSynthesis.positioningSummary) && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5 text-left">
                <Reveal delay={0} className="h-full">
                  <div className="h-full group rounded-[16px] border border-[#E2E5DF] bg-white p-6 ds-elevation-sm card-lifted-hover flex flex-col justify-between gap-5">
                    <div className="space-y-3">
                      <span className="inline-flex rounded-full px-2.5 py-1 bg-[#E5F4F0] text-[#006B5F] font-mono text-[10.5px] font-semibold uppercase tracking-[0.07em]">
                        GROWTH OPPORTUNITY
                      </span>
                      <h3 className="text-[17px] font-semibold text-[#0C1420] leading-snug">
                        Stand out inside {profile.location || 'your area'}
                      </h3>
                      <p className="text-[13.5px] text-[#545F6C] leading-[1.6]">
                        {analysis.competitorSynthesis.differentiationOpportunities?.[0] ||
                          analysis.competitorSynthesis.positioningSummary}
                      </p>
                    </div>
                    <div className="flex items-center justify-end">
                      <Button
                        variant="primary"
                        size="sm"
                        onClick={() => onNavigatePath('/my-business/profitability')}
                      >
                        <span>Model margin impact</span>
                        <ArrowRight
                          className="w-3.5 h-3.5 transition-transform duration-[160ms] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-x-1"
                          strokeWidth={2}
                          aria-hidden="true"
                        />
                      </Button>
                    </div>
                  </div>
                </Reveal>

                <Reveal delay={0.1} className="h-full">
                  <div className="h-full group rounded-[16px] border border-[#26313D] bg-[#0C1420] text-[#F5F6F2] p-6 shadow-[0_14px_30px_rgba(12,20,32,0.16)] card-lifted-hover flex flex-col justify-between gap-5">
                    <div className="space-y-3">
                      <span className="inline-flex rounded-full px-2.5 py-1 bg-[#3A2710] text-[#F4B86A] font-mono text-[10.5px] font-semibold uppercase tracking-[0.07em]">
                        MARKET SIGNAL
                      </span>
                      <h3 className="text-[17px] font-semibold text-[#F5F6F2] leading-snug">
                        Local positioning summary
                      </h3>
                      <p className="text-[13.5px] text-[#A1ACBB] leading-[1.6]">
                        {analysis.competitorSynthesis.positioningSummary ||
                          analysis.competitorSynthesis.differentiationOpportunities?.[1] ||
                          analysis.competitorSynthesis.differentiationOpportunities?.[0]}
                      </p>
                    </div>
                    <div className="flex items-center justify-end">
                      <Button
                        variant="primary-bright"
                        size="sm"
                        onClick={() => onNavigatePath('/assistant')}
                      >
                        <span>Discuss with advisor</span>
                        <ArrowRight
                          className="w-3.5 h-3.5 transition-transform duration-[160ms] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-x-1"
                          strokeWidth={2}
                          aria-hidden="true"
                        />
                      </Button>
                    </div>
                  </div>
                </Reveal>
              </div>
            )}

          {/* Single quiet hairline row for unavailable offline footfall */}
          <div className="border-t border-b border-[#E2E5DF] py-3 flex flex-wrap items-center justify-between gap-2 text-[13px] text-[#545F6C] text-left">
            <span>Street-level footfall and unlisted offline shop counts require licensed field data.</span>
            <span className="type-label text-[#545F6C]">Coming soon</span>
          </div>

          <NextTabFooter
            nextLabel="Customers"
            hint="Group customer remarks into nine themes and turn complaints into tasks."
            onNext={() => onChangeTab('customers')}
          />
        </div>
      )}

      {/* TAB 2: CUSTOMERS */}
      {activeTab === 'customers' && (
        <div className="space-y-8 text-left">
          <StaggerGroup immediate stagger={0.08} className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {[
              { label: 'Total remarks', value: String(voiceAnalysis.totalSamples), tone: 'text-[#17222D]' },
              { label: 'Positive', value: String(voiceAnalysis.positiveCount), tone: 'text-[#168B72]' },
              { label: 'Neutral', value: String(voiceAnalysis.neutralCount), tone: 'text-[#566374]' },
              {
                label: 'Negative',
                value: String(voiceAnalysis.negativeCount),
                tone: voiceAnalysis.negativeCount > 0 ? 'text-[#C45C58]' : 'text-[#566374]',
              },
            ].map((s) => (
              <StaggerItem key={s.label}>
                <div className="rounded-[14px] border border-[#E3E8E3] bg-white p-4 sm:p-5 card-lifted-hover">
                  <div className="type-label text-[#566374]">{s.label}</div>
                  <div className={`type-kpi mt-1.5 ${s.tone}`}>{s.value}</div>
                </div>
              </StaggerItem>
            ))}
          </StaggerGroup>

          {voiceAnalysis.sampleSizeWarning && (
            <p className="text-[13px] text-[#566374]">{voiceAnalysis.sampleSizeWarning}</p>
          )}

          {/* Add feedback form */}
          <section className="rounded-[16px] border border-[#E3E8E3] bg-white p-5 sm:p-6 space-y-3">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="type-card text-[#17222D]">Log customer feedback</h2>
              <label className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#0C7A6E] hover:underline cursor-pointer">
                <Upload className="w-3.5 h-3.5" strokeWidth={1.5} aria-hidden="true" />
                <span>Import CSV</span>
                <input
                  type="file"
                  accept=".csv,text/csv"
                  className="sr-only"
                  onChange={(e) => void handleImportFeedbackCsv(e.target.files?.[0])}
                />
              </label>
            </div>
            <p className="text-[13px] text-[#566374]">
              Enter remarks shared directly via WhatsApp, counter, or survey. Do not paste bulk Google Maps reviews.
            </p>
            {fbCsvErr && <ErrorState title="CSV import issue" reason={fbCsvErr} />}
            <form onSubmit={handleAddFeedback} className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
              <Input
                wrapperClassName="md:col-span-6"
                label="What the customer said"
                placeholder="e.g. Great fabric quality, but billing took too long on Saturday."
                value={fbText}
                onChange={(e) => setFbText(e.target.value)}
              />
              <Select
                wrapperClassName="md:col-span-2"
                label="Rating"
                value={fbRating}
                onChange={(e) => setFbRating(e.target.value)}
                options={[
                  { value: '5', label: '5 / 5' },
                  { value: '4', label: '4 / 5' },
                  { value: '3', label: '3 / 5' },
                  { value: '2', label: '2 / 5' },
                  { value: '1', label: '1 / 5' },
                ]}
              />
              <Input
                wrapperClassName="md:col-span-2"
                label="Channel"
                value={fbSource}
                onChange={(e) => setFbSource(e.target.value)}
              />
              <div className="md:col-span-2">
                <Button type="submit" variant="primary" fullWidth>
                  <Plus className="w-4 h-4" strokeWidth={1.5} aria-hidden="true" />
                  <span>Add</span>
                </Button>
              </div>
            </form>
          </section>

          {/* 9 themes in a single dense sortable table */}
          <section className="space-y-3">
            <h2 className="type-lead text-[#0C1420]">Themes across logged remarks</h2>
            <DataTable
              caption="Customer feedback grouped into nine themes"
              rows={topicRows}
              rowKey={(r) => r.topic}
              columns={[
                {
                  key: 'topic',
                  header: 'Theme',
                  sortValue: (r) => r.topic,
                  render: (r) => (
                    <div>
                      <span className="font-medium text-[#0C1420]">{r.topic}</span>
                      {r.worseningOverTime && (
                        <span className="ml-2 text-[11px] uppercase tracking-[0.06em] font-semibold text-[#9F3C38]">
                          Worsening
                        </span>
                      )}
                    </div>
                  ),
                },
                {
                  key: 'mentions',
                  header: 'Mentions',
                  align: 'right',
                  sortValue: (r) => r.mentionCount,
                  render: (r) => r.mentionCount,
                },
                {
                  key: 'tone',
                  header: 'Overall tone',
                  sortValue: (r) => r.sentiment,
                  render: (r) =>
                    r.mentionCount === 0 ? (
                      <span className="text-[#566374]">—</span>
                    ) : (
                      <Badge
                        variant={
                          r.sentiment === 'Negative'
                            ? 'danger'
                            : r.sentiment === 'Positive'
                              ? 'success'
                              : 'warning'
                        }
                      >
                        {r.sentiment}
                      </Badge>
                    ),
                },
                {
                  key: 'action',
                  header: 'Suggested check',
                  render: (r) => <span className="text-[13px] text-[#566374]">{r.recommendedAction}</span>,
                },
                {
                  key: 'task',
                  header: '',
                  align: 'right',
                  render: (r) =>
                    r.mentionCount > 0 && r.sentiment !== 'Positive' ? (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => onCreateTaskFromTopic(r.topic, r.recommendedAction)}
                      >
                        Create task
                      </Button>
                    ) : null,
                },
              ]}
            />
          </section>

          {/* Recorded remarks hairline list */}
          <section className="space-y-3">
            <h2 className="type-lead text-[#0C1420]">Recorded remarks</h2>
            {feedbackRecords.length === 0 ? (
              <EmptyState
                title="No customer remarks yet."
                description="Add a few remarks from WhatsApp or the counter above to see recurring themes."
              />
            ) : (
              <ul className="rounded-[16px] border border-[#E3E8E3] bg-white px-5 divide-y divide-[#E3E8E3]">
                {feedbackRecords.map((rec) => {
                  const isEditingReply = replyTargetId === rec.id;
                  return (
                    <li key={rec.id} className="py-4 space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-[13px] text-[#566374]">
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge
                            variant={
                              rec.sentiment === 'Positive'
                                ? 'success'
                                : rec.sentiment === 'Negative'
                                  ? 'danger'
                                  : 'neutral'
                            }
                          >
                            {rec.rating ? `${rec.rating}/5 · ${rec.sentiment}` : rec.sentiment}
                          </Badge>
                          <span>{rec.sourceLabel}</span>
                          <span>· {rec.feedbackDate}</span>
                        </div>
                        <div className="flex items-center gap-3">
                          <button
                            type="button"
                            onClick={() => {
                              setReplyTargetId(isEditingReply ? null : rec.id);
                              setReplyDraftText(
                                rec.replyDraft ||
                                  `Thank you for sharing this with ${profile.businessName}. We appreciate your note and are looking into it.`
                              );
                            }}
                            className="text-[13px] font-medium text-[#0C7A6E] hover:underline cursor-pointer"
                          >
                            {rec.replyDraft ? 'Edit reply' : 'Draft reply'}
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteFeedback(rec.id)}
                            aria-label="Delete feedback"
                            className="text-[#566374] hover:text-[#9F3C38] cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" strokeWidth={1.5} />
                          </button>
                        </div>
                      </div>
                      <p className="text-[15px] text-[#17222D] max-w-[65ch]">{rec.customerText}</p>
                      {rec.replyDraft && !isEditingReply && (
                        <p className="text-[13px] text-[#566374]">
                          Saved reply: <span className="text-[#17222D]">{rec.replyDraft}</span>
                        </p>
                      )}
                      {isEditingReply && (
                        <div className="pt-2 space-y-2 max-w-2xl">
                          <Textarea
                            rows={2}
                            value={replyDraftText}
                            onChange={(e) => setReplyDraftText(e.target.value)}
                          />
                          <div className="flex items-center gap-2">
                            <Button
                              variant="dark"
                              size="sm"
                              onClick={() => {
                                onUpdateFeedback({
                                  ...rec,
                                  replyDraft: replyDraftText.trim(),
                                  replied: true,
                                });
                                setReplyTargetId(null);
                              }}
                            >
                              Save reply
                            </Button>
                            <Button variant="ghost" size="sm" onClick={() => setReplyTargetId(null)}>
                              Cancel
                            </Button>
                          </div>
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          <NextTabFooter
            nextLabel="Market report"
            hint="Read the sourced market report for your category and area."
            onNext={() => onChangeTab('market-analysis')}
          />
        </div>
      )}

      {/* TAB 3: MARKET REPORT */}
      {activeTab === 'market-analysis' && (
        <div className="space-y-8">
          <MarketAnalysisReport profile={profile} analysis={analysis} />
          <NextTabFooter
            nextLabel="Assistant"
            hint="Ask plain-English questions using your shop's numbers and retrieved listings."
            onNext={() => onNavigatePath('/assistant')}
          />
        </div>
      )}

      <Drawer
        open={presenceOpen}
        onClose={() => setPresenceOpen(false)}
        title="Online listing audit"
        description="Check your shop's public details and save editable drafts."
        widthClass="max-w-2xl"
      >
        <Suspense fallback={<Skeleton className="h-64 w-full" />}>
          <PresenceHubPage
            profile={profile}
            drafts={drafts}
            onSaveProfile={onSaveProfile}
            onSaveDraft={onSaveDraft}
            onDeleteDraft={onDeleteDraft}
          />
        </Suspense>
      </Drawer>
    </div>
  );
};
