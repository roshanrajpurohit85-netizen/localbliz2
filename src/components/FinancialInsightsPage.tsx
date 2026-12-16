import React, { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AlertTriangle,
  CheckCircle2,
  Edit3,
  Info,
  Plus,
  RotateCcw,
  Trash2,
  Upload,
  XCircle,
} from 'lucide-react';
import {
  AnalysisResult,
  BusinessProfile,
  FinancialLedgerEntry,
} from '../types/business';
import {
  formatCurrency,
  formatCurrencyCompact,
  formatPercent,
  getCurrencySymbol,
} from '../utils/formatters';
import {
  FinancialCompositionGraphic,
  FinancialTrajectoryCrest,
} from './graphics/LocalBizVisuals';

interface FinancialInsightsPageProps {
  profile: BusinessProfile;
  analysis: AnalysisResult;
  onEditFinancials: () => void;
  ledgerEntries?: FinancialLedgerEntry[];
  onUpsertLedgerEntry?: (entry: FinancialLedgerEntry) => void;
  onAddLedgerBatch?: (entries: FinancialLedgerEntry[]) => void;
  onDeleteLedgerEntry?: (entryId: string) => void;
  onApplyLedgerTotals?: (totals: {
    monthlyRevenue: number | null;
    monthlyOperatingExpenses: number | null;
    monthlyRent: number | null;
    employeeExpenses: number | null;
    monthlyMarketingBudget: number | null;
    otherOperatingCosts: number | null;
  }) => void;
}

const CHART_COLORS = ['#10131B', '#13B8A6', '#3B82F6', '#F59E0B', '#727987'];

const LEDGER_CATEGORIES: FinancialLedgerEntry['category'][] = [
  'Sales',
  'Rent',
  'Payroll',
  'Marketing',
  'Inventory / COGS',
  'Utilities & Other',
];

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

function mapCategoryGuess(raw: string): {
  entryType: 'revenue' | 'expense';
  category: FinancialLedgerEntry['category'];
  costBehavior: 'Fixed' | 'Variable';
} {
  const s = raw.toLowerCase();
  if (/sale|rev|income|order|receipt|billing/.test(s)) {
    return { entryType: 'revenue', category: 'Sales', costBehavior: 'Variable' };
  }
  if (/rent|lease|property/.test(s)) {
    return { entryType: 'expense', category: 'Rent', costBehavior: 'Fixed' };
  }
  if (/salary|payroll|wage|staff/.test(s)) {
    return { entryType: 'expense', category: 'Payroll', costBehavior: 'Fixed' };
  }
  if (/ad|mkt|marketing|promo|meta|google/.test(s)) {
    return { entryType: 'expense', category: 'Marketing', costBehavior: 'Variable' };
  }
  if (/stock|cogs|inventory|purchase|raw|fabric|supply/.test(s)) {
    return { entryType: 'expense', category: 'Inventory / COGS', costBehavior: 'Variable' };
  }
  return { entryType: 'expense', category: 'Utilities & Other', costBehavior: 'Variable' };
}

