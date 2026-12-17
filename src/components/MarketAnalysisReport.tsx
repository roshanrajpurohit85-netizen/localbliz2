import React, { useMemo } from 'react';
import type { AnalysisResult, BusinessProfile } from '../types/business';
import { formatCurrency, formatPercent, formatShortDate } from '../utils/formatters';
import { Badge, DataTable } from './ds';
import { ReportPublicationSeal } from './graphics/LocalBizVisuals';

const SECTION_LINKS: Array<{ num: number; label: string }> = [
  { num: 1, label: 'Definition' },
  { num: 2, label: 'Size' },
  { num: 3, label: 'Growth' },
  { num: 4, label: 'Leaders' },
  { num: 5, label: 'Share' },
  { num: 6, label: 'Segments' },
  { num: 7, label: 'Pricing' },
  { num: 8, label: 'Profitability' },
  { num: 9, label: 'Recommendation' },
  { num: 10, label: 'Positioning' },
  { num: 11, label: 'Conclusion' },
];

interface MarketAnalysisReportProps {
  profile: BusinessProfile;
  analysis: AnalysisResult;
}

/**
 * Unified 11-section Market Analysis report in exact required order:
 * Top: 5-line plain-language executive summary.
 * 1. Market definition · 2. Size · 3. Growth · 4. Leaders · 5. Market share ·
 * 6. Segments · 7. Pricing · 8. Profitability · 9. Segment recommendation ·
 * 10. Positioning · 11. Strategic conclusion.
 *
 * Strict anti-fabrication rule: never invents market size, CAGR, or private revenue share.
 */
