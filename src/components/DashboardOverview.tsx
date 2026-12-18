import React, { useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Banknote,
  BarChart3,
  Download,
  IndianRupee,
  Lightbulb,
  Percent,
  Plus,
  Receipt,
  TrendingUp,
} from 'lucide-react';
import { motion, useInView, useReducedMotion } from 'motion/react';
import { useAuth } from '../contexts/AuthContext';
import type {
  AnalysisResult,
  BusinessProfile,
  ExecutionTask,
  StrategicRecommendation,
} from '../types/business';
import {
  formatCurrency,
  formatCurrencyCompact,
  formatDeltaPct,
  formatPercent,
  formatSignedCurrency,
} from '../utils/formatters';
import { downloadBusinessReportPDF } from '../utils/pdfReportGenerator';
import {
  ExpenseDonutChart,
  ProfitWaterfallChart,
  TrendLineChart,
  type DonutSlice,
  type RangeOption,
  type WaterfallStep,
} from './charts';
import { Button } from './ds';
import { CountUpValue, MOTION_DURATIONS, MOTION_EASE, Reveal } from './motion';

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
  onLoadSampleDemo?: () => void;
}

const DONUT_ORDER_COLORS = ['#0C1420', '#16B8A6', '#D49A56', '#687586', '#929CA5'];

function getTimeGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

