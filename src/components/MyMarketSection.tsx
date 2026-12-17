import React, { Suspense, lazy, useMemo, useState } from 'react';
import { Globe, Plus, Trash2, Upload } from 'lucide-react';
import {
  CartesianGrid,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip as RechartsTooltip,
  XAxis,
  YAxis,
  ZAxis,
} from 'recharts';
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
import {
  Badge,
  Button,
  Card,
  ChartWrapper,
  DataTable,
  Drawer,
  EmptyState,
  ErrorState,
  Input,
  MetricTile,
  NextTabFooter,
  SectionHeader,
  Select,
  Skeleton,
  Tabs,
  Textarea,
} from './ds';
import {
  EmptyStateArtwork,
  MarketLayersVisual,
  SentimentNetworkGraphic,
} from './graphics/LocalBizVisuals';
import { MarketAnalysisReport } from './MarketAnalysisReport';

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

const LAYER_DETAILS: Record<1 | 2 | 3, { label: string; note: string }> = {
  1: {
    label: 'Online listings',
    note: 'Layer 1 · Public directory peers retrieved from live searches (rating, review count, website status).',
  },
  2: {
    label: 'Street corridors',
    note: 'Layer 2 · OpenStreetMap retail corridor context — useful for clustering, never treated as exact offline totals.',
  },
  3: {
    label: 'Field survey',
    note: 'Layer 3 · Owner walk-by counts and unlisted neighbourhood rivals you record directly.',
  },
};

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
  const [presenceOpen, setPresenceOpen] = useState(false);
  const [activeLayer, setActiveLayer] = useState<1 | 2 | 3>(1);

  // Manual feedback form state
  const [fbText, setFbText] = useState('');
  const [fbRating, setFbRating] = useState('4');
  const [fbSource, setFbSource] = useState('In-store / WhatsApp');
  const [fbCsvErr, setFbCsvErr] = useState<string | null>(null);
  const [replyTargetId, setReplyTargetId] = useState<string | null>(null);
  const [replyDraftText, setReplyDraftText] = useState('');

  const discovered = profile.discoveredResearch?.competitors || [];
  const scanDate = profile.discoveredResearch?.researchedAt
    ? formatShortDate(profile.discoveredResearch.researchedAt)
    : null;
  const provider = profile.discoveredResearch?.providerSummary || 'Public directory';

  const comparedPeers = useMemo(
    () => discovered.filter((c) => compareIds.includes(c.id)).slice(0, 3),
    [discovered, compareIds]
  );

  const ratedPeers = useMemo(
    () =>
      discovered
        .filter((c) => typeof c.distanceKm === 'number' && typeof c.publicRating === 'number')
        .map((c) => ({
          id: c.id,
          name: c.name,
          distanceKm: Number((c.distanceKm as number).toFixed(2)),
          publicRating: c.publicRating as number,
          reviewCount: c.reviewCount ?? 0,
        })),
    [discovered]
  );

  const toggleCompare = (id: string) => {
    setCompareIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= 3) return [...prev.slice(1), id];
      return [...prev, id];
    });
  };

  // Customer voice analysis (all 9 themes)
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
          recommendedAction: `Ask 3 customers specifically about ${topic.toLowerCase()} this week.`,
        }
      );
    });
  }, [voiceAnalysis]);

  const handleAddFeedback = (e: React.FormEvent) => {
    e.preventDefault();
    if (fbText.trim().length < 4) return;
    const ratingNum = fbRating ? Number(fbRating) : null;
    const sentiment: CustomerFeedbackRecord['sentiment'] =
      ratingNum !== null ? (ratingNum >= 4 ? 'Positive' : ratingNum <= 2 ? 'Negative' : 'Neutral') : 'Neutral';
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
        setFbCsvErr('Could not find any usable text cells (at least 4 characters).');
        return;
      }
      setFbCsvErr(null);
      onAddFeedbackBatch(records);
    } catch {
      setFbCsvErr('Could not read that CSV file.');
    }
  };

  return (
    <div className="space-y-6 ds-enter">
      <SectionHeader
        eyebrow="My Market"
        title="My Market"
        description="Competitors, customers, and market report."
        whyItMatters="Every competitor figure is stamped with its source and date. Start with Competitors, then Customers."
        action={
          activeTab === 'competitors' ? (
            <Button variant="secondary" onClick={() => setPresenceOpen(true)}>
              <Globe className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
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
          { id: 'market-analysis', label: 'Market Analysis' },
        ]}
      />

      {/* TAB 1: COMPETITORS */}
      {activeTab === 'competitors' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <Card padding="md" className="lg:col-span-5 flex flex-col justify-between gap-3 h-full">
              <div className="space-y-1">
                <h2 className="type-card text-[#10131B]">Three-layer market view</h2>
                <p className="text-[12.5px] text-[#575E6B]">
                  Select a layer to see what each source can and cannot prove.
                </p>
              </div>
              <MarketLayersVisual
                activeLayer={activeLayer}
                onSelectLayer={setActiveLayer}
                className="max-w-[340px] mx-auto"
              />
              <div className="space-y-2">
                <div className="flex flex-wrap gap-1.5" role="group" aria-label="Market data layers">
                  {([1, 2, 3] as const).map((layer) => (
                    <button
                      key={layer}
                      type="button"
                      aria-pressed={activeLayer === layer}
                      onClick={() => setActiveLayer(layer)}
                      className={`px-2.5 py-1 rounded-[6px] text-[11.5px] font-medium border transition-colors cursor-pointer ${
                        activeLayer === layer
                          ? 'bg-[#10131B] text-white border-[#10131B]'
                          : 'bg-white text-[#575E6B] border-[#E7E9EE] hover:text-[#10131B]'
                      }`}
                    >
                      {layer}. {LAYER_DETAILS[layer].label}
                    </button>
                  ))}
                </div>
                <p className="text-[12.5px] text-[#575E6B] leading-[1.45]">
                  {LAYER_DETAILS[activeLayer].note}
                </p>
              </div>
            </Card>

            <div className="lg:col-span-7">
              {ratedPeers.length >= 2 ? (
                <ChartWrapper
                  findingTitle="Competitor positioning: distance vs. public rating"
                  period={`${ratedPeers.length} rated peer(s)`}
                  source={scanDate ? `${provider}, ${scanDate}` : provider}
                  provenanceVariant={profile.isDemo ? 'sample' : 'source'}
                  footnote="Bubble size reflects public review count. Only listings with both distance and rating are plotted."
                  className="h-full"
                >
                  <div className="h-[220px] w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <ScatterChart margin={{ top: 10, right: 18, bottom: 4, left: -12 }}>
                        <CartesianGrid stroke="#E7E9EE" strokeDasharray="3 3" />
                        <XAxis
                          type="number"
                          dataKey="distanceKm"
                          name="Distance"
                          unit=" km"
                          tick={{ fontSize: 11.5, fill: '#575E6B' }}
                        />
                        <YAxis
                          type="number"
                          dataKey="publicRating"
                          name="Rating"
                          domain={[1, 5]}
                          ticks={[1, 2, 3, 4, 5]}
                          tick={{ fontSize: 11.5, fill: '#575E6B' }}
                        />
                        <ZAxis type="number" dataKey="reviewCount" range={[56, 240]} name="Reviews" />
                        <RechartsTooltip
                          cursor={{ strokeDasharray: '3 3', stroke: '#CBD1DC' }}
                          content={({ active, payload }) => {
                            if (!active || !payload?.length) return null;
                            const pt = payload[0].payload as (typeof ratedPeers)[number];
                            return (
                              <div className="rounded-[8px] border border-[#E7E9EE] bg-white px-3 py-2 text-[12px] shadow-sm space-y-0.5">
                                <div className="font-semibold text-[#10131B]">{pt.name}</div>
                                <div className="text-[#575E6B] tabular-nums">
                                  Rating: {pt.publicRating.toFixed(1)} / 5 ·{' '}
                                  {pt.reviewCount.toLocaleString('en-IN')} review(s)
                                </div>
                                <div className="text-[#575E6B] tabular-nums">
                                  Distance: {pt.distanceKm.toFixed(1)} km
                                </div>
                              </div>
                            );
                          }}
                        />
                        <Scatter name="Nearby peers" data={ratedPeers} fill="#18243A" fillOpacity={0.82} />
                      </ScatterChart>
                    </ResponsiveContainer>
                  </div>
                </ChartWrapper>
              ) : (
                <Card padding="md" className="h-full flex flex-col justify-center space-y-2">
                  <div className="type-meta text-[#575E6B]">Competitor positioning</div>
                  <h3 className="type-card text-[#10131B]">Distance vs. public rating</h3>
                  <p className="text-[13.5px] text-[#575E6B] max-w-md leading-[1.5]">
                    This scatter plot appears automatically once at least two nearby peers have both
                    a distance and a public rating from a search below.
                  </p>
                </Card>
              )}
            </div>
          </div>
          {/* Compare up to 3 side by side */}
          {discovered.length > 0 && (
            <Card padding="md" className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h2 className="text-[16px] font-semibold text-[#10131B]">
                    Compare up to 3 nearby competitors
                  </h2>
                  <p className="text-[12px] text-[#575E6B]">
                    Select up to three listings below to inspect side by side.
                  </p>
                </div>
                {scanDate && (
                  <Badge variant="source">
                    From {provider}, {scanDate}
                  </Badge>
                )}
              </div>

              <div className="flex flex-wrap gap-2">
                {discovered.slice(0, 12).map((c) => {
                  const selected = compareIds.includes(c.id);
                  return (
                    <button
                      key={c.id}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => toggleCompare(c.id)}
                      className={`px-3 py-1.5 rounded-[8px] border text-[12px] font-medium transition-colors cursor-pointer ${
                        selected
                          ? 'bg-[#10131B] text-white border-[#10131B]'
                          : 'bg-white text-[#171B24] border-[#E7E9EE] hover:border-[#CBD1DC]'
                      }`}
                    >
                      {c.name}
                    </button>
                  );
                })}
              </div>

              {comparedPeers.length > 0 && (
                <DataTable
                  caption="Side-by-side competitor comparison"
                  rows={[
                    {
                      field: 'Distance',
                      vals: comparedPeers.map((c) =>
                        c.distanceKm !== null ? `${c.distanceKm.toFixed(1)} km` : '—'
                      ),
                    },
                    {
                      field: 'Public rating',
                      vals: comparedPeers.map((c) =>
                        c.publicRating !== null ? `${c.publicRating.toFixed(1)} / 5` : 'Not listed'
                      ),
                    },
                    {
                      field: 'Review count',
                      vals: comparedPeers.map((c) =>
                        c.reviewCount !== null ? c.reviewCount.toLocaleString('en-IN') : '—'
                      ),
                    },
                    {
                      field: 'Price level',
                      vals: comparedPeers.map((c) => c.pricePositioning || 'Not listed'),
                    },
                    {
                      field: 'Website',
                      vals: comparedPeers.map((c) => (c.websiteUrl ? 'Listed' : 'None listed')),
                    },
                    {
                      field: 'Source & date',
                      vals: comparedPeers.map((c) =>
                        `${c.sources?.[0]?.sourceName || provider}, ${formatShortDate(c.lastResearchedAt || scanDate)}`
                      ),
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
              )}
            </Card>
          )}

          {/* Preserved live discovery & map component */}
          <Suspense fallback={<Skeleton className="h-96 w-full" />}>
            <CompetitorsPage
              profile={profile}
              analysis={analysis}
              synthesis={analysis.competitorSynthesis}
              mapsApiKey={mapsApiKey}
              isResearching={isResearching}
              onRunResearch={onRunResearch}
              onSaveResearchState={onSaveResearchState}
              onUpdateCompetitors={onUpdateCompetitors}
            />
          </Suspense>

          {/* Honest change alerts & Coming soon notice for unverified offline/geospatial footfall */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Card tone="subtle" padding="md" className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-[14px] font-semibold text-[#10131B]">Change alerts</h3>
                <Badge variant="info">Real history only</Badge>
              </div>
              <p className="text-[14px] text-[#575E6B]">
                We only flag a competitor change when you have run two searches on different dates
                and a rating, count, or status actually moved. No simulated alerts are shown.
              </p>
            </Card>
            <Card tone="subtle" padding="md" className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-[14px] font-semibold text-[#10131B]">
                  Offline footfall &amp; unlisted-shop counts
                </h3>
                <Badge variant="neutral">Coming soon</Badge>
              </div>
              <p className="text-[14px] text-[#575E6B]">
                Verified street-level footfall and unlisted shop counts require an on-foot street
                survey or licensed geospatial data. OpenStreetMap points alone are incomplete and
                are never presented as exact offline totals.
              </p>
            </Card>
          </div>

          <NextTabFooter
            nextLabel="Customers"
            hint="Group real customer remarks into nine themes and turn issues into tasks."
            onNext={() => onChangeTab('customers')}
          />
        </div>
      )}

      {/* TAB 2: CUSTOMERS */}
      {activeTab === 'customers' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <MetricTile
              label="Total remarks"
              value={String(voiceAnalysis.totalSamples)}
              subtext={
                voiceAnalysis.duplicateCount
                  ? `${voiceAnalysis.duplicateCount} duplicate(s) skipped`
                  : 'Owner-entered or CSV'
              }
              provenance={{ variant: profile.isDemo ? 'sample' : 'entered' }}
            />
            <MetricTile
              label="Positive"
              value={String(voiceAnalysis.positiveCount)}
              valueTone="positive"
              provenance={{ variant: 'calculated' }}
            />
            <MetricTile
              label="Neutral"
              value={String(voiceAnalysis.neutralCount)}
              provenance={{ variant: 'calculated' }}
            />
            <MetricTile
              label="Negative"
              value={String(voiceAnalysis.negativeCount)}
              valueTone={voiceAnalysis.negativeCount > 0 ? 'negative' : 'default'}
              provenance={{ variant: 'calculated' }}
            />
          </div>

          {voiceAnalysis.totalSamples > 0 && (
            <Card padding="md" className="space-y-2.5">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="type-card text-[#10131B]">Sentiment balance</h2>
                <span className="text-[12.5px] text-[#575E6B] tabular-nums">
                  {voiceAnalysis.totalSamples} remark(s) analysed
                </span>
              </div>
              <SentimentNetworkGraphic
                positive={voiceAnalysis.positiveCount}
                neutral={voiceAnalysis.neutralCount}
                negative={voiceAnalysis.negativeCount}
                className="max-w-[540px]"
              />
            </Card>
          )}

          {voiceAnalysis.sampleSizeWarning && (
            <p className="text-[12px] text-[#575E6B]">{voiceAnalysis.sampleSizeWarning}</p>
          )}

          {/* Add feedback manually or CSV */}
          <Card padding="md" className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="space-y-0.5">
                <h2 className="text-[16px] font-semibold text-[#10131B]">Add customer feedback</h2>
                <p className="text-[12px] text-[#575E6B]">
                  Enter remarks shared directly with you (in store, WhatsApp, or survey). Do not
                  paste bulk Google Maps reviews.
                </p>
              </div>
              <label className="inline-flex items-center gap-1.5 h-9 px-3 rounded-[8px] border border-[#E7E9EE] bg-white text-[12px] font-semibold text-[#171B24] hover:bg-[#F0F2F5] cursor-pointer">
                <Upload className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />
                <span>Import CSV</span>
                <input
                  type="file"
                  accept=".csv,text/csv"
                  className="sr-only"
                  onChange={(e) => void handleImportFeedbackCsv(e.target.files?.[0])}
                />
              </label>
            </div>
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
                  <Plus className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
                  <span>Add</span>
                </Button>
              </div>
            </form>
          </Card>

          {/* All 9 themes */}
          <section className="space-y-3">
            <h2 className="ds-section-title text-[#10131B]">All 9 customer themes</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {topicRows.map((t) => (
                <Card key={t.topic} padding="md" className="h-full flex flex-col justify-between gap-3">
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-1.5">
                      <h3 className="text-[14px] font-semibold text-[#10131B]">{t.topic}</h3>
                      <div className="flex items-center gap-2">
                        {t.worseningOverTime && (
                          <span className="text-[11.5px] font-semibold text-[#B42318]">
                            Worsening
                          </span>
                        )}
                        <Badge
                          variant={
                            t.mentionCount === 0
                              ? 'neutral'
                              : t.sentiment === 'Negative'
                                ? 'danger'
                                : t.sentiment === 'Positive'
                                  ? 'success'
                                  : 'warning'
                          }
                        >
                          {t.mentionCount === 0 ? 'No mentions' : `${t.mentionCount} · ${t.sentiment}`}
                        </Badge>
                      </div>
                    </div>

                    {t.evidenceQuotes.length > 0 ? (
                      <p className="text-[12px] text-[#575E6B] italic line-clamp-2">
                        &ldquo;{t.evidenceQuotes[0]}&rdquo;
                      </p>
                    ) : (
                      <p className="text-[12px] text-[#575E6B]">No remarks mention this yet.</p>
                    )}

                    <p className="text-[12px] text-[#171B24]">{t.recommendedAction}</p>
                  </div>

                  {t.mentionCount > 0 && t.sentiment !== 'Positive' && (
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => onCreateTaskFromTopic(t.topic, t.recommendedAction)}
                    >
                      Create task
                    </Button>
                  )}
                </Card>
              ))}
            </div>
          </section>

          {/* Individual feedback list with reply draft */}
          <section className="space-y-3">
            <h2 className="ds-section-title text-[#10131B]">Recorded remarks</h2>
            {feedbackRecords.length === 0 ? (
              <EmptyState
                illustration={<EmptyStateArtwork />}
                title="No customer remarks yet"
                description="Add five remarks from WhatsApp or the counter above to see real patterns across all nine themes."
              />
            ) : (
              <div className="space-y-2">
                {feedbackRecords.map((rec) => {
                  const isEditingReply = replyTargetId === rec.id;
                  return (
                    <Card key={rec.id} padding="sm" className="space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2 text-[12px] text-[#575E6B]">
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
                        <div className="flex items-center gap-2">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => {
                              setReplyTargetId(isEditingReply ? null : rec.id);
                              setReplyDraftText(
                                rec.replyDraft ||
                                  `Thank you for sharing this with ${profile.businessName}. We appreciate your note and are looking into it right away.`
                              );
                            }}
                          >
                            {rec.replyDraft ? 'Edit reply' : 'Draft reply'}
                          </Button>
                          <button
                            type="button"
                            onClick={() => onDeleteFeedback(rec.id)}
                            aria-label="Delete feedback"
                            className="text-[#575E6B] hover:text-[#B42318] cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" strokeWidth={1.75} />
                          </button>
                        </div>
                      </div>
                      <p className="text-[14px] text-[#171B24]">{rec.customerText}</p>
                      {rec.replyDraft && !isEditingReply && (
                        <p className="text-[12px] text-[#575E6B] pt-1 border-t border-[#E7E9EE]">
                          <strong className="text-[#10131B]">Saved reply:</strong> {rec.replyDraft}
                        </p>
                      )}
                      {isEditingReply && (
                        <div className="pt-2 border-t border-[#E7E9EE] space-y-2">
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
                                onUpdateFeedback({ ...rec, replyDraft: replyDraftText.trim(), replied: true });
                                setReplyTargetId(null);
                              }}
                            >
                              Save reply draft
                            </Button>
                            <Button variant="ghost" size="sm" onClick={() => setReplyTargetId(null)}>
                              Cancel
                            </Button>
                          </div>
                        </div>
                      )}
                    </Card>
                  );
                })}
              </div>
            )}
          </section>

          <NextTabFooter
            nextLabel="Market Analysis"
            hint="Read the unified 11-section market report with source stamps."
            onNext={() => onChangeTab('market-analysis')}
          />
        </div>
      )}

      {/* TAB 3: MARKET ANALYSIS */}
      {activeTab === 'market-analysis' && (
        <div className="space-y-6">
          <MarketAnalysisReport profile={profile} analysis={analysis} />
          <NextTabFooter
            nextLabel="Assistant"
            hint="Ask plain-English questions grounded in your shop's numbers and competitors."
            onNext={() => onNavigatePath('/assistant')}
          />
        </div>
      )}

      {/* Online listing audit drawer (PresenceHubPage) */}
      <Drawer
        open={presenceOpen}
        onClose={() => setPresenceOpen(false)}
        title="Online listing & description audit"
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