export const MarketAnalysisReport: React.FC<MarketAnalysisReportProps> = ({
  profile,
  analysis,
}) => {
  const currency = profile.currencyCode || 'INR';
  const loc = profile.location || 'your area';
  const research = profile.discoveredResearch;
  const discovered = research?.connected ? research.competitors : [];
  const manualPeers = profile.competitors || [];
  const scanDate = research?.researchedAt ? formatShortDate(research.researchedAt) : 'Not run yet';
  const provider = research?.providerSummary || 'Public directory';

  const ratedPeers = useMemo(
    () => discovered.filter((c) => typeof c.publicRating === 'number'),
    [discovered]
  );

  const leadersByReviews = useMemo(
    () =>
      [...discovered]
        .sort((a, b) => (b.reviewCount ?? 0) - (a.reviewCount ?? 0))
        .slice(0, 6),
    [discovered]
  );

  const priceDistribution = useMemo(() => {
    const counts = new Map<string, number>();
    for (const c of discovered) {
      const k = c.pricePositioning || 'Not publicly listed';
      counts.set(k, (counts.get(k) ?? 0) + 1);
    }
    return Array.from(counts.entries()).map(([tier, count]) => ({
      tier,
      count,
      sharePct: discovered.length > 0 ? Math.round((count / discovered.length) * 100) : 0,
    }));
  }, [discovered]);

  const segmentCounts = useMemo(() => {
    const direct = discovered.filter((c) => c.competitorType === 'direct').length;
    const indirect = discovered.filter((c) => c.competitorType === 'indirect').length;
    const related = discovered.filter((c) => c.competitorType === 'related').length;
    return [
      { segment: 'Direct peers (same category)', count: direct, basis: 'Listing proxy (not revenue)' },
      { segment: 'Indirect alternatives', count: indirect, basis: 'Listing proxy (not revenue)' },
      { segment: 'Related nearby operators', count: related, basis: 'Listing proxy (not revenue)' },
    ];
  }, [discovered]);

  const hasConflict =
    manualPeers.length > 0 && discovered.length > 0 && Math.abs(manualPeers.length - discovered.length) >= 2;

  const avgRating =
    ratedPeers.length > 0
      ? (ratedPeers.reduce((s, c) => s + (c.publicRating ?? 0), 0) / ratedPeers.length).toFixed(1)
      : null;

  return (
    <article className="rounded-[12px] border border-[#E7E9EE] bg-white overflow-hidden text-left">
      {/* Editorial Midnight Masthead */}
      <header className="ds-stage-midnight px-6 py-7 sm:px-8 sm:py-9 text-white space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="type-meta text-[#5EEAD4]">Unified market report · 11 sections</span>
          <div className="flex flex-wrap items-center gap-2 text-[12px] text-[#C5CBD6]">
            {profile.isDemo && (
              <span className="px-2 py-0.5 rounded-[6px] border border-white/20 bg-white/10 text-white font-medium">
                Sample data
              </span>
            )}
            <span>
              {research?.connected ? `${provider} · ${scanDate}` : 'No live scan yet'}
            </span>
          </div>
        </div>
        <div className="flex items-start gap-4 sm:gap-5">
          <ReportPublicationSeal className="w-12 h-12 sm:w-14 sm:h-14 shrink-0 mt-1" />
          <div className="space-y-1.5 min-w-0">
            <h2 className="type-report text-white">
              {profile.category} in {loc}
            </h2>
            <p className="text-[13.5px] text-[#C5CBD6]">
              Prepared for {profile.businessName} · Strict source attribution · Unverified figures
              are never invented
            </p>
          </div>
        </div>
      </header>

      {/* 5-line Executive Summary */}
      <section className="px-6 py-6 sm:px-8 bg-[#F9FAFB] border-b border-[#E7E9EE] space-y-2 text-[14px] leading-[1.6] text-[#171B24]">
        <div className="type-meta text-[#575E6B]">Executive summary (5 lines)</div>
        <p>
          1. <strong>Scope:</strong> Independent {profile.category.toLowerCase()} serving{' '}
          {profile.targetCustomerCategory.toLowerCase()} in {loc}.
        </p>
        <p>
          2. <strong>Local presence:</strong>{' '}
          {discovered.length > 0
            ? `${discovered.length} online-listed nearby operators were retrieved on ${scanDate} (store-count proxy, not total market size).`
            : 'Run a competitor search in the Competitors tab to list nearby online operators.'}
        </p>
        <p>
          3. <strong>Market size &amp; growth:</strong> No verified neighbourhood-level revenue or
          CAGR dataset is connected; we do not invent these figures.
        </p>
        <p>
          4. <strong>Your position:</strong>{' '}
          {analysis.financials.operatingMarginPct !== null
            ? `Your current operating margin is ${formatPercent(analysis.financials.operatingMarginPct)} (entered by you).`
            : 'Add your monthly revenue and expenses to compare profitability.'}
        </p>
        <p>
          5. <strong>Recommended focus:</strong> {analysis.competitorSynthesis.positioningSummary}
        </p>
      </section>

      {/* Section Jump Bar (1–11) */}
      <nav
        aria-label="Report sections"
        className="flex items-center gap-1.5 overflow-x-auto px-6 py-3 sm:px-8 border-b border-[#E7E9EE] bg-white"
      >
        {SECTION_LINKS.map((s) => (
          <button
            key={s.num}
            type="button"
            onClick={() =>
              document
                .getElementById(`market-sec-${s.num}`)
                ?.scrollIntoView({ behavior: 'smooth', block: 'start' })
            }
            className="whitespace-nowrap shrink-0 px-2.5 py-1 rounded-[6px] text-[12px] font-medium text-[#575E6B] hover:text-[#10131B] hover:bg-[#F0F2F5] transition-colors cursor-pointer tabular-nums"
          >
            {s.num}. {s.label}
          </button>
        ))}
      </nav>

      {/* Sections 1–11 */}
      <div className="divide-y divide-[#E7E9EE]">
        {/* 1. Market definition */}
        <section id="market-sec-1" className="px-6 py-6 sm:px-8 space-y-2.5 scroll-mt-20">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="type-subsection text-[#10131B]">1. Market definition</h3>
            <Badge variant="entered">Profile · {formatShortDate(profile.updatedAt)} · {loc}</Badge>
          </div>
          <p className="text-[14px] text-[#575E6B]">
            This report covers physical and local-delivery demand for{' '}
            <strong className="text-[#10131B]">{profile.industry || profile.category}</strong> (
            {profile.businessType}) within roughly{' '}
            {Math.round((profile.searchRadiusMeters ?? 2000) / 100) / 10} km of {loc}, India.
            Excluded: national e-commerce marketplaces unless explicitly added by you as a
            competitor.
          </p>
        </section>

        {/* 2. Size */}
        <section id="market-sec-2" className="px-6 py-6 sm:px-8 space-y-2.5 scroll-mt-20">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="type-subsection text-[#10131B]">2. Market size</h3>
            <Badge variant="warning">Published figure unavailable · {loc}</Badge>
          </div>
          <p className="text-[14px] text-[#575E6B]">
            <strong className="text-[#10131B]">
              Credible published market-size data does not exist for {profile.category} inside {loc}.
            </strong>{' '}
            LocalBiz AI does not fabricate TAM/SAM rupees. What is observable today is an{' '}
            <em>online listing count proxy</em> of{' '}
            <strong className="text-[#10131B] ds-num">{discovered.length}</strong> listed operators
            (Source: {provider}, accessed {scanDate}, historical/point-in-time snapshot).
          </p>
          <p className="text-[12px] text-[#575E6B]">
            How to check locally: count operating storefronts on your 3 busiest adjacent streets,
            and note footfall for one weekday evening and one Saturday afternoon.
          </p>
        </section>

        {/* 3. Growth */}
        <section id="market-sec-3" className="px-6 py-6 sm:px-8 space-y-2.5 scroll-mt-20">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="type-subsection text-[#10131B]">3. Market growth</h3>
            <Badge variant="warning">Historical vs forecast · Unavailable</Badge>
          </div>
          <p className="text-[14px] text-[#575E6B]">
            No verified multi-year local growth rate (CAGR) is published for this neighbourhood.
            {profile.kpiHistory.length >= 2
              ? ` Your own historical sales log covers ${profile.kpiHistory.length} months (${profile.kpiHistory[0].monthLabel} to ${profile.kpiHistory[profile.kpiHistory.length - 1].monthLabel})—note that your shop's growth reflects store performance, not the whole market.`
              : ' Log at least 3–6 consecutive months in My Business → Overview to track your own historical growth rate separately from any forecast.'}
          </p>
        </section>

        {/* 4. Leaders */}
        <section id="market-sec-4" className="px-6 py-6 sm:px-8 space-y-3 scroll-mt-20">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="type-subsection text-[#10131B]">
              4. Visible local leaders (by public review count)
            </h3>
            <Badge variant="source">
              {research?.connected ? `${provider} · ${scanDate}` : 'Run competitor scan'}
            </Badge>
          </div>
          <p className="text-[12px] text-[#575E6B]">
            Ranked strictly by public review volume—a visibility proxy, <strong>not</strong>{' '}
            verified revenue or profit.
          </p>
          <DataTable
            emptyMessage="No nearby listings fetched yet. Open the Competitors tab and run a search."
            rows={leadersByReviews}
            rowKey={(r) => r.id}
            columns={[
              { key: 'name', header: 'Business', render: (r) => <span className="font-medium">{r.name}</span> },
              { key: 'type', header: 'Type', render: (r) => r.competitorType },
              {
                key: 'rating',
                header: 'Rating',
                align: 'right',
                render: (r) => (r.publicRating !== null ? r.publicRating.toFixed(1) : '—'),
              },
              {
                key: 'reviews',
                header: 'Reviews',
                align: 'right',
                render: (r) => (r.reviewCount !== null ? r.reviewCount.toLocaleString('en-IN') : '—'),
              },
              {
                key: 'dist',
                header: 'Distance',
                align: 'right',
                render: (r) => (r.distanceKm !== null ? `${r.distanceKm.toFixed(1)} km` : '—'),
              },
              {
                key: 'web',
                header: 'Website',
                render: (r) => (r.websiteUrl ? 'Listed' : 'None listed'),
              },
            ]}
          />
        </section>

        {/* 5. Market share */}
        <section id="market-sec-5" className="px-6 py-6 sm:px-8 space-y-3 scroll-mt-20">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="type-subsection text-[#10131B]">
              5. Market share (revenue share unavailable)
            </h3>
            <Badge variant="warning">Revenue share not public</Badge>
          </div>
          <p className="text-[14px] text-[#575E6B]">
            Independent Indian shops do not publish monthly revenue. Therefore{' '}
            <strong className="text-[#10131B]">true revenue market share cannot be calculated.</strong>{' '}
            Only <em>store-count share</em> across listed peers is shown below—do not confuse a
            listing share with a rupee sales share.
          </p>

          {hasConflict && (
            <div className="p-4 rounded-[8px] border border-[#F3D19C] bg-[#FDF6EC] space-y-2">
              <div className="ds-label text-[#8A4F0B]">Conflicting source counts (side by side)</div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-[14px]">
                <div className="p-3 rounded-[8px] bg-white border border-[#E7E9EE]">
                  <div className="text-[12px] text-[#575E6B]">
                    Your manual notes (Entered by you, {formatShortDate(profile.updatedAt)})
                  </div>
                  <div className="ds-metric-md text-[#10131B] mt-0.5">{manualPeers.length} shops</div>
                </div>
                <div className="p-3 rounded-[8px] bg-white border border-[#E7E9EE]">
                  <div className="text-[12px] text-[#575E6B]">
                    {provider} ({scanDate})
                  </div>
                  <div className="ds-metric-md text-[#10131B] mt-0.5">{discovered.length} listings</div>
                </div>
              </div>
              <p className="text-[12px] text-[#575E6B]">
                Definitions note: Manual notes reflect shops you personally consider rivals; the
                directory count covers all tagged places within the search radius, including indirect
                or related listings.
              </p>
            </div>
          )}
        </section>

        {/* 6. Segments */}
        <section id="market-sec-6" className="px-6 py-6 sm:px-8 space-y-3 scroll-mt-20">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="type-subsection text-[#10131B]">6. Segments</h3>
            <Badge variant="source">
              {research?.connected ? `${provider} · ${scanDate}` : 'Profile hypothesis'}
            </Badge>
          </div>
          <DataTable
            rows={segmentCounts}
            rowKey={(r) => r.segment}
            columns={[
              { key: 'seg', header: 'Supply segment', render: (r) => r.segment },
              { key: 'cnt', header: 'Listed count', align: 'right', render: (r) => r.count },
              { key: 'basis', header: 'Measurement basis', render: (r) => r.basis },
            ]}
          />
          <p className="text-[14px] text-[#575E6B]">
            Your declared customer segment:{' '}
            <strong className="text-[#10131B]">{profile.targetCustomerCategory}</strong> (
            {profile.targetAgeGroup}).
          </p>
        </section>

        {/* 7. Pricing */}
        <section id="market-sec-7" className="px-6 py-6 sm:px-8 space-y-3 scroll-mt-20">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="type-subsection text-[#10131B]">7. Pricing landscape</h3>
            <Badge variant="source">
              {research?.connected ? `${provider} · ${scanDate}` : 'Unavailable'}
            </Badge>
          </div>
          {priceDistribution.length > 0 ? (
            <DataTable
              rows={priceDistribution}
              rowKey={(r) => r.tier}
              columns={[
                { key: 'tier', header: 'Public price tier', render: (r) => r.tier },
                { key: 'cnt', header: 'Listings', align: 'right', render: (r) => r.count },
                { key: 'pct', header: 'Share of listings', align: 'right', render: (r) => `${r.sharePct}%` },
              ]}
            />
          ) : (
            <p className="text-[14px] text-[#575E6B]">
              No public price tiers available yet. Item-level competitor menu/SKU prices are not
              scraped; note 5 key benchmark items on a quick visit.
            </p>
          )}
          <p className="text-[12px] text-[#575E6B]">
            Your calculated average bill:{' '}
            {formatCurrency(
              analysis.financials.calculatedAvgTransactionValue ??
                analysis.financials.reportedAvgTransactionValue,
              currency,
              'Not entered'
            )}
            .
          </p>
        </section>

        {/* 8. Profitability */}
        <section id="market-sec-8" className="px-6 py-6 sm:px-8 space-y-2.5 scroll-mt-20">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="type-subsection text-[#10131B]">8. Profitability</h3>
            <Badge variant={profile.isDemo ? 'sample' : 'calculated'}>
              Your shop · {formatShortDate(profile.updatedAt)}
            </Badge>
          </div>
          <p className="text-[14px] text-[#575E6B]">
            {analysis.financials.operatingMarginPct !== null
              ? `Your operating profit margin is ${formatPercent(analysis.financials.operatingMarginPct)} (${formatCurrency(analysis.financials.grossOperatingSurplus, currency)} on ${formatCurrency(analysis.financials.monthlyRevenue, currency)} sales, before tax and loan EMIs).`
              : 'Enter monthly revenue and expenses to calculate your operating margin.'}{' '}
            Peer operating margins in {loc} are private and not published; do not assume a busy
            neighbour is profitable.
          </p>
        </section>

        {/* 9. Segment recommendation */}
        <section id="market-sec-9" className="px-6 py-6 sm:px-8 space-y-2.5 scroll-mt-20">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="type-subsection text-[#10131B]">9. Segment recommendation</h3>
            <Badge variant="estimate">Provisional guidance</Badge>
          </div>
          <p className="text-[14px] text-[#575E6B]">
            Stay focused on{' '}
            <strong className="text-[#10131B]">{profile.targetCustomerCategory}</strong> within 2 km
            before expanding to new neighbourhoods.{' '}
            {discovered.filter((c) => !c.websiteUrl).length > 0
              ? `${discovered.filter((c) => !c.websiteUrl).length} of ${discovered.length} listed peers have no website, making searchers who check online before visiting an approachable sub-segment.`
              : 'Because nearby peers maintain active online listings, focus on repeat-visit retention and clear specialisation.'}
          </p>
        </section>

        {/* 10. Positioning */}
        <section id="market-sec-10" className="px-6 py-6 sm:px-8 space-y-2.5 scroll-mt-20">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="type-subsection text-[#10131B]">10. Positioning</h3>
            <Badge variant="calculated">Rule-based synthesis</Badge>
          </div>
          <p className="text-[14px] text-[#575E6B]">
            {analysis.competitorSynthesis.positioningSummary}
          </p>
          {avgRating && (
            <p className="text-[12px] text-[#575E6B]">
              Average public rating among {ratedPeers.length} rated peers in {loc}:{' '}
              <strong className="text-[#10131B] ds-num">{avgRating} / 5</strong> (Source: {provider}
              , {scanDate}).
            </p>
          )}
        </section>

        {/* 11. Strategic conclusion */}
        <section id="market-sec-11" className="px-6 py-6 sm:px-8 space-y-2.5 scroll-mt-20 bg-[#F9FAFB]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="type-subsection text-[#10131B]">11. Strategic conclusion</h3>
            <Badge variant="calculated">Action focus</Badge>
          </div>
          <p className="text-[14px] text-[#171B24] leading-[1.6]">
            {analysis.consultantSummary.consultantConclusion}
          </p>
          {analysis.intelligenceV2?.whatNotToDo[0] && (
            <p className="text-[12.5px] text-[#8A4F0B] pt-1">
              Avoid: {analysis.intelligenceV2.whatNotToDo[0].option} —{' '}
              {analysis.intelligenceV2.whatNotToDo[0].whyAvoid}
            </p>
          )}
        </section>
      </div>
    </article>
  );
};