export const FinancialInsightsPage: React.FC<FinancialInsightsPageProps> = ({
  profile,
  analysis,
  onEditFinancials,
  ledgerEntries = [],
  onUpsertLedgerEntry,
  onAddLedgerBatch,
  onDeleteLedgerEntry,
  onApplyLedgerTotals,
}) => {
  const { financials, financialAlerts } = analysis;
  const currency = profile.currencyCode ?? 'INR';
  const symbol = getCurrencySymbol(currency);

  const [revDeltaPct, setRevDeltaPct] = useState(0);
  const [expDeltaPct, setExpDeltaPct] = useState(0);

  // Itemized Ledger Add / Edit State
  const [editingEntryId, setEditingEntryId] = useState<string | null>(null);
  const [entryDate, setEntryDate] = useState(new Date().toISOString().slice(0, 10));
  const [entryType, setEntryType] = useState<'revenue' | 'expense'>('expense');
  const [entryCategory, setEntryCategory] =
    useState<FinancialLedgerEntry['category']>('Inventory / COGS');
  const [entryBehavior, setEntryBehavior] = useState<'Fixed' | 'Variable'>('Variable');
  const [entryAmount, setEntryAmount] = useState('');
  const [entryNotes, setEntryNotes] = useState('');

  // CSV Import Preview State
  const [csvPreview, setCsvPreview] = useState<{
    headers: string[];
    rows: string[][];
    dateCol: number;
    typeCol: number;
    categoryCol: number;
    amountCol: number;
    notesCol: number;
  } | null>(null);
  const [csvStatus, setCsvStatus] = useState<string | null>(null);

  const simulated = useMemo(() => {
    const baseRev = financials.monthlyRevenue ?? 0;
    const baseExp = financials.monthlyOperatingExpenses ?? 0;
    const simRev = Math.round(baseRev * (1 + revDeltaPct / 100));
    const simExp = Math.round(baseExp * (1 + expDeltaPct / 100));
    const simSurplus = simRev - simExp;
    const simMargin = simRev > 0 ? (simSurplus / simRev) * 100 : null;
    return { simRev, simExp, simSurplus, simMargin };
  }, [financials, revDeltaPct, expDeltaPct]);

  const revVsExpData = useMemo(() => {
    if (!financials.hasCoreFinancials) return [];
    return [
      {
        name: 'Current Baseline',
        Revenue: financials.monthlyRevenue ?? 0,
        Expenses: financials.monthlyOperatingExpenses ?? 0,
        Surplus: Math.max(0, financials.grossOperatingSurplus ?? 0),
      },
      {
        name: 'Adjusted Scenario',
        Revenue: simulated.simRev,
        Expenses: simulated.simExp,
        Surplus: Math.max(0, simulated.simSurplus),
      },
    ];
  }, [financials, simulated]);

  const expenseBreakdownData = useMemo(() => {
    const rows: Array<{ name: string; value: number }> = [];
    if (financials.monthlyRent && financials.monthlyRent > 0) {
      rows.push({ name: 'Rent', value: financials.monthlyRent });
    }
    if (financials.employeeExpenses && financials.employeeExpenses > 0) {
      rows.push({ name: 'Employee Payroll', value: financials.employeeExpenses });
    }
    if (financials.monthlyMarketingBudget && financials.monthlyMarketingBudget > 0) {
      rows.push({ name: 'Marketing', value: financials.monthlyMarketingBudget });
    }
    if (financials.otherOperatingCosts && financials.otherOperatingCosts > 0) {
      rows.push({ name: 'Other Costs', value: financials.otherOperatingCosts });
    }
    if (financials.unallocatedOperatingCost > 0) {
      rows.push({ name: 'Unallocated Ops', value: financials.unallocatedOperatingCost });
    }
    return rows;
  }, [financials]);

  const breakEvenChartData = useMemo(() => {
    if (
      financials.estimatedFixedCosts === null ||
      financials.estimatedVariableCosts === null ||
      !financials.monthlyRevenue ||
      financials.monthlyRevenue <= 0
    ) {
      return [];
    }
    const fixed = financials.estimatedFixedCosts;
    const varRatio = financials.estimatedVariableCosts / financials.monthlyRevenue;
    const maxScale = Math.max(
      financials.monthlyRevenue * 1.4,
      (financials.estimatedBreakEvenRevenue ?? financials.monthlyRevenue) * 1.3
    );
    const steps = [0, 0.25, 0.5, 0.75, 1, 1.25];
    return steps.map((f) => {
      const sales = Math.round(maxScale * (f / 1.25));
      const totalCost = Math.round(fixed + sales * varRatio);
      return {
        label: formatCurrencyCompact(sales, currency),
        Sales: sales,
        TotalCost: totalCost,
      };
    });
  }, [financials, currency]);

  const ratioChartData = useMemo(() => {
    if (!financials.hasCoreFinancials) return [];
    const rows = [
      { name: 'Operating Margin', Value: Number((financials.operatingMarginPct ?? 0).toFixed(1)) },
      { name: 'Expense Ratio', Value: Number((financials.expenseRatioPct ?? 0).toFixed(1)) },
    ];
    if (financials.rentToRevenuePct !== null) {
      rows.push({ name: 'Rent / Revenue', Value: Number(financials.rentToRevenuePct.toFixed(1)) });
    }
    if (financials.employeeCostToRevenuePct !== null) {
      rows.push({
        name: 'Payroll / Revenue',
        Value: Number(financials.employeeCostToRevenuePct.toFixed(1)),
      });
    }
    if (financials.marketingBudgetRatioPct !== null) {
      rows.push({
        name: 'Marketing / Revenue',
        Value: Number(financials.marketingBudgetRatioPct.toFixed(1)),
      });
    }
    return rows;
  }, [financials]);

  // Ledger Summaries (Revenue vs Expense Breakdown by Month Count)
  const ledgerSummary = useMemo(() => {
    const revTotal = ledgerEntries
      .filter((e) => e.entryType === 'revenue')
      .reduce((s, e) => s + e.amount, 0);
    const expTotal = ledgerEntries
      .filter((e) => e.entryType === 'expense')
      .reduce((s, e) => s + e.amount, 0);
    const rentTotal = ledgerEntries
      .filter((e) => e.entryType === 'expense' && e.category === 'Rent')
      .reduce((s, e) => s + e.amount, 0);
    const payrollTotal = ledgerEntries
      .filter((e) => e.entryType === 'expense' && e.category === 'Payroll')
      .reduce((s, e) => s + e.amount, 0);
    const mktTotal = ledgerEntries
      .filter((e) => e.entryType === 'expense' && e.category === 'Marketing')
      .reduce((s, e) => s + e.amount, 0);
    const otherTotal = Math.max(0, expTotal - rentTotal - payrollTotal - mktTotal);
    const uniqueMonths = Math.max(
      1,
      new Set(ledgerEntries.map((e) => e.monthLabel || e.date.slice(0, 7))).size
    );
    return {
      revTotal,
      expTotal,
      uniqueMonths,
      avgRev: revTotal > 0 ? Math.round(revTotal / uniqueMonths) : null,
      avgExp: expTotal > 0 ? Math.round(expTotal / uniqueMonths) : null,
      avgRent: rentTotal > 0 ? Math.round(rentTotal / uniqueMonths) : null,
      avgPayroll: payrollTotal > 0 ? Math.round(payrollTotal / uniqueMonths) : null,
      avgMkt: mktTotal > 0 ? Math.round(mktTotal / uniqueMonths) : null,
      avgOther: otherTotal > 0 ? Math.round(otherTotal / uniqueMonths) : null,
    };
  }, [ledgerEntries]);

  const handleSaveLedgerEntry = (e: React.FormEvent) => {
    e.preventDefault();
    if (!onUpsertLedgerEntry) return;
    const num = Number(entryAmount);
    if (!Number.isFinite(num) || num <= 0) return;

    const d = entryDate || new Date().toISOString().slice(0, 10);
    const monthLabel = d.slice(0, 7);
    onUpsertLedgerEntry({
      id: editingEntryId || `led-${Date.now()}`,
      businessId: profile.id,
      date: d,
      monthLabel,
      entryType,
      category: entryType === 'revenue' ? 'Sales' : entryCategory,
      costBehavior: entryType === 'revenue' ? 'Variable' : entryBehavior,
      amount: Math.round(num),
      notes: entryNotes.trim(),
      source: 'manual',
      updatedAt: new Date().toISOString(),
    });
    setEditingEntryId(null);
    setEntryAmount('');
    setEntryNotes('');
  };

  const handleCsvFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setCsvStatus(null);
    const reader = new FileReader();
    reader.onload = () => {
      const parsed = parseCsvRows(String(reader.result || ''));
      if (parsed.length < 2) {
        setCsvStatus('CSV needs a header row and at least 1 data row.');
        return;
      }
      const headers = parsed[0];
      const lower = headers.map((h) => h.toLowerCase());
      const dateCol = Math.max(0, lower.findIndex((h) => h.includes('date') || h.includes('month')));
      const typeCol = lower.findIndex((h) => h.includes('type'));
      const categoryCol = Math.max(
        0,
        lower.findIndex((h) => h.includes('cat') || h.includes('item') || h.includes('desc'))
      );
      const amountCol = Math.max(
        0,
        lower.findIndex((h) => h.includes('amount') || h.includes('amt') || h.includes('total') || h.includes('value'))
      );
      const notesCol = lower.findIndex((h) => h.includes('note') || h.includes('memo'));
      setCsvPreview({
        headers,
        rows: parsed.slice(1, 201),
        dateCol,
        typeCol,
        categoryCol,
        amountCol,
        notesCol,
      });
    };
    reader.readAsText(file);
  };

  const handleConfirmCsvImport = () => {
    if (!csvPreview || !onAddLedgerBatch) return;
    const imported: FinancialLedgerEntry[] = [];
    csvPreview.rows.forEach((row, idx) => {
      const rawAmt = (row[csvPreview.amountCol] || '').replace(/[^0-9.-]/g, '');
      const amt = Math.abs(Number(rawAmt));
      if (!Number.isFinite(amt) || amt <= 0) return;

      const rawDate = (row[csvPreview.dateCol] || new Date().toISOString().slice(0, 10)).slice(0, 20);
      const rawCat = row[csvPreview.categoryCol] || '';
      const rawType = csvPreview.typeCol >= 0 ? (row[csvPreview.typeCol] || '').toLowerCase() : '';
      const guess = mapCategoryGuess(rawCat);
      const finalType: 'revenue' | 'expense' =
        rawType.includes('rev') || rawType.includes('inc') || rawType.includes('sale')
          ? 'revenue'
          : rawType.includes('exp') || rawType.includes('cost')
            ? 'expense'
            : guess.entryType;

      imported.push({
        id: `led-csv-${Date.now()}-${idx}`,
        businessId: profile.id,
        date: rawDate,
        monthLabel: rawDate.slice(0, 7),
        entryType: finalType,
        category: finalType === 'revenue' ? 'Sales' : guess.category,
        costBehavior: guess.costBehavior,
        amount: Math.round(amt),
        notes: (csvPreview.notesCol >= 0 ? row[csvPreview.notesCol] : rawCat) || 'CSV import',
        source: 'csv',
        updatedAt: new Date().toISOString(),
      });
    });

    if (imported.length === 0) {
      setCsvStatus('No valid positive amount rows matched your column mapping.');
      return;
    }

    onAddLedgerBatch(imported);
    setCsvPreview(null);
    setCsvStatus(`Imported ${imported.length} itemized ledger row(s).`);
  };

  const ledgerSection = (
    <section className="bg-white border border-[#E7E9EE] rounded-[16px] elevation-1 p-6 space-y-5">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="text-xs font-medium text-[#0F766E]">
            Itemized Revenue &amp; Expense Ledger ({currency}) · Manual + CSV Import
          </div>
          <h3 className="mt-1 font-display font-bold text-lg text-[#10131B]">
            Financial Ledger &amp; Spreadsheet Upload ({ledgerEntries.length} records)
          </h3>
          <p className="text-xs text-[#727987] mt-0.5">
            Track individual revenue or expense items manually or import a CSV spreadsheet, then
            optionally sync monthly averages into your baseline analysis.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {onAddLedgerBatch && (
            <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-[10px] border border-[#E7E9EE] bg-white hover:bg-slate-50 text-xs font-semibold text-[#10131B] cursor-pointer">
              <Upload className="w-3.5 h-3.5 text-[#0F766E]" />
              <span>Import Ledger CSV</span>
              <input type="file" accept=".csv,text/csv" onChange={handleCsvFileChange} className="hidden" />
            </label>
          )}
          {onApplyLedgerTotals && ledgerEntries.length > 0 && (
            <button
              type="button"
              onClick={() =>
                onApplyLedgerTotals({
                  monthlyRevenue: ledgerSummary.avgRev ?? profile.monthlyRevenue,
                  monthlyOperatingExpenses:
                    ledgerSummary.avgExp ?? profile.monthlyOperatingExpenses,
                  monthlyRent: ledgerSummary.avgRent ?? profile.monthlyRent,
                  employeeExpenses: ledgerSummary.avgPayroll ?? profile.employeeExpenses,
                  monthlyMarketingBudget: ledgerSummary.avgMkt ?? profile.monthlyMarketingBudget,
                  otherOperatingCosts: ledgerSummary.avgOther ?? profile.otherOperatingCosts,
                })
              }
              className="px-3.5 py-2 rounded-[10px] bg-[#0F766E] hover:bg-[#0f766e] text-white text-xs font-semibold cursor-pointer"
            >
              Sync Monthly Avg to Baseline
            </button>
          )}
        </div>
      </div>

      {csvStatus && (
        <div className="rounded-[10px] bg-[#13B8A6]/10 border border-[#13B8A6]/40 px-3.5 py-2 text-xs text-[#0F766E]">
          {csvStatus}
        </div>
      )}

      {/* CSV Preview & Column Mapper */}
      {csvPreview && (
        <div className="rounded-[16px] bg-[#F5F6F8] border border-[#13B8A6] p-4 space-y-3 text-xs">
          <div className="flex items-center justify-between">
            <span className="font-bold text-[#10131B]">
              Preview &amp; Map Columns ({csvPreview.rows.length} rows detected)
            </span>
            <button
              type="button"
              onClick={() => setCsvPreview(null)}
              className="text-[#727987] hover:text-[#10131B] cursor-pointer"
            >
              Cancel
            </button>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
            {[
              { label: 'Date / Month', val: csvPreview.dateCol, key: 'dateCol' as const },
              { label: 'Type (Optional)', val: csvPreview.typeCol, key: 'typeCol' as const, optional: true },
              { label: 'Category', val: csvPreview.categoryCol, key: 'categoryCol' as const },
              { label: 'Amount', val: csvPreview.amountCol, key: 'amountCol' as const },
              { label: 'Notes (Optional)', val: csvPreview.notesCol, key: 'notesCol' as const, optional: true },
            ].map((col) => (
              <div key={col.key}>
                <label className="block text-[10px] font-semibold text-[#727987] mb-1">
                  {col.label}
                </label>
                <select
                  value={col.val}
                  onChange={(e) =>
                    setCsvPreview((prev) =>
                      prev ? { ...prev, [col.key]: Number(e.target.value) } : null
                    )
                  }
                  className="w-full rounded border border-[#E7E9EE] bg-white px-2 py-1 text-xs"
                >
                  {col.optional && <option value={-1}>None</option>}
                  {csvPreview.headers.map((h, i) => (
                    <option key={i} value={i}>
                      {h || `Col ${i + 1}`}
                    </option>
                  ))}
                </select>
              </div>
            ))}
          </div>
          <div className="overflow-x-auto bg-white border border-[#E7E9EE] rounded-[10px]">
            <table className="w-full text-left text-[11px]">
              <thead className="bg-slate-50 border-b border-[#E7E9EE]">
                <tr>
                  {csvPreview.headers.map((h, i) => (
                    <th key={i} className="py-1.5 px-2.5 font-semibold text-[#727987]">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E7E9EE]">
                {csvPreview.rows.slice(0, 4).map((row, idx) => (
                  <tr key={idx}>
                    {csvPreview.headers.map((_, cIdx) => (
                      <td key={cIdx} className="py-1.5 px-2.5 text-[#171B24]">
                        {row[cIdx] || '—'}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="flex justify-end">
            <button
              type="button"
              onClick={handleConfirmCsvImport}
              className="px-4 py-1.5 rounded-[10px] bg-[#10131B] text-white font-semibold cursor-pointer"
            >
              Confirm &amp; Import Rows
            </button>
          </div>
        </div>
      )}

      {/* Manual Entry Form */}
      {onUpsertLedgerEntry && (
        <form
          onSubmit={handleSaveLedgerEntry}
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 items-end bg-[#F5F6F8] border border-[#E7E9EE] rounded-[16px] p-4 text-xs"
        >
          <div>
            <label className="block font-semibold text-[#727987] mb-1">Date</label>
            <input
              type="date"
              value={entryDate}
              onChange={(e) => setEntryDate(e.target.value)}
              className="w-full rounded-[10px] border border-[#E7E9EE] bg-white px-2.5 py-2"
            />
          </div>
          <div>
            <label className="block font-semibold text-[#727987] mb-1">Type</label>
            <select
              value={entryType}
              onChange={(e) => setEntryType(e.target.value as 'revenue' | 'expense')}
              className="w-full rounded-[10px] border border-[#E7E9EE] bg-white px-2.5 py-2"
            >
              <option value="expense">Expense</option>
              <option value="revenue">Revenue</option>
            </select>
          </div>
          <div>
            <label className="block font-semibold text-[#727987] mb-1">Category</label>
            <select
              value={entryType === 'revenue' ? 'Sales' : entryCategory}
              disabled={entryType === 'revenue'}
              onChange={(e) =>
                setEntryCategory(e.target.value as FinancialLedgerEntry['category'])
              }
              className="w-full rounded-[10px] border border-[#E7E9EE] bg-white px-2.5 py-2 disabled:opacity-60"
            >
              {LEDGER_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block font-semibold text-[#727987] mb-1">
              Amount ({symbol.trim()})
            </label>
            <input
              type="number"
              required
              min={1}
              value={entryAmount}
              onChange={(e) => setEntryAmount(e.target.value)}
              placeholder="e.g. 25000"
              className="w-full rounded-[10px] border border-[#E7E9EE] bg-white px-2.5 py-2 font-mono-num"
            />
          </div>
          <div>
            <label className="block font-semibold text-[#727987] mb-1">Notes</label>
            <input
              type="text"
              value={entryNotes}
              onChange={(e) => setEntryNotes(e.target.value)}
              placeholder="Vendor, invoice, or note"
              className="w-full rounded-[10px] border border-[#E7E9EE] bg-white px-2.5 py-2"
            />
          </div>
          <div className="flex gap-2">
            <button
              type="submit"
              className="flex-1 inline-flex items-center justify-center gap-1 px-3 py-2 rounded-[10px] bg-[#10131B] text-white font-semibold hover:bg-[#18243A] cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{editingEntryId ? 'Update' : 'Add'}</span>
            </button>
            {editingEntryId && (
              <button
                type="button"
                onClick={() => {
                  setEditingEntryId(null);
                  setEntryAmount('');
                  setEntryNotes('');
                }}
                className="px-2.5 py-2 rounded-[10px] border border-[#E7E9EE] bg-white text-[#727987] cursor-pointer"
              >
                Cancel
              </button>
            )}
          </div>
        </form>
      )}

      {ledgerEntries.length > 0 && (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div className="rounded-[10px] border border-[#E7E9EE] p-3">
              <div className="text-[#727987]">Ledger Revenue Total</div>
              <div className="font-mono-num font-bold text-sm text-emerald-700 mt-0.5">
                {formatCurrency(ledgerSummary.revTotal, currency)}
              </div>
            </div>
            <div className="rounded-[10px] border border-[#E7E9EE] p-3">
              <div className="text-[#727987]">Ledger Expense Total</div>
              <div className="font-mono-num font-bold text-sm text-[#10131B] mt-0.5">
                {formatCurrency(ledgerSummary.expTotal, currency)}
              </div>
            </div>
            <div className="rounded-[10px] border border-[#E7E9EE] p-3">
              <div className="text-[#727987]">Months Covered</div>
              <div className="font-mono-num font-bold text-sm text-[#10131B] mt-0.5">
                {ledgerSummary.uniqueMonths} mo
              </div>
            </div>
            <div className="rounded-[10px] border border-[#E7E9EE] p-3">
              <div className="text-[#727987]">Avg Monthly Net</div>
              <div className="font-mono-num font-bold text-sm text-[#0F766E] mt-0.5">
                {formatCurrency(
                  Math.round((ledgerSummary.revTotal - ledgerSummary.expTotal) / ledgerSummary.uniqueMonths),
                  currency
                )}
              </div>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[#E7E9EE] text-[#727987]">
                  <th className="py-2 pr-3 font-semibold">Date</th>
                  <th className="py-2 pr-3 font-semibold">Type</th>
                  <th className="py-2 pr-3 font-semibold">Category</th>
                  <th className="py-2 pr-3 font-semibold">Notes</th>
                  <th className="py-2 pr-3 font-semibold text-right">Amount</th>
                  <th className="py-2 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E7E9EE]">
                {ledgerEntries.slice(0, 50).map((item) => (
                  <tr key={item.id}>
                    <td className="py-2.5 pr-3 font-mono-num text-[#727987]">{item.date}</td>
                    <td className="py-2.5 pr-3 capitalize font-medium text-[#10131B]">
                      {item.entryType}
                    </td>
                    <td className="py-2.5 pr-3 text-[#171B24]">{item.category}</td>
                    <td className="py-2.5 pr-3 text-[#727987]">{item.notes || '—'}</td>
                    <td
                      className={`py-2.5 pr-3 text-right font-mono-num font-semibold ${
                        item.entryType === 'revenue' ? 'text-emerald-700' : 'text-[#10131B]'
                      }`}
                    >
                      {formatCurrency(item.amount, currency)}
                    </td>
                    <td className="py-2.5 text-right whitespace-nowrap space-x-1">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingEntryId(item.id);
                          setEntryDate(item.date);
                          setEntryType(item.entryType);
                          setEntryCategory(item.category);
                          setEntryBehavior(item.costBehavior || 'Variable');
                          setEntryAmount(String(item.amount));
                          setEntryNotes(item.notes || '');
                        }}
                        className="p-1 text-slate-400 hover:text-[#10131B] cursor-pointer"
                        title="Edit entry"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      {onDeleteLedgerEntry && (
                        <button
                          type="button"
                          onClick={() => onDeleteLedgerEntry(item.id)}
                          className="p-1 text-slate-400 hover:text-red-600 cursor-pointer"
                          title="Delete entry"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </section>
  );

  if (!financials.hasCoreFinancials) {
    return (
      <div className="space-y-6">
        <div className="bg-white border border-[#E7E9EE] rounded-[16px] elevation-1 p-8 text-center max-w-2xl mx-auto">
          <h2 className="font-display font-bold text-xl text-[#10131B]">
            Baseline Financial Expenses Needed
          </h2>
          <p className="mt-2 text-sm text-[#727987]">
            Monthly revenue is {formatCurrency(financials.monthlyRevenue, currency, 'Not entered')}.
            Add monthly operating expenses via Quick Enrichment OR import/add itemized items in
            the Financial Ledger below and click Sync Monthly Avg to Baseline.
          </p>
          <button
            type="button"
            onClick={onEditFinancials}
            className="mt-5 px-5 py-2.5 text-sm font-semibold text-white bg-[#10131B] rounded-[10px] hover:bg-[#18243A] cursor-pointer"
          >
            Enter Baseline Expenses
          </button>
        </div>

        {ledgerSection}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="bg-white border border-[#E7E9EE] rounded-[16px] elevation-1 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1.5 max-w-3xl">
          <div className="text-xs font-semibold text-[#0F766E]">
            Understand My Business · Sales, Costs &amp; Profit ({currency})
          </div>
          <h2 className="type-page-heading text-[#10131B]">
            Your Monthly Profit, Break-Even Sales &amp; Expense Ledger
          </h2>
          <p className="text-sm text-[#171B24] leading-relaxed">
            See how much money stays after rent, staff, and operating expenses—or log daily sales
            and bills manually or from a CSV file.
          </p>
          <p className="text-xs text-[#727987]">
            <strong className="text-[#171B24]">Why this helps:</strong> Know the minimum monthly
            sales needed to cover costs before running discounts or hiring.
          </p>
        </div>
        <FinancialTrajectoryCrest className="w-40 hidden sm:block shrink-0" />
      </div>

      {/* 10 Financial Indicators Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <div className="bg-white border border-[#E7E9EE] rounded-[16px] elevation-1 p-5">
          <div className="text-xs text-[#727987]">Monthly Revenue &amp; Expenses</div>
          <div className="mt-1 font-mono-num text-xl font-bold text-[#10131B]">
            {formatCurrency(financials.monthlyRevenue, currency)} /{' '}
            {formatCurrency(financials.monthlyOperatingExpenses, currency)}
          </div>
          <div className="mt-1 text-xs text-[#727987] font-mono-num">
            Expense Ratio: {formatPercent(financials.expenseRatioPct)}
          </div>
        </div>

        <div className="bg-white border border-[#E7E9EE] rounded-[16px] elevation-1 p-5">
          <div className="text-xs text-[#727987]">Est. Operating Surplus (Pre-Tax)</div>
          <div
            className={`mt-1 font-mono-num text-2xl font-bold ${
              financials.isDeficit ? 'text-red-700' : 'text-emerald-700'
            }`}
          >
            {formatCurrency(financials.grossOperatingSurplus, currency)}
          </div>
          <div className="mt-1 text-xs text-[#727987] font-mono-num">
            Operating Margin: {formatPercent(financials.operatingMarginPct)} (Not audited net profit)
          </div>
        </div>

        <div className="bg-white border border-[#E7E9EE] rounded-[16px] elevation-1 p-5">
          <div className="text-xs text-[#727987]">Estimated Break-Even Revenue</div>
          <div className="mt-1 font-mono-num text-2xl font-bold text-[#10131B]">
            {formatCurrency(financials.estimatedBreakEvenRevenue, currency, 'Insufficient data')}
          </div>
          <div className="mt-1 text-[11px] text-[#727987] leading-snug">
            {financials.breakEvenNote}
          </div>
        </div>

        <div className="bg-white border border-[#E7E9EE] rounded-[16px] elevation-1 p-5">
          <div className="text-xs text-[#727987]">Rent-to-Revenue Ratio</div>
          <div className="mt-1 font-mono-num text-xl font-bold text-[#10131B]">
            {formatPercent(financials.rentToRevenuePct, 1, 'Insufficient data')}
          </div>
          <div className="mt-1 text-xs text-[#727987] font-mono-num">
            Rent: {formatCurrency(financials.monthlyRent, currency, 'Not entered')}
          </div>
        </div>

        <div className="bg-white border border-[#E7E9EE] rounded-[16px] elevation-1 p-5">
          <div className="text-xs text-[#727987]">Employee-Cost Ratio</div>
          <div className="mt-1 font-mono-num text-xl font-bold text-[#10131B]">
            {formatPercent(financials.employeeCostToRevenuePct, 1, 'Insufficient data')}
          </div>
          <div className="mt-1 text-xs text-[#727987] font-mono-num">
            Payroll: {formatCurrency(financials.employeeExpenses, currency, 'Not entered')}
          </div>
        </div>

        <div className="bg-white border border-[#E7E9EE] rounded-[16px] elevation-1 p-5">
          <div className="text-xs text-[#727987]">Marketing Ratio &amp; Revenue / Employee</div>
          <div className="mt-1 font-mono-num text-xl font-bold text-[#10131B]">
            {formatPercent(financials.marketingBudgetRatioPct, 1, 'Insufficient data')}
          </div>
          <div className="mt-1 text-xs text-[#727987] font-mono-num">
            Rev/Staff: {formatCurrency(financials.revenuePerEmployee, currency, 'Add headcount')} · Avg
            Ticket:{' '}
            {formatCurrency(
              financials.calculatedAvgTransactionValue ?? financials.reportedAvgTransactionValue,
              currency,
              'N/A'
            )}
          </div>
        </div>
      </div>

      {financials.monthlyRevenue !== null && financials.monthlyRevenue > 0 && (
        <div className="bg-white border border-[#E7E9EE] rounded-[16px] elevation-1 p-5 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-5 space-y-1.5">
            <div className="text-xs font-semibold text-[#0F766E]">Cost Structure Breakdown</div>
            <h3 className="font-display font-bold text-base text-[#10131B]">
              Fixed Commitments vs. Variable Spend &amp; Surplus
            </h3>
            <p className="text-xs text-[#727987] leading-relaxed">
              Shows how much of your monthly revenue goes to fixed overheads (rent &amp; payroll)
              versus variable operating costs and retained operating surplus.
            </p>
          </div>
          <div className="lg:col-span-7">
            <FinancialCompositionGraphic
              revenue={financials.monthlyRevenue}
              fixedCosts={financials.estimatedFixedCosts ?? 0}
              variableCosts={
                financials.estimatedVariableCosts ??
                Math.max(
                  0,
                  (financials.monthlyOperatingExpenses ?? 0) - (financials.estimatedFixedCosts ?? 0)
                )
              }
              surplus={financials.grossOperatingSurplus ?? 0}
              unitLabel={`${symbol.trim()}100`}
            />
          </div>
        </div>
      )}

      {/* Itemized Financial Ledger + CSV Import */}
      {ledgerSection}

      {/* Quick Sensitivity Simulator */}
      <section className="bg-white border border-[#E7E9EE] rounded-[16px] elevation-1 p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="text-xs font-medium text-[#0F766E]">Quick Sensitivity Check</div>
            <h3 className="mt-1 font-display font-bold text-lg text-[#10131B]">
              Adjust Revenue vs. Expense Assumptions
            </h3>
          </div>
          <button
            type="button"
            onClick={() => {
              setRevDeltaPct(0);
              setExpDeltaPct(0);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#727987] hover:text-[#10131B] border border-[#E7E9EE] rounded-[10px] cursor-pointer self-start"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Reset
          </button>
        </div>

        <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <div className="flex justify-between text-xs font-medium mb-1">
              <span>Revenue Change (%)</span>
              <span className="font-mono-num text-[#0F766E]">
                {revDeltaPct >= 0 ? `+${revDeltaPct}%` : `${revDeltaPct}%`}
              </span>
            </div>
            <input
              type="range"
              min={-30}
              max={50}
              step={5}
              value={revDeltaPct}
              onChange={(e) => setRevDeltaPct(Number(e.target.value))}
              className="w-full accent-[#13B8A6]"
            />
          </div>
          <div>
            <div className="flex justify-between text-xs font-medium mb-1">
              <span>Operating Cost Change (%)</span>
              <span className="font-mono-num text-[#10131B]">
                {expDeltaPct >= 0 ? `+${expDeltaPct}%` : `${expDeltaPct}%`}
              </span>
            </div>
            <input
              type="range"
              min={-25}
              max={35}
              step={5}
              value={expDeltaPct}
              onChange={(e) => setExpDeltaPct(Number(e.target.value))}
              className="w-full accent-[#10131B]"
            />
          </div>
        </div>
      </section>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-[#E7E9EE] rounded-[16px] elevation-1 p-6">
          <div className="flex items-start justify-between gap-2">
            <h3 className="font-display font-bold text-base text-[#10131B]">
              A. How much cash surplus remains after operating expenses?
            </h3>
            <span className="text-[11px] text-[#727987] shrink-0">{currency} / Month</span>
          </div>
          <p className="text-xs text-[#727987] mt-0.5">
            Compares your entered baseline against your sensitivity slider scenario.
          </p>
          <div className="h-64 mt-4">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={revVsExpData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E7E9EE" />
                <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#727987' }} />
                <YAxis
                  tickFormatter={(v) => formatCurrencyCompact(Number(v), currency)}
                  tick={{ fontSize: 11, fill: '#727987' }}
                />
                <Tooltip formatter={(val: unknown) => formatCurrency(Number(val), currency)} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="Revenue" fill="#10131B" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Expenses" fill="#8E96A4" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Surplus" fill="#13B8A6" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <p className="mt-2 text-[11px] text-[#727987]">
            Metric: Revenue vs. Expenses vs. Surplus ({currency}) · Period: Monthly Baseline ·
            Source: User-Provided + Calculated · Interpretation: Green bar shows pre-tax headroom ·
            Limitations: Excludes taxes, debt EMIs, and owner drawings.
          </p>
        </div>

        <div className="bg-white border border-[#E7E9EE] rounded-[16px] elevation-1 p-6">
          <div className="flex items-start justify-between gap-2">
            <h3 className="font-display font-bold text-base text-[#10131B]">
              B. Where does your monthly operating spend go?
            </h3>
            <span className="text-[11px] text-[#727987] shrink-0">Cost Share ({currency})</span>
          </div>
          <p className="text-xs text-[#727987] mt-0.5">
            Share of rent, payroll, marketing, and other costs for {profile.businessName}.
          </p>
          {expenseBreakdownData.length === 0 ? (
            <div className="h-64 flex items-center justify-center text-sm text-[#727987]">
              Itemized cost buckets (rent, payroll, marketing) were not provided.
            </div>
          ) : (
            <div className="h-64 mt-4">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={expenseBreakdownData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={52}
                    outerRadius={86}
                    paddingAngle={2}
                  >
                    {expenseBreakdownData.map((entry, index) => (
                      <Cell key={entry.name} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(val: unknown) => formatCurrency(Number(val), currency)} />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
          <p className="mt-2 text-[11px] text-[#727987]">
            Metric: Monthly Cost Allocation · Period: Current Baseline · Source: User-Provided
            Expenses · Interpretation: Surfaces largest fixed commitments · Limitations: Unallocated
            ops combine uncategorized items.
          </p>
        </div>

        <div className="bg-white border border-[#E7E9EE] rounded-[16px] elevation-1 p-6">
          <div className="flex items-start justify-between gap-2">
            <h3 className="font-display font-bold text-base text-[#10131B]">
              C. How much of every 100 units sold goes to costs vs. margin?
            </h3>
            <span className="text-[11px] text-[#727987] shrink-0">% of Revenue</span>
          </div>
          <p className="text-xs text-[#727987] mt-0.5">
            Highlights whether rent or payroll crowds out operating margin.
          </p>
          <div className="h-64 mt-4">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={ratioChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E7E9EE" />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#727987' }} />
                <YAxis unit="%" tick={{ fontSize: 11, fill: '#727987' }} />
                <Tooltip formatter={(val: unknown) => `${val}%`} />
                <Bar dataKey="Value" name="% of Revenue" fill="#10131B" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <p className="mt-2 text-[11px] text-[#727987]">
            Metric: Operating &amp; Overhead Ratios (%) · Period: Monthly · Source: Calculated ·
            Interpretation: Compares cost pressure per unit of sales · Limitations: Requires itemized
            rent/payroll to split fixed ratios.
          </p>
        </div>

        <div className="bg-white border border-[#E7E9EE] rounded-[16px] elevation-1 p-6">
          <div className="flex items-start justify-between gap-2">
            <h3 className="font-display font-bold text-base text-[#10131B]">
              D. At what sales level do you cover fixed &amp; variable costs?
            </h3>
            <span className="text-[11px] text-[#727987] shrink-0">Break-Even Curve</span>
          </div>
          <p className="text-xs text-[#727987] mt-0.5">
            {financials.estimatedBreakEvenRevenue
              ? `Estimated break-even occurs near ${formatCurrency(financials.estimatedBreakEvenRevenue, currency)} monthly sales.`
              : 'Requires rent or payroll inputs to separate fixed from variable operating costs.'}
          </p>
          {breakEvenChartData.length === 0 ? (
            <div className="h-64 flex items-center justify-center text-sm text-[#727987] text-center px-6">
              Insufficient fixed vs. variable cost breakdown. Add Monthly Rent or Employee Payroll
              to plot break-even.
            </div>
          ) : (
            <div className="h-64 mt-4">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={breakEvenChartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E7E9EE" />
                  <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#727987' }} />
                  <YAxis
                    tickFormatter={(v) => formatCurrencyCompact(Number(v), currency)}
                    tick={{ fontSize: 11, fill: '#727987' }}
                  />
                  <Tooltip formatter={(val: unknown) => formatCurrency(Number(val), currency)} />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Line type="monotone" dataKey="Sales" stroke="#13B8A6" strokeWidth={2.5} />
                  <Line
                    type="monotone"
                    dataKey="TotalCost"
                    name="Est. Total Cost"
                    stroke="#10131B"
                    strokeWidth={2}
                  />
                  {financials.monthlyRevenue !== null && (
                    <ReferenceLine
                      x={formatCurrencyCompact(financials.monthlyRevenue, currency)}
                      stroke="#D97706"
                      strokeDasharray="3 3"
                    />
                  )}
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
          <p className="mt-2 text-[11px] text-[#727987]">
            Metric: Break-Even Revenue ({currency}) · Period: Monthly · Source: Deterministic Cost-Volume
            Model · Interpretation: Intersection marks cost coverage · Limitations: Assumes rent &amp;
            payroll remain fixed across modeled sales bands.
          </p>
        </div>
      </div>

      {/* Diagnostic Alerts */}
      <div className="bg-white border border-[#E7E9EE] rounded-[16px] elevation-1 p-6">
        <h3 className="font-display font-bold text-lg text-[#10131B]">
          Financial Diagnostics &amp; Guidance
        </h3>
        <div className="mt-4 space-y-3">
          {financialAlerts.map((alert) => {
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
                ? 'border-emerald-200 bg-emerald-50/60 text-emerald-900'
                : alert.severity === 'critical'
                  ? 'border-red-200 bg-red-50/70 text-red-900'
                  : alert.severity === 'warning'
                    ? 'border-amber-200 bg-amber-50/70 text-amber-900'
                    : 'border-[#E7E9EE] bg-[#F5F6F8] text-[#171B24]';

            return (
              <div key={alert.id} className={`border rounded-[10px] p-4 ${style}`}>
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-start gap-3">
                    <Icon className="w-5 h-5 mt-0.5 shrink-0" />
                    <div>
                      <div className="text-sm font-semibold">{alert.title}</div>
                      <p className="mt-1 text-sm opacity-90 leading-relaxed">{alert.detail}</p>
                    </div>
                  </div>
                  <span className="font-mono-num text-xs font-semibold whitespace-nowrap shrink-0">
                    {alert.metricContext}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

