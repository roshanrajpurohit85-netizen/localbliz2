import React, { useMemo, useState } from 'react';
import { ArrowRight, CheckCircle2, Trash2 } from 'lucide-react';
import {
  Area,
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { computeFirstRunProgress } from '../routing/routes';
import type {
  AnalysisResult,
  BusinessProfile,
  ExecutionTask,
  StrategicRecommendation,
} from '../types/business';
import {
  formatCurrency,
  formatDeltaPct,
  formatPercent,
  formatSignedCurrency,
} from '../utils/formatters';
import {
  Button,
  Card,
  ChartWrapper,
  EmptyState,
  MetricTile,
  SegmentedControl,
  Stepper,
  Tooltip,
} from './ds';
import {
  EmptyStateArtwork,
  FinancialCompositionGraphic,
} from './graphics/LocalBizVisuals';

interface DashboardOverviewProps {
  profile: BusinessProfile;
  analysis: AnalysisResult;
  executionTasks: ExecutionTask[];
  executionTaskStats?: {
    total: number;
    completed: number;
    inProgress: number;
    delayed: number;
  };
  onNavigatePath: (path: string) => void;
  onStartRecommendation: (rec: StrategicRecommendation) => void;
  onRemoveSampleData?: () => void;
}

type PeriodFilter = '3M' | '6M' | '12M' | 'ALL';

export const DashboardOverview: React.FC<DashboardOverviewProps> = ({
  profile,
  analysis,
  executionTasks,
  executionTaskStats,
  onNavigatePath,
  onStartRecommendation,
  onRemoveSampleData,
}) => {
  const [period, setPeriod] = useState<PeriodFilter>('ALL');
  const currency = profile.currencyCode || 'INR';
  const { financials, healthScore, intelligenceV2, topStrategicRecommendations } = analysis;
  const kpis = profile.kpiHistory || [];

  const filteredKpis = useMemo(() => {
    if (period === '3M') return kpis.slice(-3);
    if (period === '6M') return kpis.slice(-6);
    if (period === '12M') return kpis.slice(-12);
    return kpis;
  }, [kpis, period]);

  const latestKpi = filteredKpis.length >= 1 ? filteredKpis[filteredKpis.length - 1] : null;
  const prevKpi = filteredKpis.length >= 2 ? filteredKpis[filteredKpis.length - 2] : null;

  const revDelta = useMemo(
    () => (latestKpi && prevKpi ? formatDeltaPct(latestKpi.revenue, prevKpi.revenue) : null),
    [latestKpi, prevKpi]
  );
  const profitDelta = useMemo(() => {
    if (!latestKpi || !prevKpi) return null;
    return formatDeltaPct(latestKpi.revenue - latestKpi.expenses, prevKpi.revenue - prevKpi.expenses);
  }, [latestKpi, prevKpi]);

  const marginDelta = useMemo(() => {
    if (!latestKpi || !prevKpi || latestKpi.revenue === 0 || prevKpi.revenue === 0) return null;
    const currM = ((latestKpi.revenue - latestKpi.expenses) / latestKpi.revenue) * 100;
    const prevM = ((prevKpi.revenue - prevKpi.expenses) / prevKpi.revenue) * 100;
    const diff = Math.round((currM - prevM) * 10) / 10;
    const sign = diff > 0 ? '+' : '';
    return {
      label: `${sign}${diff} pts`,
      direction: (diff > 0 ? 'up' : diff < 0 ? 'down' : 'flat') as 'up' | 'down' | 'flat',
    };
  }, [latestKpi, prevKpi]);

  const chartData = useMemo(
    () =>
      filteredKpis.map((row) => ({
        month: row.monthLabel,
        revenue: row.revenue,
        expenses: row.expenses,
        profit: row.revenue - row.expenses,
      })),
    [filteredKpis]
  );

  const revSpark = useMemo(() => chartData.map((d) => d.revenue), [chartData]);
  const profitSpark = useMemo(() => chartData.map((d) => d.profit), [chartData]);
  const marginSpark = useMemo(
    () => chartData.map((d) => (d.revenue > 0 ? ((d.revenue - d.expenses) / d.revenue) * 100 : 0)),
    [chartData]
  );

  const chartFindingTitle = useMemo(() => {
    if (chartData.length < 2) return 'Monthly financial breakdown';
    const first = chartData[0];
    const last = chartData[chartData.length - 1];
    const profDiff = last.profit - first.profit;
    const verb = profDiff >= 0 ? 'rose' : 'fell';
    return `Profit ${verb} ${formatCurrency(Math.abs(profDiff), currency)} from ${first.month} to ${last.month}`;
  }, [chartData, currency]);

  const progress = useMemo(
    () => computeFirstRunProgress(profile, executionTasks),
    [profile, executionTasks]
  );

  // Single concise Key Insight
  const keyInsight = useMemo(() => {
    if (latestKpi && prevKpi) {
      const revDiff = latestKpi.revenue - prevKpi.revenue;
      const expDiff = latestKpi.expenses - prevKpi.expenses;
      const profDiff = revDiff - expDiff;
      if (revDiff > 0 && profDiff < 0) {
        return {
          title: `Sales up ${formatCurrency(revDiff, currency)}, profit down ${formatCurrency(Math.abs(profDiff), currency)}`,
          body: `Expenses grew ${formatCurrency(expDiff, currency)} between ${prevKpi.monthLabel} and ${latestKpi.monthLabel}. Inspect cost lines before raising spend.`,
          linkLabel: 'Inspect expenses',
          path: '/my-business/expenses',
          tone: 'text-[#8A4F0B]',
        };
      }
      return {
        title: `Profit moved ${formatSignedCurrency(profDiff, currency)}`,
        body: `Sales shifted ${formatSignedCurrency(revDiff, currency)} and expenses ${formatSignedCurrency(expDiff, currency)} vs ${prevKpi.monthLabel}.`,
        linkLabel: 'Open revenue tab',
        path: '/my-business/revenue',
        tone: profDiff < 0 ? 'text-[#8A4F0B]' : 'text-[#0B7A6F]',
      };
    }

    const rel = intelligenceV2?.relationships?.[0];
    if (rel) {
      return {
        title: rel.patternTitle,
        body: rel.diagnosis,
        linkLabel: 'See diagnosis',
        path: '/my-business/profitability',
        tone: 'text-[#0B7A6F]',
      };
    }

    const hyp = intelligenceV2?.hypotheses?.[0];
    if (hyp) {
      return {
        title: hyp.issueTitle,
        body: hyp.statement,
        linkLabel: 'Review evidence',
        path: '/my-business/profitability',
        tone: 'text-[#0B7A6F]',
      };
    }

    return null;
  }, [latestKpi, prevKpi, currency, intelligenceV2]);

  // Single concise Top Opportunity
  const topOpportunity = useMemo(() => {
    const opp = analysis.marketOpportunities?.[0];
    if (opp) {
      return {
        title: opp.title,
        body: opp.actionSummary,
        linkLabel: 'Open market report',
        path: '/my-market/market-analysis',
      };
    }
    const altRec = topStrategicRecommendations[1] ?? topStrategicRecommendations[0];
    if (altRec) {
      return {
        title: altRec.title,
        body: altRec.expectedImpact || altRec.recommendedAction,
        linkLabel: 'View actions',
        path: '/actions',
      };
    }
    if (analysis.executive?.biggestOpportunity) {
      return {
        title: 'Growth focus',
        body: analysis.executive.biggestOpportunity,
        linkLabel: 'Explore options',
        path: '/actions',
      };
    }
    return null;
  }, [analysis.marketOpportunities, analysis.executive, topStrategicRecommendations]);

  const topRec = useMemo(() => {
    const active = topStrategicRecommendations.filter(
      (r) => profile.recommendationDecisions?.[r.id]?.status !== 'rejected'
    );
    return active[0] ?? topStrategicRecommendations[0] ?? null;
  }, [topStrategicRecommendations, profile.recommendationDecisions]);

  const openTasks = useMemo(
    () => executionTasks.filter((t) => t.status !== 'Completed' && t.status !== 'Archived'),
    [executionTasks]
  );

  const scorePct = Math.max(0, Math.min(100, healthScore.overallScore));
  const healthExplanation = useMemo(() => {
    if (!financials.hasCoreFinancials) {
      return 'Add sales and expenses to compute your margin-weighted score.';
    }
    return `Strongest in ${healthScore.strongestArea.toLowerCase()}; held back most by ${healthScore.weakestArea.toLowerCase()}.`;
  }, [financials.hasCoreFinancials, healthScore]);

  const totalTasks = executionTaskStats?.total ?? executionTasks.length;
  const completedTasks = executionTaskStats?.completed ?? 0;
  const taskPct = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

  const hasNumbers = financials.hasCoreFinancials || kpis.length > 0;
  const fixedCosts = financials.estimatedFixedCosts ?? (financials.monthlyRent ?? 0) + (financials.employeeExpenses ?? 0);
  const variableCosts =
    financials.estimatedVariableCosts ??
    Math.max(0, (financials.monthlyOperatingExpenses ?? 0) - fixedCosts);

  // Honest 4th KPI tile: customer count -> logged remarks -> health score
  const feedbackCount = profile.customerFeedback?.length ?? 0;
  const monthlyCustomers = financials.estimatedMonthlyCustomers ?? latestKpi?.customers ?? null;
  const customerSpark = useMemo(
    () => filteredKpis.map((r) => r.customers).filter((v): v is number => typeof v === 'number'),
    [filteredKpis]
  );

  const fourthKpi = useMemo(() => {
    if (monthlyCustomers !== null) {
      return {
        label: 'Customer activity',
        value: monthlyCustomers.toLocaleString('en-IN'),
        numericValue: monthlyCustomers,
        formatValue: (n: number) => Math.round(n).toLocaleString('en-IN'),
        sub: latestKpi?.customers !== null && latestKpi?.customers !== undefined ? latestKpi.monthLabel : 'Est. monthly',
        prov: profile.isDemo ? 'Sample data' : 'Entered by you',
        spark: customerSpark.length >= 2 ? customerSpark : undefined,
        path: '/my-market/customers',
      };
    }
    if (feedbackCount > 0) {
      return {
        label: 'Customer activity',
        value: String(feedbackCount),
        numericValue: feedbackCount,
        formatValue: (n: number) => String(Math.round(n)),
        sub: 'Logged remarks',
        prov: 'Entered by you',
        spark: undefined,
        path: '/my-market/customers',
      };
    }
    return {
      label: 'Health score',
      value: `${scorePct}/100`,
      numericValue: scorePct,
      formatValue: (n: number) => `${Math.round(n)}/100`,
      sub: healthScore.bandLabel,
      prov: profile.isDemo ? 'Sample data' : 'Calculated',
      spark: undefined,
      path: '/my-business/health-swot',
    };
  }, [monthlyCustomers, latestKpi, profile.isDemo, customerSpark, feedbackCount, scorePct, healthScore.bandLabel]);

  return (
    <div className="space-y-6">
      {/* Quiet sample-data strip with 1-click removal */}
      {profile.isDemo && (
        <div className="rounded-[10px] border border-[#F3D19C] bg-[#FDF6EC] px-4 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <p className="text-[13px] text-[#171B24] text-left">
            <span className="font-semibold text-[#8A4F0B]">Sample data · </span>
            Viewing fictional shop <strong>{profile.businessName}</strong>.
          </p>
          <div className="flex items-center gap-2 shrink-0">
            <Button variant="secondary" size="sm" onClick={() => onNavigatePath('/onboarding')}>
              Add my shop
            </Button>
            {onRemoveSampleData && (
              <Button variant="ghost" size="sm" onClick={onRemoveSampleData}>
                <Trash2 className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />
                <span>Remove</span>
              </Button>
            )}
          </div>
        </div>
      )}

      {/* Header + Period Filter */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="text-left space-y-1">
          <h1 className="type-page text-[#10131B]">Business Overview</h1>
          <p className="text-[14px] text-[#575E6B]">
            Your business at a glance · {profile.businessName}
            {profile.location ? `, ${profile.location}` : ''}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          {kpis.length >= 2 && (
            <SegmentedControl<PeriodFilter>
              ariaLabel="Filter chart period"
              activeId={period}
              onChange={setPeriod}
              items={[
                { id: '3M', label: '3M' },
                { id: '6M', label: '6M' },
                { id: '12M', label: '12M' },
                { id: 'ALL', label: 'All' },
              ]}
            />
          )}
          <Button
            variant={!hasNumbers ? 'primary' : 'secondary'}
            size="sm"
            onClick={() => onNavigatePath('/my-business/overview')}
          >
            {hasNumbers ? 'Update numbers' : 'Add your numbers'}
          </Button>
        </div>
      </div>

      {/* 4 Clickable KPI Tiles with once-per-session count-up & real-data sparklines */}
      <section aria-label="Key monthly figures" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricTile
          label="Total revenue"
          glossaryKey="revenue"
          value={formatCurrency(financials.monthlyRevenue, currency)}
          numericValue={financials.monthlyRevenue}
          formatValue={(n) => formatCurrency(Math.round(n), currency)}
          animateKey={`${profile.id}-kpi-rev-${period}`}
          sparkline={revSpark}
          delta={revDelta ? { label: revDelta.label, direction: revDelta.direction } : null}
          subtext={prevKpi ? `vs ${prevKpi.monthLabel}` : undefined}
          deltaFallback="No previous month"
          provenance={{ variant: profile.isDemo ? 'sample' : 'entered' }}
          onClick={() => onNavigatePath('/my-business/revenue')}
        />
        <MetricTile
          label="Profit"
          glossaryKey="profit"
          value={formatCurrency(financials.grossOperatingSurplus, currency)}
          numericValue={financials.grossOperatingSurplus}
          formatValue={(n) => formatCurrency(Math.round(n), currency)}
          animateKey={`${profile.id}-kpi-prof-${period}`}
          sparkline={profitSpark}
          valueTone={
            financials.grossOperatingSurplus === null
              ? 'default'
              : financials.isDeficit
                ? 'negative'
                : 'positive'
          }
          delta={profitDelta ? { label: profitDelta.label, direction: profitDelta.direction } : null}
          subtext={prevKpi ? `vs ${prevKpi.monthLabel}` : undefined}
          deltaFallback="No previous month"
          provenance={{ variant: profile.isDemo ? 'sample' : 'calculated' }}
          onClick={() => onNavigatePath('/my-business/profitability')}
        />
        <MetricTile
          label="Profit margin"
          glossaryKey="profitMargin"
          value={formatPercent(financials.operatingMarginPct)}
          numericValue={financials.operatingMarginPct}
          formatValue={(n) => formatPercent(Math.round(n * 10) / 10)}
          animateKey={`${profile.id}-kpi-margin-${period}`}
          sparkline={marginSpark}
          valueTone={
            financials.operatingMarginPct === null
              ? 'default'
              : financials.operatingMarginPct < 10
                ? 'negative'
                : financials.operatingMarginPct < 18
                  ? 'warning'
                  : 'positive'
          }
          delta={marginDelta}
          subtext={prevKpi ? `vs ${prevKpi.monthLabel}` : undefined}
          deltaFallback="No previous month"
          provenance={{ variant: profile.isDemo ? 'sample' : 'calculated' }}
          onClick={() => onNavigatePath('/my-business/profitability')}
        />
        <MetricTile
          label={fourthKpi.label}
          value={fourthKpi.value}
          numericValue={fourthKpi.numericValue}
          formatValue={fourthKpi.formatValue}
          animateKey={`${profile.id}-kpi-4-${fourthKpi.label}`}
          sparkline={fourthKpi.spark}
          deltaFallback={fourthKpi.sub}
          provenance={{ variant: profile.isDemo ? 'sample' : 'calculated', label: fourthKpi.prov }}
          onClick={() => onNavigatePath(fourthKpi.path)}
        />
      </section>

      {/* Asymmetric Command Row: Trend Chart (8) + Key Insight & Top Opportunity (4) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <div className="lg:col-span-8">
          {chartData.length >= 2 ? (
            <ChartWrapper
              findingTitle={chartFindingTitle}
              period={`${chartData.length} logged months · Revenue, expenses & profit`}
              source={profile.isDemo ? 'Sample data' : 'Entered by you'}
              provenanceVariant={profile.isDemo ? 'sample' : 'entered'}
              className="h-full"
            >
              <div className="h-[268px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart data={chartData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                    <defs>
                      <linearGradient id="dashRevGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#18243A" stopOpacity={0.14} />
                        <stop offset="100%" stopColor="#18243A" stopOpacity={0.01} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid stroke="#E7E9EE" strokeDasharray="3 3" vertical={false} />
                    <XAxis
                      dataKey="month"
                      tick={{ fontSize: 11, fill: '#575E6B' }}
                      axisLine={{ stroke: '#E7E9EE' }}
                      tickLine={false}
                    />
                    <YAxis
                      tick={{ fontSize: 11, fill: '#575E6B' }}
                      axisLine={false}
                      tickLine={false}
                      width={58}
                      tickFormatter={(v: number) => {
                        if (Math.abs(v) >= 100000) return `${(v / 100000).toFixed(1)}L`;
                        if (Math.abs(v) >= 1000) return `${Math.round(v / 1000)}k`;
                        return String(v);
                      }}
                    />
                    <RechartsTooltip
                      contentStyle={{
                        backgroundColor: '#10131B',
                        border: '1px solid #242A35',
                        borderRadius: '8px',
                        color: '#FFFFFF',
                        fontSize: '12px',
                      }}
                      labelStyle={{ color: '#A8B0BE', marginBottom: '4px' }}
                      formatter={(value: unknown, name: unknown) => [
                        formatCurrency(Number(value), currency),
                        String(name),
                      ]}
                    />
                    <Area
                      type="monotone"
                      dataKey="revenue"
                      name="Revenue"
                      stroke="#18243A"
                      strokeWidth={2}
                      fill="url(#dashRevGrad)"
                      isAnimationActive
                    />
                    <Line
                      type="monotone"
                      dataKey="expenses"
                      name="Expenses"
                      stroke="#D97706"
                      strokeWidth={1.75}
                      dot={false}
                      strokeDasharray="4 4"
                      isAnimationActive
                    />
                    <Line
                      type="monotone"
                      dataKey="profit"
                      name="Profit"
                      stroke="#13B8A6"
                      strokeWidth={2.25}
                      dot={{ r: 3, fill: '#13B8A6', strokeWidth: 0 }}
                      activeDot={{ r: 5 }}
                      isAnimationActive
                    />
                  </ComposedChart>
                </ResponsiveContainer>
              </div>
              <div className="flex flex-wrap items-center gap-5 pt-3 text-[12px] text-[#575E6B]">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3 h-[2px] bg-[#18243A] inline-block" aria-hidden="true" />
                  Revenue
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3 h-[2px] bg-[#D97706] inline-block" aria-hidden="true" />
                  Expenses
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3 h-[2px] bg-[#13B8A6] inline-block" aria-hidden="true" />
                  Profit
                </span>
              </div>
            </ChartWrapper>
          ) : hasNumbers && (financials.monthlyRevenue ?? 0) > 0 ? (
            <ChartWrapper
              findingTitle="Monthly sales composition"
              period="Add a second month to display trend lines"
              action={
                <Button variant="secondary" size="sm" onClick={() => onNavigatePath('/my-business/overview')}>
                  Log a month
                </Button>
              }
              className="h-full"
            >
              <FinancialCompositionGraphic
                revenue={financials.monthlyRevenue ?? 0}
                fixedCosts={fixedCosts}
                variableCosts={variableCosts}
                surplus={financials.grossOperatingSurplus ?? 0}
              />
            </ChartWrapper>
          ) : (
            <EmptyState
              illustration={<EmptyStateArtwork />}
              title="No monthly figures yet"
              description="Add last month’s sales and expenses to see revenue trends, margin breakdown, and tailored insights."
              actionLabel="Log a month"
              onAction={() => onNavigatePath('/my-business/overview')}
            />
          )}
        </div>

        <div className="lg:col-span-4 flex flex-col gap-5">
          {/* Key Insight */}
          <Card padding="md" className="flex-1 flex flex-col justify-between gap-3">
            <div className="space-y-1.5">
              <p className={`ds-label ${keyInsight?.tone ?? 'text-[#0B7A6F]'}`}>Key insight</p>
              {keyInsight ? (
                <>
                  <h2 className="type-card text-[#10131B]">{keyInsight.title}</h2>
                  <p className="text-[13.5px] text-[#575E6B] leading-[1.5] line-clamp-3">
                    {keyInsight.body}
                  </p>
                </>
              ) : (
                <p className="text-[13.5px] text-[#575E6B]">
                  Add two months of numbers to highlight what drove your profit shift.
                </p>
              )}
            </div>
            {keyInsight && (
              <button
                type="button"
                onClick={() => onNavigatePath(keyInsight.path)}
                className="inline-flex items-center gap-1 text-[12.5px] font-semibold text-[#0B7A6F] hover:underline cursor-pointer w-fit"
              >
                <span>{keyInsight.linkLabel}</span>
                <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />
              </button>
            )}
          </Card>

          {/* Top Opportunity */}
          <Card padding="md" className="flex-1 flex flex-col justify-between gap-3">
            <div className="space-y-1.5">
              <p className="ds-label text-[#8A4F0B]">Top opportunity</p>
              {topOpportunity ? (
                <>
                  <h2 className="type-card text-[#10131B]">{topOpportunity.title}</h2>
                  <p className="text-[13.5px] text-[#575E6B] leading-[1.5] line-clamp-3">
                    {topOpportunity.body}
                  </p>
                </>
              ) : (
                <p className="text-[13.5px] text-[#575E6B]">
                  Run a competitor lookup or add monthly figures to surface opportunities.
                </p>
              )}
            </div>
            {topOpportunity && (
              <button
                type="button"
                onClick={() => onNavigatePath(topOpportunity.path)}
                className="inline-flex items-center gap-1 text-[12.5px] font-semibold text-[#8A4F0B] hover:underline cursor-pointer w-fit"
              >
                <span>{topOpportunity.linkLabel}</span>
                <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />
              </button>
            )}
          </Card>
        </div>
      </div>

      {/* Bottom Row: Next Action + Business Health (7) | Open Tasks + Setup (5) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-7 space-y-5">
          {topRec ? (
            <div className="rounded-[12px] ds-stage-midnight border border-[#242A35] p-6 text-white space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="ds-label text-[#5EEAD4]">Next action</span>
                <span className="text-[12px] text-[#A8B0BE]">
                  {topRec.difficulty} effort · {topRec.timeRequired} · {topRec.estimatedCost}
                </span>
              </div>
              <div className="space-y-1.5">
                <h2 className="type-subsection text-white">{topRec.title}</h2>
                <p className="text-[14px] text-[#A8B0BE] leading-[1.55] max-w-2xl">
                  {topRec.recommendedAction}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2.5 pt-1">
                {/* SINGLE PRIMARY TEAL CTA WHEN NUMBERS EXIST */}
                <Button
                  variant={hasNumbers ? 'primary' : 'secondary'}
                  onClick={() => {
                    onStartRecommendation(topRec);
                    onNavigatePath('/actions');
                  }}
                >
                  <span>Start action</span>
                  <ArrowRight className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
                </Button>
                <Button variant="outline-light" onClick={() => onNavigatePath('/actions')}>
                  All actions
                </Button>
              </div>
            </div>
          ) : (
            <EmptyState
              illustration={<EmptyStateArtwork />}
              title="No recommendation yet"
              description="Enter monthly numbers to generate your top priority step."
            />
          )}

          {/* Compact Business Health horizontal bar */}
          <Card padding="md" className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex items-center gap-2">
                <span className="type-card text-[#10131B]">Business health</span>
                <Tooltip
                  text="0–100 score across finances, marketing, customers, online presence, and planning. Missing areas are omitted."
                  label="Explain health score"
                />
                <span className="text-[12.5px] font-semibold ds-num text-[#10131B]">
                  {scorePct}/100
                </span>
                <span className="text-[12px] text-[#575E6B]">· {healthScore.bandLabel}</span>
              </div>
              <button
                type="button"
                onClick={() => onNavigatePath('/my-business/health-swot')}
                className="text-[12.5px] font-semibold text-[#0B7A6F] hover:underline cursor-pointer"
              >
                See breakdown
              </button>
            </div>
            <div className="h-2 rounded-[4px] bg-[#E7E9EE] overflow-hidden">
              <div
                className="h-full bg-[#13B8A6] transition-[width] duration-300"
                style={{ width: `${scorePct}%` }}
              />
            </div>
            <p className="text-[13px] text-[#575E6B]">{healthExplanation}</p>
          </Card>
        </div>

        <div className="lg:col-span-5 space-y-5">
          {/* Open Tasks */}
          <Card padding="md" className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="type-card text-[#10131B]">Open tasks</h2>
              <button
                type="button"
                onClick={() => onNavigatePath('/actions')}
                className="text-[12.5px] font-semibold text-[#0B7A6F] hover:underline cursor-pointer"
              >
                View all
              </button>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[12px] text-[#575E6B]">
                <span>Progress</span>
                <span className="ds-num font-semibold text-[#10131B]">
                  {completedTasks}/{totalTasks} done ({taskPct}%)
                </span>
              </div>
              <div className="h-1.5 rounded-[4px] bg-[#E7E9EE] overflow-hidden">
                <div
                  className="h-full bg-[#18243A] transition-[width] duration-200"
                  style={{ width: `${taskPct}%` }}
                />
              </div>
            </div>

            {openTasks.length === 0 ? (
              <p className="text-[13.5px] text-[#575E6B]">
                No active tasks. Select <strong>Start action</strong> to track one here.
              </p>
            ) : (
              <ul className="divide-y divide-[#E7E9EE]">
                {openTasks.slice(0, 3).map((task) => (
                  <li key={task.id} className="py-2.5 flex items-start justify-between gap-3">
                    <div className="flex items-start gap-2 min-w-0">
                      <CheckCircle2
                        className="w-4 h-4 text-[#575E6B] shrink-0 mt-0.5"
                        strokeWidth={1.75}
                        aria-hidden="true"
                      />
                      <div className="min-w-0">
                        <div className="text-[13.5px] font-medium text-[#171B24] truncate">
                          {task.title}
                        </div>
                        <div className="text-[11.5px] text-[#575E6B]">{task.status}</div>
                      </div>
                    </div>
                    {task.deadline && (
                      <span className="text-[11.5px] ds-num text-[#575E6B] shrink-0">
                        {task.deadline}
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      </div>

      {/* Compact 5-step setup card while setting up a real profile */}
      {!profile.isDemo && !progress.allComplete && (
        <Card padding="md" className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <span className="type-card text-[#10131B]">
              Setup ({progress.completedCount} of 5 done)
            </span>
          </div>
          <Stepper steps={progress.buildSteps(onNavigatePath)} />
        </Card>
      )}
    </div>
  );
};
