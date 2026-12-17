import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { runBusinessAnalysis } from '../src/engine/businessAnalysisEngine';
import { analyzeCustomerVoice } from '../src/engine/customerVoiceEngine';
import { calculateFinancialMetrics } from '../src/engine/financialCalculations';
import { calculateHealthScore } from '../src/engine/healthScoreEngine';
import { URBAN_THREADS_DEMO } from '../src/data/demoBusiness';
import {
  appPageToPath,
  parsePathname,
  routeToPath,
} from '../src/routing/routes';
import type { BusinessProfile, CustomerFeedbackRecord, MonthlyKpiRecord } from '../src/types/business';
import {
  escapeCsvCell,
  parseCsvText,
  parseNumericCell,
} from '../src/utils/csv';
import {
  formatCurrency,
  formatCurrencyCompact,
  formatDeltaPct,
  formatSignedCurrency,
  safeNumber,
} from '../src/utils/formatters';

interface TestResult {
  name: string;
  passed: boolean;
  error?: string;
}

const results: TestResult[] = [];

function test(name: string, fn: () => void) {
  try {
    fn();
    results.push({ name, passed: true });
    console.log(`PASS  ${name}`);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    results.push({ name, passed: false, error: msg });
    console.error(`FAIL  ${name}\n      ${msg}`);
  }
}

function makeBaseProfile(overrides: Partial<BusinessProfile> = {}): BusinessProfile {
  return {
    id: 'test-biz',
    updatedAt: '2026-12-17T00:00:00.000Z',
    businessName: 'Test Shop',
    category: 'Clothing and fashion',
    industry: 'Apparel',
    location: 'Indiranagar, Bengaluru',
    country: 'India',
    currencyCode: 'INR',
    yearsInOperation: 3,
    employees: 4,
    businessType: 'Retail Storefront',
    monthlyRevenue: 200000,
    monthlyOperatingExpenses: 160000,
    monthlyMarketingBudget: 10000,
    monthlyRent: 30000,
    employeeExpenses: 40000,
    otherOperatingCosts: 80000,
    marketingChannels: ['Instagram', 'Google Business Profile'],
    socialMediaPresence: 'Moderate / Occasional',
    advertisingExpenditure: 10000,
    customerAcquisitionMethods: ['Walk-in traffic'],
    marketingChallenges: '',
    targetAgeGroup: 'Young Adults (25–35)',
    targetCustomerCategory: 'Middle-Income Everyday Buyers',
    averageTransactionValue: 1000,
    estimatedMonthlyCustomers: 200,
    customerRetentionChallenges: '',
    challenges: [],
    customChallenge: '',
    objectives: ['Improve profit margins'],
    targetGrowthPercentage: 15,
    competitors: [],
    completedTaskIds: [],
    kpiHistory: [],
    recommendationDecisions: {},
    ...overrides,
  };
}

function makeMonths(count: number, startRev = 150000, startExp = 120000): MonthlyKpiRecord[] {
  const labels = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return Array.from({ length: count }, (_, i) => ({
    id: `m-${i}`,
    monthLabel: `${labels[i % 12]} 2026`,
    revenue: startRev + i * 5000,
    expenses: startExp + i * 4000,
    customers: 180 + i * 4,
    marketingSpend: 8000,
    retentionRatePct: 32,
  }));
}

/* ============================================================================
   1. Unit Tests — Formatters
   ============================================================================ */
test('formatCurrency uses Indian grouping & handles negatives/nulls', () => {
  assert.equal(formatCurrency(125000, 'INR'), '₹1,25,000');
  assert.equal(formatCurrency(-45000, 'INR'), '-₹45,000');
  assert.equal(formatCurrency(0, 'INR'), '₹0');
  assert.equal(formatCurrency(null, 'INR'), 'Not entered');
  assert.equal(formatSignedCurrency(1200, 'INR'), '+₹1,200');
  assert.equal(formatSignedCurrency(-1200, 'INR'), '-₹1,200');
});

test('formatCurrencyCompact outputs ₹1.25L, ₹2.4Cr without stray spaces', () => {
  assert.equal(formatCurrencyCompact(125000, 'INR'), '₹1.25L');
  assert.equal(formatCurrencyCompact(200000, 'INR'), '₹2L');
  assert.equal(formatCurrencyCompact(24000000, 'INR'), '₹2.4Cr');
  assert.equal(formatCurrencyCompact(48500, 'INR'), '₹48.5k');
  assert.equal(formatCurrencyCompact(950, 'INR'), '₹950');
  assert.equal(formatCurrencyCompact(null, 'INR'), '—');
});

