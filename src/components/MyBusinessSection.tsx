import React, { Suspense, lazy, useEffect, useMemo, useState } from 'react';
import { CalendarDays, Download, Pencil, PieChart, Plus, Printer, Store, Trash2 } from 'lucide-react';
import { AnimatePresence } from 'motion/react';
import retailImg from '../assets/images/industry_retail_store_1797591783086.jpg';
import restaurantImg from '../assets/images/industry_restaurant_cafe_1797591782839.jpg';
import apparelImg from '../assets/images/industry_apparel_shop_1797591809557.jpg';
import type {
  AnalysisResult,
  BusinessProfile,
  FinancialLedgerEntry,
  MonthlyKpiRecord,
} from '../types/business';
import { BusinessTab, markHealthViewed } from '../routing/routes';
import {
  formatCurrency,
  formatCurrencyCompact,
  formatNumber,
  formatPercent,
  formatShortDate,
  safeNumber,
} from '../utils/formatters';
import { downloadBusinessReportPDF } from '../utils/pdfReportGenerator';
import {
  CostShareChart,
  ProfitWaterfallChart,
  TrendLineChart,
  type WaterfallStep,
} from './charts';
import {
  Badge,
  Button,
  ChartWrapper,
  CurrencyField,
  DataTable,
  DateField,
  EmptyState,
  Input,
  InsightCard,
  LockedStepCard,
  MetricTile,
  Modal,
  NextTabFooter,
  SectionHeader,
  Select,
  Skeleton,
  Tabs,
} from './ds';
import { Reveal, StaggerGroup, StaggerItem, TabPanel } from './motion';

const GrowthSimulatorPage = lazy(() =>
  import('./GrowthSimulatorPage').then((m) => ({ default: m.GrowthSimulatorPage }))
);
const BeforeAfterPage = lazy(() =>
  import('./BeforeAfterPage').then((m) => ({ default: m.BeforeAfterPage }))
);
const SwotPage = lazy(() => import('./SwotPage').then((m) => ({ default: m.SwotPage })));
const ReportPreviewPage = lazy(() =>
  import('./ReportPreviewPage').then((m) => ({ default: m.ReportPreviewPage }))
);

interface MyBusinessSectionProps {
  activeTab: BusinessTab;
  onChangeTab: (tab: BusinessTab) => void;
  profile: BusinessProfile;
  analysis: AnalysisResult;
  ledgerEntries: FinancialLedgerEntry[];
  onSaveProfileUpdate: (updated: BusinessProfile, label: string) => void;
  onLogMonthlyKpi: (record: MonthlyKpiRecord, updatedProfile: BusinessProfile) => void;
  onUpsertLedgerEntry: (entry: FinancialLedgerEntry) => void;
  onDeleteLedgerEntry: (entryId: string) => void;
  onNavigatePath: (path: string) => void;
}

const EXPENSE_CATEGORIES: Array<FinancialLedgerEntry['category']> = [
  'Rent',
  'Payroll',
  'Marketing',
  'Inventory / COGS',
  'Utilities & Other',
];

function getCategoryPhoto(category?: string, industry?: string): string | null {
  const haystack = `${category || ''} ${industry || ''}`;
  if (/apparel|cloth|fashion|boutique|garment|textile|saree|footwear/i.test(haystack)) {
    return apparelImg;
  }
  if (/restaurant|cafe|café|food|bakery|dining|coffee|kitchen|beverage/i.test(haystack)) {
    return restaurantImg;
  }
  if (/retail|grocery|store|shop|supermarket|mart|kirana|electronics|general|pharmacy/i.test(haystack)) {
    return retailImg;
  }
  return null;
}