export const DashboardOverview: React.FC<DashboardOverviewProps> = ({
  profile,
  analysis,
  onNavigatePath,
  onStartRecommendation,
  onRemoveSampleData,
  onLoadSampleDemo,
}) => {
  const { user } = useAuth();
  const reduced = useReducedMotion();
  const currency = profile.currencyCode || 'INR';
  const { financials, intelligenceV2, topStrategicRecommendations } = analysis;
  const kpis = profile.kpiHistory || [];
  const hasCore = financials.hasCoreFinancials;

  const [svgFailed, setSvgFailed] = useState(false);
  const emptySceneRef = useRef<HTMLDivElement | null>(null);
  const emptyInView = useInView(emptySceneRef, { amount: 0.1 });
  const [range, setRange] = useState<RangeOption>(() =>
    kpis.length <= 3 ? '3M' : kpis.length <= 6 ? '6M' : '12M'
  );

  const latestKpi = kpis.length >= 1 ? kpis[kpis.length - 1] : null;
  const prevKpi = kpis.length >= 2 ? kpis[kpis.length - 2] : null;
  const prevShortMonth = prevKpi ? prevKpi.monthLabel.replace(/\s+\d{4}$/, '') : null;

  const salesVal = latestKpi?.revenue ?? financials.monthlyRevenue ?? null;
  const expensesVal = latestKpi?.expenses ?? financials.monthlyOperatingExpenses ?? null;
  const profitVal =
    salesVal !== null && expensesVal !== null
      ? salesVal - expensesVal
      : financials.grossOperatingSurplus;
  const marginVal =
    salesVal !== null && salesVal > 0 && profitVal !== null
      ? (profitVal / salesVal) * 100
      : null;

  const salesDelta = useMemo(() => {
    if (!latestKpi || !prevKpi) return null;
    return formatDeltaPct(latestKpi.revenue, prevKpi.revenue);
  }, [latestKpi, prevKpi]);

  const expensesDelta = useMemo(() => {
    if (!latestKpi || !prevKpi) return null;
    return formatDeltaPct(latestKpi.expenses, prevKpi.expenses);
  }, [latestKpi, prevKpi]);

  const profitDelta = useMemo(() => {
    if (!latestKpi || !prevKpi) return null;
    return formatDeltaPct(
      latestKpi.revenue - latestKpi.expenses,
      prevKpi.revenue - prevKpi.expenses
    );
  }, [latestKpi, prevKpi]);

  const marginDelta = useMemo(() => {
    if (!latestKpi || !prevKpi || latestKpi.revenue <= 0 || prevKpi.revenue <= 0) return null;
    const cur = ((latestKpi.revenue - latestKpi.expenses) / latestKpi.revenue) * 100;
    const prev = ((prevKpi.revenue - prevKpi.expenses) / prevKpi.revenue) * 100;
    const diff = cur - prev;
    if (Math.abs(diff) < 0.05) return { label: '0.0 pts', direction: 'flat' as const };
    return {
      label: `${diff > 0 ? '+' : '−'}${Math.abs(diff).toFixed(1)} pts`,
      direction: diff > 0 ? ('up' as const) : ('down' as const),
    };
  }, [latestKpi, prevKpi]);

  const insightCopy = useMemo(() => {
    if (latestKpi && prevKpi) {
      const revDiff = latestKpi.revenue - prevKpi.revenue;
      const expDiff = latestKpi.expenses - prevKpi.expenses;
      const profDiff = revDiff - expDiff;
      if (revDiff > 0 && profDiff < 0) {
        return {
          headline: `Profit slipped ${formatCurrency(Math.abs(profDiff), currency)} even as sales rose`,
          detail: `Sales climbed ${formatCurrency(revDiff, currency)}, while expenses rose ${formatCurrency(expDiff, currency)} compared with ${prevKpi.monthLabel}.`,
        };
      }
      if (profDiff > 0) {
        return {
          headline: `Operating profit rose ${formatCurrency(profDiff, currency)} vs ${prevShortMonth}`,
          detail: `Sales shifted ${formatSignedCurrency(revDiff, currency)} and expenses ${formatSignedCurrency(expDiff, currency)} compared with ${prevKpi.monthLabel}.`,
        };
      }
      return {
        headline: `Monthly profit shifted ${formatSignedCurrency(profDiff, currency)} vs ${prevShortMonth}`,
        detail: `Sales changed ${formatSignedCurrency(revDiff, currency)} and expenses ${formatSignedCurrency(expDiff, currency)} compared with ${prevKpi.monthLabel}.`,
      };
    }
    const rel = intelligenceV2?.relationships?.[0];
    if (rel) return { headline: rel.patternTitle, detail: rel.diagnosis };
    const hyp = intelligenceV2?.hypotheses?.[0];
    if (hyp) return { headline: hyp.issueTitle, detail: hyp.statement };
    return {
      headline: 'Baseline recorded for your shop',
      detail: 'Add a second month of figures to compare what drove your profit movement.',
    };
  }, [latestKpi, prevKpi, prevShortMonth, currency, intelligenceV2]);

  const topRec = useMemo(() => {
    const active = topStrategicRecommendations.filter(
      (r) => profile.recommendationDecisions?.[r.id]?.status !== 'rejected'
    );
    return active[0] ?? topStrategicRecommendations[0] ?? null;
  }, [topStrategicRecommendations, profile.recommendationDecisions]);

  const trendData = useMemo(
    () =>
      kpis.map((row) => ({
        label: row.monthLabel,
        revenue: row.revenue,
        expenses: row.expenses,
        profit: row.revenue - row.expenses,
      })),
    [kpis]
  );

  // Real expense breakdown strictly from entered profile categories, sorted descending
  const expenseSlices = useMemo<DonutSlice[]>(() => {
    const rent = financials.monthlyRent ?? profile.monthlyRent ?? 0;
    const staff = financials.employeeExpenses ?? profile.employeeExpenses ?? 0;
    const marketing = financials.monthlyMarketingBudget ?? profile.monthlyMarketingBudget ?? 0;
    const other = financials.otherOperatingCosts ?? profile.otherOperatingCosts ?? 0;
    const list: Array<{ label: string; amount: number }> = [
      { label: 'Stock & other', amount: other },
      { label: 'Rent', amount: rent },
      { label: 'Staff payroll', amount: staff },
      { label: 'Marketing', amount: marketing },
    ].filter((s) => s.amount > 0);

    const itemizedSum = list.reduce((sum, s) => sum + s.amount, 0);
    if (expensesVal !== null && expensesVal > itemizedSum + 1) {
      list.push({
        label: list.length === 0 ? 'Operating costs' : 'Unallocated',
        amount: expensesVal - itemizedSum,
      });
    }
    return list
      .sort((a, b) => b.amount - a.amount)
      .map((item, idx) => ({
        ...item,
        color: DONUT_ORDER_COLORS[idx % DONUT_ORDER_COLORS.length],
      }));
  }, [financials, profile, expensesVal]);

  // Real waterfall built from actual sales and expense lines
  const waterfallSteps = useMemo<WaterfallStep[]>(() => {
    if (salesVal === null || expensesVal === null) return [];
    const steps: WaterfallStep[] = [{ label: 'Sales', amount: salesVal, kind: 'start' }];
    const rent = financials.monthlyRent ?? profile.monthlyRent ?? 0;
    const staff = financials.employeeExpenses ?? profile.employeeExpenses ?? 0;
    const marketing = financials.monthlyMarketingBudget ?? profile.monthlyMarketingBudget ?? 0;
    const other = financials.otherOperatingCosts ?? profile.otherOperatingCosts ?? 0;
    const itemized = [
      { label: 'Stock & other', amount: other },
      { label: 'Rent', amount: rent },
      { label: 'Payroll', amount: staff },
      { label: 'Marketing', amount: marketing },
    ]
      .filter((x) => x.amount > 0)
      .sort((a, b) => b.amount - a.amount);

    const itemizedSum = itemized.reduce((s, x) => s + x.amount, 0);
    if (itemized.length > 0 && itemizedSum <= expensesVal * 1.05) {
      for (const item of itemized) {
        steps.push({ label: item.label, amount: item.amount, kind: 'subtract' });
      }
      const rem = expensesVal - itemizedSum;
      if (rem > 1) {
        steps.push({ label: 'Other', amount: rem, kind: 'subtract' });
      }
    } else if (expensesVal > 0) {
      steps.push({ label: 'Expenses', amount: expensesVal, kind: 'subtract' });
    }
    steps.push({ label: 'Profit', amount: salesVal - expensesVal, kind: 'total' });
    return steps;
  }, [salesVal, expensesVal, financials, profile]);

  const periodStamp = latestKpi?.monthLabel || 'Current baseline';
  const firstName = user?.displayName?.trim().split(/\s+/)[0] || null;
  const greetingText = firstName ? `${getTimeGreeting()}, ${firstName}.` : `${getTimeGreeting()}.`;

  // ============================================================================
  // EMPTY STATE — Centered editorial hero + storefront diorama + 3 stacked cards
  //               (Matches Stitch 03_empty_dashboard)
  // ============================================================================
  if (!hasCore) {
    const idlePaused = !emptyInView ? 'motion-paused' : '';
    return (
      <div className="pb-8">
        <div className="max-w-2xl mx-auto text-center pt-6 sm:pt-10 pb-10 sm:pb-12 space-y-4">
          <motion.p
            initial={reduced ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: MOTION_DURATIONS.card, delay: 0, ease: MOTION_EASE }}
            className="font-mono text-[11px] font-semibold uppercase tracking-[0.09em] text-[#006B5F]"
          >
            {profile.businessName.toUpperCase()}
          </motion.p>
          <motion.h1
            initial={reduced ? false : { opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: MOTION_DURATIONS.large, delay: 0.06, ease: MOTION_EASE }}
            className="font-serif text-[40px] sm:text-[52px] leading-[1.06] tracking-[-0.015em] text-[#0C1420] font-normal"
          >
            No monthly numbers yet.
          </motion.h1>
          <motion.p
            initial={reduced ? false : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: MOTION_DURATIONS.card, delay: 0.14, ease: MOTION_EASE }}
            className="text-[15.5px] sm:text-[16px] text-[#545F6C] leading-[1.6] max-w-xl mx-auto"
          >
            Add last month&apos;s sales and expenses to see your operating profit and one clear next
            step.
          </motion.p>
          <motion.div
            initial={reduced ? false : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: MOTION_DURATIONS.card, delay: 0.22, ease: MOTION_EASE }}
            className="flex flex-wrap items-center justify-center gap-3 pt-2"
          >
            <Button
              variant="primary"
              size="lg"
              onClick={() => onNavigatePath('/my-business/overview')}
            >
              <BarChart3 className="w-4 h-4" strokeWidth={1.85} aria-hidden="true" />
              <span>Add monthly numbers</span>
            </Button>
            {onLoadSampleDemo && (
              <Button variant="secondary" size="lg" onClick={onLoadSampleDemo}>
                View sample shop
              </Button>
            )}
          </motion.div>
        </div>

        {/* Storefront illustration + 3-branch dashed teal connector + 3 stacked preview cards */}
        <div
          ref={emptySceneRef}
          className="max-w-[960px] mx-auto grid grid-cols-1 lg:grid-cols-[1.08fr_84px_1fr] items-center gap-5 lg:gap-0"
        >
          {/* 1. Left framed isometric storefront */}
          <motion.div
            initial={reduced ? false : { opacity: 0, y: 18, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: MOTION_DURATIONS.large, delay: 0.08, ease: MOTION_EASE }}
          >
            <div
              className={`rounded-[20px] border border-[#E2E5DF] bg-white p-3.5 ds-elevation-sm ${
                !reduced ? `empty-idle-store ${idlePaused}` : ''
              }`}
            >
              {!svgFailed ? (
                <img
                  src="/images/business-insight-illustration.svg"
                  alt="Isometric miniature independent retail storefront"
                  onError={() => setSvgFailed(true)}
                  className="w-full aspect-[4/3] rounded-[14px] object-cover select-none block"
                />
              ) : (
                <div className="w-full aspect-[4/3] rounded-[14px] bg-[#F2F1EC] flex flex-col items-center justify-center text-center p-6 gap-2">
                  <IndianRupee className="w-8 h-8 text-[#006B5F]" aria-hidden="true" />
                  <p className="text-[14px] text-[#545F6C] max-w-xs">
                    Your sales, expenses, and profit summary will appear once entered.
                  </p>
                </div>
              )}
            </div>
          </motion.div>

          {/* 5. Center 3-branch dashed curved teal connector (desktop only, clipPath keeps dashes intact) */}
          <div className="hidden lg:flex items-center justify-center" aria-hidden="true">
            <svg viewBox="0 0 84 260" className="w-[84px] h-[260px] overflow-visible" fill="none">
              <defs>
                <clipPath id="emptyConnectorReveal">
                  <motion.rect
                    x={0}
                    y={0}
                    height={260}
                    initial={reduced ? { width: 84 } : { width: 0 }}
                    animate={{ width: 84 }}
                    transition={{ duration: 0.65, delay: 0.68, ease: MOTION_EASE }}
                  />
                </clipPath>
              </defs>
              <motion.circle
                cx="14"
                cy="130"
                r="3.2"
                fill="#0C1420"
                initial={reduced ? false : { opacity: 0, scale: 0 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.26, delay: 0.66, ease: MOTION_EASE }}
              />
              <g clipPath="url(#emptyConnectorReveal)">
                <path
                  d="M 14 130 C 42 130, 42 42, 70 42"
                  stroke="#16B8A6"
                  strokeWidth="1.6"
                  strokeDasharray="3 4"
                />
                <path
                  d="M 14 130 L 70 130"
                  stroke="#16B8A6"
                  strokeWidth="1.6"
                  strokeDasharray="3 4"
                />
                <path
                  d="M 14 130 C 42 130, 42 218, 70 218"
                  stroke="#16B8A6"
                  strokeWidth="1.6"
                  strokeDasharray="3 4"
                />
              </g>
              <motion.circle
                cx="70"
                cy="42"
                r="3.2"
                fill="#16B8A6"
                initial={reduced ? false : { opacity: 0, scale: 0 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.26, delay: 1.05, ease: MOTION_EASE }}
              />
              <motion.circle
                cx="70"
                cy="130"
                r="3.2"
                fill="#16B8A6"
                initial={reduced ? false : { opacity: 0, scale: 0 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.26, delay: 1.08, ease: MOTION_EASE }}
              />
              <motion.circle
                cx="70"
                cy="218"
                r="3.2"
                fill="#16B8A6"
                initial={reduced ? false : { opacity: 0, scale: 0 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.26, delay: 1.11, ease: MOTION_EASE }}
              />
            </svg>
          </div>

          {/* 2–4. Right 3 stacked clickable cards (Sales from left, Expenses from top, Profit from right) */}
          <div className="space-y-4">
            <motion.div
              initial={reduced ? false : { opacity: 0, x: -24 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: MOTION_DURATIONS.card, delay: 0.28, ease: MOTION_EASE }}
            >
              <div className={!reduced ? `empty-idle-a ${idlePaused}` : ''}>
                <button
                  type="button"
                  onClick={() => onNavigatePath('/my-business/overview')}
                  className="w-full rounded-[16px] border border-[#E2E5DF] bg-white px-5 py-4.5 ds-elevation-sm card-lifted-hover flex items-center justify-between gap-4 text-left cursor-pointer"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <span className="w-10 h-10 rounded-[10px] bg-[#E5F4F0] text-[#006B5F] inline-flex items-center justify-center shrink-0">
                      <Banknote className="w-[18px] h-[18px]" strokeWidth={1.75} aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <div className="text-[15px] font-semibold text-[#17222D]">Sales</div>
                      <div className="text-[13px] text-[#545F6C] truncate mt-0.5">
                        Monthly sales, UPI &amp; cash totals
                      </div>
                    </div>
                  </div>
                  <span className="font-mono text-[15px] text-[#545F6C] tabular-nums shrink-0">
                    ₹ — —
                  </span>
                </button>
              </div>
            </motion.div>

            <motion.div
              initial={reduced ? false : { opacity: 0, y: -22 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: MOTION_DURATIONS.card, delay: 0.42, ease: MOTION_EASE }}
            >
              <div className={!reduced ? `empty-idle-b ${idlePaused}` : ''}>
                <button
                  type="button"
                  onClick={() => onNavigatePath('/my-business/overview')}
                  className="w-full rounded-[16px] border border-[#E2E5DF] bg-white px-5 py-4.5 ds-elevation-sm card-lifted-hover flex items-center justify-between gap-4 text-left cursor-pointer"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <span className="w-10 h-10 rounded-[10px] bg-[#FFEEDF] text-[#835416] inline-flex items-center justify-center shrink-0">
                      <Receipt className="w-[18px] h-[18px]" strokeWidth={1.75} aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <div className="text-[15px] font-semibold text-[#17222D]">Expenses</div>
                      <div className="text-[13px] text-[#545F6C] truncate mt-0.5">
                        Supplier bills, rent &amp; payroll
                      </div>
                    </div>
                  </div>
                  <span className="font-mono text-[15px] text-[#545F6C] tabular-nums shrink-0">
                    ₹ — —
                  </span>
                </button>
              </div>
            </motion.div>

            <motion.div
              initial={reduced ? false : { opacity: 0, x: 24 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: MOTION_DURATIONS.card, delay: 0.56, ease: MOTION_EASE }}
            >
              <div className={!reduced ? `empty-idle-c ${idlePaused}` : ''}>
                <button
                  type="button"
                  onClick={() => onNavigatePath('/my-business/overview')}
                  className="w-full rounded-[16px] border border-[#26313D] bg-[#0C1420] text-[#F5F6F2] px-5 py-4.5 shadow-[0_14px_30px_rgba(12,20,32,0.18)] card-lifted-hover flex items-center justify-between gap-4 text-left cursor-pointer"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <span className="w-10 h-10 rounded-[10px] bg-[#003731] text-[#16B8A6] inline-flex items-center justify-center shrink-0">
                      <TrendingUp className="w-[18px] h-[18px]" strokeWidth={1.75} aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <div className="text-[15px] font-semibold text-[#F5F6F2]">Profit</div>
                      <div className="text-[13px] text-[#A1ACBB] truncate mt-0.5">
                        Operating margin &amp; break-even
                      </div>
                    </div>
                  </div>
                  <span className="font-mono text-[15px] text-[#16B8A6] tabular-nums shrink-0">
                    ₹ — —
                  </span>
                </button>
              </div>
            </motion.div>
          </div>
        </div>
      </div>
    );
  }

  // ============================================================================
  // POPULATED STATE — Matches Stitch 02_business_dashboard
  // ============================================================================
  const kpiCards = [
    {
      id: 'sales',
      label: 'GROSS SALES',
      numeric: salesVal,
      display: formatCurrency(salesVal, currency),
      format: (n: number) => formatCurrency(Math.round(n), currency),
      delta: salesDelta,
      isExpense: false,
      Icon: Banknote,
      iconColor: 'text-[#006B5F]',
      path: '/my-business/revenue',
      valueTone: 'text-[#0C1420]',
    },
    {
      id: 'expenses',
      label: 'TOTAL EXPENSES',
      numeric: expensesVal,
      display: formatCurrency(expensesVal, currency),
      format: (n: number) => formatCurrency(Math.round(n), currency),
      delta: expensesDelta,
      isExpense: true,
      Icon: Receipt,
      iconColor: 'text-[#835416]',
      path: '/my-business/expenses',
      valueTone: 'text-[#0C1420]',
    },
    {
      id: 'profit',
      label: 'OPERATING PROFIT',
      numeric: profitVal,
      display: formatCurrency(profitVal, currency),
      format: (n: number) => formatCurrency(Math.round(n), currency),
      delta: profitDelta,
      isExpense: false,
      Icon: TrendingUp,
      iconColor: profitVal !== null && profitVal < 0 ? 'text-[#BA1A1A]' : 'text-[#006B5F]',
      path: '/my-business/profitability',
      valueTone: profitVal !== null && profitVal < 0 ? 'text-[#BA1A1A]' : 'text-[#0C1420]',
    },
    {
      id: 'margin',
      label: 'OPERATING MARGIN',
      numeric: marginVal,
      display: marginVal !== null ? formatPercent(marginVal) : '—',
      format: (n: number) => `${n.toFixed(1)}%`,
      delta: marginDelta,
      isExpense: false,
      Icon: Percent,
      iconColor: marginVal !== null && marginVal < 0 ? 'text-[#BA1A1A]' : 'text-[#006B5F]',
      path: '/my-business/profitability',
      valueTone: marginVal !== null && marginVal < 0 ? 'text-[#BA1A1A]' : 'text-[#0C1420]',
    },
  ];

  const visibleMonthCount = Math.min(trendData.length, range === '3M' ? 3 : range === '6M' ? 6 : 12);

  return (
    <div className="space-y-6 ds-enter text-left">
      {/* Sample banner when viewing demo */}
      {profile.isDemo && (
        <div className="rounded-[12px] border border-[#EDD5B2] bg-[#FFEEDF] px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-[13.5px] text-[#835416]">
          <span>
            Viewing sample data for{' '}
            <strong className="font-semibold text-[#5C370A]">{profile.businessName}</strong>{' '}
            (fictional shop · illustrative figures).
          </span>
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => onNavigatePath('/onboarding')}
              className="font-semibold text-[#0C1420] underline underline-offset-2 cursor-pointer"
            >
              Enter my shop
            </button>
            {onRemoveSampleData && (
              <button
                type="button"
                onClick={onRemoveSampleData}
                className="text-[#835416] hover:text-[#0C1420] cursor-pointer"
              >
                Remove
              </button>
            )}
          </div>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-1.5 min-w-0">
          <h1 className="type-page text-[#0C1420]">{greetingText}</h1>
          <p className="text-[14.5px] text-[#545F6C]">
            Here is how <span className="font-medium text-[#17222D]">{profile.businessName}</span>{' '}
            performed across sales, costs, and operating margin
            {latestKpi ? ` in ${latestKpi.monthLabel}` : ''}.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {trendData.length > 3 && (
            <div
              role="group"
              aria-label="Chart period"
              className="inline-flex p-1 rounded-[8px] bg-white border border-[#E2E5DF]"
            >
              {(['3M', '6M', '12M'] as RangeOption[]).map((opt) => {
                const on = range === opt;
                return (
                  <button
                    key={opt}
                    type="button"
                    aria-pressed={on}
                    onClick={() => setRange(opt)}
                    className={`font-mono text-[11px] font-medium px-2.5 py-1.5 rounded-[6px] transition-colors cursor-pointer ${
                      on
                        ? 'bg-[#0C1420] text-[#F5F6F2]'
                        : 'text-[#545F6C] hover:text-[#17222D]'
                    }`}
                  >
                    {opt}
                  </button>
                );
              })}
            </div>
          )}
          <Button
            variant="secondary"
            size="md"
            onClick={() => downloadBusinessReportPDF(profile, analysis)}
          >
            <Download className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
            <span>Export Monthly Statement</span>
          </Button>
          <Button
            variant="primary"
            size="md"
            onClick={() => onNavigatePath('/my-business/overview')}
          >
            <Plus className="w-4 h-4" strokeWidth={2} aria-hidden="true" />
            <span>Add numbers</span>
          </Button>
        </div>
      </div>

      {/* Row 1: 4 Equal KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {kpiCards.map((card, idx) => {
          const { Icon, delta, isExpense } = card;
          let pillCls = 'bg-[#EAECE6] text-[#545F6C]';
          if (delta) {
            if (isExpense) {
              pillCls =
                delta.direction === 'up'
                  ? 'bg-[#FFEEDF] text-[#835416]'
                  : delta.direction === 'down'
                    ? 'bg-[#E5F4F0] text-[#006B5F]'
                    : 'bg-[#EAECE6] text-[#545F6C]';
            } else {
              pillCls =
                delta.direction === 'up'
                  ? 'bg-[#E5F4F0] text-[#006B5F]'
                  : delta.direction === 'down'
                    ? 'bg-[#FDECEC] text-[#BA1A1A]'
                    : 'bg-[#EAECE6] text-[#545F6C]';
            }
          }

          return (
            <motion.button
              key={card.id}
              type="button"
              onClick={() => onNavigatePath(card.path)}
              initial={reduced ? false : { opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: MOTION_DURATIONS.card, delay: idx * 0.08, ease: MOTION_EASE }}
              className="group rounded-[16px] border border-[#E2E5DF] bg-white p-6 ds-elevation-sm card-lifted-hover flex flex-col justify-between gap-4 text-left cursor-pointer"
            >
              <div className="flex items-center justify-between gap-2 w-full">
                <span className="font-sans text-[11px] font-semibold tracking-[0.06em] uppercase text-[#545F6C]">
                  {card.label}
                </span>
                <Icon className={`w-[18px] h-[18px] shrink-0 ${card.iconColor}`} strokeWidth={1.75} aria-hidden="true" />
              </div>

              <div className={`type-kpi ${card.valueTone} truncate w-full`}>
                {typeof card.numeric === 'number' && Number.isFinite(card.numeric) ? (
                  <CountUpValue
                    value={card.numeric}
                    format={card.format}
                    sessionKey={`home-kpi-${profile.id}-${card.id}-${periodStamp}`}
                    durationMs={750}
                    fallback={card.display}
                    animateOnChange
                  />
                ) : (
                  card.display
                )}
              </div>

              <div className="flex items-center gap-2 w-full min-w-0">
                {delta ? (
                  <>
                    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 font-mono text-[11.5px] font-medium tabular-nums shrink-0 ${pillCls}`}>
                      {delta.label}
                    </span>
                    {prevShortMonth && (
                      <span className="text-[12.5px] text-[#545F6C] truncate">
                        vs {prevShortMonth}
                      </span>
                    )}
                  </>
                ) : (
                  <span className="font-mono text-[11px] text-[#545F6C]">No prior month</span>
                )}
              </div>
            </motion.button>
          );
        })}
      </div>

      {/* Row 2: 8-col Revenue & Expense Trajectory + 4-col Expense Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <Reveal delay={0} className="lg:col-span-8 flex min-w-0">
          <section className="w-full rounded-[16px] border border-[#E2E5DF] bg-white p-6 ds-elevation-sm flex flex-col justify-between gap-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-[18px] font-semibold tracking-[-0.01em] text-[#0C1420]">
                Revenue &amp; Expense Trajectory
              </h2>
              <p className="text-[13px] text-[#545F6C] mt-0.5">
                {trendData.length >= 2
                  ? `${visibleMonthCount}-month trailing performance`
                  : 'Monthly sales and operating cost comparison'}
              </p>
            </div>
            <div className="flex items-center gap-4 text-[12.5px] text-[#545F6C]">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[#16B8A6]" aria-hidden="true" />
                Revenue
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[#D49A56]" aria-hidden="true" />
                Expenses
              </span>
            </div>
          </div>

          {trendData.length >= 2 ? (
            <TrendLineChart
              data={trendData}
              currency={currency}
              height={264}
              showProfit={false}
              showArea
              dashedExpenses
              hideEndLabels
              showPeriodToggle={false}
              controlledRange={range}
            />
          ) : (
            <div className="rounded-[12px] border border-dashed border-[#D5D9D2] bg-[#F5F6F2]/70 px-6 py-14 text-center space-y-3 my-auto">
              <p className="text-[15px] font-semibold text-[#17222D]">
                Add a second month to see your trajectory
              </p>
              <p className="text-[13.5px] text-[#545F6C] max-w-md mx-auto">
                Once two or more months are logged, sales and expense movement appears here
                automatically.
              </p>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => onNavigatePath('/my-business/overview')}
              >
                Log another month
              </Button>
            </div>
          )}
          </section>
        </Reveal>

        <Reveal delay={0.08} className="lg:col-span-4 flex min-w-0">
          <section className="w-full rounded-[16px] border border-[#E2E5DF] bg-white p-6 ds-elevation-sm flex flex-col gap-5">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 className="text-[18px] font-semibold tracking-[-0.01em] text-[#0C1420]">
                Expense Breakdown
              </h2>
              <p className="text-[13px] text-[#545F6C] mt-0.5 tabular-nums">
                {expensesVal !== null
                  ? `Share of ${formatCurrency(expensesVal, currency)} monthly spend`
                  : 'Entered monthly cost split'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigatePath('/my-business/expenses')}
              className="text-[12.5px] font-medium text-[#006B5F] hover:underline cursor-pointer shrink-0 pt-0.5"
            >
              Details
            </button>
          </div>
          <div className="my-auto">
            <ExpenseDonutChart
              slices={expenseSlices}
              currency={currency}
              size={172}
              thickness={22}
              centerLabel="Total"
              compactLegend
            />
          </div>
          </section>
        </Reveal>
      </div>

      {/* Row 3: 8-col Profit Movement Waterfall + 4-col WHITE Insight & DARK Action */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <Reveal delay={0} className="lg:col-span-8 flex min-w-0">
          <section className="w-full rounded-[16px] border border-[#E2E5DF] bg-white p-6 ds-elevation-sm flex flex-col justify-between gap-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-[18px] font-semibold tracking-[-0.01em] text-[#0C1420]">
                Profit Movement Waterfall
              </h2>
              <p className="text-[13px] text-[#545F6C] mt-0.5">
                How gross sales convert into net operating profit
              </p>
            </div>
            {profitVal !== null && (
              <span
                className={`inline-flex items-center rounded-full px-3 py-1 font-mono text-[11.5px] font-semibold tabular-nums ${
                  profitVal < 0
                    ? 'bg-[#FDECEC] text-[#BA1A1A]'
                    : 'bg-[#E5F4F0] text-[#006B5F]'
                }`}
              >
                Net {formatCurrencyCompact(profitVal, currency)}
              </span>
            )}
          </div>

          {waterfallSteps.length >= 2 ? (
            <ProfitWaterfallChart
              steps={waterfallSteps}
              currency={currency}
              height={244}
              hideAxis
            />
          ) : (
            <p className="text-[14px] text-[#545F6C] py-8">
              Enter sales and expenses to generate your profit bridge.
            </p>
          )}
          </section>
        </Reveal>

        <div className="lg:col-span-4 flex flex-col gap-5 min-w-0">
          {/* Top-right: WHITE Business Insight card (Stitch 02 polarity) */}
          <Reveal delay={0.08}>
            <section className="rounded-[16px] border border-[#E2E5DF] bg-white p-6 ds-elevation-sm space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="inline-flex items-center gap-1.5 font-mono text-[10.5px] font-semibold uppercase tracking-[0.08em] text-[#006B5F]">
                <TrendingUp className="w-3.5 h-3.5 shrink-0" strokeWidth={2} aria-hidden="true" />
                <span>BUSINESS INSIGHT</span>
              </div>
              <span className="text-[11.5px] text-[#545F6C] truncate">{periodStamp}</span>
            </div>
            <h3 className="text-[15.5px] font-semibold text-[#0C1420] leading-snug">
              {insightCopy.headline}
            </h3>
            <p className="text-[13.5px] leading-[1.55] text-[#545F6C]">{insightCopy.detail}</p>
            <button
              type="button"
              onClick={() => onNavigatePath('/assistant')}
              className="inline-flex items-center gap-1 text-[13px] font-medium text-[#006B5F] hover:underline cursor-pointer pt-1"
            >
              <span>Ask assistant</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
            </section>
          </Reveal>

          {/* Bottom-right: DARK Midnight Navy Recommended Next Action card (Stitch 02 polarity) */}
          <Reveal delay={0.16} className="flex-1 flex">
            <section className="w-full rounded-[16px] border border-[#26313D] bg-[#0C1420] text-[#F5F6F2] p-6 shadow-[0_14px_30px_rgba(12,20,32,0.16)] flex-1 flex flex-col justify-between gap-5">
            <div className="space-y-2.5">
              <div className="inline-flex items-center gap-1.5 font-mono text-[10.5px] font-semibold uppercase tracking-[0.08em] text-[#D49A56]">
                <Lightbulb className="w-3.5 h-3.5 shrink-0" strokeWidth={2} aria-hidden="true" />
                <span>RECOMMENDED NEXT ACTION</span>
              </div>

              {topRec ? (
                <>
                  <h3 className="text-[16px] font-semibold text-[#F5F6F2] leading-snug">
                    {topRec.title}
                  </h3>
                  <p className="text-[13px] text-[#A1ACBB] leading-[1.55] line-clamp-3">
                    {topRec.recommendedAction}
                  </p>
                </>
              ) : (
                <p className="text-[13.5px] text-[#A1ACBB] leading-[1.55]">
                  Review your expenses and local competitors to pick this month&apos;s priority.
                </p>
              )}
            </div>

            {topRec ? (
              <div className="flex items-center justify-between gap-3 pt-1">
                <span className="font-mono text-[11px] text-[#16B8A6] leading-snug line-clamp-2 min-w-0">
                  {topRec.difficulty} · {topRec.timeRequired}
                </span>
                <Button
                  variant="primary-bright"
                  size="sm"
                  className="shrink-0"
                  onClick={() => {
                    onStartRecommendation(topRec);
                    onNavigatePath('/actions');
                  }}
                >
                  Start action
                </Button>
              </div>
            ) : (
              <Button
                variant="primary-bright"
                size="sm"
                fullWidth
                onClick={() => onNavigatePath('/actions')}
              >
                Open actions
              </Button>
            )}
            </section>
          </Reveal>
        </div>
      </div>
    </div>
  );
};