test('formatDeltaPct & safeNumber edge cases', () => {
  const up = formatDeltaPct(220, 200);
  assert.equal(up?.label, '+10%');
  assert.equal(up?.direction, 'up');
  const down = formatDeltaPct(180, 200);
  assert.equal(down?.label, '-10%');
  assert.equal(formatDeltaPct(100, 0), null);
  assert.equal(safeNumber(-5), null);
  assert.equal(safeNumber(''), null);
  assert.equal(safeNumber('4200'), 4200);
});

/* ============================================================================
   2. Unit Tests — CSV parser & formula injection neutralization
   ============================================================================ */
test('parseCsvText handles quoted commas, CRLF, and BOM', () => {
  const raw = '\uFEFFmonth,revenue,notes\r\n"Dec, 2026",210000,"Good, ""festive"" month"\r\n';
  const parsed = parseCsvText(raw);
  assert.deepEqual(parsed.headers, ['month', 'revenue', 'notes']);
  assert.equal(parsed.rows.length, 1);
  assert.equal(parsed.rows[0][0], 'Dec, 2026');
  assert.equal(parsed.rows[0][2], 'Good, "festive" month');
  assert.equal(parsed.truncated, false);
});

test('parseCsvText truncates past 2000 rows', () => {
  const lines = ['month,revenue', ...Array.from({ length: 2050 }, (_, i) => `M${i},${i}`)];
  const parsed = parseCsvText(lines.join('\n'));
  assert.equal(parsed.rows.length, 2000);
  assert.equal(parsed.truncated, true);
});

test('escapeCsvCell neutralizes spreadsheet formula injection', () => {
  assert.equal(escapeCsvCell('=CMD()'), "'=CMD()");
  assert.equal(escapeCsvCell('+1+1'), "'+1+1");
  assert.equal(escapeCsvCell('-1'), "'-1");
  assert.equal(escapeCsvCell('@SUM(A1)'), "'@SUM(A1)");
  assert.equal(parseNumericCell('₹1,25,000'), 125000);
});

/* ============================================================================
   3. Unit Tests — Financial Calculations
   ============================================================================ */
test('financialCalculations: normal profitable shop', () => {
  const m = calculateFinancialMetrics(makeBaseProfile());
  assert.equal(m.grossOperatingSurplus, 40000);
  assert.equal(Math.round(m.operatingMarginPct ?? 0), 20);
  assert.equal(Math.round(m.expenseRatioPct ?? 0), 80);
  assert.equal(Math.round(m.rentToRevenuePct ?? 0), 15);
  assert.equal(Math.round(m.employeeCostToRevenuePct ?? 0), 20);
  assert.equal(m.revenuePerEmployee, 50000);
  assert.equal(m.calculatedAvgTransactionValue, 1000);
  assert.equal(m.isDeficit, false);
  assert.equal(m.hasCoreFinancials, true);
  assert.ok(m.estimatedBreakEvenRevenue !== null && m.estimatedBreakEvenRevenue > 0);
});

test('financialCalculations: operating deficit', () => {
  const m = calculateFinancialMetrics(makeBaseProfile({ monthlyRevenue: 120000, monthlyOperatingExpenses: 150000 }));
  assert.equal(m.grossOperatingSurplus, -30000);
  assert.equal(m.isDeficit, true);
});

test('financialCalculations: zero revenue & missing expenses', () => {
  const zero = calculateFinancialMetrics(makeBaseProfile({ monthlyRevenue: 0, monthlyOperatingExpenses: 50000 }));
  assert.equal(zero.operatingMarginPct, null);
  assert.equal(zero.isDeficit, true);

  const missing = calculateFinancialMetrics(
    makeBaseProfile({
      monthlyRevenue: 150000,
      monthlyOperatingExpenses: null,
      monthlyRent: null,
      employeeExpenses: null,
      monthlyMarketingBudget: null,
      otherOperatingCosts: null,
    })
  );
  assert.equal(missing.hasCoreFinancials, false);
  assert.equal(missing.grossOperatingSurplus, null);
  assert.equal(missing.operatingMarginPct, null);
});

test('financialCalculations: unstable break-even when variable costs >= revenue', () => {
  const m = calculateFinancialMetrics(
    makeBaseProfile({
      monthlyRevenue: 100000,
      monthlyOperatingExpenses: 140000,
      monthlyRent: 20000,
      employeeExpenses: 10000,
      otherOperatingCosts: 110000,
    })
  );
  assert.equal(m.estimatedBreakEvenRevenue, null);
});