export const MyBusinessSection: React.FC<MyBusinessSectionProps> = ({
  activeTab,
  onChangeTab,
  profile,
  analysis,
  ledgerEntries,
  onSaveProfileUpdate,
  onLogMonthlyKpi,
  onUpsertLedgerEntry,
  onDeleteLedgerEntry,
  onNavigatePath,
}) => {
  const currency = profile.currencyCode || 'INR';
  const { financials, healthScore, intelligenceV2 } = analysis;
  const kpis = profile.kpiHistory || [];
  const hasNumbers =
    Boolean(profile.isDemo) ||
    financials.hasCoreFinancials ||
    kpis.length > 0;

  const [overviewChart, setOverviewChart] = useState<'trend' | 'waterfall'>(() =>
    kpis.length >= 2 ? 'trend' : 'waterfall'
  );

  // Mark step 3 (viewed health score) when user visits Health & SWOT
  useEffect(() => {
    if (activeTab === 'health-swot' && !profile.isDemo && hasNumbers) {
      markHealthViewed(profile.id);
    }
  }, [activeTab, profile.id, profile.isDemo, hasNumbers]);

  // Log-a-month modal state
  const [monthModalOpen, setMonthModalOpen] = useState(false);
  const [mLabel, setMLabel] = useState(() =>
    new Date().toLocaleDateString('en-IN', { month: 'short', year: 'numeric' })
  );
  const [mRev, setMRev] = useState(profile.monthlyRevenue ? String(profile.monthlyRevenue) : '');
  const [mExp, setMExp] = useState(
    profile.monthlyOperatingExpenses ? String(profile.monthlyOperatingExpenses) : ''
  );
  const [mCust, setMCust] = useState(
    profile.estimatedMonthlyCustomers ? String(profile.estimatedMonthlyCustomers) : ''
  );
  const [mMkt, setMMkt] = useState(
    profile.monthlyMarketingBudget ? String(profile.monthlyMarketingBudget) : ''
  );
  const [mNotes, setMNotes] = useState('');

  // Inline baseline expense editor
  const [editRent, setEditRent] = useState(profile.monthlyRent ? String(profile.monthlyRent) : '');
  const [editStaff, setEditStaff] = useState(
    profile.employeeExpenses ? String(profile.employeeExpenses) : ''
  );
  const [editMkt, setEditMkt] = useState(
    profile.monthlyMarketingBudget ? String(profile.monthlyMarketingBudget) : ''
  );
  const [editOther, setEditOther] = useState(
    profile.otherOperatingCosts ? String(profile.otherOperatingCosts) : ''
  );

  // Sync baseline editor when profile switches
  useEffect(() => {
    setEditRent(profile.monthlyRent ? String(profile.monthlyRent) : '');
    setEditStaff(profile.employeeExpenses ? String(profile.employeeExpenses) : '');
    setEditMkt(profile.monthlyMarketingBudget ? String(profile.monthlyMarketingBudget) : '');
    setEditOther(profile.otherOperatingCosts ? String(profile.otherOperatingCosts) : '');
  }, [
    profile.id,
    profile.monthlyRent,
    profile.employeeExpenses,
    profile.monthlyMarketingBudget,
    profile.otherOperatingCosts,
  ]);

  // Inline ledger quick-add state
  const [lDate, setLDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [lAmount, setLAmount] = useState('');
  const [lCategory, setLCategory] = useState<FinancialLedgerEntry['category']>('Inventory / COGS');
  const [lNotes, setLNotes] = useState('');

  const handleSaveMonth = (e: React.FormEvent) => {
    e.preventDefault();
    const rev = safeNumber(mRev);
    const exp = safeNumber(mExp);
    if (rev === null && exp === null) return;
    const record: MonthlyKpiRecord = {
      id: `kpi-${Date.now()}`,
      monthLabel: mLabel.trim() || 'Month',
      revenue: rev ?? 0,
      expenses: exp ?? 0,
      customers: safeNumber(mCust),
      marketingSpend: safeNumber(mMkt),
      retentionRatePct: null,
      notes: mNotes.trim() || undefined,
    };
    const existingIdx = kpis.findIndex(
      (k) => k.monthLabel.toLowerCase() === record.monthLabel.toLowerCase()
    );
    const nextKpis =
      existingIdx >= 0
        ? kpis.map((k, i) => (i === existingIdx ? { ...record, id: k.id } : k))
        : [...kpis, record];

    const latest = nextKpis[nextKpis.length - 1];
    const updatedProfile: BusinessProfile = {
      ...profile,
      kpiHistory: nextKpis,
      monthlyRevenue: latest.revenue,
      monthlyOperatingExpenses: latest.expenses,
      estimatedMonthlyCustomers: latest.customers ?? profile.estimatedMonthlyCustomers,
      monthlyMarketingBudget: latest.marketingSpend ?? profile.monthlyMarketingBudget,
    };
    onLogMonthlyKpi(record, updatedProfile);
    setMonthModalOpen(false);
    setMNotes('');
  };

  const handleSaveExpenseBreakdown = (e: React.FormEvent) => {
    e.preventDefault();
    const r = safeNumber(editRent);
    const s = safeNumber(editStaff);
    const m = safeNumber(editMkt);
    const o = safeNumber(editOther);
    const sum = (r ?? 0) + (s ?? 0) + (m ?? 0) + (o ?? 0);
    onSaveProfileUpdate(
      {
        ...profile,
        monthlyRent: r,
        employeeExpenses: s,
        monthlyMarketingBudget: m,
        advertisingExpenditure: m,
        otherOperatingCosts: o,
        monthlyOperatingExpenses:
          sum > 0
            ? Math.max(sum, profile.monthlyOperatingExpenses ?? 0)
            : profile.monthlyOperatingExpenses,
      },
      'Expense breakdown updated'
    );
  };

  const handleAddLedger = (entryType: 'revenue' | 'expense') => {
    const amt = safeNumber(lAmount);
    if (!amt || amt <= 0) return;
    const d = new Date(lDate || Date.now());
    const monthLabel = Number.isNaN(d.getTime())
      ? 'Current'
      : d.toLocaleDateString('en-IN', { month: 'short', year: 'numeric' });
    const cat: FinancialLedgerEntry['category'] = entryType === 'revenue' ? 'Sales' : lCategory;
    onUpsertLedgerEntry({
      id: `led-${Date.now()}`,
      businessId: profile.id,
      date: lDate || new Date().toISOString().slice(0, 10),
      monthLabel,
      entryType,
      category: cat,
      costBehavior: cat === 'Rent' || cat === 'Payroll' ? 'Fixed' : 'Variable',
      amount: amt,
      notes: lNotes.trim(),
      source: 'manual',
    });
    setLAmount('');
    setLNotes('');
  };

  const trendData = useMemo(
    () =>
      kpis.map((k) => ({
        label: k.monthLabel,
        revenue: k.revenue,
        expenses: k.expenses,
        profit: k.revenue - k.expenses,
      })),
    [kpis]
  );

  const trendFindingTitle = useMemo(() => {
    if (trendData.length === 0) return 'Log your first month to view sales and profit';
    if (trendData.length === 1) {
      const only = trendData[0];
      return `${only.label}: ${formatCurrencyCompact(only.profit, currency)} ${
        only.profit >= 0 ? 'profit' : 'loss'
      } on ${formatCurrencyCompact(only.revenue, currency)} sales`;
    }
    const first = trendData[0];
    const last = trendData[trendData.length - 1];
    const revUp = last.revenue > first.revenue;
    const expGrowth = first.expenses > 0 ? (last.expenses - first.expenses) / first.expenses : 0;
    const revGrowth = first.revenue > 0 ? (last.revenue - first.revenue) / first.revenue : 0;
    if (revUp && last.profit < first.profit) {
      return `Expenses grew faster than sales across ${trendData.length} months`;
    }
    if (last.profit > first.profit && revUp) {
      return `Both sales and profit rose across ${trendData.length} months`;
    }
    if (expGrowth > revGrowth + 0.05) {
      return `Costs climbed faster than sales over ${trendData.length} months`;
    }
    return `Sales, costs, and profit over ${trendData.length} months`;
  }, [trendData, currency]);

  const expenseBreakdown = useMemo(() => {
    const rev = financials.monthlyRevenue || 0;
    const rows: Array<{
      name: string;
      shortLabel: string;
      amount: number;
      type: string;
      tone: 'navy' | 'amber' | 'teal' | 'slate';
    }> = [
      { name: 'Rent', shortLabel: 'Rent', amount: financials.monthlyRent ?? 0, type: 'Fixed', tone: 'navy' },
      {
        name: 'Staff pay',
        shortLabel: 'Staff',
        amount: financials.employeeExpenses ?? 0,
        type: 'Fixed',
        tone: 'navy',
      },
      {
        name: 'Marketing',
        shortLabel: 'Marketing',
        amount: financials.monthlyMarketingBudget ?? 0,
        type: 'Variable',
        tone: 'amber',
      },
      {
        name: 'Other / stock',
        shortLabel: 'Stock/other',
        amount: financials.otherOperatingCosts ?? 0,
        type: 'Variable',
        tone: 'amber',
      },
    ];
    if (financials.unallocatedOperatingCost > 0) {
      rows.push({
        name: 'Unassigned costs',
        shortLabel: 'Other',
        amount: financials.unallocatedOperatingCost,
        type: 'Unspecified',
        tone: 'slate',
      });
    }
    return rows
      .filter((r) => r.amount > 0)
      .map((r) => ({
        ...r,
        shareOfSales: rev > 0 ? (r.amount / rev) * 100 : null,
      }))
      .sort((a, b) => b.amount - a.amount);
  }, [financials]);

  const totalOperatingExpenses = financials.monthlyOperatingExpenses ?? 0;
  const surplusAmount =
    financials.grossOperatingSurplus ?? (financials.monthlyRevenue ?? 0) - totalOperatingExpenses;
  const compositionUnitLabel = currency === 'INR' ? '₹100' : '100 units';

  const waterfallSteps = useMemo<WaterfallStep[]>(() => {
    const rev = financials.monthlyRevenue ?? 0;
    if (rev <= 0) return [];
    const steps: WaterfallStep[] = [{ label: 'Revenue', amount: rev, kind: 'start' }];
    const cogs = financials.otherOperatingCosts ?? profile.otherOperatingCosts ?? 0;
    const rent = financials.monthlyRent ?? profile.monthlyRent ?? 0;
    const payroll = financials.employeeExpenses ?? profile.employeeExpenses ?? 0;
    const marketing = financials.monthlyMarketingBudget ?? profile.monthlyMarketingBudget ?? 0;
    const knownSum = cogs + rent + payroll + marketing;

    if (knownSum > 0 && knownSum <= totalOperatingExpenses * 1.05) {
      const rem = Math.max(0, totalOperatingExpenses - knownSum);
      const ops = marketing + rem;
      const canonical = [
        { label: 'COGS', amount: cogs },
        { label: 'Rent', amount: rent },
        { label: 'Payroll', amount: payroll },
        { label: 'Ops', amount: ops },
      ].filter((x) => x.amount > 0);
      for (const item of canonical) {
        steps.push({ label: item.label, amount: item.amount, kind: 'subtract' });
      }
    } else if (totalOperatingExpenses > 0) {
      steps.push({ label: 'Expenses', amount: totalOperatingExpenses, kind: 'subtract' });
    }
    steps.push({ label: 'Profit', amount: surplusAmount, kind: 'total' });
    return steps;
  }, [financials, profile, totalOperatingExpenses, surplusAmount]);

  const expenseFindingTitle = useMemo(() => {
    if (expenseBreakdown.length === 0) return 'No cost breakdown entered yet';
    const top = expenseBreakdown[0];
    if (top.shareOfSales !== null) {
      return `${top.name} is your largest cost at ${formatPercent(top.shareOfSales)} of sales`;
    }
    return `${top.name} is your largest listed cost (${formatCurrencyCompact(top.amount, currency)})`;
  }, [expenseBreakdown, currency]);

  const revenueLedger = useMemo(
    () => ledgerEntries.filter((e) => e.entryType === 'revenue'),
    [ledgerEntries]
  );
  const expenseLedger = useMemo(
    () => ledgerEntries.filter((e) => e.entryType === 'expense'),
    [ledgerEntries]
  );

  const periodLabel =
    trendData.length >= 2
      ? `${trendData[0].label} – ${trendData[trendData.length - 1].label}`
      : trendData.length === 1
        ? trendData[0].label
        : 'Current baseline';

  const provVariant = profile.isDemo ? 'sample' : 'entered';
  const calcVariant = profile.isDemo ? 'sample' : 'calculated';

  const tabItems: Array<{ id: BusinessTab; label: string; locked?: boolean }> = [
    { id: 'overview', label: 'Overview' },
    { id: 'revenue', label: 'Revenue', locked: !hasNumbers },
    { id: 'expenses', label: 'Expenses', locked: !hasNumbers },
    { id: 'profitability', label: 'Profitability', locked: !hasNumbers },
    { id: 'health-swot', label: 'Health & SWOT' },
    { id: 'reports', label: 'Reports' },
  ];

  const renderLocked = (tabName: string) => (
    <LockedStepCard
      title={`Add at least one month of numbers to view ${tabName}`}
      reason="Enter your monthly sales and expenses once — even rough totals — so calculations stay grounded in your shop."
      actionLabel="Log a month"
      onAction={() => setMonthModalOpen(true)}
    />
  );

  const activeOverviewMode =
    trendData.length === 0 && waterfallSteps.length > 0 ? 'waterfall' : overviewChart;

  return (
    <div className="space-y-8 ds-enter text-left">
      <SectionHeader
        title="My Business"
        description={`Monthly numbers, cost splits, unit economics, and printable reports for ${profile.businessName}.`}
        action={
          activeTab !== 'reports' ? (
            <Button variant="primary" onClick={() => setMonthModalOpen(true)}>
              <Plus className="w-4 h-4" strokeWidth={1.5} aria-hidden="true" />
              <span>Log a month</span>
            </Button>
          ) : (
            <div className="flex items-center gap-2">
              <Button variant="secondary" onClick={() => window.print()}>
                <Printer className="w-4 h-4" strokeWidth={1.5} aria-hidden="true" />
                <span>Print</span>
              </Button>
              <Button
                variant="primary"
                onClick={() => downloadBusinessReportPDF(profile, analysis)}
              >
                <Download className="w-4 h-4" strokeWidth={1.5} aria-hidden="true" />
                <span>Download PDF</span>
              </Button>
            </div>
          )
        }
      />

      {/* 3-card real operational status strip (matches Stitch 04 — zero fake integrations) */}
      {(() => {
        const categoryPhoto = getCategoryPhoto(profile.category, profile.industry);
        const healthTone =
          healthScore.overallScore >= 70
            ? 'bg-[#E5F4F0] text-[#006B5F]'
            : healthScore.overallScore >= 45
              ? 'bg-[#FFEEDF] text-[#835416]'
              : 'bg-[#FDECEC] text-[#BA1A1A]';
        return (
          <section aria-label="Business profile summary">
            <StaggerGroup immediate stagger={0.08} className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* Card 1: Store identity + Health score */}
              <StaggerItem className="min-w-0 h-full">
                <div className="h-full rounded-[16px] border border-[#E2E5DF] bg-white p-5 ds-elevation-sm card-lifted-hover flex items-center justify-between gap-3 min-w-0">
                  <button
                    type="button"
                    onClick={() => onNavigatePath('/settings/profile')}
                    className="flex items-center gap-3.5 min-w-0 flex-1 text-left cursor-pointer group"
                  >
                    <div className="w-12 h-12 rounded-[10px] overflow-hidden shrink-0 border border-[#E2E5DF] bg-[#EAECE6] flex items-center justify-center">
                      {categoryPhoto ? (
                        <img
                          src={categoryPhoto}
                          alt={`${profile.category} storefront`}
                          loading="lazy"
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover transition-transform duration-[400ms] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.035]"
                        />
                      ) : (
                        <Store className="w-5 h-5 text-[#545F6C]" strokeWidth={1.6} aria-hidden="true" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="text-[15px] font-semibold text-[#0C1420] truncate group-hover:text-[#006B5F] transition-colors">
                        {profile.businessName}
                      </div>
                      <div className="text-[12.5px] text-[#545F6C] truncate mt-0.5">
                        {profile.location || profile.category}
                      </div>
                    </div>
                  </button>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className={`inline-flex items-center rounded-full px-2.5 py-1 font-mono text-[11px] font-semibold tabular-nums whitespace-nowrap ${healthTone}`}>
                      {healthScore.overallScore}/100
                    </span>
                    <button
                      type="button"
                      onClick={() => onNavigatePath('/settings/profile')}
                      aria-label="Edit business profile"
                      className="w-8 h-8 rounded-[8px] border border-[#E2E5DF] text-[#545F6C] hover:text-[#0C1420] hover:bg-[#F5F6F2] inline-flex items-center justify-center cursor-pointer transition-colors duration-[160ms]"
                    >
                      <Pencil className="w-3.5 h-3.5" strokeWidth={1.6} aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </StaggerItem>

              {/* Card 2: Monthly KPI Log */}
              <StaggerItem className="min-w-0 h-full">
                <button
                  type="button"
                  onClick={() => setMonthModalOpen(true)}
                  className="w-full h-full rounded-[16px] border border-[#E2E5DF] bg-white p-5 ds-elevation-sm card-lifted-hover flex items-center justify-between gap-3 text-left cursor-pointer min-w-0"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <span className="w-11 h-11 rounded-[10px] bg-[#E5F4F0] text-[#006B5F] inline-flex items-center justify-center shrink-0">
                      <CalendarDays className="w-5 h-5" strokeWidth={1.7} aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <div className="text-[14.5px] font-semibold text-[#0C1420] truncate">
                        Monthly KPI Log
                      </div>
                      <div className="text-[12.5px] text-[#545F6C] truncate mt-0.5 tabular-nums">
                        {kpis.length} {kpis.length === 1 ? 'month' : 'months'} · {ledgerEntries.length}{' '}
                        {ledgerEntries.length === 1 ? 'entry' : 'entries'}
                      </div>
                    </div>
                  </div>
                  <span
                    className={`inline-flex items-center rounded-full px-2.5 py-1 font-mono text-[11px] font-semibold whitespace-nowrap shrink-0 ${
                      kpis.length > 0
                        ? 'bg-[#E5F4F0] text-[#006B5F]'
                        : 'bg-[#FFEEDF] text-[#835416]'
                    }`}
                  >
                    {kpis.length > 0 ? 'Active' : 'Baseline'}
                  </span>
                </button>
              </StaggerItem>

              {/* Card 3: Cost Split */}
              <StaggerItem className="min-w-0 h-full">
                <button
                  type="button"
                  onClick={() => hasNumbers ? onChangeTab('expenses') : setMonthModalOpen(true)}
                  className="w-full h-full rounded-[16px] border border-[#E2E5DF] bg-white p-5 ds-elevation-sm card-lifted-hover flex items-center justify-between gap-3 text-left cursor-pointer min-w-0"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <span className="w-11 h-11 rounded-[10px] bg-[#FFEEDF] text-[#835416] inline-flex items-center justify-center shrink-0">
                      <PieChart className="w-5 h-5" strokeWidth={1.7} aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <div className="text-[14.5px] font-semibold text-[#0C1420] truncate">
                        Cost Split
                      </div>
                      <div className="text-[12.5px] text-[#545F6C] truncate mt-0.5 tabular-nums">
                        {expenseBreakdown.length}{' '}
                        {expenseBreakdown.length === 1 ? 'category' : 'categories'} tracked
                      </div>
                    </div>
                  </div>
                  <span className="inline-flex items-center rounded-full px-2.5 py-1 bg-[#F5F6F2] border border-[#E2E5DF] text-[#17222D] font-mono text-[11px] font-semibold tabular-nums whitespace-nowrap shrink-0">
                    {financials.expenseRatioPct !== null
                      ? formatPercent(financials.expenseRatioPct)
                      : 'Unassigned'}
                  </span>
                </button>
              </StaggerItem>
            </StaggerGroup>
          </section>
        );
      })()}

      <Tabs
        idPrefix="business"
        ariaLabel="My Business sections"
        items={tabItems}
        activeId={activeTab}
        onChange={onChangeTab}
      />

      <AnimatePresence mode="wait" initial={false}>
      {/* TAB 1: OVERVIEW */}
      {activeTab === 'overview' && (
        <TabPanel
          key="overview"
          id="business-panel-overview"
          labelledBy="business-tab-overview"
          className="space-y-8"
        >
          <StaggerGroup stagger={0.08} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            <StaggerItem className="h-full">
              <MetricTile
                label="Monthly sales"
                glossaryKey="revenue"
                value={formatCurrency(financials.monthlyRevenue, currency)}
                provenance={{ variant: provVariant }}
              />
            </StaggerItem>
            <StaggerItem className="h-full">
              <MetricTile
                label="Monthly expenses"
                glossaryKey="expenses"
                value={formatCurrency(financials.monthlyOperatingExpenses, currency)}
                provenance={{ variant: provVariant }}
              />
            </StaggerItem>
            <StaggerItem className="h-full">
              <MetricTile
                label="Operating profit"
                glossaryKey="profit"
                value={formatCurrency(financials.grossOperatingSurplus, currency)}
                valueTone={
                  financials.grossOperatingSurplus === null
                    ? 'default'
                    : financials.isDeficit
                      ? 'negative'
                      : 'positive'
                }
                provenance={{ variant: calcVariant }}
              />
            </StaggerItem>
            <StaggerItem className="h-full">
              <MetricTile
                label="Break-even sales"
                glossaryKey="breakEven"
                value={formatCurrency(financials.estimatedBreakEvenRevenue, currency, 'Need cost split')}
                subtext={
                  financials.estimatedBreakEvenRevenue && financials.monthlyRevenue
                    ? financials.monthlyRevenue >= financials.estimatedBreakEvenRevenue
                      ? 'Above break-even'
                      : 'Below break-even'
                    : 'Add rent & staff split'
                }
                provenance={{
                  variant: financials.estimatedBreakEvenRevenue ? 'estimate' : 'neutral',
                  label: financials.estimatedBreakEvenRevenue ? 'Estimate' : 'Missing',
                }}
              />
            </StaggerItem>
          </StaggerGroup>

          <Reveal>
            <ChartWrapper
            findingTitle={
              activeOverviewMode === 'waterfall' && waterfallSteps.length > 0
                ? `How ${formatCurrencyCompact(financials.monthlyRevenue ?? 0, currency)} in sales turns into ${formatCurrencyCompact(surplusAmount, currency)} profit`
                : trendFindingTitle
            }
            period={activeOverviewMode === 'waterfall' ? 'Current monthly baseline' : periodLabel}
            source={profile.isDemo ? 'Sample data' : 'Entered by you · Calculated'}
            provenanceVariant={calcVariant}
            footnote="Profit is sales minus operating expenses. Income tax, GST, and loan EMIs are excluded unless entered as expenses."
            action={
              trendData.length > 0 && waterfallSteps.length > 0 ? (
                <div className="flex items-center gap-4 text-[13px]" role="tablist" aria-label="Overview chart view">
                  {(
                    [
                      { id: 'trend', label: 'Monthly trend' },
                      { id: 'waterfall', label: `Where ${compositionUnitLabel} goes` },
                    ] as const
                  ).map((opt) => {
                    const active = activeOverviewMode === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => setOverviewChart(opt.id)}
                        className={`pb-0.5 border-b cursor-pointer transition-colors duration-150 ${
                          active
                            ? 'border-[#0C1420] text-[#0C1420] font-semibold'
                            : 'border-transparent text-[#566374] hover:text-[#17222D]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              ) : undefined
            }
          >
            {trendData.length === 0 && waterfallSteps.length === 0 ? (
              <EmptyState
                title="No months logged yet"
                description="Select Log a month above to record your first month of sales and expenses."
                actionLabel="Log your first month"
                onAction={() => setMonthModalOpen(true)}
              />
            ) : activeOverviewMode === 'waterfall' && waterfallSteps.length > 0 ? (
              <ProfitWaterfallChart steps={waterfallSteps} currency={currency} height={240} />
            ) : (
              <TrendLineChart data={trendData} currency={currency} height={250} />
            )}
            </ChartWrapper>
          </Reveal>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <Reveal delay={0} className="lg:col-span-8 min-w-0">
              <section className="space-y-3 min-w-0">
              <div className="flex items-baseline justify-between gap-2">
                <h2 className="text-[18px] font-semibold tracking-[-0.01em] text-[#0C1420]">
                  Monthly log
                </h2>
                <span className="text-[12.5px] text-[#545F6C]">
                  {kpis.length} recorded {kpis.length === 1 ? 'month' : 'months'}
                </span>
              </div>
              <DataTable
                caption="Logged monthly sales, expenses, and profit"
                emptyMessage="No monthly rows recorded yet."
                rows={[...kpis].reverse()}
                rowKey={(r) => r.id}
                columns={[
                  { key: 'month', header: 'Month', sortValue: (r) => r.monthLabel, render: (r) => <span className="font-medium text-[#0C1420]">{r.monthLabel}</span> },
                  { key: 'rev', header: 'Sales', align: 'right', sortValue: (r) => r.revenue, render: (r) => <span className="font-mono text-[13px]">{formatCurrency(r.revenue, currency)}</span> },
                  { key: 'exp', header: 'Expenses', align: 'right', sortValue: (r) => r.expenses, render: (r) => <span className="font-mono text-[13px] text-[#545F6C]">{formatCurrency(r.expenses, currency)}</span> },
                  {
                    key: 'profit',
                    header: 'Profit',
                    align: 'right',
                    sortValue: (r) => r.revenue - r.expenses,
                    render: (r) => {
                      const p = r.revenue - r.expenses;
                      return (
                        <span className={`font-mono text-[13px] font-semibold ${p < 0 ? 'text-[#BA1A1A]' : 'text-[#006B5F]'}`}>
                          {formatCurrency(p, currency)}
                        </span>
                      );
                    },
                  },
                  {
                    key: 'margin',
                    header: 'Margin',
                    align: 'right',
                    sortValue: (r) => (r.revenue > 0 ? ((r.revenue - r.expenses) / r.revenue) * 100 : -999),
                    render: (r) => {
                      if (r.revenue <= 0) return '—';
                      const m = ((r.revenue - r.expenses) / r.revenue) * 100;
                      const pill =
                        m >= 18
                          ? 'bg-[#E5F4F0] text-[#006B5F]'
                          : m >= 10
                            ? 'bg-[#FFEEDF] text-[#835416]'
                            : 'bg-[#FDECEC] text-[#BA1A1A]';
                      return (
                        <span className={`inline-flex rounded-full px-2.5 py-0.5 font-mono text-[11.5px] font-semibold tabular-nums ${pill}`}>
                          {formatPercent(m)}
                        </span>
                      );
                    },
                  },
                ]}
              />
              </section>
            </Reveal>

            {/* Unit Economics card (matches Stitch 04 right column — strictly calculated) */}
            <Reveal delay={0.08} className="lg:col-span-4 min-w-0">
              <aside className="space-y-3 min-w-0">
              <h2 className="text-[18px] font-semibold tracking-[-0.01em] text-[#0C1420]">
                Unit Economics
              </h2>
              <div className="rounded-[16px] border border-[#E2E5DF] bg-white px-5 py-1.5 ds-elevation-sm divide-y divide-[#EAECE6]">
                <div className="py-4 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-[12.5px] text-[#545F6C]">Rent-to-Revenue</div>
                    <div className="font-mono text-[20px] font-semibold text-[#0C1420] tabular-nums mt-0.5">
                      {financials.rentToRevenuePct !== null ? formatPercent(financials.rentToRevenuePct) : '—'}
                    </div>
                  </div>
                  <span
                    className={`inline-flex rounded-full px-2.5 py-1 font-mono text-[11px] font-medium whitespace-nowrap ${
                      financials.rentToRevenuePct === null
                        ? 'bg-[#F5F6F2] text-[#545F6C]'
                        : financials.rentToRevenuePct <= 15
                          ? 'bg-[#E5F4F0] text-[#006B5F]'
                          : financials.rentToRevenuePct <= 22
                            ? 'bg-[#FFEEDF] text-[#835416]'
                            : 'bg-[#FDECEC] text-[#BA1A1A]'
                    }`}
                  >
                    {financials.rentToRevenuePct === null
                      ? 'Add rent'
                      : financials.rentToRevenuePct <= 15
                        ? 'Healthy (≤15%)'
                        : financials.rentToRevenuePct <= 22
                          ? 'Moderate'
                          : 'High share'}
                  </span>
                </div>

                <div className="py-4 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-[12.5px] text-[#545F6C]">
                      Revenue per Staff
                      {profile.employees ? ` (${profile.employees})` : ''}
                    </div>
                    <div className="font-mono text-[20px] font-semibold text-[#0C1420] tabular-nums mt-0.5 truncate">
                      {financials.revenuePerEmployee !== null
                        ? formatCurrency(financials.revenuePerEmployee, currency)
                        : '—'}
                    </div>
                  </div>
                  <span className="inline-flex rounded-full px-2.5 py-1 bg-[#F5F6F2] border border-[#E2E5DF] font-mono text-[11px] text-[#545F6C] whitespace-nowrap">
                    {financials.revenuePerEmployee !== null ? 'Monthly' : 'Add team'}
                  </span>
                </div>

                <div className="py-4 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-[12.5px] text-[#545F6C]">Break-even Sales</div>
                    <div className="font-mono text-[20px] font-semibold text-[#0C1420] tabular-nums mt-0.5 truncate">
                      {financials.estimatedBreakEvenRevenue !== null
                        ? formatCurrencyCompact(financials.estimatedBreakEvenRevenue, currency)
                        : '—'}
                    </div>
                  </div>
                  <span
                    className={`inline-flex rounded-full px-2.5 py-1 font-mono text-[11px] font-medium whitespace-nowrap ${
                      !financials.estimatedBreakEvenRevenue || !financials.monthlyRevenue
                        ? 'bg-[#F5F6F2] text-[#545F6C]'
                        : financials.monthlyRevenue >= financials.estimatedBreakEvenRevenue
                          ? 'bg-[#E5F4F0] text-[#006B5F]'
                          : 'bg-[#FDECEC] text-[#BA1A1A]'
                    }`}
                  >
                    {!financials.estimatedBreakEvenRevenue || !financials.monthlyRevenue
                      ? 'Estimate'
                      : financials.monthlyRevenue >= financials.estimatedBreakEvenRevenue
                        ? 'Covered'
                        : 'Below'}
                  </span>
                </div>

                <div className="py-4 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-[12.5px] text-[#545F6C]">Profit Margin</div>
                    <div className="font-mono text-[20px] font-semibold text-[#0C1420] tabular-nums mt-0.5">
                      {financials.operatingMarginPct !== null
                        ? formatPercent(financials.operatingMarginPct)
                        : '—'}
                    </div>
                  </div>
                  <span
                    className={`inline-flex rounded-full px-2.5 py-1 font-mono text-[11px] font-medium whitespace-nowrap ${
                      financials.operatingMarginPct === null
                        ? 'bg-[#F5F6F2] text-[#545F6C]'
                        : financials.operatingMarginPct >= 18
                          ? 'bg-[#E5F4F0] text-[#006B5F]'
                          : financials.operatingMarginPct >= 10
                            ? 'bg-[#FFEEDF] text-[#835416]'
                            : 'bg-[#FDECEC] text-[#BA1A1A]'
                    }`}
                  >
                    {financials.operatingMarginPct === null
                      ? 'No data'
                      : financials.operatingMarginPct >= 18
                        ? 'Healthy'
                        : financials.operatingMarginPct >= 10
                          ? 'Watch'
                          : 'Tight'}
                  </span>
                </div>
              </div>
              </aside>
            </Reveal>
          </div>

          <NextTabFooter
            nextLabel="Revenue"
            hint="Inspect your sales trend, customer count, and average bill."
            onNext={() => onChangeTab('revenue')}
          />
        </TabPanel>
      )}

      {/* TAB 2: REVENUE */}
      {activeTab === 'revenue' && (
        <TabPanel
          key="revenue"
          id="business-panel-revenue"
          labelledBy="business-tab-revenue"
          className="space-y-8"
        >
        {!hasNumbers ? (
          renderLocked('Revenue')
        ) : (
          <div className="space-y-8">
            <StaggerGroup immediate stagger={0.08} className="grid grid-cols-1 sm:grid-cols-3 gap-6">
              <StaggerItem className="h-full">
                <MetricTile
                  label="Monthly sales"
                  glossaryKey="revenue"
                  value={formatCurrency(financials.monthlyRevenue, currency)}
                  provenance={{ variant: provVariant }}
                />
              </StaggerItem>
              <StaggerItem className="h-full">
                <MetricTile
                  label="Customers per month"
                  value={formatNumber(financials.estimatedMonthlyCustomers)}
                  provenance={{ variant: provVariant }}
                />
              </StaggerItem>
              <StaggerItem className="h-full">
                <MetricTile
                  label="Average bill"
                  glossaryKey="averageBill"
                  value={formatCurrency(
                    financials.calculatedAvgTransactionValue ?? financials.reportedAvgTransactionValue,
                    currency,
                    'Add customer count'
                  )}
                  provenance={{
                    variant: financials.calculatedAvgTransactionValue ? calcVariant : provVariant,
                  }}
                />
              </StaggerItem>
            </StaggerGroup>

            <Reveal>
              <ChartWrapper
              findingTitle={
                trendData.length >= 2
                  ? trendData[trendData.length - 1].revenue >= trendData[0].revenue
                    ? `Sales moved from ${formatCurrencyCompact(trendData[0].revenue, currency)} to ${formatCurrencyCompact(trendData[trendData.length - 1].revenue, currency)}`
                    : `Sales softened from ${formatCurrencyCompact(trendData[0].revenue, currency)} to ${formatCurrencyCompact(trendData[trendData.length - 1].revenue, currency)}`
                  : 'Add a second month to compare sales over time'
              }
              period={periodLabel}
              source={profile.isDemo ? 'Sample data' : 'Entered by you'}
              provenanceVariant={provVariant}
            >
              {trendData.length > 0 ? (
                <TrendLineChart
                  data={trendData}
                  currency={currency}
                  height={230}
                  showProfit={false}
                />
              ) : (
                <p className="text-[15px] text-[#566374]">Log a month to plot monthly sales.</p>
              )}
              </ChartWrapper>
            </Reveal>

            <Reveal>
              <section className="rounded-[16px] border border-[#E3E8E3] bg-white p-5 sm:p-6 space-y-4">
              <div className="space-y-1">
                <h2 className="text-[18px] font-semibold text-[#0C1420]">Record a sales entry</h2>
                <p className="text-[13px] text-[#566374]">
                  Optional daily or weekly entries. Does not overwrite your monthly total.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
                <DateField label="Date" value={lDate} onChange={(e) => setLDate(e.target.value)} />
                <CurrencyField
                  label="Amount"
                  currency={currency}
                  value={lAmount}
                  onChange={setLAmount}
                />
                <Input
                  label="Note (optional)"
                  placeholder="e.g. Weekend cash + UPI"
                  value={lNotes}
                  onChange={(e) => setLNotes(e.target.value)}
                />
                <Button variant="secondary" onClick={() => handleAddLedger('revenue')}>
                  Add sales entry
                </Button>
              </div>
              </section>
            </Reveal>

            <DataTable
              emptyMessage="No individual sales entries recorded yet."
              rows={revenueLedger}
              rowKey={(r) => r.id}
              columns={[
                { key: 'date', header: 'Date', sortValue: (r) => r.date, render: (r) => r.date },
                { key: 'notes', header: 'Note', render: (r) => r.notes || 'Sales' },
                { key: 'amount', header: 'Amount', align: 'right', sortValue: (r) => r.amount, render: (r) => formatCurrency(r.amount, currency) },
                {
                  key: 'del',
                  header: '',
                  align: 'right',
                  render: (r) => (
                    <button
                      type="button"
                      onClick={() => onDeleteLedgerEntry(r.id)}
                      aria-label="Delete entry"
                      className="text-[#566374] hover:text-[#9F3C38] cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" strokeWidth={1.5} aria-hidden="true" />
                    </button>
                  ),
                },
              ]}
            />

            <NextTabFooter
              nextLabel="Expenses"
              hint={`See where each ${compositionUnitLabel} of sales goes.`}
              onNext={() => onChangeTab('expenses')}
            />
          </div>
        )}
        </TabPanel>
      )}

      {/* TAB 3: EXPENSES */}
      {activeTab === 'expenses' && (
        <TabPanel
          key="expenses"
          id="business-panel-expenses"
          labelledBy="business-tab-expenses"
          className="space-y-8"
        >
        {!hasNumbers ? (
          renderLocked('Expenses')
        ) : (
          <div className="space-y-8">
            <StaggerGroup immediate stagger={0.08} className="grid grid-cols-1 sm:grid-cols-3 gap-6">
              <StaggerItem className="h-full">
                <MetricTile
                  label="Expense ratio"
                  glossaryKey="expenseRatio"
                  value={formatPercent(financials.expenseRatioPct)}
                  subtext={`Of every ${compositionUnitLabel} in sales`}
                  provenance={{ variant: calcVariant }}
                />
              </StaggerItem>
              <StaggerItem className="h-full">
                <MetricTile
                  label="Rent share"
                  glossaryKey="rentShare"
                  value={formatPercent(financials.rentToRevenuePct)}
                  valueTone={
                    financials.rentToRevenuePct !== null && financials.rentToRevenuePct > 20
                      ? 'warning'
                      : 'default'
                  }
                  provenance={{ variant: calcVariant }}
                />
              </StaggerItem>
              <StaggerItem className="h-full">
                <MetricTile
                  label="Staff pay share"
                  glossaryKey="payrollShare"
                  value={formatPercent(financials.employeeCostToRevenuePct)}
                  provenance={{ variant: calcVariant }}
                />
              </StaggerItem>
            </StaggerGroup>

            <Reveal>
              <ChartWrapper
              findingTitle={expenseFindingTitle}
              period="Current monthly baseline"
              source={profile.isDemo ? 'Sample data' : 'Entered by you'}
              provenanceVariant={provVariant}
            >
              {expenseBreakdown.length === 0 ? (
                <p className="text-[15px] text-[#566374]">
                  Enter rent, staff pay, marketing, and other costs below to see your cost split.
                </p>
              ) : (
                <CostShareChart
                  items={expenseBreakdown.map((r) => ({
                    label: r.name,
                    amount: r.amount,
                    sharePct: r.shareOfSales,
                    note: r.type,
                    tone: r.tone,
                  }))}
                  currency={currency}
                />
              )}
              </ChartWrapper>
            </Reveal>

            <DataTable
              emptyMessage="No cost lines entered yet."
              rows={expenseBreakdown}
              rowKey={(r) => r.name}
              columns={[
                { key: 'name', header: 'Cost line', sortValue: (r) => r.name, render: (r) => r.name },
                { key: 'type', header: 'Type', sortValue: (r) => r.type, render: (r) => r.type },
                { key: 'amount', header: 'Amount', align: 'right', sortValue: (r) => r.amount, render: (r) => formatCurrency(r.amount, currency) },
                {
                  key: 'share',
                  header: 'Share of sales',
                  align: 'right',
                  sortValue: (r) => r.shareOfSales ?? -1,
                  render: (r) => (r.shareOfSales !== null ? formatPercent(r.shareOfSales) : '—'),
                },
                { key: 'prov', header: 'Source', render: () => <Badge variant={provVariant} /> },
              ]}
            />

            <Reveal>
              <form
                onSubmit={handleSaveExpenseBreakdown}
                className="rounded-[16px] border border-[#E3E8E3] bg-white p-5 sm:p-6 space-y-4"
              >
                <h2 className="text-[18px] font-semibold text-[#0C1420]">
                  Update monthly cost breakdown
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  <CurrencyField label="Rent" currency={currency} value={editRent} onChange={setEditRent} />
                  <CurrencyField label="Staff pay" currency={currency} value={editStaff} onChange={setEditStaff} />
                  <CurrencyField label="Marketing / ads" currency={currency} value={editMkt} onChange={setEditMkt} />
                  <CurrencyField label="Stock / utilities / other" currency={currency} value={editOther} onChange={setEditOther} />
                </div>
                <Button type="submit" variant="secondary">
                  Save cost breakdown
                </Button>
              </form>
            </Reveal>

            <Reveal delay={0.06}>
              <section className="rounded-[16px] border border-[#E3E8E3] bg-white p-5 sm:p-6 space-y-4">
                <h2 className="text-[18px] font-semibold text-[#0C1420]">Record an individual bill</h2>
                <div className="grid grid-cols-1 sm:grid-cols-5 gap-3 items-end">
                  <DateField label="Date" value={lDate} onChange={(e) => setLDate(e.target.value)} />
                  <Select
                    label="Category"
                    value={lCategory}
                    onChange={(e) => setLCategory(e.target.value as FinancialLedgerEntry['category'])}
                    options={EXPENSE_CATEGORIES.map((c) => ({ value: c, label: c }))}
                  />
                  <CurrencyField label="Amount" currency={currency} value={lAmount} onChange={setLAmount} />
                  <Input label="Note" placeholder="e.g. Electricity" value={lNotes} onChange={(e) => setLNotes(e.target.value)} />
                  <Button variant="secondary" onClick={() => handleAddLedger('expense')}>
                    Add bill
                  </Button>
                </div>
              </section>
            </Reveal>

            {expenseLedger.length > 0 && (
              <DataTable
                rows={expenseLedger}
                rowKey={(r) => r.id}
                columns={[
                  { key: 'date', header: 'Date', sortValue: (r) => r.date, render: (r) => r.date },
                  { key: 'cat', header: 'Category', sortValue: (r) => r.category, render: (r) => r.category },
                  { key: 'notes', header: 'Note', render: (r) => r.notes || '—' },
                  { key: 'amount', header: 'Amount', align: 'right', sortValue: (r) => r.amount, render: (r) => formatCurrency(r.amount, currency) },
                  {
                    key: 'del',
                    header: '',
                    align: 'right',
                    render: (r) => (
                      <button
                        type="button"
                        onClick={() => onDeleteLedgerEntry(r.id)}
                        aria-label="Delete bill"
                        className="text-[#566374] hover:text-[#9F3C38] cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" strokeWidth={1.5} aria-hidden="true" />
                      </button>
                    ),
                  },
                ]}
              />
            )}

            <NextTabFooter
              nextLabel="Profitability"
              hint="See why profit moved, root-cause checks, and what-if calculators."
              onNext={() => onChangeTab('profitability')}
            />
          </div>
        )}
        </TabPanel>
      )}

      {/* TAB 4: PROFITABILITY */}
      {activeTab === 'profitability' && (
        <TabPanel
          key="profitability"
          id="business-panel-profitability"
          labelledBy="business-tab-profitability"
          className="space-y-8"
        >
        {!hasNumbers ? (
          renderLocked('Profitability')
        ) : (
          <div className="space-y-8">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
              <MetricTile
                label="Profit margin"
                glossaryKey="profitMargin"
                value={formatPercent(financials.operatingMarginPct)}
                valueTone={
                  financials.operatingMarginPct === null
                    ? 'default'
                    : financials.operatingMarginPct < 10
                      ? 'negative'
                      : financials.operatingMarginPct < 18
                        ? 'warning'
                        : 'positive'
                }
                provenance={{ variant: calcVariant }}
              />
              <MetricTile
                label="Fixed costs (est.)"
                glossaryKey="fixedCosts"
                value={formatCurrency(financials.estimatedFixedCosts, currency)}
                provenance={{ variant: 'estimate' }}
              />
              <MetricTile
                label="Sales per staff"
                glossaryKey="revenuePerStaff"
                value={formatCurrency(financials.revenuePerEmployee, currency)}
                provenance={{ variant: calcVariant }}
              />
            </div>

            {intelligenceV2 && intelligenceV2.relationships.length > 0 && (
              <section className="space-y-3">
                <h2 className="type-section text-[#0C1420]">Key links between numbers</h2>
                <div className="border-t border-[#E3E8E3]">
                  {intelligenceV2.relationships.slice(0, 3).map((rel) => (
                    <InsightCard
                      key={rel.id}
                      whatHappened={rel.patternTitle}
                      whyAndAction={`${rel.diagnosis} ${rel.caution}`}
                      badge={{ variant: calcVariant }}
                      details={
                        <div className="space-y-1 text-[13px] text-[#566374]">
                          <p>
                            <strong className="text-[#0C1420]">Metrics compared:</strong> {rel.metricsCompared}
                          </p>
                          <p>
                            <strong className="text-[#0C1420]">Basis:</strong> {rel.evidenceBasis}
                          </p>
                        </div>
                      }
                    />
                  ))}
                </div>
              </section>
            )}

            {intelligenceV2 && intelligenceV2.hypotheses.length > 0 && (
              <section className="space-y-3">
                <div className="space-y-1">
                  <h2 className="type-section text-[#0C1420]">Possible reasons (ranked by evidence)</h2>
                  <p className="text-[13px] text-[#566374]">
                    Shows facts for, facts against, and what is still missing — not a final verdict.
                  </p>
                </div>
                <div className="border-t border-b border-[#E3E8E3] divide-y divide-[#E3E8E3]">
                  {intelligenceV2.hypotheses.slice(0, 3).map((h) => (
                    <div key={h.id} className="py-5 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h3 className="text-[18px] font-semibold text-[#0C1420]">{h.issueTitle}</h3>
                        <Badge
                          variant={
                            h.confidence === 'High'
                              ? 'success'
                              : h.confidence === 'Moderate'
                                ? 'calculated'
                                : 'warning'
                          }
                        >
                          {h.confidence} confidence
                        </Badge>
                      </div>
                      <p className="text-[15px] text-[#17222D] max-w-[65ch]">{h.statement}</p>
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-2 text-[13px]">
                        <div>
                          <div className="text-[11px] uppercase tracking-[0.06em] font-semibold text-[#0C7A6E]">
                            Evidence for
                          </div>
                          <ul className="mt-1.5 space-y-1 text-[#566374]">
                            {h.supportingEvidence.map((e) => (
                              <li key={e}>· {e}</li>
                            ))}
                          </ul>
                        </div>
                        <div>
                          <div className="text-[11px] uppercase tracking-[0.06em] font-semibold text-[#8F5A16]">
                            Limits / against
                          </div>
                          <ul className="mt-1.5 space-y-1 text-[#566374]">
                            {h.contradictingEvidence.length > 0 ? (
                              h.contradictingEvidence.map((e) => <li key={e}>· {e}</li>)
                            ) : (
                              <li>· None recorded yet</li>
                            )}
                          </ul>
                        </div>
                        <div>
                          <div className="text-[11px] uppercase tracking-[0.06em] font-semibold text-[#566374]">
                            Missing data &amp; next check
                          </div>
                          <p className="mt-1.5 text-[#566374]">
                            {h.missingData[0] || 'Core fields present.'}
                          </p>
                          <p className="mt-1 text-[#17222D] font-medium">Check: {h.howToTest}</p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}

            <section className="space-y-4 pt-6 border-t border-[#E3E8E3]">
              <div className="flex flex-wrap items-baseline gap-3">
                <h2 className="type-section text-[#0C1420]">What-if simulator</h2>
                <Badge variant="estimate">Estimate · Hypothetical</Badge>
              </div>
              <Suspense fallback={<Skeleton className="h-64 w-full" />}>
                <GrowthSimulatorPage
                  profile={profile}
                  analysis={analysis}
                  onAddExpenses={() => onChangeTab('expenses')}
                />
                <BeforeAfterPage profile={profile} analysis={analysis} />
              </Suspense>
            </section>

            <NextTabFooter
              nextLabel="Health & SWOT"
              hint="See the exact weights behind your 0–100 health score."
              onNext={() => onChangeTab('health-swot')}
            />
          </div>
        )}
        </TabPanel>
      )}

      {/* TAB 5: HEALTH & SWOT */}
      {activeTab === 'health-swot' && (
        <TabPanel
          key="health-swot"
          id="business-panel-health-swot"
          labelledBy="business-tab-health-swot"
          className="space-y-8"
        >
          <ChartWrapper
            findingTitle={`Health score is ${healthScore.overallScore} / 100 (${healthScore.bandLabel})`}
            period={`${healthScore.dataCompletenessPct}% of fields filled · ${healthScore.confidenceLevel} confidence`}
            source={profile.isDemo ? 'Sample data' : 'Calculated from fixed weights'}
            provenanceVariant={calcVariant}
            footnote={healthScore.methodologyNote}
          >
            <div className="space-y-3" role="list" aria-label="Health score breakdown by area">
              {healthScore.components.map((c) => {
                const earned = c.score ?? 0;
                const pct = c.maxScore > 0 ? Math.min(100, (earned / c.maxScore) * 100) : 0;
                const fill =
                  c.score === null
                    ? '#D4DCD6'
                    : c.status === 'Strong'
                      ? '#0C7A6E'
                      : c.status === 'Developing'
                        ? '#172538'
                        : '#8F5A16';
                return (
                  <div key={c.key} role="listitem" className="space-y-1">
                    <div className="flex items-baseline justify-between gap-3 text-[13px]">
                      <span className="font-medium text-[#17222D]">
                        {c.label} <span className="text-[#566374] font-normal">· {c.status}</span>
                      </span>
                      <span className="tabular-nums font-semibold text-[#0C1420]">
                        {c.score !== null ? `${c.score} / ${c.maxScore}` : 'Left out'}
                      </span>
                    </div>
                    <div className="h-[6px] w-full bg-[#E2E5EB] rounded-[2px] overflow-hidden">
                      <div
                        className="h-full w-full rounded-[2px] origin-left transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)]"
                        style={{
                          transform: `scaleX(${c.score === null ? 0 : Math.max(2, pct) / 100})`,
                          backgroundColor: fill,
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </ChartWrapper>

          <DataTable
            caption="Exact health score weights and inputs"
            rows={healthScore.components}
            rowKey={(r) => r.key}
            columns={[
              { key: 'label', header: 'Area', render: (r) => <span className="font-semibold">{r.label}</span> },
              { key: 'weight', header: 'Weight', align: 'right', sortValue: (r) => r.weightPct, render: (r) => `${r.weightPct}%` },
              {
                key: 'score',
                header: 'Score',
                align: 'right',
                sortValue: (r) => r.score ?? -1,
                render: (r) => (r.score !== null ? `${r.score} / ${r.maxScore}` : 'Left out'),
              },
              {
                key: 'status',
                header: 'Status',
                render: (r) => (
                  <Badge
                    variant={
                      r.status === 'Strong'
                        ? 'success'
                        : r.status === 'Developing'
                          ? 'calculated'
                          : r.status === 'Insufficient data'
                            ? 'neutral'
                            : 'warning'
                    }
                  >
                    {r.status}
                  </Badge>
                ),
              },
              { key: 'evidence', header: 'Exact inputs used', render: (r) => r.evidenceUsed },
              { key: 'improve', header: 'How to improve', render: (r) => r.recommendedImprovement },
            ]}
          />

          <div className="pt-6 border-t border-[#E3E8E3]">
            <Suspense fallback={<Skeleton className="h-64 w-full" />}>
              <SwotPage profile={profile} swot={analysis.swot} />
            </Suspense>
          </div>

          <NextTabFooter
            nextLabel="Reports"
            hint="Preview, print, or download a PDF summary for your shop."
            onNext={() => onChangeTab('reports')}
          />
        </TabPanel>
      )}

      {/* TAB 6: REPORTS */}
      {activeTab === 'reports' && (
        <TabPanel
          key="reports"
          id="business-panel-reports"
          labelledBy="business-tab-reports"
          className="space-y-8"
        >
          <article className="rounded-[16px] border border-[#E3E8E3] bg-white overflow-hidden">
            <header className="ds-stage-midnight px-6 py-8 sm:px-8 sm:py-10 text-white space-y-3">
              <div className="flex flex-wrap items-center gap-3 text-[13px] text-[#AEBBC8]">
                <span className="text-[11px] uppercase tracking-[0.06em] font-semibold text-[#16B8A6]">
                  Business brief
                </span>
                {profile.isDemo && <span>· Sample data</span>}
                <span>· Generated {formatShortDate(analysis.generatedAt)}</span>
              </div>
              <h2 className="type-report text-white">{profile.businessName}</h2>
              <p className="text-[15px] text-[#AEBBC8]">
                {profile.category} · {profile.location || 'Location not set'} · Health score{' '}
                {healthScore.overallScore}/100 ({healthScore.confidenceLevel} confidence)
              </p>
            </header>
            <div className="px-6 py-6 sm:px-8 space-y-2.5 text-[15px] leading-[1.6] text-[#17222D] max-w-[70ch]">
              <div className="text-[11px] uppercase tracking-[0.06em] font-semibold text-[#566374]">
                Five-line summary
              </div>
              <p>1. {analysis.executive.financialPerformanceSummary}</p>
              <p>2. Main challenge: {analysis.executive.mainChallenge}</p>
              <p>3. Biggest opportunity: {analysis.executive.biggestOpportunity}</p>
              <p>
                4. Data sources: owner-entered profile ({healthScore.dataCompletenessPct}% filled),{' '}
                {kpis.length} logged month(s),{' '}
                {profile.discoveredResearch?.competitors?.length ?? 0} nearby directory listing(s).
              </p>
              <p>
                5. First priority:{' '}
                {analysis.executive.topThreePriorities[0] || 'Log one month of numbers to begin.'}
              </p>
            </div>
          </article>

          <Suspense fallback={<Skeleton className="h-96 w-full" />}>
            <ReportPreviewPage profile={profile} analysis={analysis} />
          </Suspense>

          <NextTabFooter
            nextLabel="Competitors"
            hint="See who is listed near your shop in My Market."
            onNext={() => onNavigatePath('/my-market/competitors')}
          />
        </TabPanel>
      )}
      </AnimatePresence>

      {/* Log a month Modal */}
      <Modal
        open={monthModalOpen}
        onClose={() => setMonthModalOpen(false)}
        title="Log a month's numbers"
        description="Updates your monthly chart and syncs the latest month to your baseline."
        footer={
          <>
            <Button variant="secondary" onClick={() => setMonthModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" form="log-month-form" variant="dark">
              Save month
            </Button>
          </>
        }
      >
        <form id="log-month-form" onSubmit={handleSaveMonth} className="space-y-4">
          <button
            type="button"
            onClick={() => {
              setMonthModalOpen(false);
              onNavigatePath('/smart-entry');
            }}
            className="w-full rounded-[10px] border border-[#B2E7DF] bg-[#E4F6F4] px-3.5 py-2.5 text-left text-[13px] font-medium text-[#0B7A6E] hover:bg-[#D2F0EC] transition-colors cursor-pointer"
          >
            Prefer voice, photo, or PDF? Use Smart Entry →
          </button>
          <Input
            label="Month label"
            required
            placeholder="e.g. Dec 2026"
            value={mLabel}
            onChange={(e) => setMLabel(e.target.value)}
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <CurrencyField
              label="Total sales"
              required
              currency={currency}
              value={mRev}
              onChange={setMRev}
            />
            <CurrencyField
              label="Total expenses"
              required
              currency={currency}
              value={mExp}
              onChange={setMExp}
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="Customers (optional)"
              type="number"
              min={0}
              value={mCust}
              onChange={(e) => setMCust(e.target.value)}
            />
            <CurrencyField
              label="Marketing spend (optional)"
              currency={currency}
              value={mMkt}
              onChange={setMMkt}
            />
          </div>
          <Input
            label="Short note (optional)"
            placeholder="e.g. Diwali stock purchase"
            value={mNotes}
            onChange={(e) => setMNotes(e.target.value)}
          />
        </form>
      </Modal>
    </div>
  );
};
