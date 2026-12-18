import React, { useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, Download, FileSpreadsheet, Pencil, Sparkles } from 'lucide-react';
import type { BusinessCategory, BusinessProfile, MonthlyKpiRecord } from '../types/business';
import {
  downloadTextFile,
  MONTHLY_NUMBERS_CSV_TEMPLATE,
  parseCsvText,
  ParsedCsvTable,
  parseNumericCell,
  validateCsvFile,
} from '../utils/csv';
import { safeNumber } from '../utils/formatters';
import { BrandLogo } from './BrandLogo';
import {
  Badge,
  Button,
  Card,
  CurrencyField,
  ErrorState,
  Input,
  Select,
} from './ds';

interface QuickOnboardingPageProps {
  onCompleteQuickSetup: (profile: BusinessProfile) => void;
  onOpenFullForm?: () => void;
  onCancel: () => void;
  onLoadSampleDemo: () => void;
}

const CATEGORY_OPTIONS: Array<{ value: BusinessCategory; label: string }> = [
  { value: 'Clothing and fashion', label: 'Clothing & fashion shop' },
  { value: 'Restaurant and cafe', label: 'Restaurant or café' },
  { value: 'Grocery and retail', label: 'Grocery / kirana store' },
  { value: 'Beauty and personal care', label: 'Salon or personal care' },
  { value: 'Electronics', label: 'Electronics & mobile shop' },
  { value: 'Professional services', label: 'Local / professional service' },
  { value: 'Education', label: 'Coaching or education' },
  { value: 'Other', label: 'Other independent business' },
];

const TEAM_SIZE_OPTIONS = [
  { value: '1', label: 'Just me (1)' },
  { value: '3', label: 'Small team (2–5)' },
  { value: '10', label: 'Growing team (6–15)' },
  { value: '25', label: 'Larger team (16+)' },
];

const GOAL_OPTIONS = [
  { value: 'Improve profit margins', label: 'Keep more profit from current sales' },
  { value: 'Increase monthly sales', label: 'Increase monthly sales' },
  { value: 'Reduce unnecessary operating costs', label: 'Understand and lower running costs' },
  { value: 'Improve customer retention', label: 'Get more customers to return' },
  { value: 'Improve online visibility', label: 'Beat nearby competitors on Google' },
];

type NumbersMode = 'manual' | 'csv' | 'sample';