/* ============================================================================
   4. Unit Tests — Health Score Engine
   ============================================================================ */
test('healthScoreEngine: weights sum to 100 and missing inputs excluded', () => {
  const full = makeBaseProfile();
  const fullM = calculateFinancialMetrics(full);
  const fullH = calculateHealthScore(full, fullM);
  const weightSum = fullH.components.reduce((s, c) => s + c.weightPct, 0);
  assert.equal(weightSum, 100);
  assert.ok(fullH.overallScore >= 0 && fullH.overallScore <= 100);

  const sparse = makeBaseProfile({
    monthlyRevenue: null,
    monthlyOperatingExpenses: null,
    monthlyRent: null,
    employeeExpenses: null,
    monthlyMarketingBudget: null,
    otherOperatingCosts: null,
    marketingChannels: [],
    estimatedMonthlyCustomers: null,
    averageTransactionValue: null,
  });
  const sparseH = calculateHealthScore(sparse, calculateFinancialMetrics(sparse));
  assert.ok(sparseH.unavailableFields.length > 0);
  assert.equal(sparseH.components.find((c) => c.key === 'financial')?.status, 'Insufficient data');
});

/* ============================================================================
   5. Integration — Onboarding horizons (0, 1, 3, 12 months) & sample demo
   ============================================================================ */
test('onboarding works cleanly across 0, 1, 3, and 12 months', () => {
  for (const count of [0, 1, 3, 12]) {
    const p = makeBaseProfile({
      monthlyRevenue: count === 0 ? null : 150000 + (count - 1) * 5000,
      monthlyOperatingExpenses: count === 0 ? null : 120000 + (count - 1) * 4000,
      kpiHistory: makeMonths(count),
    });
    const res = runBusinessAnalysis(p);
    assert.ok(res.healthScore.overallScore >= 0);
    assert.ok(res.intelligenceV2);
    assert.ok(res.topStrategicRecommendations.length >= 1);
  }
});

test('sample demo Urban Threads analyzes cleanly and is marked isDemo', () => {
  assert.equal(URBAN_THREADS_DEMO.isDemo, true);
  const res = runBusinessAnalysis(URBAN_THREADS_DEMO);
  assert.ok(res.healthScore.overallScore > 0);
});

/* ============================================================================
   6. 12-Case Intelligence Engine 2.0 & Customer Voice 2.0 Suite
   ============================================================================ */
