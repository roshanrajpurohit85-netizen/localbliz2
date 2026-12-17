import React, { Suspense, lazy, useEffect, useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Download, Plus, Printer, Trash2 } from 'lucide-react';
import type {
  AnalysisResult,
  BusinessProfile,
  FinancialLedgerEntry,
  MonthlyKpiRecord,
} from '../types/business';
import { BusinessTab, markHealthViewed } from '../routing/routes';
import { CHART_SERIES } from '../styles/tokens';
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
  Badge,
  Button,
  Card,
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
import {
  EmptyStateArtwork,
  FinancialCompositionGraphic,
  ReportCoverGraphic,
  ReportPublicationSeal,
} from './graphics/LocalBizVisuals';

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
  }, [profile.id, profile.monthlyRent, profile.employeeExpenses, profile.monthlyMarketingBudget, profile.otherOperatingCosts]);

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

    // Also keep baseline profile numbers synced with the newest logged month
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
          sum > 0 ? Math.max(sum, profile.monthlyOperatingExpenses ?? 0) : profile.monthlyOperatingExpenses,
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

  // Chart data
  const trendData = useMemo(
    () =>
      kpis.map((k) => ({
        month: k.monthLabel,
        revenue: k.revenue,
        expenses: k.expenses,
        profit: k.revenue - k.expenses,
        customers: k.customers ?? 0,
      })),
    [kpis]
  );

  const trendFindingTitle = useMemo(() => {
    if (trendData.length === 0) return 'Log your first month to view revenue and profit';
    if (trendData.length === 1) {
      const only = trendData[0];
      return `Single month logged (${only.month}): ${formatCurrencyCompact(only.profit, currency)} ${only.profit >= 0 ? 'profit' : 'loss'} on ${formatCurrencyCompact(only.revenue, currency)} sales`;
    }
    const first = trendData[0];
    const last = trendData[trendData.length - 1];
    const revUp = last.revenue > first.revenue;
    const expGrowth = first.expenses > 0 ? (last.expenses - first.expenses) / first.expenses : 0;
    const revGrowth = first.revenue > 0 ? (last.revenue - first.revenue) / first.revenue : 0;
    if (revUp && last.profit < first.profit) {
      return `Expenses grew faster than revenue across ${trendData.length} months`;
    }
    if (last.profit > first.profit && revUp) {
      return `Both revenue and profit rose across ${trendData.length} months`;
    }
    if (expGrowth > revGrowth + 0.05) {
      return `Costs climbed faster than sales over ${trendData.length} months`;
    }
    return `Monthly revenue, expenses, and profit over ${trendData.length} months`;
  }, [trendData, currency]);

  const expenseBreakdown = useMemo(() => {
    const rev = financials.monthlyRevenue || 0;
    const rows: Array<{ name: string; amount: number; type: string; color: string }> = [
      { name: 'Rent', amount: financials.monthlyRent ?? 0, type: 'Fixed', color: CHART_SERIES[0] },
      { name: 'Staff pay', amount: financials.employeeExpenses ?? 0, type: 'Fixed', color: CHART_SERIES[4] },
      { name: 'Marketing', amount: financials.monthlyMarketingBudget ?? 0, type: 'Variable', color: CHART_SERIES[3] },
      { name: 'Other / stock', amount: financials.otherOperatingCosts ?? 0, type: 'Variable', color: CHART_SERIES[2] },
    ];
    if (financials.unallocatedOperatingCost > 0) {
      rows.push({
        name: 'Unassigned costs',
        amount: financials.unallocatedOperatingCost,
        type: 'Unspecified',
        color: '#94A3B8',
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

  const fixedCostTotal =
    financials.estimatedFixedCosts ??
    (financials.monthlyRent ?? 0) + (financials.employeeExpenses ?? 0);
  const totalOperatingExpenses = financials.monthlyOperatingExpenses ?? 0;
  const variableCostTotal = Math.max(0, totalOperatingExpenses - fixedCostTotal);
  const surplusAmount =
    financials.grossOperatingSurplus ?? (financials.monthlyRevenue ?? 0) - totalOperatingExpenses;
  const compositionUnitLabel = currency === 'INR' ? '₹100' : '100 units';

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
      ? `${trendData[0].month} – ${trendData[trendData.length - 1].month}`
      : trendData.length === 1
        ? trendData[0].month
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
      reason="Enter your monthly sales and expenses once—even rough totals—so calculations stay grounded in your shop."
      actionLabel="Log a month"
      onAction={() => setMonthModalOpen(true)}
    />
  );

  return (
    <div className="space-y-6 ds-enter">
      <SectionHeader
        eyebrow="My Business"
        title="My Business"
        description="Financial performance and reports."
        whyItMatters="Start with Overview to log a month, then step left to right through Revenue, Expenses, and Profitability."
        action={
          activeTab !== 'reports' ? (
            <Button variant="primary" onClick={() => setMonthModalOpen(true)}>
              <Plus className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
              <span>Log a month</span>
            </Button>
          ) : (
            <div className="flex items-center gap-2">
              <Button variant="secondary" onClick={() => window.print()}>
                <Printer className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
                <span>Print</span>
              </Button>
              <Button
                variant="primary"
                onClick={() => downloadBusinessReportPDF(profile, analysis)}
              >
                <Download className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
                <span>Download PDF</span>
              </Button>
            </div>
          )
        }
      />

      <Tabs
        ariaLabel="My Business sections"
        items={tabItems}
        activeId={activeTab}
        onChange={onChangeTab}
      />

      {/* TAB 1: OVERVIEW */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <MetricTile
              label="Monthly revenue"
              glossaryKey="revenue"
              value={formatCurrency(financials.monthlyRevenue, currency)}
              provenance={{ variant: provVariant }}
            />
            <MetricTile
              label="Monthly expenses"
              glossaryKey="expenses"
              value={formatCurrency(financials.monthlyOperatingExpenses, currency)}
              provenance={{ variant: provVariant }}
            />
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
              provenance={{ variant: financials.estimatedBreakEvenRevenue ? 'estimate' : 'neutral', label: financials.estimatedBreakEvenRevenue ? 'Estimate' : 'Missing' }}
            />
          </div>

          {(financials.monthlyRevenue ?? 0) > 0 && (
            <Card padding="md" className="space-y-2.5">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="type-card text-[#10131B]">
                  Where each {compositionUnitLabel} of sales goes
                </h2>
                <span className="type-meta text-[#575E6B]">Current monthly baseline</span>
              </div>
              <FinancialCompositionGraphic
                revenue={financials.monthlyRevenue ?? 0}
                fixedCosts={fixedCostTotal}
                variableCosts={variableCostTotal}
                surplus={surplusAmount}
                unitLabel={compositionUnitLabel}
                className="max-w-[680px]"
              />
            </Card>
          )}

          <ChartWrapper
            findingTitle={trendFindingTitle}
            period={periodLabel}
            source={profile.isDemo ? 'Sample data' : 'Entered by you & Calculated'}
            provenanceVariant={calcVariant}
            footnote="Profit shown is revenue minus operating expenses. Does not deduct income tax, GST, or loan EMIs unless entered in expenses."
          >
            {trendData.length === 0 ? (
              <EmptyState
                illustration={<EmptyStateArtwork />}
                title="No months logged yet"
                description="Click Log a month above to record your first month of sales and expenses."
                actionLabel="Log your first month"
                onAction={() => setMonthModalOpen(true)}
              />
            ) : (
              <div className="h-[280px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={trendData} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
                    <CartesianGrid stroke="#E7E9EE" strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#575E6B' }} />
                    <YAxis
                      tick={{ fontSize: 12, fill: '#575E6B' }}
                      tickFormatter={(v) => formatCurrencyCompact(Number(v), currency)}
                      width={72}
                    />
                    <RechartsTooltip
                      formatter={(val: unknown) => formatCurrency(Number(val), currency)}
                    />
                    <Legend wrapperStyle={{ fontSize: 12 }} />
                    <Line
                      type="monotone"
                      dataKey="revenue"
                      name="Revenue"
                      stroke={CHART_SERIES[0]}
                      strokeWidth={2}
                      dot={{ r: 3 }}
                    />
                    <Line
                      type="monotone"
                      dataKey="expenses"
                      name="Expenses"
                      stroke={CHART_SERIES[2]}
                      strokeWidth={2}
                      dot={{ r: 3 }}
                    />
                    <Line
                      type="monotone"
                      dataKey="profit"
                      name="Profit"
                      stroke={CHART_SERIES[1]}
                      strokeWidth={2.5}
                      dot={{ r: 3.5 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            )}
          </ChartWrapper>

          <div className="space-y-2">
            <h2 className="ds-section-title text-[#10131B]">Monthly log</h2>
            <DataTable
              caption="Logged monthly revenue, expenses, and profit"
              emptyMessage="No monthly rows recorded yet."
              rows={[...kpis].reverse()}
              rowKey={(r) => r.id}
              columns={[
                { key: 'month', header: 'Month', sortable: true, sortValue: (r) => r.monthLabel, render: (r) => r.monthLabel },
                { key: 'rev', header: 'Revenue', align: 'right', sortable: true, sortValue: (r) => r.revenue, render: (r) => formatCurrency(r.revenue, currency) },
                { key: 'exp', header: 'Expenses', align: 'right', sortable: true, sortValue: (r) => r.expenses, render: (r) => formatCurrency(r.expenses, currency) },
                {
                  key: 'profit',
                  header: 'Profit',
                  align: 'right',
                  sortable: true,
                  sortValue: (r) => r.revenue - r.expenses,
                  render: (r) => {
                    const p = r.revenue - r.expenses;
                    return (
                      <span className={p < 0 ? 'text-[#B42318] font-semibold' : 'text-[#067647] font-semibold'}>
                        {formatCurrency(p, currency)}
                      </span>
                    );
                  },
                },
                {
                  key: 'margin',
                  header: 'Margin',
                  align: 'right',
                  render: (r) =>
                    r.revenue > 0 ? formatPercent(((r.revenue - r.expenses) / r.revenue) * 100) : '—',
                },
                {
                  key: 'cust',
                  header: 'Customers',
                  align: 'right',
                  render: (r) => (r.customers !== null ? formatNumber(r.customers) : '—'),
                },
                {
                  key: 'prov',
                  header: 'Source',
                  render: () => <Badge variant={provVariant} />,
                },
              ]}
            />
          </div>

          <NextTabFooter
            nextLabel="Revenue"
            hint="Inspect your sales trend, customer count, and average bill size."
            onNext={() => onChangeTab('revenue')}
          />
        </div>
      )}

      {/* TAB 2: REVENUE */}
      {activeTab === 'revenue' &&
        (!hasNumbers ? (
          renderLocked('Revenue')
        ) : (
          <div className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <MetricTile
                label="Monthly revenue"
                glossaryKey="revenue"
                value={formatCurrency(financials.monthlyRevenue, currency)}
                provenance={{ variant: provVariant }}
              />
              <MetricTile
                label="Customers per month"
                value={formatNumber(financials.estimatedMonthlyCustomers)}
                provenance={{ variant: provVariant }}
              />
              <MetricTile
                label="Average bill"
                glossaryKey="averageBill"
                value={formatCurrency(
                  financials.calculatedAvgTransactionValue ?? financials.reportedAvgTransactionValue,
                  currency,
                  'Add customer count'
                )}
                provenance={{ variant: financials.calculatedAvgTransactionValue ? calcVariant : provVariant }}
              />
            </div>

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
                <div className="h-[240px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={trendData}>
                      <CartesianGrid stroke="#E7E9EE" strokeDasharray="3 3" vertical={false} />
                      <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#575E6B' }} />
                      <YAxis
                        tick={{ fontSize: 12, fill: '#575E6B' }}
                        tickFormatter={(v) => formatCurrencyCompact(Number(v), currency)}
                        width={72}
                      />
                      <RechartsTooltip formatter={(v: unknown) => formatCurrency(Number(v), currency)} />
                      <Bar dataKey="revenue" name="Revenue" fill={CHART_SERIES[0]} radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <p className="text-[14px] text-[#575E6B]">Log a month to plot sales bars.</p>
              )}
            </ChartWrapper>

            {/* Quick revenue ledger entry */}
            <Card padding="md" className="space-y-4">
              <div className="space-y-1">
                <h2 className="text-[16px] font-semibold text-[#10131B]">Record a sales entry</h2>
                <p className="text-[12px] text-[#575E6B]">
                  Optional day-by-day or weekly sales entries (does not overwrite your monthly total).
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
            </Card>

            <DataTable
              emptyMessage="No individual sales entries recorded yet."
              rows={revenueLedger}
              rowKey={(r) => r.id}
              columns={[
                { key: 'date', header: 'Date', render: (r) => r.date },
                { key: 'notes', header: 'Note', render: (r) => r.notes || 'Sales' },
                { key: 'amount', header: 'Amount', align: 'right', render: (r) => formatCurrency(r.amount, currency) },
                {
                  key: 'del',
                  header: '',
                  align: 'right',
                  render: (r) => (
                    <button
                      type="button"
                      onClick={() => onDeleteLedgerEntry(r.id)}
                      aria-label="Delete entry"
                      className="text-[#575E6B] hover:text-[#B42318] cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" strokeWidth={1.75} />
                    </button>
                  ),
                },
              ]}
            />

            <NextTabFooter
              nextLabel="Expenses"
              hint="Break down where each ₹100 of sales goes."
              onNext={() => onChangeTab('expenses')}
            />
          </div>
        ))}

      {/* TAB 3: EXPENSES */}
      {activeTab === 'expenses' &&
        (!hasNumbers ? (
          renderLocked('Expenses')
        ) : (
          <div className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <MetricTile
                label="Expense ratio"
                glossaryKey="expenseRatio"
                value={formatPercent(financials.expenseRatioPct)}
                subtext="Of every ₹100 in sales"
                provenance={{ variant: calcVariant }}
              />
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
              <MetricTile
                label="Staff pay share"
                glossaryKey="payrollShare"
                value={formatPercent(financials.employeeCostToRevenuePct)}
                provenance={{ variant: calcVariant }}
              />
            </div>

            {(financials.monthlyRevenue ?? 0) > 0 && (
              <Card padding="md" className="space-y-2.5">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h2 className="type-card text-[#10131B]">
                    Cost and surplus split per {compositionUnitLabel}
                  </h2>
                  <span className="type-meta text-[#575E6B]">Fixed vs. variable vs. surplus</span>
                </div>
                <FinancialCompositionGraphic
                  revenue={financials.monthlyRevenue ?? 0}
                  fixedCosts={fixedCostTotal}
                  variableCosts={variableCostTotal}
                  surplus={surplusAmount}
                  unitLabel={compositionUnitLabel}
                  className="max-w-[680px]"
                />
              </Card>
            )}

            <ChartWrapper
              findingTitle={expenseFindingTitle}
              period="Current monthly baseline"
              source={profile.isDemo ? 'Sample data' : 'Entered by you'}
              provenanceVariant={provVariant}
            >
              {expenseBreakdown.length === 0 ? (
                <p className="text-[14px] text-[#575E6B]">
                  Enter rent, staff pay, marketing, and other costs below to see the breakdown chart.
                </p>
              ) : (
                <div className="h-[240px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={expenseBreakdown} layout="vertical" margin={{ left: 20, right: 20 }}>
                      <CartesianGrid stroke="#E7E9EE" strokeDasharray="3 3" horizontal={false} />
                      <XAxis
                        type="number"
                        tick={{ fontSize: 12, fill: '#575E6B' }}
                        tickFormatter={(v) => formatCurrencyCompact(Number(v), currency)}
                      />
                      <YAxis
                        type="category"
                        dataKey="name"
                        tick={{ fontSize: 12, fill: '#171B24' }}
                        width={110}
                      />
                      <RechartsTooltip formatter={(v: unknown) => formatCurrency(Number(v), currency)} />
                      <Bar dataKey="amount" name="Monthly amount" radius={[0, 4, 4, 0]}>
                        {expenseBreakdown.map((entry) => (
                          <Cell key={entry.name} fill={entry.color} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </ChartWrapper>

            <DataTable
              emptyMessage="No cost lines entered yet."
              rows={expenseBreakdown}
              rowKey={(r) => r.name}
              columns={[
                { key: 'name', header: 'Cost line', render: (r) => r.name },
                { key: 'type', header: 'Behaviour', render: (r) => r.type },
                { key: 'amount', header: 'Amount', align: 'right', render: (r) => formatCurrency(r.amount, currency) },
                {
                  key: 'share',
                  header: 'Share of sales',
                  align: 'right',
                  render: (r) => (r.shareOfSales !== null ? formatPercent(r.shareOfSales) : '—'),
                },
                { key: 'prov', header: 'Source', render: () => <Badge variant={provVariant} /> },
              ]}
            />

            {/* Quick inline expense breakdown editor */}
            <Card padding="md">
              <form onSubmit={handleSaveExpenseBreakdown} className="space-y-4">
                <h2 className="text-[16px] font-semibold text-[#10131B]">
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
            </Card>

            {/* Quick expense ledger entry */}
            <Card padding="md" className="space-y-4">
              <h2 className="text-[16px] font-semibold text-[#10131B]">Record an individual bill</h2>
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
            </Card>

            {expenseLedger.length > 0 && (
              <DataTable
                rows={expenseLedger}
                rowKey={(r) => r.id}
                columns={[
                  { key: 'date', header: 'Date', render: (r) => r.date },
                  { key: 'cat', header: 'Category', render: (r) => r.category },
                  { key: 'notes', header: 'Note', render: (r) => r.notes || '—' },
                  { key: 'amount', header: 'Amount', align: 'right', render: (r) => formatCurrency(r.amount, currency) },
                  {
                    key: 'del',
                    header: '',
                    align: 'right',
                    render: (r) => (
                      <button
                        type="button"
                        onClick={() => onDeleteLedgerEntry(r.id)}
                        aria-label="Delete bill"
                        className="text-[#575E6B] hover:text-[#B42318] cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" strokeWidth={1.75} />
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
        ))}

      {/* TAB 4: PROFITABILITY */}
      {activeTab === 'profitability' &&
        (!hasNumbers ? (
          renderLocked('Profitability')
        ) : (
          <div className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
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
                label="Revenue per staff"
                glossaryKey="revenuePerStaff"
                value={formatCurrency(financials.revenuePerEmployee, currency)}
                provenance={{ variant: calcVariant }}
              />
            </div>

            {intelligenceV2 && intelligenceV2.relationships.length > 0 && (
              <section className="space-y-3">
                <h2 className="ds-section-title text-[#10131B]">Cross-metric relationships</h2>
                <div className="space-y-3">
                  {intelligenceV2.relationships.map((rel) => (
                    <InsightCard
                      key={rel.id}
                      whatHappened={rel.patternTitle}
                      whyAndAction={`${rel.diagnosis} ${rel.caution}`}
                      badge={{ variant: calcVariant }}
                      details={
                        <div className="space-y-1 text-[14px] text-[#575E6B]">
                          <p>
                            <strong className="text-[#10131B]">Metrics compared:</strong> {rel.metricsCompared}
                          </p>
                          <p>
                            <strong className="text-[#10131B]">Basis:</strong> {rel.evidenceBasis}
                          </p>
                        </div>
                      }
                    />
                  ))}
                </div>
              </section>
            )}

            {/* Root-cause hypotheses */}
            {intelligenceV2 && intelligenceV2.hypotheses.length > 0 && (
              <section className="space-y-3">
                <div className="space-y-0.5">
                  <h2 className="ds-section-title text-[#10131B]">Possible reasons (ranked by evidence)</h2>
                  <p className="text-[12px] text-[#575E6B]">
                    Each hypothesis shows facts for, facts against, and what is still missing—not a
                    final verdict.
                  </p>
                </div>
                <div className="space-y-3">
                  {intelligenceV2.hypotheses.map((h) => (
                    <Card key={h.id} padding="md" className="space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h3 className="text-[16px] font-semibold text-[#10131B]">{h.issueTitle}</h3>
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
                      <p className="text-[14px] text-[#171B24]">{h.statement}</p>
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-3 border-t border-[#E7E9EE] text-[14px]">
                        <div>
                          <div className="ds-label text-[#067647]">Evidence for</div>
                          <ul className="mt-1 space-y-1 text-[#575E6B]">
                            {h.supportingEvidence.map((e) => (
                              <li key={e}>· {e}</li>
                            ))}
                          </ul>
                        </div>
                        <div>
                          <div className="ds-label text-[#8A4F0B]">Evidence against / limits</div>
                          <ul className="mt-1 space-y-1 text-[#575E6B]">
                            {h.contradictingEvidence.length > 0 ? (
                              h.contradictingEvidence.map((e) => <li key={e}>· {e}</li>)
                            ) : (
                              <li>· None recorded yet</li>
                            )}
                          </ul>
                        </div>
                        <div>
                          <div className="ds-label text-[#575E6B]">Missing data &amp; test</div>
                          <p className="mt-1 text-[#575E6B]">
                            {h.missingData[0] || 'Core fields present.'}
                          </p>
                          <p className="mt-1.5 text-[#171B24] font-medium">
                            Next check: {h.howToTest}
                          </p>
                        </div>
                      </div>
                    </Card>
                  ))}
                </div>
              </section>
            )}

            {/* Embedded What-If Simulator & Before/After (clearly labeled Estimate · Hypothetical) */}
            <section className="space-y-4 pt-4 border-t border-[#E7E9EE]">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="ds-section-title text-[#10131B]">What-if simulator</h2>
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
        ))}

      {/* TAB 5: HEALTH & SWOT */}
      {activeTab === 'health-swot' && (
        <div className="space-y-6">
          <ChartWrapper
            findingTitle={`Overall health score is ${healthScore.overallScore} / 100 (${healthScore.bandLabel})`}
            period={`${healthScore.dataCompletenessPct}% of fields filled · ${healthScore.confidenceLevel} confidence`}
            source={profile.isDemo ? 'Sample data' : 'Calculated from fixed weights'}
            provenanceVariant={calcVariant}
            footnote={healthScore.methodologyNote}
          >
            <div className="h-[220px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={healthScore.components.map((c) => ({
                    area: c.label,
                    earned: c.score ?? 0,
                    max: c.maxScore,
                  }))}
                >
                  <CartesianGrid stroke="#E7E9EE" strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="area" tick={{ fontSize: 12, fill: '#171B24' }} />
                  <YAxis tick={{ fontSize: 12, fill: '#575E6B' }} />
                  <RechartsTooltip />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Bar dataKey="max" name="Max points" fill="#E7E9EE" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="earned" name="Earned" fill={CHART_SERIES[1]} radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </ChartWrapper>

          <DataTable
            caption="Exact health score weights and inputs"
            rows={healthScore.components}
            rowKey={(r) => r.key}
            columns={[
              { key: 'label', header: 'Area', render: (r) => <span className="font-semibold">{r.label}</span> },
              { key: 'weight', header: 'Weight', align: 'right', render: (r) => `${r.weightPct}%` },
              {
                key: 'score',
                header: 'Score',
                align: 'right',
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

          <div className="pt-4 border-t border-[#E7E9EE]">
            <Suspense fallback={<Skeleton className="h-64 w-full" />}>
              <SwotPage profile={profile} swot={analysis.swot} />
            </Suspense>
          </div>

          <NextTabFooter
            nextLabel="Reports"
            hint="Preview, print, or download a clean PDF summary for your shop."
            onNext={() => onChangeTab('reports')}
          />
        </div>
      )}

      {/* TAB 6: REPORTS — Instrument Serif cover title allowed here */}
      {activeTab === 'reports' && (
        <div className="space-y-6">
          <article className="rounded-[12px] border border-[#E7E9EE] bg-white overflow-hidden">
            <header className="ds-stage-midnight px-6 py-7 sm:px-8 sm:py-9 text-white grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
              <div className="md:col-span-8 space-y-4">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="type-annotation text-[#5EEAD4]">Business brief</span>
                  {profile.isDemo && (
                    <span className="px-2 py-0.5 rounded-[6px] border border-white/20 bg-white/10 text-[11.5px] font-medium text-white">
                      Sample data
                    </span>
                  )}
                  <span className="text-[12px] text-[#C5CBD6]">
                    Generated {formatShortDate(analysis.generatedAt)}
                  </span>
                </div>
                <div className="flex items-start gap-4">
                  <ReportPublicationSeal className="w-12 h-12 sm:w-14 sm:h-14 shrink-0 mt-1" />
                  <div className="space-y-1.5 min-w-0">
                    <h2 className="type-report text-white">{profile.businessName}</h2>
                    <p className="text-[13.5px] text-[#C5CBD6]">
                      {profile.category} · {profile.location || 'Location not set'} · Health score{' '}
                      {healthScore.overallScore}/100 ({healthScore.confidenceLevel} confidence)
                    </p>
                  </div>
                </div>
              </div>
              <div className="md:col-span-4 hidden sm:block">
                <ReportCoverGraphic className="max-w-[240px] ml-auto opacity-95" />
              </div>
            </header>
            <div className="px-6 py-6 sm:px-8 space-y-2 text-[14px] leading-[1.6] text-[#171B24]">
              <div className="type-annotation text-[#575E6B]">Five-line summary</div>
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
        </div>
      )}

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
          <Input
            label="Month label"
            required
            placeholder="e.g. Dec 2026"
            value={mLabel}
            onChange={(e) => setMLabel(e.target.value)}
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <CurrencyField
              label="Total revenue"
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