export const QuickOnboardingPage: React.FC<QuickOnboardingPageProps> = ({
  onCompleteQuickSetup,
  onCancel,
  onLoadSampleDemo,
}) => {
  const [step, setStep] = useState<1 | 2>(1);

  // Step 1 — 5 concise questions
  const [businessName, setBusinessName] = useState('');
  const [category, setCategory] = useState<BusinessCategory>('Clothing and fashion');
  const [location, setLocation] = useState('');
  const [years, setYears] = useState('2');
  const [employees, setEmployees] = useState('3');
  const [mainGoal, setMainGoal] = useState('Improve profit margins');
  const [step1Error, setStep1Error] = useState<string | null>(null);

  // Step 2 — 3 paths
  const [mode, setMode] = useState<NumbersMode>('manual');
  const [revenue, setRevenue] = useState('');
  const [expenses, setExpenses] = useState('');
  const [rent, setRent] = useState('');
  const [staff, setStaff] = useState('');
  const [marketing, setMarketing] = useState('');
  const [customers, setCustomers] = useState('');

  // CSV path
  const [csvTable, setCsvTable] = useState<ParsedCsvTable | null>(null);
  const [csvFileName, setCsvFileName] = useState<string | null>(null);
  const [csvError, setCsvError] = useState<string | null>(null);
  const [colMonth, setColMonth] = useState<string>('');
  const [colRevenue, setColRevenue] = useState<string>('');
  const [colExpenses, setColExpenses] = useState<string>('');
  const [colCustomers, setColCustomers] = useState<string>('');
  const [colMarketing, setColMarketing] = useState<string>('');

  const handleNextStep = (e: React.FormEvent) => {
    e.preventDefault();
    if (!businessName.trim() || !location.trim()) {
      setStep1Error('Please enter your business name and city or area to continue.');
      return;
    }
    setStep1Error(null);
    setStep(2);
  };

  const handleCsvUpload = async (file: File | undefined) => {
    if (!file) return;
    const validationErr = validateCsvFile(file);
    if (validationErr) {
      setCsvError(validationErr);
      setCsvTable(null);
      return;
    }
    try {
      const text = await file.text();
      const parsed = parseCsvText(text);
      if (parsed.headers.length === 0 || parsed.rows.length === 0) {
        setCsvError('No data rows found in this CSV. Make sure row 1 has column headers.');
        setCsvTable(null);
        return;
      }
      setCsvError(null);
      setCsvTable(parsed);
      setCsvFileName(file.name);

      // Auto-guess column mapping by header name
      const findCol = (re: RegExp) =>
        String(parsed.headers.findIndex((h) => re.test(h.toLowerCase())));
      const m = findCol(/month|date|period/);
      const r = findCol(/rev|sales|income|turnover/);
      const e = findCol(/exp|cost|spend(?!.*market)/);
      const c = findCol(/cust|orders|bills|visits|buyers/);
      const mk = findCol(/market|ads|promo/);
      setColMonth(m !== '-1' ? m : '0');
      setColRevenue(r !== '-1' ? r : parsed.headers[1] ? '1' : '');
      setColExpenses(e !== '-1' ? e : parsed.headers[2] ? '2' : '');
      setColCustomers(c !== '-1' ? c : '');
      setColMarketing(mk !== '-1' ? mk : '');
    } catch {
      setCsvError('Could not read that file. Try exporting it again as a plain .csv file.');
    }
  };

  const parsedCsvKpis = useMemo<MonthlyKpiRecord[]>(() => {
    if (!csvTable || colMonth === '' || colRevenue === '' || colExpenses === '') return [];
    const mi = Number(colMonth);
    const ri = Number(colRevenue);
    const ei = Number(colExpenses);
    const ci = colCustomers !== '' ? Number(colCustomers) : -1;
    const mki = colMarketing !== '' ? Number(colMarketing) : -1;
    const out: MonthlyKpiRecord[] = [];
    csvTable.rows.forEach((row, idx) => {
      const rev = parseNumericCell(row[ri]);
      const exp = parseNumericCell(row[ei]);
      if (rev === null && exp === null) return;
      out.push({
        id: `kpi-csv-${Date.now()}-${idx}`,
        monthLabel: row[mi] || `Month ${idx + 1}`,
        revenue: Math.max(0, rev ?? 0),
        expenses: Math.max(0, exp ?? 0),
        customers: ci >= 0 ? parseNumericCell(row[ci]) : null,
        marketingSpend: mki >= 0 ? parseNumericCell(row[mki]) : null,
        retentionRatePct: null,
        notes: 'Imported from CSV',
      });
    });
    return out;
  }, [csvTable, colMonth, colRevenue, colExpenses, colCustomers, colMarketing]);

  const finishSetup = (skipNumbers = false) => {
    const nowIso = new Date().toISOString();
    const currentMonthLabel = new Date().toLocaleDateString('en-IN', {
      month: 'short',
      year: 'numeric',
    });

    let revNum: number | null = null;
    let expNum: number | null = null;
    let rentNum: number | null = null;
    let staffNum: number | null = null;
    let mktNum: number | null = null;
    let custNum: number | null = null;
    let kpiHistory: MonthlyKpiRecord[] = [];

    if (!skipNumbers && mode === 'manual') {
      revNum = safeNumber(revenue);
      expNum = safeNumber(expenses);
      rentNum = safeNumber(rent);
      staffNum = safeNumber(staff);
      mktNum = safeNumber(marketing);
      custNum = safeNumber(customers);
      if (expNum === null && (rentNum !== null || staffNum !== null || mktNum !== null)) {
        expNum = (rentNum ?? 0) + (staffNum ?? 0) + (mktNum ?? 0);
      }
      if (revNum !== null || expNum !== null) {
        kpiHistory = [
          {
            id: `kpi-init-${Date.now()}`,
            monthLabel: currentMonthLabel,
            revenue: revNum ?? 0,
            expenses: expNum ?? 0,
            customers: custNum,
            marketingSpend: mktNum,
            retentionRatePct: null,
            notes: 'Entered during setup',
          },
        ];
      }
    } else if (!skipNumbers && mode === 'csv' && parsedCsvKpis.length > 0) {
      kpiHistory = parsedCsvKpis;
      const latest = parsedCsvKpis[parsedCsvKpis.length - 1];
      revNum = latest.revenue;
      expNum = latest.expenses;
      mktNum = latest.marketingSpend;
      custNum = latest.customers;
    }

    const otherCosts =
      expNum !== null && (rentNum !== null || staffNum !== null || mktNum !== null)
        ? Math.max(0, expNum - (rentNum ?? 0) - (staffNum ?? 0) - (mktNum ?? 0))
        : null;

    const businessType =
      category === 'Restaurant and cafe'
        ? 'Food & Hospitality'
        : category === 'Professional services' || category === 'Beauty and personal care' || category === 'Education'
          ? 'Service Provider'
          : 'Retail Storefront';

    const profile: BusinessProfile = {
      id: `biz-${Date.now()}`,
      updatedAt: nowIso,
      isDemo: false,
      isQuickStart: true,
      businessName: businessName.trim(),
      category,
      industry: category,
      location: location.trim(),
      country: 'India',
      currencyCode: 'INR',
      yearsInOperation: safeNumber(years),
      employees: safeNumber(employees),
      businessType,
      monthlyRevenue: revNum,
      monthlyOperatingExpenses: expNum,
      monthlyMarketingBudget: mktNum,
      monthlyRent: rentNum,
      employeeExpenses: staffNum,
      otherOperatingCosts: otherCosts,
      marketingChannels: ['Referrals'],
      socialMediaPresence: 'Minimal / Inactive',
      advertisingExpenditure: mktNum,
      customerAcquisitionMethods: ['Walk-in traffic'],
      marketingChallenges: '',
      targetAgeGroup: 'All Age Groups',
      targetCustomerCategory: 'Middle-Income Everyday Buyers',
      averageTransactionValue: revNum && custNum ? Math.round(revNum / custNum) : null,
      estimatedMonthlyCustomers: custNum,
      customerRetentionChallenges: '',
      challenges: [],
      customChallenge: '',
      objectives: [mainGoal],
      targetGrowthPercentage: 15,
      competitors: [],
      completedTaskIds: [],
      kpiHistory,
      recommendationDecisions: {},
    };

    onCompleteQuickSetup(profile);
  };

  const headerOptions = useMemo(
    () =>
      csvTable
        ? csvTable.headers.map((h, i) => ({ value: String(i), label: `${h} (col ${i + 1})` }))
        : [],
    [csvTable]
  );

  return (
    <div className="min-h-screen bg-[#F5F6F2] text-[#17222D] flex flex-col">
      <header className="bg-white border-b border-[#E3E8E3]">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <BrandLogo variant="dark" size="sm" />
          <Button variant="ghost" size="sm" onClick={onCancel}>
            Cancel
          </Button>
        </div>
      </header>

      <main className="flex-1 max-w-3xl w-full mx-auto px-4 sm:px-6 py-10 space-y-6">
        {/* Progress indicator */}
        <div className="flex items-center gap-3 text-[14px]">
          <span className="inline-flex items-center gap-1.5 font-semibold text-[#0C1420]">
            <span
              className={`w-6 h-6 rounded-[8px] inline-flex items-center justify-center text-[12px] ds-num ${
                step === 2 ? 'bg-[#E3F3ED] text-[#168B72]' : 'bg-[#0C1420] text-white'
              }`}
            >
              {step === 2 ? <Check className="w-3.5 h-3.5" strokeWidth={2} /> : '1'}
            </span>
            <span>About your shop</span>
          </span>
          <span className="h-px flex-1 bg-[#E3E8E3]" />
          <span
            className={`inline-flex items-center gap-1.5 font-semibold ${
              step === 2 ? 'text-[#0C1420]' : 'text-[#566374]'
            }`}
          >
            <span
              className={`w-6 h-6 rounded-[8px] inline-flex items-center justify-center text-[12px] ds-num ${
                step === 2 ? 'bg-[#0C1420] text-white' : 'bg-[#E3E8E3] text-[#566374]'
              }`}
            >
              2
            </span>
            <span>Add your numbers</span>
          </span>
        </div>

        {step === 1 ? (
          <Card padding="lg" className="space-y-6">
            <div className="space-y-1.5">
              <h1 className="ds-page-title text-[#0C1420]">Tell us about your business</h1>
              <p className="text-[14px] text-[#566374]">
                Five quick questions so recommendations match your shop type, area, and team size.
              </p>
            </div>

            <form onSubmit={handleNextStep} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  label="1. Business name"
                  required
                  placeholder="e.g. Meera Sarees"
                  value={businessName}
                  onChange={(e) => setBusinessName(e.target.value)}
                />
                <Select
                  label="Business type"
                  value={category}
                  onChange={(e) => setCategory(e.target.value as BusinessCategory)}
                  options={CATEGORY_OPTIONS}
                />
              </div>

              <Input
                label="2. City and neighbourhood"
                required
                placeholder="e.g. Indiranagar, Bengaluru"
                hint="Used to find nearby competitors only when you search."
                value={location}
                onChange={(e) => setLocation(e.target.value)}
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  label="3. Years operating"
                  type="number"
                  min={0}
                  max={100}
                  value={years}
                  onChange={(e) => setYears(e.target.value)}
                />
                <Select
                  label="4. Team size"
                  value={employees}
                  onChange={(e) => setEmployees(e.target.value)}
                  options={TEAM_SIZE_OPTIONS}
                />
              </div>

              <Select
                label="5. Main goal right now"
                value={mainGoal}
                onChange={(e) => setMainGoal(e.target.value)}
                options={GOAL_OPTIONS}
              />

              {step1Error && <ErrorState title="Missing details" reason={step1Error} />}

              <div className="pt-4 border-t border-[#E3E8E3] flex flex-wrap items-center justify-between gap-3">
                <Button variant="ghost" onClick={onLoadSampleDemo}>
                  Try sample shop instead
                </Button>
                <Button type="submit" variant="primary" size="lg">
                  <span>Continue to numbers</span>
                  <ArrowRight className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
                </Button>
              </div>
            </form>
          </Card>
        ) : (
          <Card padding="lg" className="space-y-6">
            <div className="space-y-1.5">
              <h1 className="ds-page-title text-[#0C1420]">Add your monthly numbers</h1>
              <p className="text-[14px] text-[#566374]">
                Choose whichever is easiest. Rough figures are fine—you can edit them anytime.
              </p>
            </div>

            {/* 3 clear paths */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {[
                {
                  id: 'manual' as NumbersMode,
                  title: 'Type monthly figures',
                  note: 'Fastest for last month',
                  Icon: Pencil,
                },
                {
                  id: 'csv' as NumbersMode,
                  title: 'Upload a CSV file',
                  note: 'Best for multiple months',
                  Icon: FileSpreadsheet,
                },
                {
                  id: 'sample' as NumbersMode,
                  title: 'Load sample data',
                  note: 'Fictional shop, removable',
                  Icon: Sparkles,
                },
              ].map(({ id, title, note, Icon }) => {
                const active = mode === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setMode(id)}
                    aria-pressed={active}
                    className={`p-4 rounded-[8px] border text-left space-y-1.5 transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#0C1420] text-white border-[#0C1420]'
                        : 'bg-white text-[#17222D] border-[#E3E8E3] hover:border-[#D4DCD6]'
                    }`}
                  >
                    <Icon
                      className={`w-4 h-4 ${active ? 'text-[#16B8A6]' : 'text-[#566374]'}`}
                      strokeWidth={1.75}
                      aria-hidden="true"
                    />
                    <div className="text-[14px] font-semibold">{title}</div>
                    <div className={`text-[12px] ${active ? 'text-[#AEBBC8]' : 'text-[#566374]'}`}>
                      {note}
                    </div>
                  </button>
                );
              })}
            </div>

            {mode === 'manual' && (
              <div className="space-y-4 pt-2">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <CurrencyField
                    label="Monthly sales (revenue)"
                    value={revenue}
                    onChange={setRevenue}
                    placeholder="200000"
                    hint="Total paid by customers before costs"
                  />
                  <CurrencyField
                    label="Total monthly expenses"
                    value={expenses}
                    onChange={setExpenses}
                    placeholder="160000"
                    hint="Leave blank to sum rent + staff + ads below"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-[#E3E8E3]">
                  <CurrencyField
                    label="Shop rent (optional)"
                    value={rent}
                    onChange={setRent}
                    placeholder="25000"
                  />
                  <CurrencyField
                    label="Staff pay (optional)"
                    value={staff}
                    onChange={setStaff}
                    placeholder="45000"
                  />
                  <CurrencyField
                    label="Marketing / ads (optional)"
                    value={marketing}
                    onChange={setMarketing}
                    placeholder="8000"
                  />
                </div>
                <Input
                  label="Approximate customers per month (optional)"
                  type="number"
                  min={0}
                  value={customers}
                  onChange={(e) => setCustomers(e.target.value)}
                  placeholder="240"
                />
              </div>
            )}

            {mode === 'csv' && (
              <div className="space-y-4 pt-2">
                <div className="p-4 rounded-[8px] border border-[#E3E8E3] bg-[#F5F6F2] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-0.5">
                    <div className="text-[14px] font-semibold text-[#0C1420]">
                      Need a starting file?
                    </div>
                    <div className="text-[12px] text-[#566374]">
                      Download our sample CSV template (max 2 MB, 2,000 rows).
                    </div>
                  </div>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() =>
                      downloadTextFile('localbiz-monthly-template.csv', MONTHLY_NUMBERS_CSV_TEMPLATE)
                    }
                  >
                    <Download className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
                    <span>Download template</span>
                  </Button>
                </div>

                <label className="block p-6 rounded-[8px] border border-dashed border-[#D4DCD6] bg-white hover:bg-[#F5F6F2] text-left cursor-pointer">
                  <span className="block text-[14px] font-semibold text-[#0C1420]">
                    {csvFileName ? `Selected: ${csvFileName}` : 'Choose a .csv file'}
                  </span>
                  <span className="block text-[12px] text-[#566374] mt-1">
                    Parsed locally in your browser. Nothing is uploaded until you finish setup.
                  </span>
                  <input
                    type="file"
                    accept=".csv,text/csv"
                    className="sr-only"
                    onChange={(e) => void handleCsvUpload(e.target.files?.[0])}
                  />
                </label>

                {csvError && <ErrorState title="Could not use that file" reason={csvError} />}

                {csvTable && (
                  <div className="space-y-4 pt-2 border-t border-[#E3E8E3]">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[14px] font-semibold text-[#0C1420]">
                        Match your columns
                      </span>
                      <Badge variant="calculated">
                        {parsedCsvKpis.length} valid month row(s)
                      </Badge>
                    </div>
                    {csvTable.truncated && (
                      <p className="text-[12px] text-[#8F5A16]">
                        File had more than 2,000 rows. Only the first 2,000 rows will be read.
                      </p>
                    )}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <Select
                        label="Month column"
                        required
                        value={colMonth}
                        onChange={(e) => setColMonth(e.target.value)}
                        options={headerOptions}
                      />
                      <Select
                        label="Sales / revenue"
                        required
                        value={colRevenue}
                        onChange={(e) => setColRevenue(e.target.value)}
                        options={headerOptions}
                      />
                      <Select
                        label="Expenses"
                        required
                        value={colExpenses}
                        onChange={(e) => setColExpenses(e.target.value)}
                        options={headerOptions}
                      />
                      <Select
                        label="Customers (optional)"
                        value={colCustomers}
                        placeholder="Skip"
                        onChange={(e) => setColCustomers(e.target.value)}
                        options={headerOptions}
                      />
                      <Select
                        label="Marketing (optional)"
                        value={colMarketing}
                        placeholder="Skip"
                        onChange={(e) => setColMarketing(e.target.value)}
                        options={headerOptions}
                      />
                    </div>

                    <div className="overflow-x-auto rounded-[8px] border border-[#E3E8E3]">
                      <table className="w-full text-left text-[12px]">
                        <thead className="bg-[#F5F6F2] border-b border-[#E3E8E3]">
                          <tr>
                            <th className="px-3 py-2 font-semibold text-[#566374]">Month</th>
                            <th className="px-3 py-2 font-semibold text-[#566374] text-right">
                              Revenue
                            </th>
                            <th className="px-3 py-2 font-semibold text-[#566374] text-right">
                              Expenses
                            </th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#E3E8E3]">
                          {parsedCsvKpis.slice(0, 3).map((r) => (
                            <tr key={r.id}>
                              <td className="px-3 py-2">{r.monthLabel}</td>
                              <td className="px-3 py-2 text-right ds-num">
                                ₹{r.revenue.toLocaleString('en-IN')}
                              </td>
                              <td className="px-3 py-2 text-right ds-num">
                                ₹{r.expenses.toLocaleString('en-IN')}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>
            )}

            {mode === 'sample' && (
              <div className="p-5 rounded-[8px] border border-[#F3D19C] bg-[#FBF1E2] space-y-2">
                <Badge variant="sample">Sample data · Fictional shop</Badge>
                <p className="text-[14px] text-[#17222D]">
                  Opens <strong>Urban Threads</strong>, a fictional clothing store in Indiranagar
                  with sample monthly numbers, competitors, and customer notes. You can delete it in
                  one click from Home or Settings once you are ready for your own shop.
                </p>
              </div>
            )}

            <div className="pt-4 border-t border-[#E3E8E3] flex flex-wrap items-center justify-between gap-3">
              <Button variant="secondary" onClick={() => setStep(1)}>
                <ArrowLeft className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
                <span>Back</span>
              </Button>
              <div className="flex flex-wrap items-center gap-2">
                {mode !== 'sample' && (
                  <Button variant="ghost" onClick={() => finishSetup(true)}>
                    Skip for now
                  </Button>
                )}
                {mode === 'sample' ? (
                  <Button variant="primary" size="lg" onClick={onLoadSampleDemo}>
                    Open sample shop
                  </Button>
                ) : (
                  <Button
                    variant="primary"
                    size="lg"
                    disabled={mode === 'csv' && parsedCsvKpis.length === 0}
                    onClick={() => finishSetup(false)}
                  >
                    <span>
                      {mode === 'csv'
                        ? `Import ${parsedCsvKpis.length} month(s)`
                        : 'See my dashboard'}
                    </span>
                    <ArrowRight className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
                  </Button>
                )}
              </div>
            </div>
          </Card>
        )}
      </main>
    </div>
  );
};