const CASES: Array<{ name: string; run: () => void }> = [
  {
    name: 'Case 1: Revenue up, profit down detects squeeze relationship',
    run: () => {
      const p = makeBaseProfile({
        monthlyRevenue: 210000,
        monthlyOperatingExpenses: 185000,
        kpiHistory: [
          { id: '1', monthLabel: 'Nov 2026', revenue: 180000, expenses: 140000, customers: 200, marketingSpend: 8000, retentionRatePct: 30 },
          { id: '2', monthLabel: 'Dec 2026', revenue: 210000, expenses: 185000, customers: 220, marketingSpend: 12000, retentionRatePct: 28 },
        ],
      });
      const v2 = runBusinessAnalysis(p).intelligenceV2!;
      assert.ok(v2.relationships.length >= 1);
      assert.ok(v2.hypotheses.length >= 1);
    },
  },
  {
    name: 'Case 2: Worsening customer reviews flagged by Customer Voice 2.0',
    run: () => {
      const records: CustomerFeedbackRecord[] = [
        { id: '1', sourceType: 'manual', sourceLabel: 'WA', feedbackDate: '2026-09-01', rating: 5, customerText: 'Fast delivery and polite staff.', sentiment: 'Positive' },
        { id: '2', sourceType: 'manual', sourceLabel: 'WA', feedbackDate: '2026-09-10', rating: 5, customerText: 'Great product quality and fresh taste.', sentiment: 'Positive' },
        { id: '3', sourceType: 'manual', sourceLabel: 'WA', feedbackDate: '2026-11-20', rating: 2, customerText: 'Delivery was very late and delayed.', sentiment: 'Negative' },
        { id: '4', sourceType: 'manual', sourceLabel: 'WA', feedbackDate: '2026-12-01', rating: 1, customerText: 'Late delivery again, order arrived cold.', sentiment: 'Negative' },
        { id: '5', sourceType: 'manual', sourceLabel: 'WA', feedbackDate: '2026-12-01', rating: 1, customerText: 'Late delivery again, order arrived cold.', sentiment: 'Negative' }, // duplicate
      ];
      const cv = analyzeCustomerVoice(records, 'Spice Kitchen', 'Restaurant and cafe');
      assert.equal(cv.duplicateCount, 1);
      assert.equal(cv.uniqueSamples, 4);
      const delivery = cv.topicBreakdown?.find((t) => t.topic === 'Delivery');
      assert.ok(delivery && delivery.negativeCount >= 2);
      assert.equal(delivery?.worseningOverTime, true);
    },
  },
  {
    name: 'Case 3: Dense competition surfaces discovery hypothesis',
    run: () => {
      const p = makeBaseProfile({
        challenges: ['Strong competition'],
        socialMediaPresence: 'Minimal / Inactive',
        marketingChannels: ['Referrals'],
      });
      const v2 = runBusinessAnalysis(p).intelligenceV2!;
      assert.ok(v2.hypotheses.some((h) => h.id === 'hyp-discovery-positioning-gap'));
    },
  },
  {
    name: 'Case 4: Sparse new business reports provisional/low confidence',
    run: () => {
      const p = makeBaseProfile({
        yearsInOperation: 0,
        monthlyRevenue: null,
        monthlyOperatingExpenses: null,
        monthlyRent: null,
        employeeExpenses: null,
        monthlyMarketingBudget: null,
        otherOperatingCosts: null,
        estimatedMonthlyCustomers: null,
        marketingChannels: [],
      });
      const res = runBusinessAnalysis(p);
      assert.ok(res.intelligenceV2!.hypotheses.some((h) => h.confidence === 'Provisional' || h.confidence === 'Low'));
      assert.ok(res.intelligenceV2!.whatWeStillNeedToKnow.length > 0);
    },
  },
  {
    name: 'Case 5: Tight capital warns against paid ads (thin and healthy margin, qc-10 PASS)',
    run: () => {
      const thin = runBusinessAnalysis(
        makeBaseProfile({
          monthlyRevenue: 150000,
          monthlyOperatingExpenses: 138000,
          monthlyMarketingBudget: 2000,
          advertisingExpenditure: 2000,
        })
      ).intelligenceV2!;
      assert.equal(thin.qualityControl.checks.find((c) => c.id === 'qc-10')?.passed, true);

      const healthy = runBusinessAnalysis(
        makeBaseProfile({
          monthlyRevenue: 200000,
          monthlyOperatingExpenses: 160000,
          monthlyMarketingBudget: 2000,
          advertisingExpenditure: 2000,
        })
      ).intelligenceV2!;
      assert.equal(healthy.qualityControl.checks.find((c) => c.id === 'qc-10')?.passed, true);
      assert.ok(healthy.whatNotToDo.some((w) => /tight marketing capital/i.test(w.whyAvoid)));
    },
  },
  {
    name: 'Case 6: Restaurant industry framework applied',
    run: () => {
      const p = makeBaseProfile({ category: 'Restaurant and cafe', industry: 'Cafe' });
      const v2 = runBusinessAnalysis(p).intelligenceV2!;
      assert.ok(v2.industryFrameworkApplied.length > 0);
      assert.ok(v2.industryDiagnosticFocus.length > 0);
    },
  },
  {
    name: 'Case 7: Fashion slow-stock thin margin avoids buzzword "unlock"',
    run: () => {
      const p = makeBaseProfile({
        category: 'Clothing and fashion',
        monthlyRevenue: 200000,
        monthlyOperatingExpenses: 185000,
      });
      const recs = runBusinessAnalysis(p).topStrategicRecommendations;
      assert.ok(recs.every((r) => !/\bunlock\b/i.test(r.title)));
    },
  },
  {
    name: 'Case 8: Deficit shop with sales-growth goal gets guardrail against paid ads',
    run: () => {
      const p = makeBaseProfile({
        monthlyRevenue: 100000,
        monthlyOperatingExpenses: 115000,
        objectives: ['Increase monthly sales'],
      });
      const v2 = runBusinessAnalysis(p).intelligenceV2!;
      assert.ok(v2.whatNotToDo.some((w) => /paid/i.test(w.option)));
    },
  },
  {
    name: 'Case 9: Conflicting inputs flagged when itemized costs exceed total expenses',
    run: () => {
      const p = makeBaseProfile({
        monthlyOperatingExpenses: 50000,
        monthlyRent: 40000,
        employeeExpenses: 35000,
        monthlyMarketingBudget: 10000,
        otherOperatingCosts: 15000,
      });
      const res = runBusinessAnalysis(p);
      assert.ok(res.intelligenceV2!.conflictingInputs.length >= 1);
    },
  },
  {
    name: 'Case 10: Multi-period KPI shifts compute smoothly',
    run: () => {
      const p = makeBaseProfile({ kpiHistory: makeMonths(6, 180000, 140000) });
      const v2 = runBusinessAnalysis(p).intelligenceV2!;
      assert.ok(v2.qualityControl.passedCount >= 12);
    },
  },
  {
    name: 'Case 11: Uncertainty honesty — no NaN in any numeric output',
    run: () => {
      const p = makeBaseProfile({ employees: 0, estimatedMonthlyCustomers: 0, monthlyRevenue: 0 });
      const m = calculateFinancialMetrics(p);
      for (const [, val] of Object.entries(m)) {
        if (typeof val === 'number') assert.ok(Number.isFinite(val));
      }
    },
  },
  {
    name: 'Case 12: Rejection feedback recorded in feedbackMemorySummary',
    run: () => {
      const base = makeBaseProfile();
      const firstRec = runBusinessAnalysis(base).topStrategicRecommendations[0];
      const withReject = makeBaseProfile({
        recommendationDecisions: {
          [firstRec.id]: {
            status: 'rejected',
            reason: 'too_expensive',
            updatedAt: '2026-12-16T00:00:00.000Z',
          },
        },
      });
      const v2 = runBusinessAnalysis(withReject).intelligenceV2!;
      assert.ok(v2.feedbackMemorySummary.length >= 1);
    },
  },
];

