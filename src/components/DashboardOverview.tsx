import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Award,
  CheckCircle2,
  CheckSquare,
  ChevronDown,
  Info,
  MapPin,
  Search,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { AnalysisResult, AppPage, BusinessProfile, DataTrustCategory } from '../types/business';
import { formatCurrency, formatNumber, formatPercent } from '../utils/formatters';
import { HealthScoreGauge } from './HealthScoreGauge';
import { HypothesisEvidenceDiagram } from './graphics/LocalBizVisuals';
import { ProgressiveEnrichmentPanel } from './ProgressiveEnrichmentPanel';
import { Button, MetricSparkCard, StatusLabel } from './ui/DesignSystem';

interface DashboardOverviewProps {
  profile: BusinessProfile;
  analysis: AnalysisResult;
  onNavigate: (page: AppPage) => void;
  onSaveProfileUpdate: (updated: BusinessProfile, toastMsg: string) => void;
  onRunResearch?: (forceRefresh?: boolean) => void;
  isResearching?: boolean;
  executionTaskStats?: {
    total: number;
    completed: number;
    inProgress: number;
    delayed: number;
  };
}

function provenanceTone(
  category: DataTrustCategory
): 'positive' | 'warning' | 'critical' | 'ai' | 'neutral' {
  switch (category) {
    case 'Verified Information':
      return 'positive';
    case 'Estimated':
      return 'warning';
    case 'AI Interpretation':
      return 'ai';
    case 'Unavailable':
      return 'neutral';
    default:
      return 'neutral';
  }
}

function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

