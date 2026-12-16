import React, { useState } from 'react';
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Plus, Trash2, TrendingUp, Upload } from 'lucide-react';
import { AnalysisResult, BusinessProfile, MonthlyKpiRecord } from '../types/business';
import {
  formatCurrency,
  formatCurrencyCompact,
  formatNumber,
  formatPercent,
  getCurrencySymbol,
  safeNumber,
} from '../utils/formatters';

interface KpiTrackingPageProps {
  profile: BusinessProfile;
  analysis: AnalysisResult;
  onUpdateKpiHistory: (history: MonthlyKpiRecord[]) => void;
}

function parseCsvRows(raw: string): string[][] {
  return raw
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean)
    .map((line) => {
      const cells: string[] = [];
      let cur = '';
      let inQuotes = false;
      for (let i = 0; i < line.length; i++) {
        const ch = line[i];
        if (ch === '"') inQuotes = !inQuotes;
        else if (ch === ',' && !inQuotes) {
          cells.push(cur.trim());
          cur = '';
        } else cur += ch;
      }
      cells.push(cur.trim());
      return cells;
    });
}

export const KpiTrackingPage: React.FC<KpiTrackingPageProps> = ({
  profile,
  analysis,
  onUpdateKpiHistory,
}) => {
  const { financials } = analysis;
  const currency = profile.currencyCode ?? 'INR';
  const symbol = getCurrencySymbol(currency).trim();
  const history = profile.kpiHistory ?? [];

  const [monthLabel, setMonthLabel] = useState('Dec 2026');
  const [rev, setRev] = useState<number | null>(financials.monthlyRevenue);
  const [exp, setExp] = useState<number | null>(financials.monthlyOperatingExpenses);
  const [customers, setCustomers] = useState<number | null>(profile.estimatedMonthlyCustomers);
  const [mktSpend, setMktSpend] = useState<number | null>(profile.monthlyMarketingBudget);
  const [retentionPct, setRetentionPct] = useState<number | null>(null);
  const [error, setError] = useState('');

  // CSV KPI Upload Preview
  const [csvPreview, setCsvPreview] = useState<{
    headers: string[];
    rows: string[][];
    monthCol: number;
    revCol: number;
    expCol: number;
    custCol: number;
    mktCol: number;
    retCol: number;
  } | null>(null);
  const [csvMsg, setCsvMsg] = useState<string | null>(null);

  const handleLogMonth = (e: React.FormEvent) => {
    e.preventDefault();
    if (!monthLabel.trim()) {
      setError('Enter a month label (e.g., Dec 2026).');
      return;
    }
    if (rev === null || exp === null) {
      setError('Monthly revenue and operating expenses are required to log a record.');
      return;
    }
    setError('');
    const record: MonthlyKpiRecord = {
      id: `kpi-${Date.now()}`,
      monthLabel: monthLabel.trim(),
      revenue: rev,
      expenses: exp,
      customers,
      marketingSpend: mktSpend,
      retentionRatePct: retentionPct,
    };
    onUpdateKpiHistory([...history, record]);
  };

  const handleDeleteRecord = (id: string) => {
    onUpdateKpiHistory(history.filter((r) => r.id !== id));
  };

  const handleCsvSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setCsvMsg(null);
    const reader = new FileReader();
    reader.onload = () => {
      const parsed = parseCsvRows(String(reader.result || ''));
      if (parsed.length < 2) {
        setCsvMsg('CSV needs a header row and at least 1 monthly KPI row.');
        return;
      }
      const headers = parsed[0];
      const lower = headers.map((h) => h.toLowerCase());
      setCsvPreview({
        headers,
        rows: parsed.slice(1, 61),
        monthCol: Math.max(0, lower.findIndex((h) => h.includes('month') || h.includes('date') || h.includes('period'))),
        revCol: Math.max(0, lower.findIndex((h) => h.includes('rev') || h.includes('sale'))),
        expCol: Math.max(0, lower.findIndex((h) => h.includes('exp') || h.includes('cost'))),
        custCol: lower.findIndex((h) => h.includes('cust') || h.includes('client') || h.includes('order')),
        mktCol: lower.findIndex((h) => h.includes('mkt') || h.includes('market') || h.includes('ad')),
        retCol: lower.findIndex((h) => h.includes('ret') || h.includes('repeat')),
      });
    };
    reader.readAsText(file);
  };

  const handleConfirmCsvImport = () => {
    if (!csvPreview) return;
    const imported: MonthlyKpiRecord[] = [];
    csvPreview.rows.forEach((row, idx) => {
      const label = (row[csvPreview.monthCol] || '').trim();
      const revenueVal = Number((row[csvPreview.revCol] || '').replace(/[^0-9.-]/g, ''));
      const expenseVal = Number((row[csvPreview.expCol] || '').replace(/[^0-9.-]/g, ''));
      if (!label || !Number.isFinite(revenueVal) || !Number.isFinite(expenseVal)) return;

      const custVal =
        csvPreview.custCol >= 0
          ? Number((row[csvPreview.custCol] || '').replace(/[^0-9.-]/g, ''))
          : NaN;
      const mktVal =
        csvPreview.mktCol >= 0
          ? Number((row[csvPreview.mktCol] || '').replace(/[^0-9.-]/g, ''))
          : NaN;
      const retVal =
        csvPreview.retCol >= 0
          ? Number((row[csvPreview.retCol] || '').replace(/[^0-9.-]/g, ''))
          : NaN;

      imported.push({
        id: `kpi-csv-${Date.now()}-${idx}`,
        monthLabel: label.slice(0, 40),
        revenue: Math.max(0, Math.round(revenueVal)),
        expenses: Math.max(0, Math.round(expenseVal)),
        customers: Number.isFinite(custVal) && custVal >= 0 ? Math.round(custVal) : null,
        marketingSpend: Number.isFinite(mktVal) && mktVal >= 0 ? Math.round(mktVal) : null,
        retentionRatePct:
          Number.isFinite(retVal) && retVal >= 0 && retVal <= 100 ? Number(retVal.toFixed(1)) : null,
      });
    });

    if (imported.length === 0) {
      setCsvMsg('No valid month/revenue/expense rows found under selected column mapping.');
      return;
    }
    onUpdateKpiHistory([...history, ...imported]);
    setCsvPreview(null);
    setCsvMsg(`Imported ${imported.length} monthly KPI record(s).`);
  };

  const latest = history[history.length - 1] ?? null;
  const previous = history.length >= 2 ? history[history.length - 2] : null;

  const currentRev = latest?.revenue ?? financials.monthlyRevenue;
  const currentExp = latest?.expenses ?? financials.monthlyOperatingExpenses;
  const currentCust = latest?.customers ?? financials.estimatedMonthlyCustomers;
  const currentMkt = latest?.marketingSpend ?? financials.monthlyMarketingBudget;

  const currentMargin =
    currentRev !== null && currentRev > 0 && currentExp !== null
      ? ((currentRev - currentExp) / currentRev) * 100
      : null;

  const currentAtv =
    currentRev !== null && currentRev > 0 && currentCust !== null && currentCust > 0
      ? currentRev / currentCust
      : financials.calculatedAvgTransactionValue;

  const cacEstimate =
    currentMkt !== null && currentCust !== null && currentCust > 0
      ? currentMkt / currentCust
      : null;

  const chartData = history.map((h) => ({
    month: h.monthLabel,
    Revenue: h.revenue,
    Expenses: h.expenses,
    Surplus: h.revenue - h.expenses,
  }));

  const mktTrendData = history
    .filter((h) => h.marketingSpend !== null)
    .map((h) => ({
      month: h.monthLabel,
      MarketingSpend: h.marketingSpend ?? 0,
      RetentionPct: h.retentionRatePct ?? null,
    }));

  const inputClass =
    'w-full rounded-[10px] border border-[#E7E9EE] bg-white px-3 py-2 text-sm font-mono-num text-[#171B24] focus:outline-none focus:ring-2 focus:ring-[#13B8A6]/40 focus:border-[#13B8A6]';

  return (
    <div className="space-y-6">
      <div className="bg-white border border-[#E7E9EE] rounded-[16px] elevation-1 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="text-xs font-medium text-[#0F766E]">
            Performance Monitoring ({currency}) · {profile.businessName}
          </div>
          <h2 className="mt-1 font-display font-bold text-2xl text-[#10131B]">
            KPI Tracking Dashboard
          </h2>
          <p className="mt-1 text-sm text-[#727987] max-w-3xl">
            Track actual monthly results manually or import historical CSV records to measure
            progress against targets. LocalBiz AI never fabricates historical trends.
          </p>
        </div>

        <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[10px] border border-[#E7E9EE] bg-white hover:bg-slate-50 text-xs font-semibold text-[#10131B] cursor-pointer shrink-0">
          <Upload className="w-3.5 h-3.5 text-[#0F766E]" />
          <span>Import KPI CSV</span>
          <input type="file" accept=".csv,text/csv" onChange={handleCsvSelect} className="hidden" />
        </label>
      </div>

      {csvMsg && (
        <div className="rounded-[10px] bg-[#13B8A6]/10 border border-[#13B8A6]/40 px-4 py-2.5 text-xs text-[#0F766E]">
          {csvMsg}
        </div>
      )}

      {csvPreview && (
        <div className="bg-white border border-[#13B8A6] rounded-[16px] p-5 space-y-3 text-xs">
          <div className="flex items-center justify-between">
            <span className="font-bold text-[#10131B]">
              Preview KPI CSV Columns ({csvPreview.rows.length} rows)
            </span>
            <button
              type="button"
              onClick={() => setCsvPreview(null)}
              className="text-[#727987] hover:text-[#10131B] cursor-pointer"
            >
              Cancel
            </button>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-6 gap-2">
            {[
              { label: 'Month Label *', key: 'monthCol' as const, val: csvPreview.monthCol },
              { label: 'Revenue *', key: 'revCol' as const, val: csvPreview.revCol },
              { label: 'Expenses *', key: 'expCol' as const, val: csvPreview.expCol },
              { label: 'Customers', key: 'custCol' as const, val: csvPreview.custCol, opt: true },
              { label: 'Marketing', key: 'mktCol' as const, val: csvPreview.mktCol, opt: true },
              { label: 'Retention %', key: 'retCol' as const, val: csvPreview.retCol, opt: true },
            ].map((c) => (
              <div key={c.key}>
                <label className="block text-[10px] font-semibold text-[#727987] mb-1">
                  {c.label}
                </label>
                <select
                  value={c.val}
                  onChange={(e) =>
                    setCsvPreview((prev) =>
                      prev ? { ...prev, [c.key]: Number(e.target.value) } : null
                    )
                  }
                  className="w-full rounded border border-[#E7E9EE] bg-white px-2 py-1"
                >
                  {c.opt && <option value={-1}>Skip</option>}
                  {csvPreview.headers.map((h, i) => (
                    <option key={i} value={i}>
                      {h || `Col ${i + 1}`}
                    </option>
                  ))}
                </select>
              </div>
            ))}
          </div>
          <div className="flex justify-end">
            <button
              type="button"
              onClick={handleConfirmCsvImport}
              className="px-4 py-2 rounded-[10px] bg-[#10131B] text-white font-semibold cursor-pointer"
            >
              Confirm &amp; Import KPI History
            </button>
          </div>
        </div>
      )}

      {/* Live KPI Summary Cards (Previous vs Current vs Target) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <div className="bg-white border border-[#E7E9EE] rounded-[16px] elevation-1 p-5">
          <div className="text-xs text-[#727987]">Monthly Revenue</div>
          <div className="mt-1 font-mono-num text-2xl font-bold text-[#10131B]">
            {formatCurrency(currentRev, currency)}
          </div>
          <div className="mt-1.5 text-xs text-[#727987] font-mono-num">
            Prev: {previous ? formatCurrency(previous.revenue, currency) : 'Insufficient data'} ·
            Target: {formatCurrency(financials.monthlyRevenueTarget, currency)}
          </div>
        </div>

        <div className="bg-white border border-[#E7E9EE] rounded-[16px] elevation-1 p-5">
          <div className="text-xs text-[#727987]">Operating Margin</div>
          <div className="mt-1 font-mono-num text-2xl font-bold text-[#10131B]">
            {formatPercent(currentMargin)}
          </div>
          <div className="mt-1.5 text-xs text-[#727987] font-mono-num">
            Prev:{' '}
            {previous && previous.revenue > 0
              ? formatPercent(((previous.revenue - previous.expenses) / previous.revenue) * 100)
              : 'Insufficient data'}
          </div>
        </div>

        <div className="bg-white border border-[#E7E9EE] rounded-[16px] elevation-1 p-5">
          <div className="text-xs text-[#727987]">Monthly Customers &amp; Avg Ticket</div>
          <div className="mt-1 font-mono-num text-2xl font-bold text-[#10131B]">
            {formatNumber(currentCust, 'Insufficient data')}
          </div>
          <div className="mt-1.5 text-xs text-[#727987] font-mono-num">
            Avg Ticket: {formatCurrency(currentAtv, currency)}
          </div>
        </div>

        <div className="bg-white border border-[#E7E9EE] rounded-[16px] elevation-1 p-5">
          <div className="text-xs text-[#727987]">Marketing Spend</div>
          <div className="mt-1 font-mono-num text-xl font-bold text-[#10131B]">
            {formatCurrency(currentMkt, currency, 'Insufficient data')}
          </div>
          <div className="mt-1 text-xs text-[#727987] font-mono-num">
            Ratio: {formatPercent(financials.marketingBudgetRatioPct)} of revenue
          </div>
        </div>

        <div className="bg-white border border-[#E7E9EE] rounded-[16px] elevation-1 p-5">
          <div className="text-xs text-[#727987]">Customer Retention Rate</div>
          <div className="mt-1 font-mono-num text-xl font-bold text-[#10131B]">
            {latest?.retentionRatePct !== null && latest?.retentionRatePct !== undefined
              ? formatPercent(latest.retentionRatePct)
              : 'Insufficient data'}
          </div>
          <div className="mt-1 text-xs text-[#727987]">
            Log monthly repeat-buyer % below to track retention
          </div>
        </div>

        <div className="bg-white border border-[#E7E9EE] rounded-[16px] elevation-1 p-5">
          <div className="text-xs text-[#727987]">Marketing Spend per Customer</div>
          <div className="mt-1 font-mono-num text-xl font-bold text-[#10131B]">
            {cacEstimate !== null ? formatCurrency(cacEstimate, currency) : 'Insufficient data'}
          </div>
          <div className="mt-1 text-xs text-[#727987]">
            Calculated as Marketing Spend ÷ Monthly Customers
          </div>
        </div>
      </div>

      {/* Historical KPI Trend Chart (ONLY when 2+ real logged records exist) */}
      <section className="bg-white border border-[#E7E9EE] rounded-[16px] elevation-1 p-6 space-y-2">
        <div className="flex items-center gap-2 text-base font-bold text-[#10131B]">
          <TrendingUp className="w-4 h-4 text-[#0F766E]" />
          <h3 className="font-display">Logged Monthly KPI Trend</h3>
        </div>
        {history.length < 2 ? (
          <div className="mt-4 py-10 px-4 text-center bg-[#F5F6F8] border border-[#E7E9EE] rounded-[10px]">
            <p className="text-sm font-medium text-[#10131B]">
              {history.length === 0
                ? 'No monthly KPI history logged yet'
                : '1 month logged — add at least 1 more month to plot a real trend line'}
            </p>
            <p className="mt-1 text-xs text-[#727987]">
              Use the form below or Import KPI CSV to record actual monthly performance without
              fabricated placeholder charts.
            </p>
          </div>
        ) : (
          <>
            <div className="h-72 mt-4">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E7E9EE" />
                  <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#727987' }} />
                  <YAxis
                    tickFormatter={(v) => formatCurrencyCompact(Number(v), currency)}
                    tick={{ fontSize: 11, fill: '#727987' }}
                  />
                  <Tooltip formatter={(val: unknown) => formatCurrency(Number(val), currency)} />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Line type="monotone" dataKey="Revenue" stroke="#10131B" strokeWidth={2.5} />
                  <Line type="monotone" dataKey="Expenses" stroke="#8E96A4" strokeWidth={2} />
                  <Line type="monotone" dataKey="Surplus" stroke="#13B8A6" strokeWidth={2.5} />
                </LineChart>
              </ResponsiveContainer>
            </div>
            <p className="text-[11px] text-[#727987]">
              Metric: Revenue, Operating Expenses &amp; Surplus ({currency}) · Period: {history.length}{' '}
              logged month(s) · Source: User-Logged KPI Records · Interpretation: Tracks actual
              post-action surplus changes · Limitations: Unaudited owner-entered monthly totals.
            </p>
          </>
        )}
      </section>

      {/* Conditional Marketing Spend Trend Chart */}
      {mktTrendData.length >= 2 && (
        <section className="bg-white border border-[#E7E9EE] rounded-[16px] elevation-1 p-6 space-y-2">
          <h3 className="font-display font-bold text-base text-[#10131B]">
            Marketing Spend History ({currency})
          </h3>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={mktTrendData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E7E9EE" />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#727987' }} />
                <YAxis
                  tickFormatter={(v) => formatCurrencyCompact(Number(v), currency)}
                  tick={{ fontSize: 11, fill: '#727987' }}
                />
                <Tooltip formatter={(val: unknown) => formatCurrency(Number(val), currency)} />
                <Line
                  type="monotone"
                  dataKey="MarketingSpend"
                  name="Marketing Spend"
                  stroke="#0F766E"
                  strokeWidth={2.5}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
          <p className="text-[11px] text-[#727987]">
            Metric: Monthly Marketing Outlay ({currency}) · Period: {mktTrendData.length} logged
            month(s) · Source: Owner KPI Entries · Interpretation: Compare ad outlays against
            subsequent revenue · Limitations: Does not attribute channel-level ROAS without POS UTM tracking.
          </p>
        </section>
      )}

      {/* Manual Monthly Entry Form */}
      <form
        onSubmit={handleLogMonth}
        className="bg-white border border-[#E7E9EE] rounded-[16px] elevation-1 p-6 space-y-4"
      >
        <h3 className="font-display font-bold text-base text-[#10131B]">
          Log Actual Monthly Results
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-medium text-[#171B24] mb-1">Month Label *</label>
            <input
              type="text"
              value={monthLabel}
              onChange={(e) => setMonthLabel(e.target.value)}
              placeholder="e.g., Dec 2026"
              className="w-full rounded-[10px] border border-[#E7E9EE] bg-white px-3 py-2 text-sm text-[#171B24] focus:outline-none focus:ring-2 focus:ring-[#13B8A6]/40"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#171B24] mb-1">
              Actual Revenue ({symbol}) *
            </label>
            <input
              type="number"
              min={0}
              value={rev ?? ''}
              onChange={(e) => setRev(safeNumber(e.target.value))}
              className={inputClass}
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#171B24] mb-1">
              Actual Expenses ({symbol}) *
            </label>
            <input
              type="number"
              min={0}
              value={exp ?? ''}
              onChange={(e) => setExp(safeNumber(e.target.value))}
              className={inputClass}
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#171B24] mb-1">
              Monthly Customers
            </label>
            <input
              type="number"
              min={0}
              value={customers ?? ''}
              onChange={(e) => setCustomers(safeNumber(e.target.value))}
              className={inputClass}
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#171B24] mb-1">
              Marketing Spend ({symbol})
            </label>
            <input
              type="number"
              min={0}
              value={mktSpend ?? ''}
              onChange={(e) => setMktSpend(safeNumber(e.target.value))}
              className={inputClass}
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#171B24] mb-1">
              Repeat Retention Rate (%)
            </label>
            <input
              type="number"
              min={0}
              max={100}
              value={retentionPct ?? ''}
              onChange={(e) => setRetentionPct(safeNumber(e.target.value))}
              placeholder="e.g., 28"
              className={inputClass}
            />
          </div>
        </div>
        {error && <p className="text-xs text-red-600">{error}</p>}
        <div className="flex justify-end">
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#10131B] hover:bg-[#18243A] rounded-[10px] cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Save Monthly KPI Record</span>
          </button>
        </div>
      </form>

      {/* Logged History Table */}
      {history.length > 0 && (
        <div className="bg-white border border-[#E7E9EE] rounded-[16px] elevation-1 overflow-hidden">
          <div className="px-6 py-4 border-b border-[#E7E9EE]">
            <h3 className="font-display font-bold text-base text-[#10131B]">
              Logged Monthly History
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-[#F5F6F8] border-b border-[#E7E9EE] text-xs font-semibold text-[#727987]">
                  <th className="py-3 px-4">Month</th>
                  <th className="py-3 px-4 text-right">Revenue</th>
                  <th className="py-3 px-4 text-right">Expenses</th>
                  <th className="py-3 px-4 text-right">Surplus</th>
                  <th className="py-3 px-4 text-right">Customers</th>
                  <th className="py-3 px-4 text-right">Retention %</th>
                  <th className="py-3 px-4 text-right">Remove</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E7E9EE]">
                {history.map((row) => (
                  <tr key={row.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4 font-medium text-[#10131B]">{row.monthLabel}</td>
                    <td className="py-3 px-4 text-right font-mono-num">
                      {formatCurrency(row.revenue, currency)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono-num">
                      {formatCurrency(row.expenses, currency)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono-num font-semibold text-emerald-700">
                      {formatCurrency(row.revenue - row.expenses, currency)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono-num">
                      {formatNumber(row.customers, '—')}
                    </td>
                    <td className="py-3 px-4 text-right font-mono-num">
                      {row.retentionRatePct !== null ? `${row.retentionRatePct}%` : '—'}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => handleDeleteRecord(row.id)}
                        className="p-1 text-slate-400 hover:text-red-600 cursor-pointer"
                        aria-label="Delete KPI record"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