for (const c of CASES) test(c.name, c.run);

/* ============================================================================
   7. Routing & Buzzword Regression Checks
   ============================================================================ */
test('routing: parsePathname, aliases, deep links, and fallback', () => {
  assert.deepEqual(parsePathname('/'), { kind: 'landing' });
  assert.deepEqual(parsePathname('/dashboard'), { kind: 'home' });
  assert.deepEqual(parsePathname('/home'), { kind: 'home' });
  assert.deepEqual(parsePathname('/my-business/profitability'), { kind: 'my-business', tab: 'profitability' });
  assert.deepEqual(parsePathname('/my-business/unknown'), { kind: 'my-business', tab: 'overview' });
  assert.deepEqual(parsePathname('/my-market/market-analysis'), { kind: 'my-market', tab: 'market-analysis' });
  assert.deepEqual(parsePathname('/settings/security'), { kind: 'settings', tab: 'security' });
  assert.deepEqual(parsePathname('/design'), { kind: 'design' });
  assert.deepEqual(parsePathname('/does-not-exist'), { kind: 'landing' });
  assert.equal(routeToPath({ kind: 'my-business', tab: 'health-swot' }), '/my-business/health-swot');
  assert.equal(appPageToPath('report'), '/my-business/reports');
  assert.equal(appPageToPath('ask'), '/assistant');
  assert.equal(appPageToPath('roadmap'), '/actions');
});

test('regression: zero banned buzzwords (unlock/leverage) in rebuilt UI & engine', () => {
  const filesToScan = [
    'src/components/LandingPage.tsx',
    'src/components/DashboardOverview.tsx',
    'src/components/QuickOnboardingPage.tsx',
    'src/components/MyBusinessSection.tsx',
    'src/components/MyMarketSection.tsx',
    'src/components/MarketAnalysisReport.tsx',
    'src/components/AskLocalBizPage.tsx',
    'src/components/ActionsPage.tsx',
    'src/components/SettingsSection.tsx',
    'src/components/WorkspaceLayout.tsx',
    'src/components/DesignSystemPage.tsx',
    'src/components/DataConnectionsPage.tsx',
    'src/components/ds/index.tsx',
    'src/components/website/PublicHeader.tsx',
    'src/components/website/PublicFooter.tsx',
    'src/components/website/PublicInfoPage.tsx',
    ...fs
      .readdirSync('src/engine')
      .filter((f) => f.endsWith('.ts'))
      .map((f) => path.join('src/engine', f)),
  ];
  const hits: string[] = [];
  for (const rel of filesToScan) {
    const content = fs.readFileSync(rel, 'utf8');
    // Strip JS line/block comments before checking user-facing copy
    const stripped = content.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*/g, '');
    const m = stripped.match(/\b(unlock|unlocks|unlocked|unlocking|leverage|leverages|leveraging)\b/gi);
    if (m) hits.push(`${rel}: ${m.join(', ')}`);
  }
  assert.deepEqual(hits, [], `Found banned buzzwords: ${hits.join('; ')}`);
});

const failed = results.filter((r) => !r.passed);
console.log(`\nSummary: ${results.length - failed.length}/${results.length} passed, ${failed.length} failed.`);
if (failed.length > 0) process.exit(1);