export const DashboardOverview: React.FC<DashboardOverviewProps> = ({
  profile,
  analysis,
  onNavigate,
  onSaveProfileUpdate,
  onRunResearch,
  isResearching = false,
  executionTaskStats,
}) => {
  const {
    executive,
    consultantDiagnosis,
    intelligenceV2,
    financials,
    financialAlerts,
    healthScore,
    consultantSummary,
    roadmap,
    topStrategicRecommendations,
  } = analysis;

  const [showLedger, setShowLedger] = useState(false);

  const completedCount =
    executionTaskStats?.completed ??
    roadmap.filter((t) => profile.completedTaskIds.includes(t.id)).length;
  const totalTaskCount = executionTaskStats?.total ?? roadmap.length;
  const { preliminaryOverview } = executive;
  const currency = profile.currencyCode ?? 'INR';
  const discoveredCount = profile.discoveredResearch?.connected
    ? profile.discoveredResearch.competitors.length
    : 0;
  const offlineReport = profile.discoveredResearch?.offlineIntelligence ?? null;
  const topRecommendation = topStrategicRecommendations[0] ?? null;

  // Sparkline series strictly from verified KPI history (>= 2 recorded months)
  const kpiSorted = profile.kpiHistory || [];
  const revSpark = kpiSorted.length >= 2 ? kpiSorted.map((k) => k.revenue) : undefined;
  const surplusSpark =
    kpiSorted.length >= 2 ? kpiSorted.map((k) => k.revenue - k.expenses) : undefined;
  const custSparkValues = kpiSorted
    .map((k) => k.customers)
    .filter((c): c is number => typeof c === 'number');
  const custSpark = custSparkValues.length >= 2 ? custSparkValues : undefined;

  return (
    <div className="space-y-6">
      {/* 1. Calm Welcome & Plain-English Business Summary */}
      <section className="bg-white border border-[#E7E9EE] rounded-[16px] p-6 elevation-1 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="text-xs font-semibold text-[#0F766E]">
              {executive.industry} · {executive.location}
              {profile.isDemo ? ' · Illustrative Demo Store' : ''}
            </div>
            <h2 className="type-page-heading text-[#10131B]">
              {getGreeting()} — {executive.businessName}
            </h2>
            <p className="text-sm text-[#727987]">
              Here is a plain summary of how your business is doing, what needs attention, and the
              best next step to focus on.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <Button variant="secondary" size="sm" onClick={() => onNavigate('kpis')}>
              Compare Monthly Revenue
            </Button>
            <Button variant="primary" size="sm" onClick={() => onNavigate('ask')}>
              Ask AI Assistant
            </Button>
          </div>
        </div>

        <div className="p-4 rounded-[12px] bg-[#F5F6F8] border border-[#E7E9EE] text-sm text-[#171B24] leading-relaxed space-y-1.5">
          <p className="font-medium text-[#10131B]">{consultantDiagnosis.whatIsHappening}</p>
          {executive.narrative[0] && (
            <p className="text-xs text-[#727987]">{executive.narrative[0]}</p>
          )}
        </div>
      </section>

      {/* Preliminary Guided Prompt when key numbers or local scan are still missing */}
      {preliminaryOverview.isPreliminary && (
        <section className="bg-[#E7A85C]/10 border border-[#E7A85C]/40 rounded-[16px] p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="text-xs font-semibold text-amber-900">
              Early Summary · Add a few more details for deeper advice
            </div>
            <p className="text-sm text-[#171B24]">
              You started fast with basic shop info. Add your monthly sales and expenses below, or
              run a nearby competitor check so every recommendation reflects your real numbers.
            </p>
          </div>
          <div className="flex flex-wrap gap-2 shrink-0">
            {onRunResearch && !discoveredCount && !isResearching && (
              <Button variant="primary" size="sm" onClick={() => onRunResearch(false)}>
                Find Nearby Competitors
              </Button>
            )}
            <Button variant="secondary" size="sm" onClick={() => onNavigate('financials')}>
              Add Sales &amp; Costs
            </Button>
          </div>
        </section>
      )}

      {/* 2. Question 1: How is my business performing? (4 Clear Key Metrics) */}
      <section className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-[#727987]">
            How Your Business Is Performing
          </h3>
          <button
            type="button"
            onClick={() => onNavigate('financials')}
            className="text-xs font-semibold text-[#0F766E] hover:text-[#10131B] cursor-pointer"
          >
            View full finances →
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <MetricSparkCard
            label="Monthly Sales"
            value={formatCurrency(financials.monthlyRevenue, currency, 'Not entered yet')}
            sublabel={
              financials.monthlyRevenue !== null
                ? `Goal (+${financials.targetGrowthPercentage}%): ${formatCurrency(
                    financials.monthlyRevenueTarget,
                    currency
                  )}`
                : 'Add sales in the checklist below'
            }
            tone="neutral"
            sparkValues={revSpark}
          />
          <MetricSparkCard
            label="Estimated Monthly Profit"
            value={formatCurrency(
              financials.grossOperatingSurplus,
              currency,
              'Add expenses to see'
            )}
            sublabel={`Profit Margin: ${formatPercent(
              financials.operatingMarginPct,
              1,
              'Not entered yet'
            )}`}
            tone={
              financials.grossOperatingSurplus === null
                ? 'neutral'
                : financials.grossOperatingSurplus >= 0
                  ? 'positive'
                  : 'negative'
            }
            sparkValues={surplusSpark}
          />
          <MetricSparkCard
            label="Costs vs. Sales"
            value={formatPercent(financials.expenseRatioPct, 1, 'Add expenses to see')}
            sublabel={`Break-even sales: ${formatCurrency(
              financials.estimatedBreakEvenRevenue,
              currency,
              'Not entered yet'
            )}`}
            tone="neutral"
          />
          <MetricSparkCard
            label="Monthly Customers"
            value={formatNumber(financials.estimatedMonthlyCustomers, 'Not entered yet')}
            sublabel={`Average bill: ${formatCurrency(
              financials.calculatedAvgTransactionValue ?? financials.reportedAvgTransactionValue,
              currency,
              'Not entered yet'
            )}`}
            tone="teal"
            sparkValues={custSpark}
          />
        </div>
      </section>

      {/* 3. Question 3: Your Next Best Action (One Clear Focal Card) + Local Market & Action Summary */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {topRecommendation && (
          <div className="lg:col-span-6 bg-[#10131B] text-white rounded-[16px] p-6 border border-white/10 flex flex-col justify-between gap-4">
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="inline-flex items-center gap-1.5 font-semibold text-[#13B8A6]">
                  <Award className="w-4 h-4" />
                  <span>Your Next Best Action</span>
                </span>
                <span className="font-mono-num text-slate-400">
                  {topRecommendation.priority} Priority · Cost {topRecommendation.estimatedCost}
                </span>
              </div>
              <h3 className="font-display font-bold text-lg sm:text-xl text-white leading-snug">
                {topRecommendation.title}
              </h3>
              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                {topRecommendation.recommendedAction}
              </p>
              <div className="text-xs text-slate-400 pt-1 space-y-1.5">
                <div>
                  <strong className="text-slate-200">Why it helps: </strong>
                  {topRecommendation.expectedImpact}
                </div>
                {topRecommendation.whyPrioritizedOverAlternatives && (
                  <div className="text-[#5EEAD4]">
                    <strong>Why #1 now: </strong>
                    {topRecommendation.whyPrioritizedOverAlternatives}
                  </div>
                )}
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2.5 pt-3 border-t border-white/10">
              <Button variant="teal" size="sm" onClick={() => onNavigate('roadmap')}>
                Create an Action Plan
              </Button>
              <button
                type="button"
                onClick={() => onNavigate('recommendations')}
                className="h-9 px-3.5 text-xs font-semibold text-white border border-white/20 hover:bg-white/10 rounded-[8px] transition-colors cursor-pointer"
              >
                See All Recommendations
              </button>
            </div>
          </div>
        )}

        <div className="lg:col-span-3 bg-white border border-[#E7E9EE] rounded-[16px] p-5 elevation-1 flex flex-col justify-between gap-4">
          <div className="space-y-2">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-[#0F766E]">
              <MapPin className="w-3.5 h-3.5" />
              <span>Local Market &amp; Coverage</span>
            </div>
            <div className="font-mono-num text-2xl font-bold text-[#171B24]">
              {discoveredCount > 0 ? `${discoveredCount} Online Peers` : 'Not Scanned'}
            </div>
            <p className="text-xs text-[#727987] leading-relaxed">
              {discoveredCount > 0
                ? `Online-listed businesses mapped around ${executive.location}.`
                : 'Automatically find competing shops within 500 m to 10 km.'}
            </p>
            {offlineReport ? (
              <div className="pt-2 border-t border-[#E7E9EE] space-y-1 text-[11px]">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[#727987]">Physical Activity</span>
                  <span className="font-semibold text-[#10131B]">
                    {offlineReport.overallCommercialPotential} Potential
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[#727987]">Map Coverage</span>
                  <span className="font-medium text-[#0F766E]">
                    {offlineReport.dataCoverageStatus}
                  </span>
                </div>
                {offlineReport.offlineGapEstimate.status === 'validated_estimate' &&
                  offlineReport.offlineGapEstimate.estimatedTotalPhysicalMin !== null && (
                    <div className="font-mono-num text-[#10131B] font-semibold pt-0.5">
                      Est. Physical Market:{' '}
                      {offlineReport.offlineGapEstimate.estimatedTotalPhysicalMin}–
                      {offlineReport.offlineGapEstimate.estimatedTotalPhysicalMax} shops (Survey)
                    </div>
                  )}
              </div>
            ) : (
              discoveredCount > 0 && (
                <div className="pt-1 text-[11px] text-[#727987]">
                  Open-map offline activity scan not run yet.
                </div>
              )
            )}
          </div>
          <Button variant="secondary" size="sm" onClick={() => onNavigate('competitors')}>
            <Search className="w-3.5 h-3.5 text-[#0F766E]" />
            <span>{discoveredCount > 0 ? 'Explore Market Map' : 'Find Nearby Competitors'}</span>
          </Button>
        </div>

        <div className="lg:col-span-3 bg-white border border-[#E7E9EE] rounded-[16px] p-5 elevation-1 flex flex-col justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-[#0F766E]">
              <CheckSquare className="w-3.5 h-3.5" />
              <span>Your Action Progress</span>
            </div>
            <div className="font-mono-num text-2xl font-bold text-[#171B24]">
              {completedCount} of {totalTaskCount} Done
            </div>
            <p className="text-xs text-[#727987] leading-relaxed">
              {executionTaskStats && executionTaskStats.inProgress > 0
                ? `${executionTaskStats.inProgress} task(s) currently in progress.`
                : 'Turn recommendations into clear weekly tasks.'}
            </p>
          </div>
          <Button variant="secondary" size="sm" onClick={() => onNavigate('roadmap')}>
            Open Action Plan
          </Button>
        </div>
      </section>

      {/* 4. Business Health Score Explained Plainly */}
      <HealthScoreGauge healthScore={healthScore} />

      {/* 5. What Needs Attention & Practical Next Steps */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white border border-[#E7E9EE] rounded-[16px] p-6 elevation-1 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="font-display font-bold text-lg text-[#171B24]">
                What Needs Your Attention
              </h3>
              <p className="text-xs text-[#727987]">
                Top concerns based only on the numbers and local data we have so far
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('financials')}
              className="text-xs font-semibold text-[#0F766E] hover:text-[#10131B] cursor-pointer"
            >
              Inspect Numbers →
            </button>
          </div>

          <div className="space-y-3">
            {consultantDiagnosis.unnoticedProblems.slice(0, 2).map((prob, i) => (
              <div
                key={`prob-${i}`}
                className="p-4 rounded-[12px] border border-[#E7E9EE] bg-[#F5F6F8]/60 text-xs space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-sm text-[#171B24]">{prob.title}</span>
                  <StatusLabel
                    tone={prob.severity === 'Critical' ? 'critical' : 'warning'}
                    label={prob.severity}
                  />
                </div>
                <p className="text-[#171B24] leading-relaxed">{prob.explanation}</p>
                <div className="text-[#727987]">
                  <strong className="text-[#171B24]">Why it matters:</strong> {prob.ifIgnored}
                </div>
              </div>
            ))}

            {financialAlerts.slice(0, 2).map((alert) => {
              const Icon =
                alert.severity === 'positive'
                  ? CheckCircle2
                  : alert.severity === 'critical'
                    ? XCircle
                    : alert.severity === 'warning'
                      ? AlertTriangle
                      : Info;
              const style =
                alert.severity === 'positive'
                  ? 'border-emerald-200 bg-emerald-50/60 text-emerald-950'
                  : alert.severity === 'critical'
                    ? 'border-red-200 bg-red-50/60 text-red-950'
                    : alert.severity === 'warning'
                      ? 'border-[#E7A85C]/50 bg-[#E7A85C]/10 text-amber-950'
                      : 'border-[#E7E9EE] bg-[#F5F6F8] text-[#171B24]';

              return (
                <div key={alert.id} className={`border rounded-[12px] p-3.5 ${style}`}>
                  <div className="flex items-start gap-2.5">
                    <Icon className="w-4 h-4 mt-0.5 shrink-0" />
                    <div className="min-w-0">
                      <div className="text-sm font-semibold">{alert.title}</div>
                      <p className="mt-0.5 text-xs opacity-90 leading-relaxed">{alert.detail}</p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-5 bg-white border border-[#E7E9EE] rounded-[16px] p-6 elevation-1 flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <div className="text-xs text-[#0F766E] font-semibold">30-to-90-Day Direction</div>
            <h3 className="font-display font-bold text-lg text-[#171B24]">
              Focus Plan for {executive.businessName}
            </h3>
            <p className="text-sm text-[#171B24] leading-relaxed">
              {consultantSummary.consultantConclusion}
            </p>
            <div className="pt-3 border-t border-[#E7E9EE] space-y-2.5 text-xs text-[#727987]">
              <div>
                <span className="font-semibold text-[#171B24]">Next 30 Days: </span>
                {consultantSummary.shortTermPriorities}
              </div>
              <div>
                <span className="font-semibold text-[#171B24]">Next 60–90 Days: </span>
                {consultantSummary.longTermStrategy}
              </div>
            </div>
          </div>

          <div className="pt-3 border-t border-[#E7E9EE] flex flex-wrap gap-2">
            <Button variant="primary" size="sm" onClick={() => onNavigate('voice')}>
              View Customer Feedback
            </Button>
            <Button variant="secondary" size="sm" onClick={() => onNavigate('report')}>
              Generate Business Report
            </Button>
          </div>
        </div>
      </div>

      {/* 5b. Intelligence Engine 2.0 — Cross-Metric Signals, Hypotheses & Guardrails */}
      {intelligenceV2 && (
        <section className="bg-white border border-[#E7E9EE] rounded-[16px] p-6 elevation-1 space-y-5">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <div className="text-xs font-semibold text-[#0F766E]">
                Intelligence Engine 2.0 · {intelligenceV2.industryFrameworkApplied}
              </div>
              <h3 className="font-display font-bold text-lg text-[#10131B] mt-0.5">
                Root-Cause Hypotheses, Cross-Metric Signals &amp; Guardrails
              </h3>
              <p className="text-xs text-[#727987] mt-0.5">
                {intelligenceV2.adaptiveConstraintSummary}
              </p>
            </div>
            <div className="w-full md:w-64 shrink-0">
              <HypothesisEvidenceDiagram
                hypothesesCount={intelligenceV2.hypotheses.length}
                contradictionCount={intelligenceV2.conflictingInputs.length}
                confidenceLabel={executive.confidenceLevel}
              />
            </div>
          </div>

          {intelligenceV2.conflictingInputs.length > 0 && (
            <div className="p-4 rounded-[12px] bg-amber-50 border border-amber-200 space-y-2">
              <div className="text-xs font-bold text-amber-900 flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0" />
                <span>Input Contradictions Detected — Verify Before Acting</span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 text-xs">
                {intelligenceV2.conflictingInputs.map((c) => (
                  <div key={c.id} className="bg-white/80 rounded-[8px] p-3 border border-amber-200/80">
                    <div className="font-semibold text-amber-950">{c.title}</div>
                    <p className="text-amber-900 mt-0.5">{c.conflictDescription}</p>
                    <p className="text-[11px] text-amber-800 mt-1 font-medium">
                      Check: {c.whatToVerify}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {intelligenceV2.relationships.length > 0 && (
            <div className="space-y-2">
              <div className="text-xs font-semibold text-[#10131B]">
                Cross-Metric Signals Found
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                {intelligenceV2.relationships.map((rel) => (
                  <div
                    key={rel.id}
                    className="p-3.5 rounded-[12px] bg-[#F5F6F8] border border-[#E7E9EE] space-y-1"
                  >
                    <div className="font-semibold text-[#10131B]">{rel.patternTitle}</div>
                    <div className="text-[11px] font-mono-num text-[#0F766E]">
                      {rel.metricsCompared}
                    </div>
                    <p className="text-[#171B24] leading-relaxed">{rel.diagnosis}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <div className="lg:col-span-8 space-y-2.5">
              <div className="text-xs font-semibold text-[#10131B]">
                Ranked Diagnostic Hypotheses (Why This Might Be Happening)
              </div>
              <div className="space-y-2.5">
                {intelligenceV2.hypotheses.slice(0, 3).map((hyp, i) => (
                  <div
                    key={hyp.id}
                    className="p-3.5 rounded-[12px] border border-[#E7E9EE] bg-white text-xs space-y-1.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-semibold text-[#10131B]">
                        #{i + 1} · {hyp.issueTitle}
                      </span>
                      <span className="font-mono-num text-[11px] text-[#0F766E] font-semibold">
                        Confidence: {hyp.confidence} ({hyp.evidenceScore}/100)
                      </span>
                    </div>
                    <p className="text-[#242A35] leading-relaxed">{hyp.statement}</p>
                    <div className="text-[11px] text-[#727987]">
                      <span className="font-semibold text-[#10131B]">How to verify:</span>{' '}
                      {hyp.howToTest}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="lg:col-span-4 space-y-2.5">
              <div className="text-xs font-semibold text-[#10131B]">
                What NOT To Do Right Now
              </div>
              <div className="space-y-2 text-xs">
                {intelligenceV2.whatNotToDo.slice(0, 3).map((w, idx) => (
                  <div
                    key={idx}
                    className="p-3 rounded-[12px] bg-red-50/70 border border-red-200/80 space-y-1"
                  >
                    <div className="font-semibold text-red-900">Avoid: {w.option}</div>
                    <p className="text-red-800/90 leading-relaxed">{w.whyAvoid}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* 6. Quick Profile Enrichment (Add Missing Sales, Costs, or Customer Info Anytime) */}
      <ProgressiveEnrichmentPanel
        profile={profile}
        onSaveProfileUpdate={onSaveProfileUpdate}
        onNavigate={onNavigate}
      />

      {/* 7. Expandable Data Sources & Completeness Check (Tucked neatly below so the main page stays calm) */}
      <section className="bg-white border border-[#E7E9EE] rounded-[16px] elevation-1 overflow-hidden">
        <button
          type="button"
          onClick={() => setShowLedger((v) => !v)}
          className="w-full px-6 py-4 flex items-center justify-between gap-4 text-left hover:bg-[#F5F6F8]/60 transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="w-4 h-4 text-[#0F766E] shrink-0" />
            <div>
              <span className="font-display font-bold text-sm text-[#171B24]">
                Where Your Numbers Come From
              </span>
              <span className="block text-xs text-[#727987]">
                Check which figures came from your inputs, verified maps data, or remain missing
              </span>
            </div>
          </div>
          <ChevronDown
            className={`w-4 h-4 text-[#727987] shrink-0 transition-transform ${
              showLedger ? 'rotate-180' : ''
            }`}
          />
        </button>

        {showLedger && (
          <div className="px-6 pb-6 pt-2 border-t border-[#E7E9EE] overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[#E7E9EE] text-[#727987]">
                  <th className="py-2.5 pr-4 font-semibold">Area</th>
                  <th className="py-2.5 pr-4 font-semibold">Current Value</th>
                  <th className="py-2.5 pr-4 font-semibold">Source Type</th>
                  <th className="py-2.5 font-semibold">Notes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E7E9EE]">
                {consultantDiagnosis.provenanceLedger.map((row, i) => (
                  <tr key={i} className="hover:bg-[#F5F6F8]/60 transition-colors">
                    <td className="py-3 pr-4 font-semibold text-[#171B24]">{row.item}</td>
                    <td className="py-3 pr-4 font-mono-num text-[#171B24]">{row.valueSummary}</td>
                    <td className="py-3 pr-4">
                      <StatusLabel tone={provenanceTone(row.category)} label={row.category} />
                    </td>
                    <td className="py-3 text-[#727987]">{row.basis}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};
